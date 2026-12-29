import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRegistry, PACK_PARTS} from './i18n/validate.mjs'
import {
  createRuntime,
  countLetters,
  firstLetter,
  normalizeSearchText
} from './i18n/runtime.mjs'
import {
  COUNT_KEYS,
  FACT_TOPICS,
  FEATURE_CLUES,
  LETTER_KEYS,
  LEGACY_PREFERENCE_KEYS,
  LOCALE_STORAGE_KEY,
  PROFILES_STORAGE_KEY,
  REGION_IDS,
  expectedNarrationKeys
} from './i18n/constants.mjs'
import {applyDocumentLocale, chooseLocale} from './i18n/locale.mjs'
import {rounded} from './figures.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const readJson = relative => JSON.parse(fs.readFileSync(path.join(here, relative), 'utf8'))
const source = {
  countries: readJson('countries.json'),
  facts: readJson('facts.json')
}
const localeRoot = path.join(here, 'locales')
const localeDirs = fs.readdirSync(localeRoot, {withFileTypes: true})
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
const rawPacks = {}
for (const localeId of localeDirs) {
  const pack = {}
  for (const part of PACK_PARTS) {
    const file = path.join(localeRoot, localeId, part + '.json')
    if (fs.existsSync(file)) pack[part] = readJson(`locales/${localeId}/${part}.json`)
  }
  if (Object.keys(pack).length) rawPacks[localeId] = pack
}
const registry = createRegistry(rawPacks, source)
const runtimes = Object.fromEntries(
  registry.localeIds.map(id => [id, createRuntime(registry, id)]))
const codes = source.countries.map(row => row[0]).sort()

test('Spanish reference and every available locale pack validate', () => {
  for (const localeId of localeDirs) {
    const present = PACK_PARTS.filter(part =>
      fs.existsSync(path.join(localeRoot, localeId, part + '.json')))
    if (present.length) {
      assert.equal(present.length, 5, `${localeId} needs all five pack files`)
    }
  }
  assert.equal(registry.errors.length, 0, registry.errors.join('\n'))
  assert.ok(registry.localeIds.includes('es'))
  assert.equal(registry.localeIds[0], 'es')
})

test('all packs cover the same 195 country codes, keys and source structure', () => {
  assert.equal(codes.length, 195)
  assert.equal(new Set(codes).size, 195)
  const reference = registry.packs.es
  for (const localeId of registry.localeIds) {
    const pack = registry.packs[localeId]
    assert.deepEqual(Object.keys(pack.countries).sort(), codes, localeId)
    assert.deepEqual(Object.keys(pack.facts).sort(), codes, localeId)
    assert.deepEqual(Object.keys(pack.interface).sort(), Object.keys(reference.interface).sort(), localeId)
    assert.deepEqual(Object.keys(pack.questions).sort(), Object.keys(reference.questions).sort(), localeId)
    assert.deepEqual(Object.keys(pack.narration).sort(), Object.keys(reference.narration).sort(), localeId)
    for (const code of codes) {
      const country = pack.countries[code]
      assert.ok(country.name.trim(), `${localeId} ${code} name`)
      assert.ok(country.capital.trim(), `${localeId} ${code} capital`)
      assert.ok(REGION_IDS.includes(country.region), `${localeId} ${code} region`)
      assert.ok(country.languages.length > 0, `${localeId} ${code} languages`)
      assert.deepEqual(country.languages, reference.countries[code].languages,
        `${localeId} ${code} language IDs`)
      assert.equal(country.region, reference.countries[code].region,
        `${localeId} ${code} region ID`)
      assert.ok(Array.isArray(country.aliases) &&
        country.aliases.every(alias => typeof alias === 'string' && alias.trim()),
        `${localeId} ${code} aliases`)
      const rootFact = source.facts[code]
      const localFact = pack.facts[code]
      if (rootFact.site) {
        assert.equal(typeof localFact.site, 'string', `${localeId} ${code} site name`)
        assert.ok(localFact.site.trim())
      } else {
        assert.equal(localFact.site, null, `${localeId} ${code} null site`)
      }
      if (rootFact.money) {
        assert.equal(typeof localFact.money, 'string', `${localeId} ${code} currency`)
        assert.ok(localFact.money.trim())
      } else if (!rootFact.population) {
        assert.equal(typeof localFact.money, 'string', `${localeId} ${code} fallback currency`)
      } else {
        assert.equal(localFact.money, null, `${localeId} ${code} null currency`)
      }
    }
  }
})

