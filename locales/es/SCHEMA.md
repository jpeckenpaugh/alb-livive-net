# Locale pack schema — Spanish reference (`es`)

Every locale directory `locales/<locale>/` contains exactly five JSON files:
`interface.json`, `countries.json`, `questions.json`, `facts.json` and
`narration.json`. The Spanish files in this directory are the reference pack.
Keep every object key, data type, array shape, stable ID, placeholder name and
country code when producing another locale. Never rename or translate a stable
key or ID. Do not mix languages inside a pack: the runtime validates a pack
against Spanish before offering it and blocks incomplete packs instead of
falling back to Spanish strings.

Placeholder rules:

- Templates use named placeholders in braces: `{value}`, `{count}`, `{year}`.
- Preserve the exact set of placeholders in every template. Reorder them if
  the grammar needs it, but do not translate the names or add/remove braces.
- The runtime substitutes formatted values verbatim and escapes UI HTML.
- Keep sentence punctuation natural for your locale. Do not write HTML in
  translated strings.
- Stable IDs are lowercase/camelCase ASCII. Stable clip keys use dots.

## Shared identifiers (never translate)

- Country codes: the 195 lowercase two-letter codes from root `countries.json`.
- Region IDs: `africa`, `asia`, `europe`, `northAmerica`, `southAmerica`,
  `oceania`.
- Sector order (wheel): `color`, `horizontalStripes`, `stars`, `region`,
  `verticalStripes`, `capital`, `language`, `letters` (indexes 0–7).
- Feature digit positions in root `countries.json` field 7 are fixed:
  0 red, 1 blue, 2 green, 3 yellow, 4 stars, 5 horizontal stripes, 6 white,
  7 vertical stripes, 8 black. The mapping lives in `i18n/constants.mjs`;
  translating or reordering wheel text must not change it.
- Clue IDs: `clue.feature.red`, `clue.feature.blue`, `clue.feature.green`,
  `clue.feature.yellow`, `clue.feature.stars`,
  `clue.feature.horizontalStripes`, `clue.feature.white`,
  `clue.feature.verticalStripes`, `clue.feature.black`, `clue.region`,
  `clue.capitalInitial`, `clue.language`, `clue.nameLetters`. There is also
  `clue.languageAny`, used when a country has more than one valid language.
- Language IDs: the keys of `interface.languages`. Translate only their
  values. `countries.*.languages` arrays contain these IDs and must stay
  identical across locales.
- Seat-of-government codes: `ps`, `nr`, `ch` (shared rule, not a translated
  string).
- Reference year: 2023 (shared, used by `{year}` in population text).
- Fact topics: `site`, `geo`, `pop`, `area`, `web`.

## `interface.json`

Top-level keys (same in every locale):

| Key | Meaning |
| --- | --- |
| `locale` | Folder locale ID, e.g. `es`, `en-US`, `fr-FR`, `pt-BR`. Change this in each new pack. |
| `label` | Language name shown in the home-screen selector, e.g. `Español`. |
| `htmlLang` | BCP 47 tag for `<html lang>` and `Intl` formatting. |
| `title` | Document title / full game title. |
| `titleLead`, `titleAccent` | Home heading split around the highlighted accent word; `titleLead + " " + titleAccent` should match `title`. |
| `regions` | Map of the six stable region IDs to localized labels. |
| `languages` | Map of stable language IDs to localized labels. All IDs must remain. |
| `units.people` | `{one, other}` localized noun for population, e.g. `habitante` / `habitantes`. |
| `units.area` | `{one, other}` localized area unit, e.g. `km²`. |
| `lists.separator`, `lists.last` | List separator and final conjunction, e.g. `", "` and `" y "`; used to join multiple languages and other lists. |
| `figures.plain` | `{value} {unit}` for numbers below one million. |
| `figures.millionOne` | `1 millón de {unit}` (singular one-million form). |
| `figures.millionMany` | `{millions} millones de {unit}` (other million forms). `{millions}` is formatted for your locale. |
| `figures.approximate` | `aproximadamente {value}`. |
| `facts.*Title` | Localized fact-card headings: `siteTitle` (`Patrimonio mundial`), `moneyTitle` (`Moneda`), `geographyTitle` (`Geografía`), `populationTitle` (`Población en {year}`), `areaTitle` (`Superficie`), `internetTitle` (`Internet`). |
| `quiz.*` | Complete quiz sentence templates (see placeholder table below). |
| `audio.*` | Sound-control labels, `chooseVoice` aria label, test button, `unavailable` message when a clip is missing, `error` message for other playback failures. |
| `ui.*` | All interface, help, profile, encyclopedia, quiz, map, scoring feedback and accessibility labels. |

### `interface.ui` template placeholders and meanings

Literal labels need natural translation. Keys with placeholders:

