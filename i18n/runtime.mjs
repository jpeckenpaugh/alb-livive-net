import {
  CLUE_DEFS,
  CLUE_DEF_BY_ID,
  FACT_TOPICS,
  FEATURE_CLUE_BY_ID,
  REGION_IDS,
  REFERENCE_YEAR,
  SEAT_CODES,
  expectedNarrationKeys
} from './constants.mjs'
import {
  approximate as figureApproximate,
  comparison as figureComparison,
  quantity as figureQuantity,
  rounded
} from '../figures.mjs'
import {buildQuizQuestion, pickQuizOption as chooseQuizOption} from './quiz.mjs'
import {legacyClipKeys} from './legacy-audio.mjs'

export function renderTemplate(template, vars = {}) {
  return String(template).replace(/\{([A-Za-z0-9_]+)\}/g, (match, name) =>
    Object.hasOwn(vars, name) ? String(vars[name]) : match)
}

export function normalizeSearchText(text, locale = 'es') {
  return String(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/[‐‑‒–—−]/g, '-')
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase(locale)
    .trim()
}

export function countLetters(text) {
  return String(text).normalize('NFC').match(/\p{L}/gu)?.length || 0
}

export function firstLetter(text, locale = 'es') {
  const match = String(text).normalize('NFC').match(/\p{L}/u)
  return match ? match[0].toLocaleUpperCase(locale) : ''
}

function lookup(object, path) {
  let node = object
  for (const part of String(path).split('.')) {
    if (node === null || node === undefined || !Object.hasOwn(node, part)) {
      return undefined
    }
    node = node[part]
  }
  return node
}

