import {publicRoot} from './static.js'
const voices = {mx0:'México', es1:'España · femenina', es0:'España · masculina'}
const turns = ['one','two','three','four']
let sound = localStorage.getItem('sound') !== 'off'
let voice = localStorage.getItem('voice') !== 'off'
let selected = localStorage.getItem('speaker')
if (!Object.hasOwn(voices,selected)) selected='mx0'
let music=localStorage.getItem('music')!=='off'
let context, generation=0
let sting, musicVersion=0
const cues=new Map()
function fadeMusic(){
 musicVersion++
 if(!sting)return
 const t=context.currentTime
 sting.volume.gain.setTargetAtTime(0,t,.025)
 sting.source.stop(t+.12)
 sting=null
}
export function fanfare(name){
 if(!music||!sound||!window.AudioContext)return
 unlockAudio()
 const id=generation,version=musicVersion
 queue=queue.then(async()=>{
  if(id!==generation||version!==musicVersion)return
  try{
   if(!cues.has(name)){
    const response=await fetch(publicRoot+'/show/'+name+'.wav')
    if(!response.ok)return
    cues.set(name,await context.decodeAudioData(await response.arrayBuffer()))
   }
   if(id!==generation||version!==musicVersion)return
   const source=context.createBufferSource(),volume=context.createGain()
   source.buffer=cues.get(name)
   volume.gain.value=name==='round' ? .38 : .55
   volume.connect(context.destination)
   sting={source,volume}
   const when=Math.max(context.currentTime,availableAt)
   play(source,volume,when)
   // Let the opening notes land before speaking over the soft tail.
   availableAt=when+({start:.42,round:.28,finish:.85})[name]
  }catch{ /* A missing cue should never block the spoken clue. */ }
 })
}
const active=new Set()
let queue=Promise.resolve()
let availableAt=0

// Resume on the click itself, before the wheel animation ends.
function unlockAudio(){
 if(!sound||!window.AudioContext)return
 context??=new AudioContext()
 context.resume().catch(()=>{})
}
export function spinSound(steps,seconds){
 fadeMusic()
 if(!sound||!window.AudioContext)return
 unlockAudio()
 const start=context.currentTime
 for(let i=0;i<steps;i++){
  // Each sector edge crosses the pointer halfway between two centers.
  // Invert the progress of CSS ease-out (0, 0, .58, 1).
  const progress=(i+.5)/steps
  const u=.5-Math.sin(Math.asin(1-2*progress)/3)
  const time=start+seconds*u*u*(1.74-.74*u)
  const click=context.createOscillator()
  const gain=context.createGain()
  click.type='triangle'
  click.frequency.setValueAtTime(1450,time)
  click.frequency.exponentialRampToValueAtTime(440,time+.018)
  gain.gain.setValueAtTime(0,time)
  gain.gain.linearRampToValueAtTime(.16,time+.001)
  gain.gain.exponentialRampToValueAtTime(.0001,time+.026)
  gain.connect(context.destination)
  play(click,gain,time)
  click.stop(time+.028)
 }
}
export function readClue(keys){
 if(sound&&voice)enqueue(keys)
}
function enqueue(keys,correct){
 const id=generation
 queue=queue.then(()=>schedule(keys,correct,id))
}

