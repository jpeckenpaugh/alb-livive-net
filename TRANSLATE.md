# Translation plan

**Status — launcher ready, translations pending.** The playable game is in Spanish. The first milestone is a complete English game. French and Brazilian Portuguese follow once the same code passes Spanish and English checks.

## Start a local translation run

Run from a clean checkout with Git, Make, Python 3.10+, Node, npm and OpenCode 2 installed. Run `npm ci` if the project dependencies are missing.

```sh
make translate-plan
make translate-check
make translate
```

The first target prints the order. The second checks dependencies, the model catalog and the effective OpenCode agent configuration without requesting a completion. Only **make translate** launches model sessions. It uses the configured OpenCode account and sends prompts and relevant project content to the selected provider. Local-only refers to Git, not offline inference. Model access, quotas and costs depend on your account.

All five agents default to the paid OpenCode Go model `opencode-go/deepseek-v4.1-flash`. The launcher accepts only OpenCode Go routes and never falls back to a free model. To explicitly select the faster Go variant, use the same override on both commands.

```sh
make translate-check TRANSLATE_MODEL=opencode-go/deepseek-v4.1-flash-fast
make translate TRANSLATE_MODEL=opencode-go/deepseek-v4.1-flash-fast
```

Listing a model does not confirm available credits. See [OpenCode v2 permissions](https://opencode.ai/docs/permissions/) for the rules used by the launcher.

### What the launcher does

1. [The coordinator](tools/translate.py) creates a private `~/banderas-*` directory, with logs and a separate Git clone for each job. Allow about 2 GB of free space. It removes Git remotes from the clones, restricts Git transport to local files and runs one named OpenCode agent per role in a separate standalone session. The agents have file tools with scoped edits. Shell commands, nested delegation and external directory access are denied.
2. The **Spanish** agent builds the shared runtime, Spanish reference pack, schema and tests. **English** follows that schema. **French** and **Brazilian Portuguese** work in parallel from the same English baseline. Each language gets a local commit made by the coordinator.
3. The **review** agent integrates shared code, adds tests and prepares `locales/REVIEW.md`. The coordinator checks file scope, pack keys and country coverage, then runs the scoring and localization tests and both Vite builds in the combined clone. These checks execute generated code locally. The clones separate work and Git history, not OS processes.
4. On success, the coordinator imports the result as a new local `translation/review-YYYYMMDD-HHMMSS` branch. It never changes the starting checkout, merges into main, pushes, opens a pull request or deploys. The run covers text, gameplay, narration scripts and audio integration. Recording new voices waits for approval of the scripts.

If a step fails, use the printed run directory and role logs to inspect the partial work. Completed commits and unfinished files remain in their clones. A new invocation starts a fresh run. Keep the old directory until any useful changes have been recovered.

### Review before publication

Use the exact branch and preview directory printed at completion. For example, replace the placeholder below with the actual branch name.

```sh
branch=translation/review-YYYYMMDD-HHMMSS
git log --oneline HEAD.."$branch"
git diff --stat HEAD..."$branch" -- . ':!site'
git show "$branch":locales/REVIEW.md
```

Run `npm run dev` in the printed `combined` directory to preview without switching the original checkout. Bring the branch name and review report back for the quality review. The release checklist below is a later manual gate.

## Proposed language choices

| Menu label | Locale | Working title |
| --- | --- | --- |
| Español | es | Adivina la Bandera |
| English | en-US | Guess the Flag |
| Français | fr-FR | Devine le drapeau |
| Português (Brasil) | pt-BR | Adivinhe a Bandeira |

Keep one shared language for a game or tournament. Offer the selector on the home screen, remember the choice locally and update the document title and HTML language. Suggest a supported browser language for first-time visitors. Keep Spanish for returning players who have no saved language. Keep profile IDs, names, avatars, statistics, mute settings and tournament rules independent of locale.

The titles, regional variants and voice choices need editorial review before release.

## What changes with language?

| Shared across languages | Localized or computed per language |
| --- | --- |
| Country codes, SVGs, map IDs, coordinates and flag characteristics | Country names, capitals, government seats, aliases and region labels |
| Raw population, reference year, area and country relationships | Rounded quantities, separators, units, plural forms and spoken numbers |
| Heritage site IDs, dates, sources and currency codes | Established site names, currency names and complete fact sentences |
| Rules, scoring, profiles, tournament pairings, music and effects | Buttons, instructions, turn announcements, results, accessible labels and speech |

The first task is to separate the Spanish strings from the data they describe. Preserve the existing lowercase country codes. Assign stable identifiers to regions, languages, clues and fact topics. Keep original source IDs and dates with each record.

A proposed pack under `locales/<locale>/` contains `interface.json`, `countries.json`, `questions.json`, `facts.json` and `narration.json`. Use complete message templates with named values for player names, counts and scores. Translators need control of word order, articles, contractions and agreement. Keep Spanish as the reference pack for missing-key reports. Block incomplete packs from release rather than silently mixing languages within a round.

## Rules that protect gameplay

The displayed answer, spoken answer and quiz explanation must agree. Resolve the active locale first, then derive the clue from that locale's canonical gameplay name.

| Example | Español | English | Français | Português |
| --- | --- | --- | --- | --- |
| DE country name | Alemania | Germany | Allemagne | Alemanha |
| Letter count | 8 | 7 | 9 | 8 |
| EG capital | El Cairo | Cairo | Le Caire | Cairo |
| Capital initial | E | C | L | C |

1. **Names and aliases.** Choose one short display name per country and locale. Store alternatives separately for search. For example, avoid counting both names in the current Spanish label `Myanmar (Birmania)`. Keep an article that forms part of the canonical name.
2. **Letters.** Normalize to Unicode NFC, count letters, and ignore spaces, punctuation, hyphens and apostrophes. An accented letter counts once. Use locale-aware casing for the first letter of the displayed capital or seat. Preserve the existing distinction between a capital and a seat of government. Do not restore the removed country-initial clue.
3. **Languages.** Replace the Spanish `split(' y ')` in [questions.mjs](questions.mjs) with structured language IDs. If several languages are valid, ask for one example and accept valid alternatives. Do not present a second valid language as a false answer.
4. **Flag clues.** Keep the feature mapping stable. Current digit positions in `countries.json` carry meaning. Translating or reordering wheel labels must never change the mapping. Test yes/no answers independently of their wording.
5. **Numbers.** Retain the two-significant-digit rule in [figures.mjs](figures.mjs). Format with the selected locale and translate the sentence around the value. Cuba's 2023 population should be about 11 million in English, and its area about 110,000 km². A quiz threshold must stay on the same side of both the raw and rounded figure.
6. **Study and quiz.** Sort and search using locale-aware rules. Accept unaccented search terms without changing the displayed spelling. Generate true and false statements from records and verify them after localization. Check shared names, multiple capitals and cross-border heritage sites.

## Audio and educational review

- Use stable clip keys such as `clue.capitalInitial` and `answer.letter.L`. The current `clipKey(text)` derives paths from Spanish text and strips accents. Avoid tying new filenames to translated prose.
- Prepare a manifest per locale and voice covering all wheel questions, possible answers, country names, capitals, facts, turn changes, ties and winners. Select the same fact for text, narration and Replay. Keep the announcement of player numbers consistent with the scoreboard.
- Review scripts before generating speech. Start with one complete voice per new locale. Audition local pronunciations, especially names, abbreviations, dates, decimals and letter names. Load only the requested clips. Preserve the existing Spanish voices and shared fanfares.
- Retain the source links and attribution in [credits](public/creditos.txt). Prefer the original publisher's localized names, especially for UNESCO sites. Have a fluent reviewer flag disputed or ambiguous names. Record decisions before producing final audio.

## Rollout and sub-agent assignments

| Stage | Owners and boundaries | Exit condition |
| --- | --- | --- |
| 1. Spanish baseline | Lead owns the schema and integration. Separate agents inventory strings, audit country data and write regression fixtures. | Spanish still plays end to end with the same saved profiles and scores. |
| 2. English pilot | English agent owns the English pack. Lead connects locale selection. QA agent tests a small set including Germany, Egypt, Myanmar, Cuba and a microstate. | Changing language updates the board, clues, quiz, formatting and speech consistently. |
| 3. English release | Expand to 195 countries, review the five facts per country and approve scripts. Audio agent produces the manifest and recordings. | English and Spanish pass the release checks below. |
| 4. French and Portuguese | One agent per language owns only its pack and scripts. A separate reviewer checks names and facts against the sources. Lead resolves shared issues. | Both languages pass the same checks independently. |
| 5. Release | Lead merges reviewed changes, rebuilds Pages assets and verifies the live game. | Each language is playable from the deployed home screen. |

Give each agent the same schema, glossary, sample records and acceptance tests. Keep generated assets and shared application files under a single integrator. Use separate commits for the foundation and each language so a pack can be reviewed or reverted independently.

## Release checklist

- [ ] All four packs contain the same 195 country codes and all required interface keys. Check 780 country records and 3,900 fact entries, including source links.
- [ ] Exercise every clue for every country in every language. With today's 13 clues that is 10,140 combinations. Verify tricky names against hand-reviewed answers, not just the calculation used by the game.
- [ ] Check for missing audio files, invalid placeholders, untranslated labels and mismatches between spoken and displayed information.
- [ ] Test long labels, wheel text, flag cards, zoom controls, dialogs and scoreboards on phones, tablets and desktops in both orientations.
- [ ] Play solo, four-player and tournament rounds. Check wrong map selections, passes, ties, voice settings, reduced motion, profile history and quiz isolation.
- [ ] Run the scoring tests and both builds described in [README.md](README.md). Smoke-test the live menu, one full round, the encyclopedia and the quiz in each released language.

## Local voice recordings

Run from the checkout that will serve the game. The original Spanish files stay intact.

```sh
make voices-plan                     # count missing or outdated MP3s offline
make voices-sample                   # three previews per language in .voices/samples/
make voices VOICE_LOCALES=en-US      # generate only US English
make voices                          # generate all three translated packs
make voices-check                    # fail if any expected recording lacks its current input stamp
```

Requires Node, Python 3, curl and uv. On Linux x86_64 with glibc and sha256sum,
Make can fetch a pinned uv automatically. The first synthesis downloads Python
3.12 if needed, Piper, lameenc and about 63 MB per voice. Synthesis runs locally.
The game runtime supplies each script and filename. The generator expands area
units and domain names for speech. Rerun after interruptions or translation edits.
Each completed MP3 in public/audio/ carries an ID3 comment identifying its inputs.
Missing or mismatched stamps trigger replacement, including hand-edited files
without stamps. The check verifies stamps only. Listen for pronunciation issues
before committing recordings. No target commits or publishes audio.

Piper medium model cards and dataset credits are available for
[US English LJ Speech](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD),
[French SIWIS](https://huggingface.co/rhasspy/piper-voices/blob/main/fr/fr_FR/siwis/medium/MODEL_CARD)
and [Brazilian Portuguese Faber](https://huggingface.co/rhasspy/piper-voices/blob/main/pt/pt_BR/faber/medium/MODEL_CARD).
