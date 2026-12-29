import fs from 'node:fs'
import {createRegistry, PACK_PARTS} from '../i18n/validate.mjs'
import {createRuntime} from '../i18n/runtime.mjs'

const read = file => JSON.parse(fs.readFileSync(file + '.json', 'utf8'))
const packs = Object.fromEntries(['es', 'en-US', 'fr-FR', 'pt-BR'].map(id => [
  id, Object.fromEntries(PACK_PARTS.map(part => [part, read(`locales/${id}/${part}`)]))
]))
const registry = createRegistry(packs, {countries: read('countries'), facts: read('facts')})
const result = {}
for (const id of process.argv.slice(2)) {
  const rt = createRuntime(registry, id)
  const clips = {}
  for (const key of rt.narrationKeys()) {
    const text = rt.resolveNarration(key)
    const file = rt.defaultVoice + '-' + key + '.mp3'
    if (!text?.trim() || /[{}⟦⟧]/.test(text) || !/^(en|fr|pt)0-[\p{L}\d._-]+$/u.test(file))
      throw Error(`Invalid recording: ${file} ${text}`)
    clips[file] = text
  }
  result[id] = clips
}
console.log(JSON.stringify(result))
