# Spanish reference notes

- `mm`: canonical display name is `Myanmar` (7 letters); `Birmania` is stored in
  `aliases` for search. Confirm the preferred primary Spanish name before
  recording narration or publishing.
- Root source `facts.json` has no population for `va`; the Spanish `money` field
  is set to `euro` so the existing fallback fact (“Se usa el euro.”) and its
  narration can be rendered from locale data instead of hardcoded prose.
- Source anomalies were preserved rather than invented: for example `be` and
  `ch` list `Alemán`/`Francés` in root `countries.json`, and source spelling in
  a few UNESCO site names (`st`, `er`) is unchanged. Please audit those with a
  fluent reviewer against the credited sources before final publication.
- Existing Spanish recordings are untouched. New stable keys for clips that had
  no old Spanish recording (for example some letters/counts or `clue.languageAny`)
  intentionally report narration unavailable until reviewed recordings exist.
- Spanish voice IDs `mx0`, `es1` and `es0` and their labels are preserved from
  the original audio controls.