test('Spanish pack migrates source names, capitals and facts without changing root data', () => {
  const es = registry.packs.es
  assert.equal(source.countries.length, 195)
  assert.equal(Object.keys(source.facts).length, 195)
  for (const row of source.countries) {
    const [code, , name, , capital] = row
    if (code === 'mm') {
      assert.equal(es.countries[code].name, 'Myanmar')
      assert.ok(es.countries[code].aliases.includes('Birmania'))
    } else {
      assert.equal(es.countries[code].name, name, `${code} name`)
      assert.equal(es.countries[code].capital, capital, `${code} capital`)
    }
  }
  for (const code of codes) {
    const root = source.facts[code]
    const local = es.facts[code]
    if (root.site) assert.equal(local.site, root.site[0], `${code} site`)
    if (root.money) assert.equal(local.money, root.money, `${code} money`)
  }
  assert.equal(es.facts.va.money, 'euro')
})

test('feature clues read fixed digit positions and answers are independent of yes/no wording', () => {
  for (const localeId of registry.localeIds) {
    const rt = runtimes[localeId]
    assert.equal(rt.questionIds.length, 13)
    assert.deepEqual(rt.questionIds.map(id => rt.clueSector(id)), [0, 0, 0, 0, 2, 1, 0, 4, 0, 3, 5, 6, 7])
    for (const feature of FEATURE_CLUES) {
      const yesCountry = rt.countryList.find(c => c.featureDigits.includes(String(feature.digit)))
      const noCountry = rt.countryList.find(c => !c.featureDigits.includes(String(feature.digit)))
      assert.ok(yesCountry && noCountry)
      assert.equal(rt.isClueUseful(feature.id, yesCountry.code, noCountry.code), true)
      assert.equal(rt.isClueUseful(feature.id, yesCountry.code, yesCountry.code), false)
    }
    for (const country of rt.countryList) {
      for (const feature of FEATURE_CLUES) {
        const clue = rt.resolveClue(feature.id, country.code)
        const expected = country.featureDigits.includes(String(feature.digit))
        assert.equal(clue.truth, expected, `${localeId} ${country.code} ${feature.id}`)
        assert.equal(clue.answerKey, expected ? 'answer.yes' : 'answer.no')
        assert.equal(clue.acceptedTokens[0], expected)
        assert.ok(rt.pack.narration.clips[clue.clipKeys[1]])
      }
    }
  }
})

test('every clue resolves localized questions and answers for all countries and packs', () => {
  for (const localeId of registry.localeIds) {
    const rt = runtimes[localeId]
    for (const country of rt.countryList) {
      for (const clueId of rt.questionIds) {
        const clue = rt.resolveClue(clueId, country.code)
        assert.ok(clue && clue.question && clue.answer, `${localeId} ${country.code} ${clueId}`)
        assert.ok(!/[{}]/.test(clue.text), `${localeId} ${country.code} ${clueId} unresolved placeholder`)
        assert.ok(clue.clipKeys.length > 0)
        for (const key of clue.clipKeys) {
          const script = rt.resolveNarration(key)
          assert.ok(script && script !== `⟦${key}⟧` && !/[{}]/.test(script),
            `${localeId} ${country.code} ${key} script`)
        }
        if (clueId === 'clue.nameLetters') {
          assert.equal(clue.answer, rt.formatNumber(countLetters(country.name)))
          assert.ok(COUNT_KEYS.includes(countLetters(country.name)), `${localeId} ${country.code} count`)
          assert.match(clue.answerKey, /^answer\.letters\.\d+$/)
        } else if (clueId === 'clue.capitalInitial') {
          assert.equal(clue.answer, firstLetter(country.capital, rt.htmlLang))
          assert.ok(LETTER_KEYS.includes(clue.answer), `${localeId} ${country.code} initial ${clue.answer}`)
        } else if (clueId === 'clue.region') {
          assert.equal(clue.answer, rt.regionLabel(country.regionId))
        } else if (clueId === 'clue.language') {
          assert.deepEqual(clue.acceptedAnswers, country.languages.map(id => rt.languageName(id)))
          assert.deepEqual(clue.acceptedTokens, country.languages)
        }
      }
    }
    if (localeId === 'es') {
      assert.equal(countLetters(rt.country('de').name), 8)
      assert.equal(rt.resolveClue('clue.nameLetters', 'de').answer, '8')
      assert.equal(rt.resolveClue('clue.capitalInitial', 'eg').answer, 'E')
      assert.equal(countLetters(rt.country('mm').name), 7)
    }
  }
})

