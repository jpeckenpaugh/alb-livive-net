# English (en-US) notes

## Status

- Complete five-file pack (`interface.json`, `countries.json`, `questions.json`,
  `facts.json`, `narration.json`) for US English, title **Guess the Flag**.
- All stable keys, placeholders, country codes, region IDs, language IDs and
  seat-of-government distinctions are preserved from the Spanish reference.
- No audio has been generated. Existing Spanish recordings are untouched and
  are never used as a fallback for `en-US`.
- New narration uses one voice ID, `en0` (`US English`), which does not reuse a
  Spanish voice ID. Every clip still needs recording and pronunciation review
  before release.

## Narration and pronunciation decisions

- Letter answers use English letter names (`A` = “ay”, `Z` = “zee”).
  The shared manifest still contains the full stable alphabet, including
  accented letters that English capital names do not currently use; those
  template clips should be read as the English letter name or reviewed before
  recording.
- Counts and numbers are rendered by `Intl.NumberFormat('en-US')`; read grouped
  figures as US English numbers (for example `110,000` = “one hundred ten
  thousand”).
- `km²` is kept as the displayed area unit for compact cards and quiz lines.
  Voice talent should read it as “square kilometers”.
- Years (`{year}`) are read as calendar years (“nineteen ninety-four”, not
  “one thousand nine hundred ninety-four”).
- Currency facts use “It uses the {currency}.” Currency names are written so
  the definite article works naturally (“the euro”, “the US dollar”, “the
  Burundian franc”).
- Country-name facts use the short canonical gameplay name from
  `countries.json`; capital facts use the local spelling in `countries.json`.

## Name and alias choices for review

- `mm`: canonical name `Myanmar` (7 letters); `Burma` is an alias. This keeps
  the gameplay spelling short and avoids counting alternate names.
- `ci`: `Ivory Coast`, with `Côte d'Ivoire` as an alias. Confirm preferred US
  English display name before recording.
- `cv`: `Cabo Verde`, with `Cape Verde` as an alias. `tr`: `Turkey`, with
  `Türkiye` as an alias. Both need editorial confirmation.
- `cd`: `Democratic Republic of the Congo` (aliases `DR Congo`, `DRC`,
  `Congo-Kinshasa`); `cg`: `Congo` (aliases `Republic of the Congo`,
  `Congo-Brazzaville`). Keeps the two countries distinct for search and quiz.
- `gq`: capital kept as `Ciudad de la Paz` (source/Spanish official name);
  confirm whether US English should use “City of Peace” or `Oyala`.
- `kw`: capital rendered as `Kuwait City`; `us`: `Washington, D.C.`; `ki`:
  `South Tarawa`. These localize the short Spanish forms for US readers.
- `sz`: capital `Lobamba` retained from the source rather than choosing between
  Lobamba and Mbabane.
- Source anomalies from the Spanish/root data are preserved, not corrected:
  `be` lists language ID `german` and `ch` lists `french`; `sz` capital remains
  `Lobamba`.
- Aliases are search-only and include the natural alternatives listed above.

## UNESCO site names and currencies to audit

- English site names generally follow established UNESCO World Heritage English
  listings; a fluent reviewer should compare these against the current UNESCO
  source, especially newer or recently renamed entries:
  `gm` (current UNESCO name `Kunta Kinteh Island and Related Sites`, formerly
  James Island), `ie` (`Sceilg Mhichíl`, commonly Skellig Michael), `gw`
  (`Coastal and Marine Ecosystems of the Bijagós Archipelago – Omatí Minhô`),
  `sl` (`Gola-Tiwai Complex`), `ss` (`Boma-Badingilo Migratory Landscape`),
  `st` (`The Roças of São Tomé and Príncipe: Colonial Agricultural System and
  Forced Migration`), `sa` (`‘Uruq Bani Ma’arid`), and `ae` (`Wadi Wurayah`).
- A few Spanish entries are shorter than the full official English site name;
  the English pack uses the fuller official name where established: `mh`
  (`Bikini Atoll Nuclear Test Site`), `tj` (`Proto-urban Site of Sarazm`), `ug`
  (`Bwindi Impenetrable National Park`), `ci` (`Historic Town of Grand-Bassam`),
  and `au` (`Great Barrier Reef`). Confirm whether the shorter source form or
  full UNESCO English form is preferred.
- Spanish `py` contains `Tavarengue`; English uses the established spelling
  `Jesús de Tavarangue`. Confirm against the credited source.
- Currency strings to audit for style and pronunciation include `Swazi
  lilangeni` (`sz`), `Tongan paʻanga` (`to`), `Samoan tālā` (`ws`),
  `Bhutanese ngultrum` (`bt`), and `Central African CFA franc` (`gq`).
- `va` keeps the source fallback logic: `money` is `euro` so the missing
  population fact can render as a currency fact. Null/non-null patterns match
  the Spanish reference for every country.

## Open issues

- No English audio files exist yet; the UI will report narration unavailable
  until reviewed recordings are produced for voice `en0` using stable clip
  keys.
- Rerun `node --test localization.test.mjs` after any change to this pack to
  catch key, placeholder, letter-count, quiz-threshold or narration coverage
  regressions.