export function stopVoice(){
 sting=null
 generation++
 queue=Promise.resolve()
 availableAt=0
 for(const source of active) source.stop()
 active.clear()
}
function play(source,destination,time){
 active.add(source)
 source.onended=()=>active.delete(source)
 source.connect(destination)
 source.start(time)
}
function effect(correct,start){
 const tones=correct?[520,780]:[330,175]
 tones.forEach((frequency,i)=>{
  const osc=context.createOscillator(),gain=context.createGain()
  const t=start+i*.17
  osc.type=correct?'sine':'triangle'
  osc.frequency.value=frequency
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(.32,t+.012)
  gain.gain.setValueAtTime(.26,t+.09)
  gain.gain.exponentialRampToValueAtTime(.001,t+.29)
  gain.connect(context.destination)
  play(osc,gain,t)
  osc.stop(t+.3)
 })
 return start+.5
}
function announce(keys,correct){
 stopVoice()
 unlockAudio()
 enqueue(keys,correct)
}
async function schedule(keys,correct,id){
 if(!sound||id!==generation)return
 const error=document.querySelector('#audio-error')
 if(error)error.textContent=''
 try{
  context??=new AudioContext()
  await context.resume()
  if(id!==generation)return
  let time=Math.max(context.currentTime+.025,availableAt)
  if(correct!==undefined)time=availableAt=effect(correct,time)
  if(!voice)return
  const buffers=await Promise.all(keys.map(async key=>{
   const response=await fetch(publicRoot+'/audio/'+selected+'-'+key+'.mp3')
   if(!response.ok)throw Error('Audio')
   return context.decodeAudioData(await response.arrayBuffer())
  }))
  if(id!==generation)return
  time=Math.max(time,context.currentTime)
  for(const buffer of buffers){
   const source=context.createBufferSource()
   source.buffer=buffer
   play(source,context.destination,time)
   time+=buffer.duration+(correct === undefined ? .16 : .04)
   availableAt=time
  }
 }catch{
  if(error&&id===generation)error.textContent='No se pudo reproducir el audio. Prueba de nuevo.'
 }
}
export function introduceRound(first,player){
 if(!sound||!voice)return
 unlockAudio()
 const clips=[]
 if(first)clips.push(player===null?'host-solo':'host-welcome')
 if(player!==null)clips.push(turns[player])
 if(clips.length)enqueue(clips)
}

export function mapHandoff(player){
 readClue([turns[player]])
}

export function announceStandings(winners,count){
 if(!sound||!voice)return
 unlockAudio()
 if(winners.length===1)enqueue(['host-'+turns[winners[0]]])
 else if(winners.length===count)enqueue(['host-all'])
 else enqueue(['host-tie',...winners.map(i=>'host-player-'+turns[i])])
}

export function answer(code,correct,next){
 const keys=[code,correct?'ok':'bad']
 if(!correct&&next!==null)keys.push(turns[next])
 enqueue(keys,correct)
}
export function controls(code,clips=[code,'city-'+code]){
 const bar=document.createElement('div')
 bar.className='audio'
 bar.innerHTML=`<button type="button"></button><button type="button"></button>
 <select aria-label="Elegir voz">${Object.entries(voices).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select>
 <button type="button">▶ Probar</button><div id="audio-error" role="alert"></div>`
 const [master,talk,select,test]=bar.children
 select.value=selected
 const toggle=document.createElement('button')
 toggle.type='button'
 toggle.className='music-toggle'
 bar.append(toggle)
 toggle.onclick=()=>{
  music=!music
  localStorage.setItem('music',music?'on':'off')
  if(!music)fadeMusic()
  refresh()
 }
 const replay=document.querySelector('#replay')
 if(replay)replay.onclick=()=>announce(clips)
 function refresh(){
  toggle.textContent=music?'♫ Música activa':'♫ Música apagada'
  toggle.setAttribute('aria-pressed',music&&sound)
  toggle.disabled=!sound
  master.textContent=sound?'🔊 Sonido':'🔇 Silencio'
  talk.textContent=voice?'Voz activa':'Voz apagada'
  master.setAttribute('aria-pressed',sound)
  talk.setAttribute('aria-pressed',sound&&voice)
  talk.disabled=test.disabled=!sound
  select.disabled=!voice||!sound
  if(replay)replay.disabled=select.disabled
 }
 master.onclick=()=>{
  sound=!sound
  localStorage.setItem('sound',sound?'on':'off')
  stopVoice()
  refresh()
  if(sound)announce([],true)
 }
 talk.onclick=()=>{
  voice=!voice
  localStorage.setItem('voice',voice?'on':'off')
  stopVoice()
  refresh()
 }
 select.onchange=()=>{
  selected=select.value
  localStorage.setItem('speaker',selected)
  announce(['mx','city-mx'])
 }
 test.onclick=()=>announce(['mx','ok'],true)
 const parent=document.querySelector('form,section')
 if(parent.querySelector('.wheel'))parent.querySelector('.grid').after(bar)
 else parent.append(bar)
 refresh()
}
