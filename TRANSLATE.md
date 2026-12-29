# Translation plan

**Status — planning only.** The playable game is in Spanish. The first milestone is a complete English game. French and Brazilian Portuguese follow once the same code passes Spanish and English checks.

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
