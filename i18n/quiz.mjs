import {REFERENCE_YEAR} from './constants.mjs'

export function pickQuizOption(rt, targetCode, type, random = Math.random) {
  const target = rt.country(targetCode)
  if (!target) return null
  const targetFacts = rt.rootFact(targetCode)
  const candidates = rt.countryList.filter(candidate => {
    if (candidate.code === targetCode) return false
    if (type === 'region') return candidate.regionId !== target.regionId
    if (type === 'capital') return candidate.capital !== target.capital
    if (type === 'domain') return rt.rootFact(candidate.code).tld !== targetFacts.tld
    if (type === 'flag') return candidate.name !== target.name
    return true
  })
  if (!candidates.length) return null
  const index = Math.min(candidates.length - 1, Math.floor(random() * candidates.length))
  return candidates[index].code
}

export function buildQuizQuestion(rt, {type, targetCode, optionCode, truth}) {
  const target = rt.country(targetCode)
  if (!target) throw new Error(`Unknown country ${targetCode}`)
  const option = rt.country(optionCode || targetCode) || target
  const facts = rt.rootFact(targetCode)
  const localeFacts = rt.localeFact(targetCode)
  let claim
  let explanation
  let actualTrue = truth
  let flagShow = false

  if (type === 'capital') {
    const key = target.seat ? 'quiz.seatClaim' : 'quiz.capitalClaim'
    const shownCapital = truth ? target.capital : option.capital
    claim = rt.t(key, {capital: shownCapital})
    explanation = rt.t(key, {capital: target.capital})
    actualTrue = shownCapital === target.capital
  } else if (type === 'heritage') {
    if (!facts.site) throw new Error(`${targetCode} has no heritage site`)
    const year = Number(facts.site[1])
    const shownYear = truth ? year : year - 10
    const site = localeFacts.site
    claim = rt.t('quiz.heritageClaim', {site, year: shownYear})
    explanation = rt.t('quiz.heritageClaim', {site, year})
    actualTrue = shownYear === year
  } else if (type === 'area') {
    const cmp = rt.comparison(facts.area, 'area')
    const claimKey = truth === cmp.truthMore ? 'quiz.areaMore' : 'quiz.areaLess'
    claim = rt.t(claimKey, {value: cmp.thresholdText})
    explanation = rt.t('quiz.areaExact', {value: cmp.exactText})
    actualTrue = (claimKey === 'quiz.areaMore') === cmp.truthMore
  } else if (type === 'population') {
    if (!facts.population) throw new Error(`${targetCode} has no population`)
    const cmp = rt.comparison(facts.population, 'people')
    const claimKey = truth === cmp.truthMore ? 'quiz.populationMore' : 'quiz.populationLess'
    claim = rt.t(claimKey, {year: REFERENCE_YEAR, value: cmp.thresholdText})
    explanation = rt.t('quiz.populationExact', {year: REFERENCE_YEAR, value: cmp.exactText})
    actualTrue = (claimKey === 'quiz.populationMore') === cmp.truthMore
  } else if (type === 'region') {
    const claimed = truth ? target : option
    claim = rt.t('quiz.regionClaim', {region: rt.t('regions.' + claimed.regionId)})
    explanation = rt.t('quiz.regionClaim', {region: rt.t('regions.' + target.regionId)})
    actualTrue = claimed.regionId === target.regionId
  } else if (type === 'domain') {
    const shownDomain = truth ? facts.tld : rt.rootFact(option.code).tld
    claim = rt.t('quiz.domainClaim', {domain: shownDomain})
    explanation = rt.t('quiz.domainClaim', {domain: facts.tld})
    actualTrue = shownDomain === facts.tld
  } else if (type === 'flag') {
    const claimed = truth ? target : option
    claim = rt.t('quiz.flagClaim', {country: claimed.name})
    explanation = rt.t('quiz.flagAnswer', {country: target.name})
    actualTrue = claimed.name === target.name
    flagShow = true
  } else {
    throw new Error(`Unknown quiz type ${type}`)
  }

  return {
    type,
    targetCode,
    optionCode: option.code,
    flagCode: target.code,
    header: flagShow ? rt.t('quiz.flagQuestion') : target.name,
    claim,
    explanation,
    truth: Boolean(truth),
    isTrue: actualTrue
  }
}
