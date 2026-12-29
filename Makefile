TRANSLATE_MODEL ?= opencode-go/deepseek-v4.1-flash
export TRANSLATE_MODEL

.PHONY: translate-plan translate-check translate
translate-plan:
	@python3 tools/translate.py plan

translate-check:
	@python3 tools/translate.py check

translate:
	@python3 tools/translate.py run

VOICE_LOCALES ?= en-US fr-FR pt-BR
UV := $(or $(shell command -v uv),.voices/uv)
.PHONY: voices voices-sample voices-plan voices-check
voices-plan voices-check:
	@python3 tools/voices.py $@ $(VOICE_LOCALES)

voices voices-sample: $(UV)
	@$(UV) run --python 3.12 --with piper-tts==1.3.0 --with lameenc==1.8.1 python tools/voices.py $@ $(VOICE_LOCALES)

.voices/uv:
	@test "$$(uname -sm)" = "Linux x86_64" || { echo "Install uv first on this platform"; exit 1; }
	@mkdir -p .voices
	@curl -fsSL --retry 3 https://files.pythonhosted.org/packages/1a/f0/aa3d0081a2004050564364a1ef3277ddf889c9989a7278c0a9cce8284926/uv-0.9.21-py3-none-manylinux_2_17_x86_64.manylinux2014_x86_64.whl -o .voices/uv.zip
	@echo 'f1d22f0ac03635d661e811c69d7c0b292751f90699acc6a1fb1509e17c936474  .voices/uv.zip' | sha256sum -c -
	@python3 -c "import zipfile; open('.voices/uv.tmp','wb').write(zipfile.ZipFile('.voices/uv.zip').read('uv-0.9.21.data/scripts/uv'))"
	@chmod +x .voices/uv.tmp && mv .voices/uv.tmp $@