test('figures round to two significant digits and quiz thresholds keep raw and rounded on one side', () => {
  assert.equal(rounded(468), 470)
  assert.equal(rounded(11019931), 11000000)
  assert.equal(rounded(109884), 110000)
  for (const localeId of registry.localeIds) {
    const rt = runtimes[localeId]
    for (const row of source.countries) {
      const code = row[0]
      const facts = source.facts[code]
      const checks = [[facts.area, 'area']]
      if (facts.population !== undefined) checks.push([facts.population, 'people'])
      for (const [n, unit] of checks) {
        const cmp = rt.comparison(n, unit)
        assert.equal(cmp.estimate, rounded(n))
        assert.notEqual(cmp.threshold, cmp.estimate)
        assert.equal(cmp.truthMore, cmp.estimate > cmp.threshold, `${localeId} ${code} ${unit}`)
        assert.equal(cmp.truthMore, n > cmp.threshold)
        assert.ok(cmp.thresholdText && !/[{}]/.test(cmp.thresholdText))
        assert.ok(cmp.exactText && !/[{}]/.test(cmp.exactText))
      }
    }
    if (localeId === 'es') {
      assert.match(rt.approximate(source.facts.cu.population, 'people'), /11 millones de habitantes/)
      assert.match(rt.approximate(source.facts.cu.area, 'area'), /110\.000 km²/)
      assert.equal(rt.quantity(1, 'people'), '1 habitante')
    }
  }
})

test('localized quiz statements are verified true or false for every country and type', () => {
  const types = ['area', 'population', 'heritage', 'region', 'domain', 'flag', 'capital']
  for (const localeId of registry.localeIds) {
    const rt = runtimes[localeId]
    for (const country of rt.countryList) {
      const facts = rt.rootFact(country.code)
      for (const type of types) {
        if (type === 'population' && facts.population === undefined) continue
        if (type === 'heritage' && !facts.site) continue
        const needsAlt = ['region', 'capital', 'domain', 'flag'].includes(type)
        const alt = needsAlt ? rt.pickQuizOption(country.code, type, () => 0) : null
        if (needsAlt) assert.ok(alt && alt !== country.code, `${localeId} ${country.code} ${type} alt`)
        for (const truth of [true, false]) {
          const q = rt.makeQuizQuestion({
            type,
            targetCode: country.code,
            optionCode: truth ? country.code : (alt || undefined),
            truth
          })
          assert.equal(q.isTrue, truth, `${localeId} ${country.code} ${type} truth=${truth}`)
          assert.ok(q.header && q.claim && q.explanation)
          assert.ok(!/[{}]/.test(q.claim), `${localeId} ${country.code} ${type} claim`)
          assert.ok(!/[{}]/.test(q.explanation), `${localeId} ${country.code} ${type} explanation`)
          if (type === 'area') {
            assert.ok(q.explanation.includes(rt.quantity(rounded(facts.area), 'area')))
          } else if (type === 'population') {
            assert.ok(q.explanation.includes(rt.quantity(rounded(facts.population), 'people')))
          }
        }
      }
    }
  }
})

test('narration manifest covers all stable keys and resolves complete scripts', () => {
  for (const localeId of registry.localeIds) {
    const rt = runtimes[localeId]
    const narration = rt.pack.narration
    assert.ok(narration.voices.length > 0)
    assert.ok(narration.voices.some(voice => voice.id === narration.defaultVoice))
    const expected = expectedNarrationKeys(
      Object.keys(rt.interface.languages),
      source.countries.map(row => row[0])
    )
    assert.deepEqual(
      [...new Set(rt.narrationKeys())].sort(),
      [...new Set(expected)].sort(),
      `${localeId} manifest coverage`
    )
    for (const key of expected) {
      const script = rt.resolveNarration(key)
      assert.ok(script && script !== `⟦${key}⟧` && !/[{}]/.test(script),
        `${localeId} ${key}: ${script}`)
    }
    for (const code of codes) {
      const rows = rt.factRows(code)
      assert.deepEqual(rows.map(row => row.topic), FACT_TOPICS)
      for (const row of rows) {
        assert.equal(row.detail, rt.resolveNarration(row.clipKey))
        assert.ok(row.title && row.detail && !/[{}]/.test(row.detail), `${localeId} ${row.clipKey}`)
      }
      const country = rt.country(code)
      assert.ok(rt.resolveNarration('answer.country.' + code).startsWith(country.name))
      assert.ok(rt.resolveNarration('answer.capital.' + code).includes(country.capital))
    }
    for (const languageId of Object.keys(rt.interface.languages)) {
      assert.ok(rt.resolveNarration('answer.language.' + languageId)
        .includes(rt.languageName(languageId)))
    }
    for (const letter of LETTER_KEYS) {
      assert.ok(rt.resolveNarration('answer.letter.' + letter).includes(letter))
    }
    for (const count of COUNT_KEYS) {
      assert.ok(rt.resolveNarration('answer.letters.' + count)
        .includes(rt.formatNumber(count)))
    }
  }
})

