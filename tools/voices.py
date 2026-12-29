"""Render the game's localized narration with local Piper models."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

# model, SHA256 weights, SHA256 config, spoken area unit, domain separator
MODELS = {
    "en-US": ("en_US-ljspeech-medium",
        "6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22",
        "141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860",
        "square kilometers", "dot"),
    "fr-FR": ("fr_FR-siwis-medium",
        "b1d946fd68d0347155fa59bce0a018924abbef3c1561181db45ca463d83963ef",
        "3b3efdbcdcae930c40d8255527170ec5c87bf05e510b67f53d75fd028df40f43",
        "kilomètres carrés", "point"),
    "pt-BR": ("pt_BR-faber-medium",
        "75e913eb463db0b6ac7ddf68d3e4c9ac19ace36dc3b710a81039b448352b8ffc",
        "6b6801319e5a70aa4d75c63343515f55d1cd671ecd1ac511586bc16216812261",
        "quilômetros quadrados", "ponto"),
}
CACHE = Path(".voices/models")
SAMPLES = ("-host.welcome.mp3", "-clue.feature.red.mp3", "-fact.area.cu.mp3")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def load_voice(model, weights, config):
    from piper import PiperVoice
    locale, speaker, quality = model.split("-")
    base = f"https://huggingface.co/rhasspy/piper-voices/resolve/main/{locale[:2]}/{locale}/{speaker}/{quality}"
    CACHE.mkdir(parents=True, exist_ok=True)
    weights_path = CACHE / (model + ".onnx")
    for ext, expected in [(".onnx.json", config), (".onnx", weights)]:
        path = CACHE / (model + ext)
        if path.exists() and digest(path.read_bytes()) == expected:
            continue
        tmp = path.with_suffix(".part")
        subprocess.run(["curl", "-fSL", "--retry", "3", f"{base}/{path.name}", "-o", tmp], check=True)
        if digest(tmp.read_bytes()) != expected:
            raise SystemExit(f"Unexpected checksum for {path.name}")
        tmp.replace(path)
    return PiperVoice.load(str(weights_path))


def encode(voice, text):
    import lameenc
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(64)
    encoder.set_in_sample_rate(voice.config.sample_rate)
    encoder.set_channels(1)
    pcm = b"".join(chunk.audio_int16_bytes for chunk in voice.synthesize(text))
    if not any(pcm):
        raise ValueError(f"Empty synthesis for {text}")
    return bytes(encoder.encode(pcm) + encoder.flush())


def spoken(locale, text):
    _, _, _, unit, dot = MODELS[locale]
    text = text.replace("km²", unit)
    separator = {"fr-FR": r"[\s]", "pt-BR": r"\.", "en-US": ","}[locale]
    text = re.sub(r"(?<=\d)" + separator + r"(?=\d{3}\b)", "", text)
    return re.sub(r"\.([a-z]{2})\.$", lambda m: dot + " " + " ".join(m[1].upper()) + ".", text)


def main(action, *locales):
    if not locales or set(locales) - MODELS.keys():
        raise SystemExit("Choose one or more of en-US fr-FR pt-BR")
    scripts = json.loads(subprocess.check_output(["node", "tools/voices.mjs", *locales]))
    sample = action == "voices-sample"
    folder = Path(".voices/samples" if sample else "public/audio")
    missing = 0
    for locale, clips in scripts.items():
        model = MODELS[locale][:3]
        pending = []
        for name, script in clips.items():
            if sample and not name.endswith(SAMPLES):
                continue
            path = folder / name
            text = spoken(locale, script)
            # Store the input fingerprint in a standard ID3v1 comment.
            stamp = b"TAG" + bytes(94) + digest(json.dumps([1, model, text]).encode())[:30].encode() + bytes(1)
            if not path.exists() or path.read_bytes()[-128:] != stamp:
                pending.append((path, text, stamp))
        missing += len(pending)
        print(f"{locale} {model[0]}: {len(pending)} pending of {len(SAMPLES) if sample else len(clips)}", flush=True)
        if not pending or action in ("voices-plan", "voices-check"):
            continue
        folder.mkdir(parents=True, exist_ok=True)
        voice = load_voice(*model)
        for i, (path, text, stamp) in enumerate(pending, 1):
            tmp = path.with_suffix(".part")
            tmp.write_bytes(encode(voice, text) + stamp)
            tmp.replace(path)
            if sample or i % 50 == 0 or i == len(pending):
                print(f"{i}/{len(pending)} {path}", flush=True)
    if action == "voices-check" and missing:
        raise SystemExit(f"{missing} missing or outdated recordings")


if __name__ == "__main__":
    main(*sys.argv[1:])
