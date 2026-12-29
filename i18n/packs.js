import {createRegistry} from './validate.mjs'

// Vite discovers every locale folder containing the five pack JSON files.
// Spanish alone, or any later subset, works without editing this list.
const modules = import.meta.glob('../locales/*/*.json', {
  eager: true,
  import: 'default'
})

export function loadLocalePacks() {
  const packs = {}
  for (const [filePath, data] of Object.entries(modules)) {
    const match = filePath.match(/\/(?:locales)\/([^/]+)\/(interface|countries|questions|facts|narration)\.json$/)
    if (!match) continue
    const [, localeId, part] = match
    packs[localeId] ??= {}
    packs[localeId][part] = data
  }
  return packs
}

export function createBrowserRegistry(source) {
  return createRegistry(loadLocalePacks(), source)
}