test('Spanish legacy recordings remain mapped and other locales never use Spanish legacy paths', () => {
  const es = runtimes.es
  const samples = [
    ['answer.country.de', ['de']],
    ['answer.capital.eg', ['city-eg']],
    ['answer.letter.E', ['clue-e']],
    ['answer.letter.Á', ['clue-a']],
    ['answer.letters.8', ['clue-8']],
    ['answer.region.europe', ['clue-europa']],
    ['answer.language.spanish', ['clue-espanol']],
    ['clue.capitalInitial', ['clue-con-que-letra-empieza-su-capital-o-sede-de-gobierno']],
    ['clue.feature.red', ['clue-tiene-color-rojo']],
    ['answer.yes', ['clue-si']],
    ['fact.area.cu', ['fact-area-cu']],
    ['fact.geo.de', ['geo-border', 'at']],
    ['fact.geo.au', ['geo-island']],
    ['host.winner.one', ['host-one']],
    ['host.tied.two', ['host-player-two']],
    ['turn.three', ['three']],
    ['feedback.correct', ['ok']]
  ]
  for (const [key, expected] of samples) {
    assert.deepEqual(es.clipFileKeys(key), expected, key)
  }
  assert.deepEqual(es.pack.narration.voices.map(voice => voice.id), ['mx0', 'es1', 'es0'])
  assert.equal(es.pack.narration.defaultVoice, 'mx0')
  for (const localeId of registry.localeIds.filter(id => id !== 'es')) {
    const rt = runtimes[localeId]
    for (const key of ['answer.country.de', 'answer.capital.eg', 'clue.capitalInitial', 'fact.area.cu']) {
      assert.deepEqual(rt.clipFileKeys(key), [key])
    }
  }
})

test('search accepts unaccented terms and aliases while keeping canonical display spelling', () => {
  for (const localeId of registry.localeIds) {
    const rt = runtimes[localeId]
    const spain = rt.country('es')
    const query = normalizeSearchText(spain.name, rt.htmlLang)
    assert.ok(rt.searchCountries(query, '').some(country => country.code === 'es'),
      `${localeId} unaccented search`)
    assert.equal(rt.country('es').name, spain.name)
    for (const country of rt.countryList) {
      for (const alias of country.aliases) {
        assert.ok(rt.searchCountries(alias, '').some(item => item.code === country.code),
          `${localeId} alias ${alias} ${country.code}`)
      }
    }
    const sorted = rt.sortedCountryList
    const collator = new Intl.Collator(rt.htmlLang, {sensitivity: 'base'})
    for (let i = 1; i < sorted.length; i++) {
      assert.ok(collator.compare(sorted[i - 1].name, sorted[i].name) <= 0,
        `${localeId} sort order`)
    }
    if (localeId === 'es') {
      assert.equal(rt.searchCountries('paises bajos', '')[0].code, 'nl')
      assert.equal(rt.country('nl').name, 'Países Bajos')
      assert.ok(rt.searchCountries('birmania', '').some(item => item.code === 'mm'))
      assert.equal(rt.country('mm').name, 'Myanmar')
      assert.ok(rt.searchCountries('', 'europe').every(item => item.regionId === 'europe'))
    }
  }
})

test('locale selection keeps saved choices, returning Spanish and first-time browser suggestions', () => {
  const available = ['es', 'en-US', 'fr-FR', 'pt-BR']
  assert.equal(chooseLocale({
    available, saved: 'fr-FR', browserLanguages: ['en-US'], returning: true
  }), 'fr-FR')
  assert.equal(chooseLocale({
    available, saved: null, browserLanguages: ['en-US'], returning: true
  }), 'es')
  assert.equal(chooseLocale({
    available, saved: null, browserLanguages: ['en-US', 'es'], returning: false
  }), 'en-US')
  assert.equal(chooseLocale({
    available, saved: null, browserLanguages: ['fr-CA'], returning: false
  }), 'fr-FR')
  assert.equal(chooseLocale({
    available, saved: null, browserLanguages: ['pt'], returning: false
  }), 'pt-BR')
  assert.equal(chooseLocale({
    available, saved: null, browserLanguages: ['ja-JP'], returning: false
  }), 'es')
  assert.equal(chooseLocale({
    available: ['es'], saved: null, browserLanguages: ['en-US'], returning: false
  }), 'es')
  const doc = {documentElement: {}, title: ''}
  applyDocumentLocale(runtimes.es, doc)
  assert.equal(doc.documentElement.lang, 'es')
  assert.equal(doc.title, 'Adivina la Bandera')
  assert.equal(LOCALE_STORAGE_KEY, 'banderas.locale')
  assert.equal(PROFILES_STORAGE_KEY, 'banderas.profiles.v1')
  assert.ok(!LEGACY_PREFERENCE_KEYS.includes(LOCALE_STORAGE_KEY))
})
