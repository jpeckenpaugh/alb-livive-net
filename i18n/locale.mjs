import {DEFAULT_LOCALE, LOCALE_STORAGE_KEY} from './constants.mjs'

export {LOCALE_STORAGE_KEY}

function primary(locale) {
  return String(locale).toLowerCase().replace(/_/g, '-').split('-')[0]
}

// Match browser language tags against the locale folders that actually loaded.
// Exact regional matches win; then the first available locale with that base
// language (for example en -> en-US, pt-BR -> pt-BR, pt -> pt-BR).
export function matchBrowserLocale(browserLanguages, available) {
  const choices = [...(browserLanguages || [])].map(String)
  for (const wanted of choices) {
    const normalized = wanted.toLowerCase().replace(/_/g, '-')
    const exact = available.find(id => id.toLowerCase().replace(/_/g, '-') === normalized)
    if (exact) return exact
  }
  for (const wanted of choices) {
    const base = primary(wanted)
    const same = available.find(id => primary(id) === base)
    if (same) return same
  }
  return null
}

// Returning players keep Spanish when they have no saved choice. First-time
// visitors get a supported browser language suggested automatically. A saved
// valid choice always wins.
export function chooseLocale({
  available,
  saved = null,
  browserLanguages = [],
  returning = false,
  defaultLocale = DEFAULT_LOCALE
}) {
  const locales = [...available]
  if (saved && locales.includes(saved)) return saved
  const fallback = locales.includes(defaultLocale)
    ? defaultLocale
    : (locales[0] || defaultLocale)
  if (returning) return fallback
  return matchBrowserLocale(browserLanguages, locales) || fallback
}

export function applyDocumentLocale(runtime, doc = globalThis.document) {
  if (!doc) return
  doc.documentElement.lang = runtime.htmlLang || runtime.locale
  doc.title = runtime.title()
}
