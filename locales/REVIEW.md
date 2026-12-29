# Localization review

This report covers integration of the four completed locale packs (`es`, `en-US`,
`fr-FR`, `pt-BR`) on top of the Spanish reference pack. The review agent edited
shared code and tests only; language-specific pack corrections are listed below
for human review instead of being changed in `locales/<locale>/`.

## Verification status

The initial migration check failed on the Spanish display name for `ml`.
The pack now preserves `Mali` from the source and accepts `Malí` as a search alias.
Neither the source data nor the test expectations changed.

Local verification passed for the 17 localization tests, two scoring tests,
standalone build and Pages build. A mobile-width Chromium smoke test selected
each language, loaded eight flags and revealed a localized roulette clue.
The editorial and recording checks below remain open.

## Language coverage

| Locale | Pack | Countries / capitals | Fact records | Clues | Voices | Audio in repo |
| --- | --- | --- | --- | --- | --- | --- |
| `es` | 5 files, reference | 195 / 195 | 195 countries × 5 topics = 975 scripts | 13 + `clue.languageAny` | `mx0` (default), `es1`, `es0` | Existing Spanish recordings retained |
| `en-US` | 5 files | 195 / 195 | 975 scripts | 13 + `clue.languageAny` | `en0` | None yet |
| `fr-FR` | 5 files | 195 / 195 | 975 scripts | 13 + `clue.languageAny` | `fr0` | None yet |
| `pt-BR` | 5 files | 195 / 195 | 975 scripts | 13 + `clue.languageAny` | `pt0` | None yet |

All four packs contain the five required JSON files with matching stable keys,
placeholders, country codes, region IDs, language IDs, seat-of-government
(`ps`, `nr`, `ch`) handling and source null patterns. Each non-Spanish voice ID
is distinct from the Spanish voice IDs. No new locale reuses a Spanish legacy
audio filename; non-Spanish locales resolve only stable keys
(`<voiceId>-<stableKey>.mp3`) and show `audio.unavailable` when a recording is
missing.

### Shared changes made during review

- `main.js`: standalone/dev flag URLs now use Vite `import.meta.glob` with
  `query: '?url'` instead of relying on dynamic `new URL(...)` behavior; the
  Pages build keeps `/assets/banderas/<code>.svg`. This needs the coordinator's
  standalone and Pages builds to confirm both output paths.
- `i18n/legacy-audio.mjs`: `clue.languageAny` no longer maps to the old
  `clue.language` recording (whose Spanish wording is different). Unmatched
  Spanish stable keys now return the stable key itself instead of an empty list,
  so a missing clip is reported instead of silently skipped.
- `i18n/runtime.mjs`: search normalization now folds typographic apostrophes,
  dash variants and repeated whitespace while keeping displayed spelling.
- `i18n/validate.mjs`: explicit object checks for `narration.clips`,
  `templates` and `factTemplates`.
- `localization.test.mjs`: added independent tests for pack metadata,
  hand-checked names/letter counts/figures, quiz claims against displayed
  names/capitals/regions/domains/sites, blocking invalid packs, punctuation
  search and Spanish legacy clip mapping/file presence.

## Questionable translations to review

These are flags for a fluent reviewer, not verified errors. Each item names the
country code and pack file/key where useful.

### Spanish (`es`)

- `countries.json` `mm`: canonical name is `Myanmar` (7 letters) with `Birmania`
  as a search alias instead of the root label `Myanmar (Birmania)`. Confirm the
  preferred primary Spanish name before recording. Existing Spanish audio for
  `answer.country.mm` and any `fact.geo.*` that names `mm` as a neighbor may
  still say the old longer name.
- `countries.json`: source anomalies retained — `be` lists only `german` and
  `ch` only `french`; `sz` keeps `Lobamba`; `gq` keeps `Ciudad de la Paz`.
