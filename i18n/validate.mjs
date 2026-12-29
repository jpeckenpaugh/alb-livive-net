import {
  ALL_CLUE_IDS,
  FACT_TEMPLATE_KEYS,
  NARRATION_TEMPLATE_KEYS,
  REGION_IDS,
  SECTOR_IDS,
  expectedNarrationClipKeys
} from './constants.mjs'

export const PACK_PARTS = ['interface', 'countries', 'questions', 'facts', 'narration']

export const INTERFACE_KEYS = [
  'locale', 'label', 'htmlLang', 'title', 'titleLead', 'titleAccent',
  'regions', 'languages', 'units', 'lists', 'figures', 'facts', 'quiz',
  'audio', 'ui'
]

const QUIZ_KEYS = [
  'wrongTrue', 'wrongFalse', 'correct', 'flagQuestion', 'capitalClaim',
  'seatClaim', 'heritageClaim', 'areaMore', 'areaLess', 'areaExact',
  'populationMore', 'populationLess', 'populationExact', 'regionClaim',
  'domainClaim', 'flagClaim', 'flagAnswer'
]

const AUDIO_KEYS = [
  'soundOn', 'soundOff', 'voiceOn', 'voiceOff', 'musicOn', 'musicOff',
  'chooseVoice', 'test', 'unavailable', 'error'
]

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function placeholders(text) {
  const found = new Set()
  for (const match of String(text).matchAll(/\{([A-Za-z0-9_]+)\}/g)) {
    found.add(match[1])
  }
  return [...found].sort()
}

function templateSyntaxIssue(text) {
  if (/\{\{|\}\}/.test(text)) return 'malformed braces'
  const rest = String(text).replace(/\{[A-Za-z0-9_]+\}/g, '')
  if (/[{}]/.test(rest)) return 'unbalanced or invalid placeholder'
  return ''
}

function keysOf(object) {
  return Object.keys(object).sort()
}

function sameKeys(a, b) {
  return JSON.stringify(keysOf(a)) === JSON.stringify(keysOf(b))
}

function checkString(value, path, errors, referenceText = null) {
  if (typeof value !== 'string') {
    errors.push(`${path}: expected string`)
    return
  }
  if (!value.trim()) {
    errors.push(`${path}: must not be empty`)
    return
  }
  const syntax = templateSyntaxIssue(value)
  if (syntax) errors.push(`${path}: ${syntax}`)
  if (referenceText !== null) {
    const wanted = placeholders(referenceText)
    const got = placeholders(value)
    if (JSON.stringify(wanted) !== JSON.stringify(got)) {
      errors.push(`${path}: placeholders must be [${wanted.join(', ')}], got [${got.join(', ')}] (Spanish reference)`)
    }
  }
}

function compareShape(value, reference, path, errors) {
  if (path.endsWith('.aliases')) {
    if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || !item.trim())) {
      errors.push(`${path}: expected array of non-empty strings`)
    }
    return
  }
  if (path === 'narration.voices') {
    if (!Array.isArray(value)) errors.push(`${path}: expected array`)
    return
  }
  if (reference === null) {
    if (value !== null) errors.push(`${path}: expected null (Spanish reference)`)
    return
  }
  if (typeof reference === 'string') {
    checkString(value, path, errors, reference)
    return
  }
  if (typeof reference === 'number') {
    if (typeof value !== 'number') errors.push(`${path}: expected number`)
    return
  }
  if (typeof reference === 'boolean') {
    if (typeof value !== 'boolean') errors.push(`${path}: expected boolean`)
    return
  }
  if (Array.isArray(reference)) {
    if (!Array.isArray(value)) {
      errors.push(`${path}: expected array`)
      return
    }
    if (value.length !== reference.length) {
      errors.push(`${path}: expected ${reference.length} items, got ${value.length} (Spanish reference)`)
      return
    }
    reference.forEach((item, index) =>
      compareShape(value[index], item, `${path}[${index}]`, errors))
    return
  }
  if (isObject(reference)) {
    if (!isObject(value)) {
      errors.push(`${path}: expected object`)
      return
    }
    for (const key of keysOf(reference)) {
      if (!Object.hasOwn(value, key)) {
        errors.push(`${path}.${key}: missing key (Spanish reference)`)
      } else {
        compareShape(value[key], reference[key], `${path}.${key}`, errors)
      }
    }
    for (const key of keysOf(value)) {
      if (!Object.hasOwn(reference, key)) {
        errors.push(`${path}.${key}: unexpected key (not in Spanish reference)`)
      }
    }
  }
}

