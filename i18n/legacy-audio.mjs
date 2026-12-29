// Spanish recordings predate stable clip keys. These filenames keep existing
// Spanish voices playable without putting translated prose into new paths.
export function legacyClipKey(text) {
  return String(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replaceAll(' ', '-')
}

export function legacyClipKeys(stableKey, ctx) {
  const parts = String(stableKey).split('.')
  if (parts[0] === 'answer') {
    if (parts[1] === 'yes') return ['clue-si']
    if (parts[1] === 'no') return ['clue-no']
    if (parts[1] === 'region') {
      return [`clue-${legacyClipKey(ctx.regionName(parts[2]))}`]
    }
    if (parts[1] === 'language') {
      return [`clue-${legacyClipKey(ctx.languageName(parts[2]))}`]
    }
    if (parts[1] === 'letter') return [`clue-${legacyClipKey(parts[2])}`]
    if (parts[1] === 'letters') return [`clue-${parts[2]}`]
    if (parts[1] === 'country') return [parts[2]]
    if (parts[1] === 'capital') return ['city-' + parts[2]]
  }
  if (parts[0] === 'clue') {
    // The “name one language” wording has no legacy recording. Keep its stable
    // key so Spanish reports unavailable instead of playing the old
    // “which language is spoken” recording with different displayed text.
    if (stableKey === 'clue.languageAny') return [stableKey]
    const text = ctx.questionText(stableKey)
    return text ? [`clue-${legacyClipKey(text)}`] : [stableKey]
  }
  if (parts[0] === 'fact') {
    const topic = parts[1]
    const code = parts[2]
    if (topic === 'geo') {
      const near = ctx.near(code)
      return near ? ['geo-border', near] : ['geo-island']
    }
    return [`fact-${topic}-${code}`]
  }
  if (parts[0] === 'turn') return [parts[1]]
  if (parts[0] === 'host') {
    if (stableKey === 'host.solo') return ['host-solo']
    if (stableKey === 'host.welcome') return ['host-welcome']
    if (stableKey === 'host.all') return ['host-all']
    if (stableKey === 'host.tie') return ['host-tie']
    if (parts[1] === 'winner') return ['host-' + parts[2]]
    if (parts[1] === 'tied') return ['host-player-' + parts[2]]
  }
  if (stableKey === 'feedback.correct') return ['ok']
  if (stableKey === 'feedback.wrong') return ['bad']
  // Stable keys added after the legacy recordings exist only as stable files
  // (currently none). Returning the key keeps a missing clip explicit rather
  // than silently dropping it from a multi-clip cue.
  return [stableKey]
}
