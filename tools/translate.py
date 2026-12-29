"""Run isolated OpenCode 2 workers. Only this coordinator writes Git commits."""
import concurrent.futures
import datetime
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
MODEL = os.environ.get("TRANSLATE_MODEL", "opencode/deepseek-v4.1-flash-free")
LANGUAGES = {
    "es": "Spanish reference pack and internationalization foundation",
    "en-US": "US English, Guess the Flag",
    "fr-FR": "French, Devine le drapeau",
    "pt-BR": "Brazilian Portuguese, Adivinhe a Bandeira",
}
PACK = ("interface", "countries", "questions", "facts", "narration")
SHARED = ("main.js", "audio.js", "profiles.js", "study.js", "bonus.js", "style.css",
          "index.html", "questions.mjs", "figures.mjs", "i18n/*", "localization.test.mjs")
ROLES = {**LANGUAGES, "review": "Integration, regression tests and local review report"}
MODELS = {"opencode/deepseek-v4.1-flash-free", "opencode-go/deepseek-v4.1-flash",
          "opencode-go/deepseek-v4.1-flash-fast"}


def run(folder, *args):
    return subprocess.check_output(args, cwd=folder, text=True).strip()


def git(folder, *args):
    return run(folder, "git", "-c", "core.hooksPath=/dev/null", *args)


def scope(role):
    if role == "review":
        return (*SHARED, "locales/REVIEW.md")
    return (f"locales/{role}/*",) + (SHARED if role == "es" else ())


def agent(role):
    rules = [("*", "*", "deny")]
    rules.extend((action, "*", "allow") for action in ("read", "glob", "grep"))
    rules.extend(("edit", path, "allow") for path in scope(role))
    rules.extend((action, "*", "deny") for action in
                 ("shell", "subagent", "external_directory", "webfetch", "websearch"))
    rules.extend(("read", path, "deny") for path in (".git/*", "*.env", "*.env.*"))
    return {"description": ROLES[role], "mode": "all", "permissions": [
        dict(action=a, resource=r, effect=e) for a, r, e in rules]}


def agent_id(role):
    return "translate-" + role.lower()


def configure(folder, roles):
    config = {"agents": {agent_id(role): agent(role) for role in roles}}
    (folder / "opencode.json").write_text(json.dumps(config))


def check():
    if MODEL not in MODELS:
        raise ValueError("Select an explicit DeepSeek V4.1 Flash route listed in TRANSLATE.md")
    for command in ("opencode", "git", "node", "npm"):
        if not shutil.which(command):
            raise ValueError(f"Missing {command}")
    if not (ROOT / "node_modules/.bin/vite").exists():
        raise ValueError("Run npm ci first.")
    version = run(ROOT, "opencode", "--version")
    if "v2." not in version:
        raise ValueError(f"Expected OpenCode v2, got {version}")
    if MODEL not in run(ROOT, "opencode", "models").splitlines():
        raise ValueError(f"{MODEL} is not listed by opencode models. No fallback was used.")
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        git(folder, "init", "-q")
        configure(folder, ROLES)
        agents = json.loads(run(folder, "opencode", "debug", "agents", "--standalone"))
        for role in ROLES:
            resolved = next((a for a in agents if a["id"] == agent_id(role)), None)
            if not resolved or not all(r in resolved["permissions"] for r in agent(role)["permissions"]):
                raise ValueError(f"OpenCode did not load permissions for {role}")
    print(version, "lists", MODEL, "and recognizes all five agents.", flush=True)


def prompt(role):
    common = """You are one worker implementing TRANSLATE.md. Read it and README.md.
Local commits only. Do not use Git, push, publish, deploy, open PRs, change remotes,
touch main, invoke other agents, access credentials, or edit generated site/ assets.
The Make coordinator handles commits and tests. Use read/glob/grep/edit/write/patch.
Work directly in files, not just a plan or chat response. Do not edit opencode.json.
Use only repository data and your language knowledge. Flag uncertain translations
for human review rather than inventing facts. No fetching or generating audio.
Keep existing Spanish recordings. Prepare complete narration scripts and stable
keys; new voice recordings require later review. Never play Spanish as a fallback
for another locale. Preserve all original source data and existing player storage.
"""
    if role == "es":
        task = """Implement the full shared localization runtime and migrate Spanish as
the reference pack. Build the complete playable UI including profiles, quiz, map,
scoring feedback, help, sound controls and accessibility. Discover available
packs via Vite import.meta.glob, so Spanish alone and every later subset works.
Add locale selection and localized rules from TRANSLATE.md. Use five JSON files
per locale: interface, countries, questions, facts, narration. countries.json and
facts.json must be objects keyed by all 195 lowercase country codes. Use stable
keys, complete sentence templates, and document field meanings and placeholder
rules in locales/es/SCHEMA.md for the next agents. Use i18n/ for shared helpers.
Implement localized narration support with explicit unavailable/muted behavior
when audio is missing. Add localization.test.mjs runnable with node --test for
the available packs. Do not author English, French or Portuguese packs."""
    elif role == "review":
        task = """Integrate the four completed packs. Review their actual content, fix shared
code and tests, and leave language-specific corrections for the human review.
Ensure Vite works both standalone and for Pages. Verify localized clues and quiz
answers from displayed names. Add independent test cases in localization.test.mjs.
Write locales/REVIEW.md listing language coverage, questionable translations by
country/key, remaining audio work, risks and concrete browser checks. Never claim
a test ran unless you observed it. The coordinator will run builds afterwards."""
    else:
        task = f"""You own {role} ({LANGUAGES[role]}). Read locales/es/SCHEMA.md and the
five Spanish files. Produce all five matching JSON files in locales/{role}/.
Preserve every object key, data type, placeholder, stable ID and country code.
Translate all 195 country and capital labels, clues, study facts, quiz and UI
messages, spoken scripts, and accessibility labels. Use regionally natural
child-friendly wording. Derive letter answers from the localized gameplay names.
Use small edits for large files. Do not copy Spanish as a placeholder. Document
open issues and pronunciation decisions in locales/{role}/NOTES.md."""
    return common + task + "\nAllowed edits: " + ", ".join(scope(role))


