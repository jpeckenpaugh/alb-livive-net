import {publicRoot} from './static.js'

const turns = ['one', 'two', 'three', 'four']
let app = null
let sound = localStorage.getItem('sound') !== 'off'
let voice = localStorage.getItem('voice') !== 'off'
let selected = localStorage.getItem('speaker')
let music = localStorage.getItem('music') !== 'off'
let context, generation = 0
let sting, musicVersion = 0
const cues = new Map()
const active = new Set()
let queue = Promise.resolve()
let availableAt = 0

function t(key, vars) {
  return app ? app.t(key, vars) : key
}

function setMessage(error, text) {
  if (!error) return
  error.textContent = text
}

export function configureAudio(runtime) {
  app = runtime
  const voices = app?.voices || []
  const ids = voices.map(item => item.id)
  const saved = localStorage.getItem('speaker')
  if (saved && ids.includes(saved)) selected = saved
  else if (app?.defaultVoice && ids.includes(app.defaultVoice)) selected = app.defaultVoice
  else selected = ids[0] || null
}

function fadeMusic() {
  musicVersion++
  if (!sting) return
  const now = context.currentTime
  sting.volume.gain.setTargetAtTime(0, now, .025)
  sting.source.stop(now + .12)
  sting = null
}

export function fanfare(name) {
  if (!music || !sound || !window.AudioContext) return
  unlockAudio()
  const id = generation, version = musicVersion
  queue = queue.then(async () => {
    if (id !== generation || version !== musicVersion) return
    try {
      if (!cues.has(name)) {
        const response = await fetch(publicRoot + '/show/' + name + '.wav')
        if (!response.ok) return
        cues.set(name, await context.decodeAudioData(await response.arrayBuffer()))
      }
      if (id !== generation || version !== musicVersion) return
      const source = context.createBufferSource(), volume = context.createGain()
      source.buffer = cues.get(name)
      volume.gain.value = name === 'round' ? .38 : .55
      volume.connect(context.destination)
      sting = {source, volume}
      const when = Math.max(context.currentTime, availableAt)
      play(source, volume, when)
      // Let the opening notes land before speaking over the soft tail.
      availableAt = when + ({start: .42, round: .28, finish: .85})[name]
    } catch { /* A missing cue should never block the spoken clue. */ }
  })
}

// Resume on the click itself, before the wheel animation ends.
function unlockAudio() {
  if (!sound || !window.AudioContext) return
  context ??= new AudioContext()
  context.resume().catch(() => {})
}

export function spinSound(steps, seconds) {
  fadeMusic()
  if (!sound || !window.AudioContext) return
  unlockAudio()
  const start = context.currentTime
  for (let i = 0; i < steps; i++) {
    // Each sector edge crosses the pointer halfway between two centers.
    // Invert the progress of CSS ease-out (0, 0, .58, 1).
    const progress = (i + .5) / steps
    const u = .5 - Math.sin(Math.asin(1 - 2 * progress) / 3)
    const time = start + seconds * u * u * (1.74 - .74 * u)
    const click = context.createOscillator()
    const gain = context.createGain()
    click.type = 'triangle'
    click.frequency.setValueAtTime(1450, time)
    click.frequency.exponentialRampToValueAtTime(440, time + .018)
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(.16, time + .001)
    gain.gain.exponentialRampToValueAtTime(.0001, time + .026)
    gain.connect(context.destination)
    play(click, gain, time)
    click.stop(time + .028)
  }
}

export function readClue(keys) {
  if (sound && voice) enqueue(keys)
}

function enqueue(keys, correct) {
  const id = generation
  queue = queue.then(() => schedule(keys, correct, id))
}

export function stopVoice() {
  sting = null
  generation++
  queue = Promise.resolve()
  availableAt = 0
  for (const source of active) source.stop()
  active.clear()
}

function play(source, destination, time) {
  active.add(source)
  source.onended = () => active.delete(source)
  source.connect(destination)
  source.start(time)
}

function effect(correct, start) {
  const tones = correct ? [520, 780] : [330, 175]
  tones.forEach((frequency, i) => {
    const osc = context.createOscillator(), gain = context.createGain()
    const now = start + i * .17
    osc.type = correct ? 'sine' : 'triangle'
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(.32, now + .012)
    gain.gain.setValueAtTime(.26, now + .09)
    gain.gain.exponentialRampToValueAtTime(.001, now + .29)
    gain.connect(context.destination)
    play(osc, gain, now)
    osc.stop(now + .3)
  })
  return start + .5
}

function announce(keys, correct) {
  stopVoice()
  unlockAudio()
  enqueue(keys, correct)
}