function checkAllStrings(value, path, errors) {
  if (typeof value === 'string') {
    checkString(value, path, errors)
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => checkAllStrings(item, `${path}[${index}]`, errors))
    return
  }
  if (isObject(value)) {
    for (const [key, item] of Object.entries(value)) {
      checkAllStrings(item, `${path}.${key}`, errors)
    }
  }
}

function checkExactKeys(object, expected, path, errors) {
  if (!isObject(object)) {
    errors.push(`${path}: expected object`)
    return
  }
  const got = keysOf(object)
  const wanted = [...expected].sort()
  if (JSON.stringify(got) !== JSON.stringify(wanted)) {
    errors.push(`${path}: expected keys [${wanted.join(', ')}], got [${got.join(', ')}]`)
  }
}

function validateInterfaceSelf(iface, localeId, errors) {
  checkExactKeys(iface, INTERFACE_KEYS, 'interface', errors)
  checkAllStrings(iface, 'interface', errors)
  if (iface.locale !== localeId) {
    errors.push(`interface.locale: must equal "${localeId}"`)
  }
  if (isObject(iface.regions)) {
    checkExactKeys(iface.regions, REGION_IDS, 'interface.regions', errors)
  }
  if (isObject(iface.languages) && !Object.keys(iface.languages).length) {
    errors.push('interface.languages: must not be empty')
  }
  if (isObject(iface.units)) {
    checkExactKeys(iface.units, ['people', 'area'], 'interface.units', errors)
    for (const key of ['people', 'area']) {
      if (isObject(iface.units[key])) {
        checkExactKeys(iface.units[key], ['one', 'other'], `interface.units.${key}`, errors)
      }
    }
  }
  if (isObject(iface.lists)) {
    checkExactKeys(iface.lists, ['separator', 'last'], 'interface.lists', errors)
  }
  if (isObject(iface.figures)) {
    checkExactKeys(iface.figures,
      ['plain', 'millionOne', 'millionMany', 'approximate'],
      'interface.figures', errors)
  }
  if (isObject(iface.facts)) {
    checkExactKeys(iface.facts,
      ['siteTitle', 'moneyTitle', 'geographyTitle', 'populationTitle',
       'areaTitle', 'internetTitle'],
      'interface.facts', errors)
  }
  if (isObject(iface.quiz)) {
    checkExactKeys(iface.quiz, QUIZ_KEYS, 'interface.quiz', errors)
  }
  if (isObject(iface.audio)) {
    checkExactKeys(iface.audio, AUDIO_KEYS, 'interface.audio', errors)
  }
}

function validateQuestionsSelf(questions, errors) {
  checkExactKeys(questions, ['wheel', 'clues', 'answers'], 'questions', errors)
  checkAllStrings(questions, 'questions', errors)
  if (isObject(questions.wheel)) {
    checkExactKeys(questions.wheel, SECTOR_IDS, 'questions.wheel', errors)
  }
  if (isObject(questions.clues)) {
    checkExactKeys(questions.clues, ALL_CLUE_IDS, 'questions.clues', errors)
  }
  if (isObject(questions.answers)) {
    checkExactKeys(questions.answers, ['yes', 'no'], 'questions.answers', errors)
  }
}

function validateNarrationCommon(narration, localeId, reference, errors) {
  checkExactKeys(narration,
    ['voices', 'defaultVoice', 'clips', 'templates', 'factTemplates'],
    'narration', errors)
  if (!Array.isArray(narration.voices) || !narration.voices.length) {
    errors.push('narration.voices: expected a non-empty array')
  } else {
    const ids = new Set()
    narration.voices.forEach((voice, index) => {
      const path = `narration.voices[${index}]`
      if (!isObject(voice)) {
        errors.push(`${path}: expected object`)
        return
      }
      checkExactKeys(voice, ['id', 'label'], path, errors)
      checkString(voice.id, `${path}.id`, errors)
      checkString(voice.label, `${path}.label`, errors)
      if (ids.has(voice.id)) errors.push(`${path}.id: duplicate voice id "${voice.id}"`)
      ids.add(voice.id)
    })
    if (!ids.has(narration.defaultVoice)) {
      errors.push('narration.defaultVoice: must name one of narration.voices')
    }
    if (localeId !== 'es' && reference) {
      const spanishVoices = new Set((reference.narration.voices || []).map(v => v.id))
      for (const id of ids) {
        if (spanishVoices.has(id)) {
          errors.push(`narration.voices: "${id}" reuses a Spanish voice id; use a voice for ${localeId}`)
        }
      }
    }
  }
  if (!isObject(narration.clips)) {
    errors.push('narration.clips: expected object')
  } else {
    for (const [key, text] of Object.entries(narration.clips)) {
      checkString(text, `narration.clips.${key}`, errors,
        reference?.narration?.clips?.[key] ?? null)
    }
  }
  if (!isObject(narration.templates)) {
    errors.push('narration.templates: expected object')
  }
  if (isObject(narration.templates)) {
    checkExactKeys(narration.templates, NARRATION_TEMPLATE_KEYS, 'narration.templates', errors)
    for (const key of NARRATION_TEMPLATE_KEYS) {
      if (Object.hasOwn(narration.templates, key)) {
        checkString(narration.templates[key], `narration.templates.${key}`, errors,
          reference?.narration?.templates?.[key] ?? null)
      }
    }
  }
  if (!isObject(narration.factTemplates)) {
    errors.push('narration.factTemplates: expected object')
  }
  if (isObject(narration.factTemplates)) {
    checkExactKeys(narration.factTemplates, FACT_TEMPLATE_KEYS, 'narration.factTemplates', errors)
    for (const key of FACT_TEMPLATE_KEYS) {
      if (Object.hasOwn(narration.factTemplates, key)) {
        checkString(narration.factTemplates[key], `narration.factTemplates.${key}`, errors,
          reference?.narration?.factTemplates?.[key] ?? null)
      }
    }
  }
}