| Key | Placeholders / meaning |
| --- | --- |
| `tournament` | `{matches}` number of round-robin pairings. |
| `difficultyEasy`, `difficultyMedium`, `difficultyHard` | `{size}` number of flags (8/16/24). |
| `round` | `{round}` round number. |
| `duel` | `{round}`, `{total}` tournament duel number. |
| `scoreBadge` | `{player}`, `{points}` short scoreboard entry. |
| `playerDefault` | `{number}` player number when no profile is used. |
| `playerLabel` | `{number}`, `{name}` profile player label. |
| `turn` | `{player}` whose turn it is. |
| `clueChoose` | `{clue}` full clue followed by the choose-a-flag prompt. |
| `wrongCountry` | `{country}` country on the wrong selected flag. |
| `flagWon` | `{player}`, `{points}` flag winner announcement. |
| `bonusReward` | `{points}` map bonus value. |
| `bonusProgress` | `{player}`, `{current}`, `{total}`, `{points}` private map handoff. |
| `whereIs` | `{country}` map prompt question. |
| `detailLine` | `{label}`, `{value}` a labelled detail line with the separator. |
| `flagResult` | `{player}`, `{points}` result heading for the flag winner. |
| `listenFact` | `{title}` replay button; the selected fact is spoken and highlighted. |
| `totalScore` | `{player}`, `{points}` result row total. |
| `mapLine` | `{verdict}`, `{points}` map result without a displayed guess. |
| `mapLineWithGuess` | `{verdict}`, `{guess}`, `{points}` map result naming the selected country. |
| `standingsFirst` | `{player}`, `{points}` first-place row (the UI adds the trophy). |
| `standingsRow` | `{rank}`, `{player}`, `{points}` other ranking rows. |
| `avatarAria` | `{number}` accessible avatar label. |
| `profileStats` | `{wins}`, `{rounds}`, `{maps}` profile statistics. |
| `profilesSelected` | `{selected}` number of selected profiles out of four. |
| `continueOne`, `continueMany` | `{count}` continue button singular/plural profiles. |
| `profileScore` | `{name}`, `{points}` profile list score. |
| `countryCountOne`, `countryCountMany` | `{count}` encyclopedia result count singular/plural. |
| `position` | `{current}`, `{total}` detail position in the encyclopedia. |
| `fiveFacts` | `{country}` heading of the five-fact card. |
| `questionPosition` | `{index}`, `{total}` quiz question number. |
| `scoreOutOf` | `{score}`, `{total}` final practice score. |

Other `ui.*` labels are literal interface text: home/play/help, profiles, quiz
buttons, `trueWord`/`falseWord`, map controls and aria labels, zoom buttons,
replay labels, navigation, shortcuts, result verdicts and source names. Keep
`sourceUnesco`, `sourceWorldBank` and `sourceCountries` as established source
labels for your locale.

### `interface.quiz` templates and placeholders

| Key | Placeholders | Use |
| --- | --- | --- |
| `wrongTrue`, `wrongFalse` | `{explanation}` | Answer was wrong; explanation states the true fact. The word “verdadero/falso” must agree with the true/false button wording. |
| `correct` | `{explanation}` | Correct-answer feedback plus the true explanation. |
| `flagQuestion` | none | Quiz heading when asking whose flag is shown. |
| `capitalClaim`, `seatClaim` | `{capital}` | Complete statement using capital or seat-of-government label. |
| `heritageClaim` | `{site}`, `{year}` | UNESCO inscription statement. `{year}` may be a deliberately false year. |
| `areaMore`, `areaLess` | `{value}` | Area comparison claim; `{value}` already includes the unit. |
| `areaExact` | `{value}` | True approximate area explanation; `{value}` already includes the unit. |
| `populationMore`, `populationLess`, `populationExact` | `{year}`, `{value}` | 2023 population claims/explanations; `{value}` already includes the people unit. |
| `regionClaim` | `{region}` | Region statement using a localized region label. |
| `domainClaim` | `{domain}` | Country-code top-level domain statement. |
| `flagClaim`, `flagAnswer` | `{country}` | Flag statement / true explanation using a localized country name. |

## `countries.json`

An object keyed by all 195 lowercase source country codes. Each value is an
object with exactly these fields:

| Field | Meaning |
| --- | --- |
| `name` | One short canonical display/spoken name. Do not include alternate names in parentheses (Spanish uses `Myanmar`, with `Birmania` as an alias). The initial-sound clue, letter-count clue and quiz use this name. |
| `capital` | Localized capital or seat-of-government name. Keep the seat distinction for `ps`, `nr` and `ch`. |
| `region` | Stable region ID from the shared list. Must match the Spanish reference; do not translate. |
| `languages` | Array of stable language IDs from `interface.languages`. Keep the exact IDs from the Spanish reference; translate only their names in `interface.languages`. Countries may list several IDs. |
| `aliases` | Array of additional localized search spellings (old names, short forms, well-known alternatives). Aliases help search only; they never count letters, provide initial sounds or appear as answers. Include at least the localized alternatives you use naturally. |