async function schedule(keys, correct, id) {
  if (!sound || id !== generation) return
  const error = document.querySelector('#audio-error')
  if (error && error.dataset.static !== '1') {
    error.textContent = ''
  }
  try {
    context ??= new AudioContext()
    await context.resume()
    if (id !== generation) return
    let time = Math.max(context.currentTime + .025, availableAt)
    if (correct !== undefined) time = availableAt = effect(correct, time)
    if (!voice) return
    if (!keys.length) return
    if (!selected) throw Object.assign(Error('Audio unavailable'), {code: 'unavailable'})
    // Load only the clips requested for this cue. Spanish voices keep their
    // original filenames through runtime.clipFileKeys; new locales use stable keys.
    const files = keys.flatMap(key =>
      app.clipFileKeys(key).map(fileKey => ({key, fileKey})))
    if (!files.length) throw Object.assign(Error('Audio unavailable'), {code: 'unavailable'})
    const buffers = await Promise.all(files.map(async ({fileKey}) => {
      const response = await fetch(publicRoot + '/audio/' + selected + '-' + fileKey + '.mp3')
      if (!response.ok) {
        throw Object.assign(Error('Audio'), {
          code: response.status === 404 ? 'unavailable' : 'audio'
        })
      }
      return context.decodeAudioData(await response.arrayBuffer())
    }))
    if (id !== generation) return
    time = Math.max(time, context.currentTime)
    for (const buffer of buffers) {
      const source = context.createBufferSource()
      source.buffer = buffer
      play(source, context.destination, time)
      time += buffer.duration + (correct === undefined ? .16 : .04)
      availableAt = time
    }
  } catch (failure) {
    if (error && id === generation) {
      setMessage(error, t(failure?.code === 'unavailable' ? 'audio.unavailable' : 'audio.error'))
    }
  }
}

function turnKey(player) {
  return 'turn.' + turns[player]
}

export function introduceRound(first, player) {
  if (!sound || !voice || !selected) return
  unlockAudio()
  const clips = []
  if (first) clips.push(player === null ? 'host.solo' : 'host.welcome')
  if (player !== null) clips.push(turnKey(player))
  if (clips.length) enqueue(clips)
}

export function mapHandoff(player) {
  readClue([turnKey(player)])
}

export function announceStandings(winners, count) {
  if (!sound || !voice || !selected) return
  unlockAudio()
  if (winners.length === 1) enqueue(['host.winner.' + turns[winners[0]]])
  else if (winners.length === count) enqueue(['host.all'])
  else enqueue(['host.tie', ...winners.map(i => 'host.tied.' + turns[i])])
}

export function answer(code, correct, next) {
  const keys = ['answer.country.' + code, correct ? 'feedback.correct' : 'feedback.wrong']
  if (!correct && next !== null) keys.push(turnKey(next))
  enqueue(keys, correct)
}

export function controls(clips = []) {
  const bar = document.createElement('div')
  bar.className = 'audio'
  bar.innerHTML = `<button type="button"></button><button type="button"></button>
  <select></select><button type="button"></button><div id="audio-error" role="alert"></div>`
  const [master, talk, select, test] = bar.children
  select.setAttribute('aria-label', t('audio.chooseVoice'))
  const voices = app?.voices || []
  for (const item of voices) {
    const option = document.createElement('option')
    option.value = item.id
    option.textContent = item.label
    select.append(option)
  }
  select.value = selected || ''
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.className = 'music-toggle'
  bar.append(toggle)
  const error = bar.querySelector('#audio-error')
  const hasVoices = voices.length > 0
  const replay = document.querySelector('#replay')
  if (replay) replay.onclick = () => announce(clips)
  function refresh() {
    toggle.textContent = '♫ ' + t(music ? 'audio.musicOn' : 'audio.musicOff')
    toggle.setAttribute('aria-pressed', music && sound)
    toggle.disabled = !sound
    master.textContent = (sound ? '🔊 ' : '🔇 ') + t(sound ? 'audio.soundOn' : 'audio.soundOff')
    talk.textContent = t(voice ? 'audio.voiceOn' : 'audio.voiceOff')
    test.textContent = '▶ ' + t('audio.test')
    master.setAttribute('aria-pressed', sound)
    talk.setAttribute('aria-pressed', sound && voice)
    talk.disabled = !sound
    test.disabled = !sound
    select.disabled = !voice || !sound || !hasVoices
    if (replay) replay.disabled = !sound || !voice || !hasVoices
    if (!hasVoices && sound) {
      error.dataset.static = '1'
      error.textContent = t('audio.unavailable')
    } else if (error.dataset.static === '1') {
      delete error.dataset.static
      error.textContent = ''
    }
  }
  toggle.onclick = () => {
    music = !music
    localStorage.setItem('music', music ? 'on' : 'off')
    if (!music) fadeMusic()
    refresh()
  }
  master.onclick = () => {
    sound = !sound
    localStorage.setItem('sound', sound ? 'on' : 'off')
    stopVoice()
    refresh()
    if (sound) announce([], true)
  }
  talk.onclick = () => {
    voice = !voice
    localStorage.setItem('voice', voice ? 'on' : 'off')
    stopVoice()
    refresh()
  }
  select.onchange = () => {
    selected = select.value
    localStorage.setItem('speaker', selected)
    announce(['answer.country.mx', 'answer.capital.mx'])
  }
  test.onclick = () => announce(['answer.country.mx', 'feedback.correct'], true)
  const parent = document.querySelector('form,section')
  if (parent.querySelector('.wheel')) parent.querySelector('.grid').after(bar)
  else parent.append(bar)
  refresh()
}