- `facts.json`: `gm` still uses the older `Isla James y sitios anejos`; `kg`
  spells `Sulaimain-Too` (compare `Sulaiman-Too` in the other packs); `sa` says
  `‘Uruq Bani Maraud`; `py` says `Jesús de Tavarengue` (other packs use
  `Tavarangue`); `bf` omits the accent in `Loropeni`; `cf` has `St.Floris` with
  no space; `er` has `Asmara:una` with no space; `bt` uses `gultrum` rather
  than `ngultrum`; `au` uses the shortened `La Gran Barrera`.
- `facts.json` currencies: `mv` `rufiya maldiva`, `sz` `lilangeni esuatiní` and
  `to` `paanga tongano` need spelling/gender review, especially with the
  narration template `Se usa el {currency}.`.
- `interface.json` `quiz.wrongTrue` / `quiz.wrongFalse`: `La respuesta es
  verdadero/falso` mirrors the button words but does not agree with the feminine
  noun `respuesta`; decide whether to keep or rephrase. `ui.tournament` uses
  `duelos de dos` (maybe `duelos entre dos`).
- `narration.json`: `clue.languageAny` has no legacy recording and now reports
  narration unavailable rather than borrowing `clue.language`. Confirm which
  letter/count clips in `LETTER_KEYS`/`COUNT_KEYS` have real Spanish files and
  that accented initials mapping to base-letter files are acceptable.

### English (`en-US`)

- `countries.json`: `ci` uses `Ivory Coast` (alias `Côte d'Ivoire`), `cv` uses
  `Cabo Verde` (alias `Cape Verde`), and `tr` uses `Turkey` (alias `Türkiye`);
  confirm preferred US English display names. `gq` capital remains
  `Ciudad de la Paz`; `sz` capital remains `Lobamba`; `be`/`ch` retain the
  source language IDs (`german`/`french`).
- `facts.json`: verify current UNESCO English wording for `gm` (Kunta Kinteh),
  `ie` (`Sceilg Mhichíl` vs common `Skellig Michael`), `gw`, `sl`, `ss`, `st`,
  `sa`, `ae`, `ar` (Iguazu/Iguazú), `ne` (`Air` vs `Aïr`), `pw`, and the longer
  official forms used for `mh`, `tj`, `ug`, `ci`, `au`; confirm `py`
  (`Jesús de Tavarangue`). The notes also flag `ie` and `sa`.
- `facts.json` currencies: `sz` `Swazi lilangeni`, `to` `Tongan paʻanga`,
  `ws` `Samoan tālā`, `bt` `Bhutanese ngultrum` and `gq` `Central African CFA
  franc` need style/pronunciation review. `money` template `It uses the
  {currency}.` depends on those article choices.
- `narration.json`: no audio exists; review English letter names for the
  accented manifest alphabet, reading of `km²`, years and grouped numbers before
  recording (`en0`).

### French (`fr-FR`)

- `countries.json`: confirm `mm` (`Myanmar`, alias `Birmanie`), `ci`
  (`Côte d’Ivoire`), `cv` (`Cap-Vert`), `cz` (`Tchéquie`), `tl`
  (`Timor oriental`), `va` (`Vatican`), `vn` (`Viêt Nam`), `st`
  (`Sao Tomé-et-Principe` accents) and `gq` capital (`Ciudad de la Paz`).
  `sz` keeps `Lobamba`; `be`/`ch` keep the source language IDs.
- Templates use bare country names stored without articles and insert
  `le pays {country}` in prompts (`whereIs`, `wrongCountry`, `flagClaim`,
  `flagAnswer`, `fiveFacts`, `geoBorder`). Review whether `le pays ...` reads
  naturally everywhere and whether `Sa capitale est {capital}.` has a clear
  antecedent when the displayed header is a bare country name.
- `facts.json`: verify UNESCO French names called out in `NOTES.md`: `ar`
  (`Iguaçu`), `ie` (`Sceilg Mhichíl`), `gm` (Île Kunta Kinteh), `gw`, `sl`,
  `ss`, `st`, `sa`, `ae`, `pw` (`Lagon sud des îles Chelbacheb`), `za`
  (`Robben Island`), `vn` (`Mỹ Sơn`), `it`, `py` (`Tavarangue`), `mr`, `no`,
  `sd`, `mh`, plus `ci` shortened to `Grand-Bassam`. Check currency articles in
  `facts.json` because French is the only pack storing the article with the
  currency, and review `bn`, `bt`, `mv`, `sz`, `to`, `ws`.