Do not copy feature digits or map coordinates into locale files; geometry and
flag feature digits stay in the root source data. Letter counting normalizes
Unicode NFC and counts `\p{L}` letters only; the capital initial is derived
with locale-aware uppercase casing of the first letter in `capital`.

## `facts.json`

An object keyed by all 195 lowercase source country codes. Each value has
exactly two fields:

| Field | Meaning |
| --- | --- |
| `site` | Localized established UNESCO World Heritage site name when the root source has a site; otherwise `null`. Preserve the source spelling conventions and flag disputed names in `NOTES.md`. The site ID, year and source links stay in root `facts.json`. |
| `money` | Localized currency name when the root source has a currency (and for `va`, whose missing population fallback uses the euro). Otherwise `null`. |

Raw population, area, reference year, borders, domains, heritage IDs, dates and
source links are shared data in root `facts.json`; do not copy or change them
here. Number rounding, separators, units and complete fact sentences are
rendered from the shared values and the templates below.

## `questions.json`

Top-level keys: `wheel`, `clues`, `answers`.

- `wheel`: map of the eight fixed sector IDs to short wheel labels. The runtime
  orders them by `SECTOR_IDS`, so object order cannot alter the clue mapping.
  Keep symbols such as `☰`/`▥` if your locale uses them, or translate the label.
- `clues`: map of every stable clue ID (`clue.*`) to its complete localized
  question. Include `clue.languageAny` for the “name one language” wording used
  when a country lists several languages. Do not add `Sí/No` inside the clue;
  yes/no answers come from `answers`.
- `answers.yes`, `answers.no`: localized yes/no answers for feature clues.
  The runtime stores feature answers as booleans, so tests and gameplay never
  depend on the wording of yes/no.

## `narration.json`

This is the stable narration manifest and script source. Top-level keys:
`voices`, `defaultVoice`, `clips`, `templates`, `factTemplates`.

- `voices`: non-empty array of `{id, label}`. Spanish keeps its existing three
  voice IDs (`mx0`, `es1`, `es0`) and labels; new locales must define their own
  voice ID(s) and must not reuse Spanish voice IDs. Start a new locale with one
  complete voice for that locale.
- `defaultVoice`: must be one of the voice IDs in `voices`.
- `clips`: complete scripts for the stable non-generated keys:
  `clue.*` (all clue IDs including `clue.languageAny`), `answer.yes`,
  `answer.no`, `answer.region.*` (six regions), the four `turn.one`–`turn.four`
  clips, host/winner/tie announcements (`host.solo`, `host.welcome`, `host.all`,
  `host.tie`, `host.winner.one`–`four`, `host.tied.one`–`four`) and
  `feedback.correct`/`feedback.wrong`.
- `templates`: scripts for generated answer keys:
  `country` (`{name}`), `capital` (`{capital}`), `language` (`{language}`),
  `letter` (`{letter}`), `countOne`/`countOther` (`{count}`). The runtime
  expands them for `answer.country.<code>`, `answer.capital.<code>`,
  `answer.language.<languageId>`, `answer.letter.<LETTER>` and
  `answer.letters.<COUNT>`. The fixed manifest alphabet and 1–45 count range
  are stable; the JavaScript runtime supplies the localized letter/number.
- `factTemplates`: scripts for the 975 generated fact clips
  `fact.<topic>.<code>`:
  - `site`: `{site}`, `{year}`; used when the root record has a UNESCO site.
  - `money`: `{currency}`; used for currency fallback facts (including `va`'s
    missing-population fallback).
  - `geoBorder`: `{country}`; used when the root record has a land neighbor.
  - `geoIsland`: no placeholder; used when the root record has no land neighbor.
  - `population`: `{year}`, `{value}`; used when population is present.
  - `area`: `{value}`; `{value}` is already rounded and unit-formatted.
  - `web`: `{domain}`.

Spaniards use the existing Spanish recordings through
`i18n/legacy-audio.mjs`. New locales use stable clip filenames of the form
`public/audio/<voiceId>-<stableKey>.mp3` (for example
`public/audio/en0-clue.capitalInitial.mp3`). Only the clips for the current cue
are fetched. When a clip is missing, the UI shows `audio.unavailable`; when
sound or voice is muted, playback is skipped and controls show the muted state.
Never substitute Spanish audio or strings in another locale. Recording new
voices waits for script review; changed or new scripts should be flagged in
`locales/<locale>/NOTES.md` for pronunciation review (names, dates, decimals,
letter names, abbreviations).

## Runtime and validation

`i18n/runtime.mjs` resolves the active locale before deriving clues, quiz
statements, maps and speech. `i18n/packs.js` discovers packs with Vite
`import.meta.glob`; any subset including Spanish works. `i18n/validate.mjs`
compares a pack against Spanish and reports missing/extra keys and placeholder
mismatches. Run `node --test localization.test.mjs` from the repository root
after editing any pack. Only root source `countries.json` and `facts.json` hold
shared raw data; do not edit generated `site/` assets.
