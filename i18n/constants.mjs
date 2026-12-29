// Shared, locale-independent identifiers. Never translate or reorder these IDs:
// country codes, regions, sectors, clue IDs and feature digit positions are data.

export const DEFAULT_LOCALE = 'es'
export const LOCALE_STORAGE_KEY = 'banderas.locale'
export const PROFILES_STORAGE_KEY = 'banderas.profiles.v1'
export const LEGACY_PREFERENCE_KEYS = ['quick', 'sound', 'voice', 'speaker', 'music']
export const REFERENCE_YEAR = 2023

export const REGION_IDS = [
  'africa', 'asia', 'europe', 'northAmerica', 'southAmerica', 'oceania'
]

export const SECTOR_IDS = [
  'color', 'horizontalStripes', 'stars', 'region',
  'verticalStripes', 'capital', 'language', 'letters'
]

export const FEATURE_CLUES = [
  {id: 'clue.feature.red', digit: 0, sector: 0},
  {id: 'clue.feature.blue', digit: 1, sector: 0},
  {id: 'clue.feature.green', digit: 2, sector: 0},
  {id: 'clue.feature.yellow', digit: 3, sector: 0},
  {id: 'clue.feature.stars', digit: 4, sector: 2},
  {id: 'clue.feature.horizontalStripes', digit: 5, sector: 1},
  {id: 'clue.feature.white', digit: 6, sector: 0},
  {id: 'clue.feature.verticalStripes', digit: 7, sector: 4},
  {id: 'clue.feature.black', digit: 8, sector: 0}
]

export const FEATURE_CLUE_BY_ID = new Map(FEATURE_CLUES.map(item => [item.id, item]))

export const CLUE_DEFS = [
  ...FEATURE_CLUES.map(item => ({id: item.id, sector: item.sector, feature: item})),
  {id: 'clue.region', sector: 3},
  {id: 'clue.capitalInitial', sector: 5},
  {id: 'clue.language', sector: 6},
  {id: 'clue.nameLetters', sector: 7}
]

export const CLUE_IDS = CLUE_DEFS.map(item => item.id)
export const CLUE_DEF_BY_ID = new Map(CLUE_DEFS.map(item => [item.id, item]))
export const EXTRA_CLUE_IDS = ['clue.languageAny']
export const ALL_CLUE_IDS = [...CLUE_IDS, ...EXTRA_CLUE_IDS]

// Government seats keep their own label. The set is shared by every locale.
export const SEAT_CODES = new Set(['ps', 'nr', 'ch'])

// Fixed manifest alphabet for answer.letter.<L>. Keeping a superset in every
// pack means locale-specific capital initials never change the manifest shape.
export const LETTER_KEYS = Array.from(new Set(
  'ABCDEFGHIJKLMNOPQRSTUVWXYZÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝ'
))
export const LETTER_KEY_SET = new Set(LETTER_KEYS)

// Fixed answer.letters.<N> range covering every localized country name.
export const COUNT_KEYS = Array.from({length: 45}, (_, index) => index + 1)
export const COUNT_KEY_SET = new Set(COUNT_KEYS)

export const PLAYER_NUMBER_WORDS = ['one', 'two', 'three', 'four']

export const STATIC_ANSWER_KEYS = [
  'answer.yes',
  'answer.no',
  ...REGION_IDS.map(id => 'answer.region.' + id)
]

export const HOST_KEYS = [
  'host.solo',
  'host.welcome',
  'host.all',
  'host.tie',
  'feedback.correct',
  'feedback.wrong',
  ...PLAYER_NUMBER_WORDS.flatMap(word => [
    'turn.' + word,
    'host.winner.' + word,
    'host.tied.' + word
  ])
]

export const FACT_TOPICS = ['site', 'geo', 'pop', 'area', 'web']

export const NARRATION_TEMPLATE_KEYS = [
  'country', 'capital', 'language', 'letter', 'countOne', 'countOther'
]

export const FACT_TEMPLATE_KEYS = [
  'site', 'money', 'geoBorder', 'geoIsland', 'population', 'area', 'web'
]

export function expectedNarrationClipKeys() {
  return [...ALL_CLUE_IDS, ...STATIC_ANSWER_KEYS, ...HOST_KEYS]
}

export function expectedNarrationKeys(languageIds, countryCodes) {
  return [
    ...ALL_CLUE_IDS,
    ...STATIC_ANSWER_KEYS,
    ...languageIds.map(id => 'answer.language.' + id),
    ...LETTER_KEYS.map(letter => 'answer.letter.' + letter),
    ...COUNT_KEYS.map(count => 'answer.letters.' + count),
    ...countryCodes.flatMap(code => [
      'answer.country.' + code,
      'answer.capital.' + code
    ]),
    ...countryCodes.flatMap(code =>
      FACT_TOPICS.map(topic => `fact.${topic}.${code}`)
    ),
    ...HOST_KEYS
  ]
}
