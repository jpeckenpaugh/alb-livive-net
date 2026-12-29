# French (fr-FR) notes

## Status

- Complete five-file pack (`interface.json`, `countries.json`, `questions.json`,
  `facts.json`, `narration.json`) for French (France), title **Devine le
  drapeau**.
- All stable keys, placeholders, country codes, region IDs, language IDs and
  seat-of-government distinctions are preserved from the Spanish reference.
- No audio has been generated. Existing Spanish recordings are untouched and
  are never used as a fallback for `fr-FR`.
- New narration uses one voice ID, `fr0` (`Français`), which does not reuse a
  Spanish voice ID. Every clip still needs recording and pronunciation review
  before release.
- The coordinator owns validation and commits. Rerun
  `node --test localization.test.mjs` after any later edit to this pack.

## Gambles and wording choices for review

- Country names are stored without leading articles, matching the letter-count
  rule and the schema example (`Allemagne` = 9 letters). French templates that
  insert a bare country name use `le pays {country}` (for example `Où se trouve
  le pays {country} ?` and `Ce drapeau représente le pays {country}.`) so no
  gender or elision guess is baked into every template. Please review whether
  editors prefer another construction.
- `units.people` uses `personne` / `personnes` instead of `habitant` /
  `habitants`. This keeps the shared million templates correct for both people
  (`11 millions de personnes`) and area (`17 millions de km²`) without
  producing `d’km²` or `de habitants`.
- Language names are lowercase, as is normal in French sentences. Display
  labels such as `Langue` remain capitalized.
- Currency names in `facts.json` include their definite article (`l’euro`,
  `le franc burundais`, etc.) so the complete fact sentence `On utilise
  {currency}.` reads naturally. Please confirm this representation is
  acceptable for data consumers.
- `mm`: canonical gameplay name is `Myanmar`; `Birmanie` is an alias. Confirm
  the preferred short French display name before narration.
- `ci`: `Côte d’Ivoire`; `cv`: `Cap-Vert` with alias `Cabo Verde`; `cz`:
  `Tchéquie` with alias `République tchèque`; `tl`: `Timor oriental` with alias
  `Timor-Leste`; `va`: `Vatican` with aliases `Cité du Vatican` and
  `Saint-Siège`; `vn`: `Viêt Nam` with alias `Vietnam`. Confirm editorial
  preferences for these French forms.
- `cd`: `République démocratique du Congo` (aliases `RDC`,
  `Congo-Kinshasa`); `cg`: `Congo` (aliases `République du Congo`,
  `Congo-Brazzaville`). Keeps the two countries distinct for search and quiz.
- `gq`: capital kept as `Ciudad de la Paz` from the source record; confirm
  whether French should use a translated name or `Oyala`.
- `sz`: capital `Lobamba` retained from the source rather than choosing between
  Lobamba and Mbabane.
- Source anomalies from the Spanish/root data are preserved, not corrected:
  `be` lists language ID `german`, `ch` lists `french`; `sz` capital remains
  `Lobamba`.
- Aliases are search-only and include natural French alternatives (`Émirats`,
  `EAU`, `Bosnie-et-Herzégovine`, `Bélarus`, `Grande-Bretagne`, `Hollande`,
  `Macédoine`, `État de Palestine`, `Swaziland`, `USA`, etc.).

## Narration and pronunciation decisions

- Letter answers use French letter names (`A` = “a”, `B` = “bé”, `C` = “cé”,
  `G` = “gé”, `J` = “ji”, `W` = “double vé”, etc.). The shared manifest still
  contains the full stable alphabet, including accented letters that current
  French capitals do not use; those template clips should be read with the
  French letter name and any relevant accent wording, or reviewed before
  recording.
- Counts and numbers are rendered by `Intl.NumberFormat('fr-FR')`; grouped
  figures use French spacing (for example `110 000` = “cent dix mille”).
- `km²` is kept as the displayed area unit for compact cards and quiz lines.
  Voice talent should read it as “kilomètres carrés”.
- Years (`{year}`) are read as calendar years (“nineteen ninety-four” style in
  French: “mille neuf cent quatre-vingt-quatorze”, not a digit-by-digit
  reading).
- Pronunciation of borrowed/foreign names should be checked against French
  usage: `Myanmar` / `Naypyidaw`, `Eswatini`, `São Tomé-et-Príncipe`,
  `Bwindi`, `Škocjan`, `Mỹ Sơn`, `Chișinău`, `Nuku’alofa`, `N’Djaména`,
  `Reykjavik`, `Sri Jayawardenepura Kotte`, `Oulan-Bator`, `Tachkent`,
  `Achgabat`, `Douchanbé`, `Mogadiscio`, `Katmandou`, `Thimphou`.
- Currency names to audition include `ngultrum bhoutanais`, `rufiyaa
  maldivien`, `lilangeni eswatinien`, `pa’anga tongien`, `tala samoan`,
  `dinar koweïtien`, `franc CFA d’Afrique centrale` and `dollar des Caraïbes
  orientales`.

## UNESCO site names and currencies to audit

- French site names generally follow established UNESCO French listings; a
  fluent reviewer should compare against the current UNESCO source, especially
  newer or recently renamed entries:
  `ar` (`Parc national de l’Iguaçu` — Spanish/English use Iguazú/Iguazu),
  `ie` (`Sceilg Mhichíl` — commonly “île de Skellig Michael”),
  `gm` (current UNESCO name `Île Kunta Kinteh et sites associés`, updated from
  the Spanish source `Isla James`), `gw` (`Écosystèmes côtiers et marins de
  l’archipel des Bijagós – Omatí Minhô`), `sl` (`Complexe de Gola-Tiwai`),
  `ss` (`Paysage migratoire de Boma-Badingilo`), `st` (`Les Roças de
  São Tomé-et-Príncipe : système agricole colonial et migration forcée`),
  `sa` (`‘Uruq Bani Ma‘arid`), `ae` (`Wadi Wurayah`), `pw` (`Lagon sud des îles
  Chelbacheb` — Spanish/English use “Rock Islands Southern Lagoon”), `za`
  (`Robben Island`, commonly “île Robben” in French), `vn` (`Sanctuaire de
  Mỹ Sơn`), `it` (long official name for the Historic Centre of Rome and
  extraterritorial Holy See properties), `py` (`Jesús de Tavarangue`,
  established spelling used instead of Spanish `Tavarengue`), `mr`
  (`Parc national du banc d’Arguin`), `no` (`« Stavkirke » d’Urnes`), `sd`
  (`région napatéenne`) and `mh` (`Site d’essais nucléaires de l’atoll de
  Bikini`, fuller official form than the short Spanish `Atolón de Bikini`).
- Currency strings to audit for style and pronunciation include `le dollar
  brunéien` (`bn`), `le ngultrum bhoutanais` (`bt`, Spanish source says
  `gultrum`), `le rufiyaa maldivien` (`mv`), `le lilangeni eswatinien` (`sz`),
  `le pa’anga tongien` (`to`) and `le tala samoan` (`ws`).
- `va` keeps the source fallback logic: `money` is `l’euro` so the missing
  population fact can render as a currency fact. Null/non-null patterns match
  the Spanish reference for every country.

## Open issues

- No French audio files exist yet; the UI will report narration unavailable
  until reviewed recordings are produced for voice `fr0` using stable clip
  keys.
- French country names are written without articles; templates use `le pays
  {country}`. A fluent reviewer should confirm that this reads naturally in all
  quiz, map and fact prompts.
- UNESCO French names, currency articles and the country/alias list above need
  editorial and pronunciation review before release.