export function validatePack(localeId, pack, referencePack, source) {
  const errors = []
  for (const part of PACK_PARTS) {
    if (!isObject(pack?.[part])) errors.push(`${part}: missing or not an object`)
  }
  if (errors.length) return errors

  const codes = source.countries.map(row => row[0]).sort()
  const factsByCode = source.facts
  const expectedCodes = [...codes].sort()

  if (referencePack) {
    compareShape(pack.interface, referencePack.interface, 'interface', errors)
    compareShape(pack.countries, referencePack.countries, 'countries', errors)
    compareShape(pack.questions, referencePack.questions, 'questions', errors)
    compareShape(pack.facts, referencePack.facts, 'facts', errors)
    compareShape(pack.narration, referencePack.narration, 'narration', errors)
  } else {
    validateInterfaceSelf(pack.interface, localeId, errors)
    validateQuestionsSelf(pack.questions, errors)
  }

  if (pack.interface?.locale !== localeId) {
    errors.push(`interface.locale: expected "${localeId}"`)
  }
  if (!isObject(pack.interface?.regions) ||
      !sameKeys(pack.interface.regions, Object.fromEntries(REGION_IDS.map(id => [id, id])))) {
    errors.push('interface.regions: keys must be the stable region IDs')
  }
  if (!isObject(pack.interface?.languages)) {
    errors.push('interface.languages: expected object')
  } else if (referencePack &&
      !sameKeys(pack.interface.languages, referencePack.interface.languages)) {
    errors.push('interface.languages: language IDs must match Spanish reference')
  }

  if (!isObject(pack.countries)) {
    errors.push('countries: expected object keyed by country code')
  } else {
    if (JSON.stringify(keysOf(pack.countries)) !== JSON.stringify(expectedCodes)) {
      errors.push('countries: keys must be exactly the 195 lowercase source country codes')
    }
    const languageIds = new Set(Object.keys(pack.interface?.languages || {}))
    for (const code of expectedCodes) {
      const entry = pack.countries[code]
      const path = `countries.${code}`
      if (!isObject(entry)) {
        errors.push(`${path}: expected object`)
        continue
      }
      checkExactKeys(entry, ['name', 'capital', 'region', 'languages', 'aliases'], path, errors)
      if (typeof entry.name !== 'string' || !entry.name.trim()) {
        errors.push(`${path}.name: must be non-empty`)
      }
      if (typeof entry.capital !== 'string' || !entry.capital.trim()) {
        errors.push(`${path}.capital: must be non-empty`)
      }
      if (!REGION_IDS.includes(entry.region)) {
        errors.push(`${path}.region: unknown region "${entry.region}"`)
      }
      if (!Array.isArray(entry.languages) || !entry.languages.length) {
        errors.push(`${path}.languages: expected non-empty array of language IDs`)
      } else {
        for (const id of entry.languages) {
          if (!languageIds.has(id)) {
            errors.push(`${path}.languages: unknown language ID "${id}"`)
          }
        }
      }
      if (!Array.isArray(entry.aliases) ||
          entry.aliases.some(alias => typeof alias !== 'string' || !alias.trim())) {
        errors.push(`${path}.aliases: expected array of non-empty strings`)
      }
      if (referencePack) {
        const refCountry = referencePack.countries[code]
        if (refCountry) {
          if (entry.region !== refCountry.region) {
            errors.push(`${path}.region: region ID is shared data and must stay "${refCountry.region}"`)
          }
          if (JSON.stringify(entry.languages) !== JSON.stringify(refCountry.languages)) {
            errors.push(`${path}.languages: language IDs are shared data and must match Spanish reference`)
          }
        }
      }
    }
  }

  if (!isObject(pack.facts)) {
    errors.push('facts: expected object keyed by country code')
  } else {
    if (JSON.stringify(keysOf(pack.facts)) !== JSON.stringify(expectedCodes)) {
      errors.push('facts: keys must be exactly the 195 lowercase source country codes')
    }
    for (const code of expectedCodes) {
      const entry = pack.facts[code]
      const path = `facts.${code}`
      if (!isObject(entry)) {
        errors.push(`${path}: expected object`)
        continue
      }
      checkExactKeys(entry, ['site', 'money'], path, errors)
      for (const key of ['site', 'money']) {
        const value = entry[key]
        if (value !== null && (typeof value !== 'string' || !value.trim())) {
          errors.push(`${path}.${key}: expected a non-empty localized string or null`)
        }
      }
      const sourceFacts = factsByCode[code] || {}
      if (sourceFacts.site && entry.site === null) {
        errors.push(`${path}.site: source has a UNESCO site and needs its localized name`)
      }
      if (!sourceFacts.site && entry.site !== null) {
        errors.push(`${path}.site: must be null when the source record has no UNESCO site`)
      }
      if (sourceFacts.money && entry.money === null) {
        errors.push(`${path}.money: source has a currency and needs its localized name`)
      }
      if (!sourceFacts.money && !sourceFacts.population && entry.money === null) {
        errors.push(`${path}.money: needed for the population fallback currency`)
      }
      if (referencePack) {
        const refFacts = referencePack.facts[code]
        if ((refFacts.site === null) !== (entry.site === null)) {
          errors.push(`${path}.site: null pattern must match Spanish reference`)
        }
        if ((refFacts.money === null) !== (entry.money === null)) {
          errors.push(`${path}.money: null pattern must match Spanish reference`)
        }
      }
    }
  }

  if (!isObject(pack.questions)) {
    errors.push('questions: expected object')
  } else {
    checkExactKeys(pack.questions, ['wheel', 'clues', 'answers'], 'questions', errors)
    checkExactKeys(pack.questions.wheel, SECTOR_IDS, 'questions.wheel', errors)
    checkExactKeys(pack.questions.clues, ALL_CLUE_IDS, 'questions.clues', errors)
    checkExactKeys(pack.questions.answers, ['yes', 'no'], 'questions.answers', errors)
  }

  if (!isObject(pack.narration)) {
    errors.push('narration: expected object')
  } else {
    validateNarrationCommon(pack.narration, localeId, referencePack, errors)
    const expectedClips = expectedNarrationClipKeys().sort()
    const gotClips = Object.keys(pack.narration.clips || {}).sort()
    if (JSON.stringify(expectedClips) !== JSON.stringify(gotClips)) {
      const missing = expectedClips.filter(key => !gotClips.includes(key))
      const extra = gotClips.filter(key => !expectedClips.includes(key))
      if (missing.length) errors.push(`narration.clips: missing stable keys: ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? '…' : ''}`)
      if (extra.length) errors.push(`narration.clips: unexpected keys: ${extra.slice(0, 12).join(', ')}${extra.length > 12 ? '…' : ''}`)
    }
  }

  return errors
}