export function createRuntime(registry, localeId) {
  const pack = registry.packs?.[localeId]
  if (!pack) throw new Error(`Locale pack not available: ${localeId}`)

  const iface = pack.interface
  const questionsPack = pack.questions
  const narration = pack.narration
  const source = registry.source
  const rootFacts = source.facts
  const numberLocale = iface.htmlLang || localeId
  const collator = new Intl.Collator(numberLocale, {sensitivity: 'base'})
  const pluralRules = new Intl.PluralRules(numberLocale)

  function t(path, vars = {}) {
    const template = lookup(iface, path)
    if (typeof template !== 'string') return `⟦${path}⟧`
    return renderTemplate(template, vars)
  }

  function formatNumber(n, grouping = true) {
    return new Intl.NumberFormat(numberLocale, {useGrouping: grouping}).format(n)
  }

  const countries = source.countries.map(row => {
    const [code, numericId, rawName, rawRegion, rawCapital, rawLanguage, featureDigits, coordinates] = row
    const local = pack.countries[code]
    const record = {
      code,
      numericId,
      name: local.name,
      capital: local.capital,
      regionId: local.region,
      region: t('regions.' + local.region),
      languages: [...local.languages],
      languageNames: local.languages.map(id => t('languages.' + id)),
      aliases: [...local.aliases],
      featureDigits,
      coordinates,
      seat: SEAT_CODES.has(code),
      rawName,
      rawRegion,
      rawCapital,
      rawLanguage
    }
    return record
  })
  const countryByCode = new Map(countries.map(country => [country.code, country]))
  const sortedCountries = [...countries].sort((a, b) =>
    collator.compare(a.name, b.name) || a.code.localeCompare(b.code))

  function country(code) {
    return countryByCode.get(code) || null
  }

  function regionLabel(id) {
    return t('regions.' + id)
  }

  function languageName(id) {
    return t('languages.' + id)
  }

  function searchCountries(query, regionId = '') {
    const needle = normalizeSearchText(query, numberLocale)
    return sortedCountries.filter(record => {
      if (regionId && record.regionId !== regionId) return false
      if (!needle) return true
      const haystack = [record.name, record.capital, ...record.aliases]
      return haystack.some(value => normalizeSearchText(value, numberLocale).includes(needle))
    })
  }

  function sortedRegions() {
    return REGION_IDS
      .map(id => ({id, label: regionLabel(id)}))
      .sort((a, b) => collator.compare(a.label, b.label))
  }

  function joinList(values) {
    const items = values.filter(value => value !== null && value !== undefined).map(String)
    if (!items.length) return ''
    if (items.length === 1) return items[0]
    if (items.length === 2) return items[0] + t('lists.last') + items[1]
    return items.slice(0, -1).join(t('lists.separator')) + t('lists.last') + items[items.length - 1]
  }

  function questionKeyFor(id, record) {
    if (id === 'clue.language' && record && record.languages.length > 1) {
      return 'clue.languageAny'
    }
    return id
  }

  function questionText(id, codeOrRecord) {
    const record = typeof codeOrRecord === 'string' ? country(codeOrRecord) : codeOrRecord
    const key = questionKeyFor(id, record)
    return questionsPack.clues[key] || `⟦${key}⟧`
  }

  function resolveClue(id, code) {
    const record = country(code)
    const definition = CLUE_DEF_BY_ID.get(id)
    if (!record || !definition) return null
    const feature = FEATURE_CLUE_BY_ID.get(id)
    const questionKey = questionKeyFor(id, record)
    const question = questionsPack.clues[questionKey] || `⟦${questionKey}⟧`
    let answer
    let answerKey
    let acceptedTokens
    let acceptedAnswers
    let clipKeys
    let truth

    if (feature) {
      truth = record.featureDigits.includes(String(feature.digit))
      answer = questionsPack.answers[truth ? 'yes' : 'no']
      answerKey = truth ? 'answer.yes' : 'answer.no'
      acceptedTokens = [truth]
      acceptedAnswers = [answer]
      clipKeys = [id, answerKey]
    } else if (id === 'clue.region') {
      acceptedTokens = [record.regionId]
      acceptedAnswers = [regionLabel(record.regionId)]
      answer = acceptedAnswers[0]
      answerKey = 'answer.region.' + record.regionId
      clipKeys = [id, answerKey]
    } else if (id === 'clue.capitalInitial') {
      const letter = firstLetter(record.capital, numberLocale)
      acceptedTokens = [letter]
      acceptedAnswers = [letter]
      answer = letter
      answerKey = 'answer.letter.' + letter
      clipKeys = [id, answerKey]
    } else if (id === 'clue.language') {
      acceptedTokens = [...record.languages]
      acceptedAnswers = acceptedTokens.map(languageName)
      answer = joinList(acceptedAnswers)
      answerKey = 'answer.language.' + acceptedTokens[0]
      clipKeys = [
        questionKey,
        ...acceptedTokens.map(languageId => 'answer.language.' + languageId)
      ]
    } else if (id === 'clue.nameLetters') {
      const count = countLetters(record.name)
      acceptedTokens = [count]
      acceptedAnswers = [formatNumber(count, false)]
      answer = acceptedAnswers[0]
      answerKey = 'answer.letters.' + count
      clipKeys = [id, answerKey]
    } else {
      return null
    }

    return {
      id,
      sector: definition.sector,
      question,
      questionKey,
      answer,
      answerKey,
      acceptedTokens,
      acceptedAnswers,
      clipKeys,
      truth,
      text: question + ' ' + answer
    }
  }

  function isClueUseful(id, candidateCode, targetCode) {
    const candidate = country(candidateCode)
    const target = country(targetCode)
    if (!candidate || !target) return false
    const feature = FEATURE_CLUE_BY_ID.get(id)
    if (feature) {
      const digit = String(feature.digit)
      return candidate.featureDigits.includes(digit) !== target.featureDigits.includes(digit)
    }
    if (id === 'clue.region') return candidate.regionId !== target.regionId
    if (id === 'clue.capitalInitial') {
      return firstLetter(candidate.capital, numberLocale) !== firstLetter(target.capital, numberLocale)
    }
    if (id === 'clue.language') {
      return !candidate.languages.some(languageId => target.languages.includes(languageId))
    }
    if (id === 'clue.nameLetters') {
      return countLetters(candidate.name) !== countLetters(target.name)
    }
    return false
  }

  function clueSector(id) {
    return CLUE_DEF_BY_ID.get(id)?.sector ?? 0
  }

  const figureCtx = {
    locale: numberLocale,
    plural: pluralRules,
    t: (key, vars) => t(key, vars),
    unit: key => iface.units[key]
  }

  function quantity(n, unitKey) {
    return figureQuantity(n, unitKey, figureCtx)
  }

  function approximate(n, unitKey) {
    return figureApproximate(n, unitKey, figureCtx)
  }

  function comparison(n, unitKey) {
    return figureComparison(n, unitKey, figureCtx)
  }

  function factTemplateKey(topic, code) {
    const facts = rootFacts[code] || {}
    if (topic === 'site') return facts.site ? 'site' : 'money'
    if (topic === 'geo') return facts.near ? 'geoBorder' : 'geoIsland'
    if (topic === 'pop') {
      return facts.population !== undefined && facts.population !== null
        ? 'population'
        : 'money'
    }
    if (topic === 'area') return 'area'
    if (topic === 'web') return 'web'
    return 'web'
  }

  function narrationEntry(key) {
    const direct = narration.clips?.[key]
    if (typeof direct === 'string') return {template: direct, vars: {}}
    const parts = String(key).split('.')
    if (parts[0] === 'fact' && parts.length === 3) {
      const topic = parts[1]
      const code = parts[2]
      const template = narration.factTemplates?.[factTemplateKey(topic, code)]
      return {
        template: typeof template === 'string' ? template : `⟦${key}⟧`,
        vars: factVars(topic, code)
      }
    }
    if (parts[0] === 'answer' && parts.length === 3) {
      const [, kind, value] = parts
      if (kind === 'country') {
        const record = country(value)
        return {
          template: narration.templates?.country || `⟦${key}⟧`,
          vars: {name: record ? record.name : value}
        }
      }
      if (kind === 'capital') {
        const record = country(value)
        return {
          template: narration.templates?.capital || `⟦${key}⟧`,
          vars: {capital: record ? record.capital : value}
        }
      }
      if (kind === 'language') {
        return {
          template: narration.templates?.language || `⟦${key}⟧`,
          vars: {language: languageName(value)}
        }
      }
      if (kind === 'letter') {
        return {
          template: narration.templates?.letter || `⟦${key}⟧`,
          vars: {letter: value}
        }
      }
      if (kind === 'letters') {
        const count = Number(value)
        const template = count === 1
          ? narration.templates?.countOne
          : narration.templates?.countOther
        return {
          template: typeof template === 'string' ? template : `⟦${key}⟧`,
          vars: {count: formatNumber(count, false)}
        }
      }
    }
    return {template: `⟦${key}⟧`, vars: {}}
  }

  function narrationTemplate(key) {
    return narrationEntry(key).template
  }

  function resolveNarration(key, vars = {}) {
    const entry = narrationEntry(key)
    return renderTemplate(entry.template, {...entry.vars, ...vars})
  }

  function narrationKeys() {
    return expectedNarrationKeys(
      Object.keys(iface.languages),
      source.countries.map(row => row[0])
    )
  }

  function factVars(topic, code) {
    const facts = rootFacts[code] || {}
    const local = pack.facts[code] || {}
    if (topic === 'site') {
      return {
        site: local.site ?? '',
        year: facts.site ? facts.site[1] : '',
        currency: local.money ?? ''
      }
    }
    if (topic === 'geo') {
      return {
        country: facts.near && country(facts.near) ? country(facts.near).name : ''
      }
    }
    if (topic === 'pop') {
      if (facts.population !== undefined && facts.population !== null) {
        return {
          year: REFERENCE_YEAR,
          value: quantity(rounded(facts.population), 'people')
        }
      }
      return {currency: local.money ?? ''}
    }
    if (topic === 'area') {
      return {value: quantity(rounded(facts.area), 'area')}
    }
    if (topic === 'web') return {domain: facts.tld || ''}
    return {}
  }

  function factSentence(topic, code) {
    return resolveNarration(`fact.${topic}.${code}`, factVars(topic, code))
  }

  function factRows(code) {
    const facts = rootFacts[code] || {}
    const hasSite = Boolean(facts.site)
    const hasPopulation = facts.population !== undefined && facts.population !== null
    return FACT_TOPICS.map(topic => {
      let title
      if (topic === 'site') title = t(hasSite ? 'facts.siteTitle' : 'facts.moneyTitle')
      else if (topic === 'geo') title = t('facts.geographyTitle')
      else if (topic === 'pop') {
        title = hasPopulation
          ? t('facts.populationTitle', {year: REFERENCE_YEAR})
          : t('facts.moneyTitle')
      } else if (topic === 'area') title = t('facts.areaTitle')
      else title = t('facts.internetTitle')
      const clipKey = `fact.${topic}.${code}`
      return {
        topic,
        title,
        detail: factSentence(topic, code),
        clipKey,
        script: resolveNarration(clipKey, factVars(topic, code))
      }
    })
  }

  function clipFileKeys(stableKey) {
    if (localeId !== 'es') return [stableKey]
    return legacyClipKeys(stableKey, {
      questionText: id => questionsPack.clues[id] || '',
      regionName: id => iface.regions[id] || '',
      languageName: id => iface.languages[id] || '',
      near: code => rootFacts[code]?.near ?? null
    })
  }

  function makeQuizQuestion(options) {
    return buildQuizQuestion(runtime, options)
  }

  function pickQuizOption(targetCode, type, random = Math.random) {
    return chooseQuizOption(runtime, targetCode, type, random)
  }

  const runtime = {
    locale: localeId,
    htmlLang: iface.htmlLang || localeId,
    label: iface.label,
    title: () => t('title'),
    pack,
    interface: iface,
    narration,
    voices: narration.voices || [],
    defaultVoice: narration.defaultVoice,
    source,
    t,
    formatNumber,
    countryList: countries,
    sortedCountryList: sortedCountries,
    country,
    countries: countryByCode,
    regionLabel,
    languageName,
    joinList,
    searchCountries,
    sortedRegions,
    rootFact: code => rootFacts[code],
    localeFact: code => pack.facts[code],
    questionIds: CLUE_DEFS.map(item => item.id),
    clueDefs: CLUE_DEFS,
    clueSector,
    questionKeyFor,
    questionText,
    resolveClue,
    isClueUseful,
    quantity,
    approximate,
    comparison,
    narrationTemplate,
    resolveNarration,
    narrationKeys,
    factVars,
    factSentence,
    factRows,
    clipFileKeys,
    makeQuizQuestion,
    pickQuizOption
  }
  return runtime
}