- `interface.json`: `quiz.wrongTrue/False` uses `vrai`/`faux`; check agreement
  and tone. `ui.countryCountOne` and `ui.countryCountMany` are both
  `{count} pays` (noun invariable, okay). `ui.mapWrong` is `Incorrect`.
- `narration.json`: no audio exists; review French letter names, years,
  `km²` and pronunciation of borrowed place names before recording (`fr0`).

### Brazilian Portuguese (`pt-BR`)

- `countries.json`: confirm display forms for `mm` (`Mianmar`, alias `Birmânia`),
  `ci` (`Costa do Marfim`), `cv`, `tr`, `by` (`Belarus`), `cz` (`Tchéquia`),
  `pw`, `sc`, `sz` (`Essuatíni`), `md` (`Moldávia`), `kg`, `ke` (`Quênia`),
  `gq` capital (`Cidade da Paz`), `kw` (`Cidade do Kuwait`), `us` (`Washington`),
  `ki` (`Tarawa do Sul`), `ad` (`Andorra-a-Velha`), `bt` (`Thimbu`), `ge`
  (`Tbilisi`) and `ua` (`Kiev`). `sz` keeps `Lobamba`; `be`/`ch` keep the source
  language IDs.
- `interface.json`: `quiz.wrongTrue` / `quiz.wrongFalse` use
  `A resposta é verdadeiro/falso` (button words) against the feminine noun
  `resposta`; the pack notes already ask for a more natural phrasing.
  `narration.factTemplates.money` is `A moeda é o {currency}.`; check agreement
  for entries such as `mv` `rufiyaa das Maldivas`, `to` `paʻanga tonganês`,
  `ws` `tala samoano`, `bt` `ngultrum butanês`, `sz` `lilangeni suazi` and `gq`
  `franco CFA da África Central`.
- `facts.json`: verify UNESCO Portuguese names flagged in `NOTES.md`: `gm`,
  `tg` (`Koutammakou`), `py`, `st`, `ci`, `mh`, `sa`, `ne`, `na`, `vn`, `ie`;
  also check shortened `tj` (`Sarazm`), `de` (`Weimar Clássica`), `pw`
  (`Lagoa Sul das Ilhas Rochosas`, which can sound like “Rocky Mountains”),
  `zw` (`Montanhas Matobo`) and currency forms `mv`, `to`, `ws`, `bt`, `sz`,
  `gq`.
- `narration.json`: no audio exists; review Brazilian Portuguese letter names,
  calendar-year readings, spelling of domains and currency pronunciation before
  recording (`pt0`).

## Remaining audio work

1. No audio files exist for `en0`, `fr0` or `pt0`. The UI should show the
   localized `audio.unavailable` message (not Spanish audio) until reviewed
   recordings are produced.
2. Review every script in each new `narration.json` (clues, answers, country
   names, capitals, 975 facts per locale, turn changes, host/tie/winner
   announcements and templates) before speech generation. Approve one complete
   voice per locale, then add stable filenames such as
   `public/audio/en0-clue.capitalInitial.mp3`; do not reuse Spanish voice IDs.
3. Audition letter names for the fixed `LETTER_KEYS` alphabet (including
   accented letters), counts 1–45, years, decimals/grouped numbers, `km²`,
   domain names and foreign place names. Pronunciation notes are in each
   `locales/<locale>/NOTES.md`.
4. Preserve the existing Spanish recordings and shared fanfares
   (`public/show/`). Spanish `clue.languageAny` intentionally has no old
   recording and now reports unavailable instead of playing the old
   `clue.language` wording. Confirm old Spanish clips for `mm` and for neighbors
   in `fact.geo.*` do not contain the old `Myanmar (Birmania)` wording, and
   check that every accented initial/count used by Spanish display names has an
   appropriate file. Do not generate or overwrite audio during this review.