export function createRegistry(rawPacks, source) {
  const errors = []
  const complete = {}
  for (const [localeId, parts] of Object.entries(rawPacks || {})) {
    const missing = PACK_PARTS.filter(part => !isObject(parts?.[part]))
    if (missing.length) {
      errors.push(`${localeId}: incomplete pack; missing ${missing.join(', ')}`)
    } else {
      complete[localeId] = parts
    }
  }

  const valid = {}
  const reference = complete.es || null
  if (!reference) errors.push('es: missing Spanish reference pack')

  if (reference) {
    const esErrors = validatePack('es', reference, null, source)
    if (esErrors.length) {
      errors.push(...esErrors.map(message => `es: ${message}`))
    } else {
      valid.es = reference
    }
  }

  for (const localeId of Object.keys(complete).sort()) {
    if (localeId === 'es') continue
    if (!valid.es) {
      errors.push(`${localeId}: cannot validate without a complete Spanish reference pack`)
      continue
    }
    const packErrors = validatePack(localeId, complete[localeId], valid.es, source)
    if (packErrors.length) {
      errors.push(...packErrors.map(message => `${localeId}: ${message}`))
    } else {
      valid[localeId] = complete[localeId]
    }
  }

  const localeIds = Object.keys(valid).sort((a, b) =>
    a === 'es' ? -1 : b === 'es' ? 1 : a.localeCompare(b))

  return {packs: valid, localeIds, errors, source}
}