def clone(source, folder):
    git(source, "clone", "--quiet", "--no-hardlinks", "--single-branch", str(source), str(folder))
    git(folder, "remote", "remove", "origin")
    git(folder, "config", "push.default", "nothing")
    git(folder, "config", "user.name", "OpenCode")
    git(folder, "config", "user.email", "translation@localhost")


def validate(folder, role):
    pack = folder / "locales" / role
    codes = {row[0] for row in json.loads((folder / "countries.json").read_text())}
    if len(codes) != 195:
        raise ValueError("Expected 195 countries")
    for part in PACK:
        file = pack / (part + ".json")
        data = json.loads(file.read_text())
        if not isinstance(data, dict) or not data:
            raise ValueError(f"Empty or invalid {file}")
        reference = json.loads((folder / "locales/es" / file.name).read_text())
        expected = codes if part in ("countries", "facts") else set(reference)
        if set(data) != expected:
            raise ValueError(f"Key mismatch in {file}")
        if role != "es" and data == reference:
            raise ValueError(f"Unchanged Spanish content in {file}")
    if role == "es" and not (folder / "localization.test.mjs").is_file():
        raise ValueError("Missing localization tests")
    if role == "es" and not (pack / "SCHEMA.md").is_file():
        raise ValueError("Missing reference schema")


def worker(parent, work, role):
    folder = work / role
    clone(parent, folder)
    configure(folder, [role])
    log = work / (role + ".log")
    print(f"Starting {role} — {log}", flush=True)
    with log.open("w") as out:
        subprocess.run(["opencode", "run", "--standalone", "--agent", agent_id(role),
                        "--model", MODEL, "--title", ROLES[role], prompt(role)],
                       cwd=folder, stdin=subprocess.DEVNULL, stdout=out,
                       stderr=subprocess.STDOUT, check=True)
    (folder / "opencode.json").unlink()
    if git(folder, "remote") or git(folder, "rev-parse", "HEAD") != git(parent, "rev-parse", "HEAD"):
        raise ValueError(f"Unexpected Git changes by {role}")
    git(folder, "add", "-A")
    names = git(folder, "diff", "--cached", "--name-only").splitlines()
    if not names or any(not any(n == s or (s.endswith("/*") and n.startswith(s[:-1]))
                                for s in scope(role)) for n in names):
        raise ValueError(f"{role}: missing or out-of-scope edits. Inspect {folder}")
    if any((folder / name).is_symlink() for name in names):
        raise ValueError(f"{role}: unexpected symbolic link")
    if role == "review":
        if "locales/REVIEW.md" not in names:
            raise ValueError("Missing review report")
    else:
        validate(folder, role)
    git(folder, "commit", "-qm", f"Localize: {ROLES[role]}")
    print(f"Completed {role}", flush=True)
    return folder


def integrate(parent, folder):
    git(parent, "fetch", "-q", "--no-tags", str(folder), "HEAD")
    git(parent, "merge", "--no-edit", "-m", f"Integrate {folder.name} translation", "FETCH_HEAD")


def launch():
    # Keep Git transport local in the coordinator, OpenCode and the test tools.
    os.environ["GIT_ALLOW_PROTOCOL"] = "file"
    if git(ROOT, "status", "--porcelain"):
        raise ValueError("Commit or set aside pending changes before starting translation.")
    branch = datetime.datetime.now().strftime("translation/review-%Y%m%d-%H%M%S")
    work = Path(tempfile.mkdtemp(prefix="banderas-", dir=Path.home()))
    print(f"Local files and logs: {work}", flush=True)
    print(f"Model: {MODEL} · local review branch: {branch}", flush=True)
    review = work / "combined"
    clone(ROOT, review)
    git(review, "switch", "-qc", branch)
    for role in ("es", "en-US"):
        integrate(review, worker(review, work, role))
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        parallel = list(pool.map(lambda role: worker(review, work, role), ("fr-FR", "pt-BR")))
    for folder in parallel:
        integrate(review, folder)
    integrate(review, worker(review, work, "review"))
    for role in LANGUAGES:
        validate(review, role)
    shutil.copytree(ROOT / "node_modules", review / "node_modules", symlinks=True)
    for cmd in (["npm","test"], ["node","--test","localization.test.mjs"],
                ["npm","run","build"], ["npm","run","build:pages"]):
        subprocess.run(cmd, cwd=review, check=True)
    git(review, "add", "--", "site")
    if git(review, "diff", "--cached", "--name-only"):
        git(review, "commit", "-qm", "Rebuild localized Pages assets for local review")
    if git(review, "status", "--porcelain"):
        raise ValueError("Unexpected changes after tests. Inspect the combined clone.")
    git(ROOT, "fetch", "--no-tags", "--no-write-fetch-head", str(review),
        f"HEAD:refs/heads/{branch}")
    print(f"Local review branch: {branch}\nPreview: cd {review} && npm run dev")


if __name__ == "__main__":
    try:
        mode = sys.argv[1]
        if mode == "plan":
            print(MODEL, "es → en-US → (fr-FR + pt-BR) → review → local branch")
        elif mode in ("check", "run"):
            check()
            if mode == "run":
                launch()
        else:
            raise ValueError("Expected plan, check or run")
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit(f"Translation stopped: {exc}")
