TRANSLATE_MODEL ?= opencode/deepseek-v4.1-flash-free
export TRANSLATE_MODEL

.PHONY: translate-plan translate-check translate
translate-plan:
	@python3 tools/translate.py plan

translate-check:
	@python3 tools/translate.py check

translate:
	@python3 tools/translate.py run