5. Keep `public/creditos.txt` attribution/source links intact. It remains
   Spanish-only; localizing the credits body is a separate editorial task.

## Risks and follow-ups

- Language-specific grammar/name/currency concerns above remain in the packs by
  design; a human reviewer should decide corrections before re-recording audio.
- New-locale missing audio currently surfaces as a 404 when a cue is requested
  (with `audio.unavailable` in the controls); no Spanish fallback is possible
  from `clipFileKeys`, but browser checks should confirm the message appears in
  each locale and that no Spanish voice is selected.
- Spanish legacy audio content can diverge from changed Spanish display text
  (`mm` and `clue.languageAny` are the known cases). Check recorded speech, not
  only filename mapping.
- Search normalization folds accents and typographic punctuation for matching
  only; display spelling stays as stored. Verify locale-aware sorting
  (`Intl.Collator`) and empty-result messages in the browser.
- Standalone flag loading changed to Vite `import.meta.glob`; ensure both
  `npm run build` (emitted flag URLs under `dist/`) and `npm run build:pages`
  (`/assets/banderas/` root URLs plus `/public/...` audio/avatar/credits paths)
  resolve in a real browser.
- `index.html` keeps Spanish title/lang as the pre-script fallback; JavaScript
  updates them on boot and when the home selector changes. Check the first
  paint and document title in each locale.
- Long localized labels (French/Portuguese titles, country names, seat/capital
  labels, audio controls, sources details) need visual checks on small phones
  and landscape layouts.

## Concrete browser checks (after coordinator builds)

Run these in dev/preview, standalone preview and the repository-root Pages
server (`python3 -m http.server 4189 --bind 127.0.0.1` after `build:pages`):

1. **Home and locale selection:** confirm the four options appear; selecting
   each updates heading, document title, `<html lang>`, labels, difficulty,
   profiles and audio controls; reload keeps the chosen locale. In a fresh
   profile with browser language `fr-CA` or `pt`, confirm the suggested locale;
   with existing `quick`/profile storage and no saved locale, confirm Spanish is
   kept. Confirm `banderas.profiles.v1` and existing mute/quick keys survive.
2. **Round flow (each locale, including Germany, Egypt, Myanmar, Cuba and a
   microstate):** spin several sectors, check clue text and audio state (Spanish
   plays legacy clips; new locales show unavailable, never Spanish), test a
   wrong flag (turn changes, out state), a correct flag, map zoom/drag/dot or
   country selection, confirm and pass, result totals, all five localized facts,
   replay same fact, next round and standings. Run solo, two-player, and 3/4
   player tournament including a tie.
3. **Number/letter clues:** verify Germany letter counts (8/7/9/8 for
   es/en/fr/pt), Egypt capital initial (E/C/L/C), Myanmar count 7, Cuba
   population/area formatting and quiz thresholds show the same side as the
   explanation; check accented names and apostrophes render/pronounce sensibly.
4. **Encyclopedia and quiz:** search with and without accents (`paises bajos`,
   `cote d'ivoire`), aliases (`Birmania`/`Burma`/`Birmanie`/`Birmânia`), region
   filters, sorted lists, detail seat-of-government labels for `ps`/`nr`/`ch`,
   fact cards and source links, Replay; take a true/false quiz long enough to
   hit every type, including heritage/flag/capital/domain/region, and confirm
   true/false feedback and explanations match displayed names/capitals.
5. **Profiles and audio controls:** create/edit/select/delete profiles in one
   locale, switch locale, verify names/stats/avatars unchanged; test sound,
   voice, music and voice selector, Test button, unavailable message and replay
   disabled states; test reduced motion and screen reader labels.
6. **Layout:** check phone portrait/landscape, tablet and desktop, long French
   and Portuguese strings in wheel labels, grid, map tools, dialogs, scoreboard
   and quiz buttons; verify no console errors and only expected missing-audio
   responses for new locales.
