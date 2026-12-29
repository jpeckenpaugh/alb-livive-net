import {publicRoot} from './static.js'
import {scoreRound,flagPoints,bonusPoints} from './scoring.mjs'
import {study,factCard,roundFact} from './study.js'
import {roster,showProfiles,portrait,record} from './profiles.js'
import {mountMap} from './bonus.js'
import '@fontsource-variable/nunito'
import {controls,configureAudio,stopVoice,answer,spinSound,readClue,fanfare,introduceRound,mapHandoff,announceStandings} from './audio.js'
import atlas from 'world-atlas/countries-110m.json'
import {feature} from 'topojson-client'
import {geoPath,geoOrthographic,geoNaturalEarth1} from 'd3-geo'
import countriesData from './countries.json'
import factsData from './facts.json'
import {createBrowserRegistry} from './i18n/packs.js'
import {createRuntime} from './i18n/runtime.mjs'
import {chooseLocale,applyDocumentLocale,LOCALE_STORAGE_KEY} from './i18n/locale.mjs'
import {LEGACY_PREFERENCE_KEYS,PROFILES_STORAGE_KEY,SECTOR_IDS} from './i18n/constants.mjs'

const world=feature(atlas,atlas.objects.countries)
const sizes=[8,16,24]
const esc=value=>String(value).replace(/[&<>"']/g,char=>({
 '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char])

const registry=createBrowserRegistry({countries:countriesData,facts:factsData})
if(registry.errors.length)console.warn('Locale pack issues:',...registry.errors)

function hasExistingPlayerData(){
 try{
  return LEGACY_PREFERENCE_KEYS.some(key=>localStorage.getItem(key)!==null)||
   localStorage.getItem(PROFILES_STORAGE_KEY)!==null
 }catch{return false}
}

const browserLanguages=navigator.languages||[navigator.language]
let localeId=chooseLocale({
 available:registry.localeIds,
 saved:localStorage.getItem(LOCALE_STORAGE_KEY),
 browserLanguages,
 returning:hasExistingPlayerData()
})
let app=createRuntime(registry,localeId)

function useLocale(next){
 if(!registry.packs[next])return
 localeId=next
 app=createRuntime(registry,next)
 localStorage.setItem(LOCALE_STORAGE_KEY,next)
 applyDocumentLocale(app)
 configureAudio(app)
}

configureAudio(app)
applyDocumentLocale(app)

let quick=!roster().length||localStorage.getItem('quick')==='yes'
let tournament=false, schedule, active, team
const pairings={
 3:[[0,1],[1,2],[2,0]],
 4:[[0,1],[2,3],[1,2],[3,0],[0,2],[1,3]]
}
const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const flagAssets=import.meta.glob('./assets/banderas/*.svg',{eager:true,query:'?url',import:'default'})
const flagSrc=c=>import.meta.env.MODE==='pages'?'/assets/banderas/'+c+'.svg':flagAssets['./assets/banderas/'+c+'.svg']
const flag=c=>`<img alt="" src="${flagSrc(c)}">`
const globe=geoPath(geoOrthographic().scale(69).translate([75,75]).rotate([33,-15]))
const art=`<div class="art"><svg viewBox="0 0 500 166" aria-hidden="true">
<path d="M18 104 Q60 19 132 78 C193 137 87 145 136 94 S280 134 371 83 Q451 41 481 91" stroke="#68baba" stroke-width="3" stroke-dasharray="6 8" fill="none"/>
<g transform="translate(175 8)"><circle cx="75" cy="77" r="74" fill="white"/><circle cx="75" cy="75" r="69" fill="#44bdf5"/><path d="${globe(world)}" fill="#75da83"/><path d="M12 46 A69 69 0 0 0 138 103 Q42 163 12 46" fill="#114685" opacity=".17"/></g></svg>
${['jp','br','fr','ca'].map(flag).join('')}</div>`
const icon=n=>`<svg width="27" height="24" viewBox="0 0 30 24" fill="currentColor">${Array.from({length:n-1},(_,i)=>`<rect rx="2" x="${15-(n-1)*4+i*8}" y="${14-i*6}" width="6" height="${8+i*6}"/>`).join('')}</svg>`
let players=quick?1:roster().length,level=0,scores,turn,round,board,target,clues,remaining,ready,busy
const pick=a=>a[Math.floor(Math.random()*a.length)]
function shuffle(a){
 const pool=[...a],out=[]
 while(pool.length)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
 return out
}
function group(labels,selected,start){
 return '<div class="choices">'+labels.map((l,i)=>`<button type="button" aria-pressed="${selected===i}" data-i="${i}">${start===0?'':icon(start+i)}${esc(l)}</button>`).join('')+'</div>'
}
function home(){
 const t=(key,vars)=>app.t(key,vars)
 const entering=!main.querySelector('header')
 stopVoice()
 const localeOptions=registry.localeIds.map(id=>
  `<option value="${esc(id)}">${esc(registry.packs[id].interface.label)}</option>`).join('')
 main.innerHTML=`<header>${art}<h1>${esc(t('titleLead'))} <span>${esc(t('titleAccent'))}</span></h1></header>
 <form><div class="locale-picker"><label for="locale">${esc(t('ui.localeLabel'))}</label><select id="locale">${localeOptions}</select></div>
 <div class="roster-title">${esc(t('ui.playersTitle'))}<button type="button" class="manage">${esc(t('ui.manageProfiles'))} →</button></div>
 ${group(['1','2','3','4'],players-1,0)}
 <div class="lineup"></div>
 <label class="quick"><input type="checkbox" ${quick?'checked':''}> ${esc(t('ui.quickMode'))}</label>
 ${players>=3?`<label class="quick league"><input type="checkbox" ${tournament?'checked':''}> ${esc(t('ui.tournament',{matches:pairings[players].length}))}</label>`:''}
 <label>${esc(t('ui.difficulty'))}</label>${group([t('ui.difficultyEasy',{size:sizes[0]}),t('ui.difficultyMedium',{size:sizes[1]}),t('ui.difficultyHard',{size:sizes[2]})],level,2)}
 <button class="primary">▶&nbsp; ${esc(t('ui.play'))}</button></form><nav class="home-links"><button class="manage book">📖 ${esc(t('ui.encyclopedia'))}</button><button class="help">ⓘ ${esc(t('ui.howToPlay'))}</button></nav>`
 if(entering)main.querySelector('header').classList.add('opening')
 const localeSelect=main.querySelector('#locale')
 localeSelect.value=localeId
 localeSelect.onchange=e=>{
  const next=e.target.value
  if(next===localeId)return
  useLocale(next)
  home()
 }
 controls()
 main.querySelector('.book').onclick=()=>study(main,home,flag,shuffle,app)
 const manage=()=>showProfiles(main,home,()=>{
  players=roster().length
  quick=false
  localStorage.setItem('quick','no')
  home()
 },app)
 main.querySelector('.manage').onclick=manage
 if(!quick){
  main.querySelector('.choices').hidden=true
  for(const person of roster()){
   const chip=document.createElement('button')
   chip.type='button'
   chip.textContent=person.name
   chip.prepend(portrait(person))
   chip.onclick=manage
   main.querySelector('.lineup').append(chip)
  }
 }
 main.querySelector('.quick input').onchange=e=>{
  if(!e.target.checked&&!roster().length){manage();return}
  quick=e.target.checked
  if(!quick)players=roster().length
  localStorage.setItem('quick',quick?'yes':'no')
  home()
 }
 if(players<3)tournament=false
 else main.querySelector('.league input').onchange=e=>tournament=e.target.checked
 main.querySelectorAll('.choices').forEach((g,j)=>g.onclick=e=>{
  const b=e.target.closest('button')
  if(b){if(j)level=+b.dataset.i;else players=+b.dataset.i+1;home()}
 })
 main.querySelector('form').onsubmit=e=>{e.preventDefault()
  team=quick?[]:roster()
  schedule=null
  if(tournament){
   const draw=shuffle(Array.from({length:players},(_,i)=>i))
   schedule=pairings[players].map(pair=>pair.map(i=>draw[i]))
  }
  scores=Array(players).fill(0)
  round=0
  target=null
  next()}
 main.querySelector('.help').onclick=()=>{
  dialog.innerHTML=`<h2>${esc(t('ui.helpTitle'))}</h2><p>${esc(t('ui.help1'))}</p><p>${esc(t('ui.help2'))}</p><p>${esc(t('ui.help3'))}</p><a href="${publicRoot}/creditos.txt" target="_blank" rel="noopener">${esc(t('ui.credits'))}</a><button class="primary">${esc(t('ui.gotIt'))}</button>`
  dialog.querySelector('button').onclick=()=>dialog.close();dialog.showModal()
 }
}
home()
const name=i=>team[i]?.name||app.t('ui.playerDefault',{number:i+1})
const playerLabel=i=>team[i]?app.t('ui.playerLabel',{number:i+1,name:name(i)}):name(i)
const rotate=steps=>active[(active.indexOf(turn)+steps)%active.length]
function identify(el,i,text){
 el.textContent=text
 if(team[i])el.prepend(portrait(team[i]))
}
function standings(){
 const t=(key,vars)=>app.t(key,vars)
 stopVoice()
 main.innerHTML=`<section class="profiles"><div class="reward">🏆 ${esc(t('ui.tournamentComplete'))}</div>
 <h1>${esc(t('ui.finalStandings'))}</h1><div class="ranking"></div>
 <button class="primary">${esc(t('ui.backHome'))}</button></section>`
 const order=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a])
 const winners=order.filter(i=>scores[i]===scores[order[0]])
 announceStandings(winners,players)
 for(const i of order){
  const row=document.createElement('div')
  const rank=order.findIndex(j=>scores[j]===scores[i])+1
  const text=rank===1
   ?t('ui.standingsFirst',{player:playerLabel(i),points:scores[i]})
   :t('ui.standingsRow',{rank,player:playerLabel(i),points:scores[i]})
  identify(row,i,(rank===1?'🏆 ':'')+text)
  main.querySelector('.ranking').append(row)
 }
 main.querySelector('button').onclick=home
 window.scrollTo(0,0)
}
function next(){
 const t=(key,vars)=>app.t(key,vars)
 stopVoice()
 window.scrollTo(0,0)
 active=schedule?schedule[round]:scores.map((_,i)=>i)
 turn=schedule?active[0]:round%players
 round++
 fanfare(round===1?'start':'round')
 introduceRound(round===1,players>1?turn:null)
 const all=app.countryList
 target=pick(all.filter(c=>c!==target))
 board=shuffle([target,...shuffle(all.filter(c=>c!==target)).slice(0,sizes[level]-1)])
 remaining=app.questionIds.slice()
 clues=[]
 ready=busy=false
 const wheel=app.pack.questions.wheel
 main.innerHTML=`<section class="game"><div class="turn"><button class="back">← ${esc(t('ui.home'))}</button> <b class="marquee">${schedule?esc(t('ui.duel',{round,total:schedule.length})):esc(t('ui.round',{round}))}</b><div id="score"></div><h2></h2>
 <div class="wheel"><div class="disk">${SECTOR_IDS.map((id,i)=>`<b style="transform:rotate(${45*i}deg) translateY(-77px)">${esc(wheel[id])}</b>`).join('')}</div><button id="spin">${esc(t('ui.spin'))}</button></div>
 <p role="status"></p><div id="history"></div></div><div class="grid">${board.map(c=>`<button disabled>${flag(c.code)}${esc(c.name)}</button>`).join('')}</div></section>`
 controls()
 const spin=main.querySelector('#spin'),status=main.querySelector('p'),buttons=main.querySelectorAll('.grid button')
 main.querySelector('.back').onclick=home
 for(const i of active){
  const badge=document.createElement('div')
  const badgeLabel=team[i]?(i+1)+'. '+name(i):name(i)
  identify(badge,i,t('ui.scoreBadge',{player:badgeLabel,points:scores[i]}))
  main.querySelector('#score').append(badge)
 }
 function update(msg){
  identify(main.querySelector('h2'),turn,t('ui.turn',{player:name(turn)}))
  Array.from(main.querySelector('#score').children).forEach((badge,i)=>badge.classList.toggle('leading',active[i]===turn))
  spin.disabled=ready||busy
  buttons.forEach(b=>b.disabled=!ready||b.classList.contains('out'))
  status.textContent=msg
 }
 update(t('ui.spinHint'))
 let angle=0
 spin.onclick=()=>{
  busy=true;update(t('ui.spinBusy'))
  const useful=remaining.filter(id=>board.some((c,j)=>!buttons[j].classList.contains('out')&&app.isClueUseful(id,c.code,target.code)))
  const pool=useful.length?useful:remaining
  const sector=pick([...new Set(pool.map(id=>app.clueSector(id)))])
  const id=pick(pool.filter(item=>app.clueSector(item)===sector))
  remaining=remaining.filter(k=>k!==id)
  const rotation=1080-angle%360-sector*45
  angle+=rotation
  spinSound(rotation/45,1.2)
  main.querySelector('.disk').style.transform='rotate('+angle+'deg)'
  setTimeout(()=>{
   if(!spin.isConnected)return
   busy=false;ready=true
   const resolved=app.resolveClue(id,target.code)
   readClue(resolved.clipKeys)
   clues.unshift(resolved.text)
   main.querySelector('#history').innerHTML=clues.slice(1).map(q=>'<small>'+esc(q)+'</small>').join('')
   update(t('ui.clueChoose',{clue:resolved.text}))
  },1250)
 }
 buttons.forEach((b,i)=>b.onclick=()=>{
  answer(board[i].code,board[i].code===target.code,players>1?rotate(1):null)
  if(board[i].code===target.code){bonus([]);return}
  b.classList.add('out')
  turn=rotate(1)
  ready=!remaining.length
  main.querySelector('#history').innerHTML=clues.map(q=>'<small>'+esc(q)+'</small>').join('')
  update('👎 '+t('ui.wrongCountry',{country:board[i].name})+' '+t(ready?'ui.chooseAnotherFlag':'ui.spinAgain'))
  main.querySelector('h2').scrollIntoView({block:'nearest'})
 })
}
function bonus(picks){
 const player=rotate(picks.length)
 const code=target.code,country=target.name
 const t=(key,vars)=>app.t(key,vars)
 main.innerHTML=`<section class="handoff">
 <strong class="marquee"></strong>${flag(code)}<h1>${esc(country)}</h1>
 <div class="reward">${esc(t('ui.bonusReward',{points:bonusPoints}))}</div>
 <h2></h2><p>${esc(t(players>1?'ui.handoffPrivate':'ui.handoffSolo'))}</p>
 <button class="primary">${esc(t('ui.openMap'))} →</button></section>`
 main.querySelector('strong').textContent=picks.length?t('ui.answerSaved'):t('ui.flagWon',{player:name(turn),points:flagPoints})
 identify(main.querySelector('h2'),player,t('ui.turn',{player:playerLabel(player)}))
 if(picks.length)mapHandoff(player)
 window.scrollTo(0,0)
 main.querySelector('button').onclick=()=>{
  main.innerHTML=`<section class="bonus">
  <div class="reward"></div>
  <h2>${flag(code)} ${esc(t('ui.whereIs',{country}))}</h2>
  <p>${esc(t('ui.mapInstructions'))}</p>
  <div class="atlas"><svg role="img" aria-label="${esc(t('ui.mapAria'))}"></svg>
  <div class="map-tools"><button data-zoom="2" aria-label="${esc(t('ui.zoomIn'))}">+</button><button data-zoom="0.5" aria-label="${esc(t('ui.zoomOut'))}">−</button><button data-zoom="reset">${esc(t('ui.zoomReset'))}</button></div></div>
  <div class="actions"><button class="help">${esc(t('ui.pass'))}</button><button class="primary" disabled>${esc(t('ui.confirmLocation'))}</button></div>
  </section>`
  main.querySelector('.reward').textContent=t('ui.bonusProgress',{player:name(player),current:picks.length+1,total:active.length,points:bonusPoints})
  const confirm=main.querySelector('.primary')
  let selected=null
  mountMap(main.querySelector('svg'),place=>{
   selected=place
   confirm.disabled=!place
  })
  function finish(place){
   if(!confirm.isConnected)return
   picks.push({player,place})
   if(picks.length<active.length){bonus(picks);return}
   const outcomes=scoreRound(picks,turn,code)
   for(const outcome of outcomes){
    scores[outcome.player]+=outcome.points
    record(team[outcome.player],outcome)
   }
   result(outcomes)
  }
  confirm.onclick=()=>finish(selected)
  main.querySelector('.help').onclick=()=>finish(null)
 }
}
function result(outcomes){
 const t=(key,vars)=>app.t(key,vars)
 const fact=roundFact(target.code,app)
 const land=world.features.find(f=>+f.id===target.numericId)
 const projection=geoNaturalEarth1().fitSize([500,260],world),path=geoPath(projection)
 const [x,y]=projection([...target.coordinates].reverse())
 const roleLabel=target.seat?t('ui.seatOfGovernment'):t('ui.capital')
 const languageLabel=target.languages.length===1?t('ui.languageLabelOne'):t('ui.languageLabelMany')
 main.innerHTML=`<section class="result"><div class="country"><h2></h2>${flag(target.code)}<h1>${esc(target.name)}</h1>${esc(target.region)}<div class="totals" role="status"></div></div>
 <div class="discovery"><svg viewBox="0 0 500 260"><path fill="#9bcac9" stroke="white" stroke-width=".6" d="${path(world)}"/><path fill="#f14936" d="${land?path(land):''}"/><circle cx="${x}" cy="${y}" r="3" fill="#f14936"/><circle cx="${x}" cy="${y}" r="13" stroke="#f14936" fill="none" stroke-width="2"/></svg>${factCard(target.code,app,fact.topic)}</div>
 <div class="facts">${esc(t('ui.detailLine',{label:roleLabel,value:target.capital}))}<br>${esc(t('ui.detailLine',{label:languageLabel,value:app.joinList(target.languageNames)}))}<br><button id="replay">▶ ${esc(t('ui.listenFact',{title:fact.title}))}</button><button class="primary">${esc(t('ui.nextRound'))} →</button><button class="help">${esc(t('ui.backHome'))}</button></div></section>`
 const allCorrect=outcomes.every(o=>o.correct)
 for(const {player,place,correct,bonus} of outcomes){
  const row=document.createElement('div')
  const guess=place?app.country(place)?.name:null
  row.className=correct?'hit':place?'miss':'pass'
  const verdict=(correct?'✓ ':place?'✗ ':'')+t(correct?'ui.mapCorrect':place?'ui.mapWrong':'ui.mapPass')
  const label=document.createElement('b')
  label.textContent=t('ui.totalScore',{player:name(player),points:scores[player]})
  row.append(label,document.createElement('br'),guess?t('ui.mapLineWithGuess',{verdict,guess,points:bonus}):t('ui.mapLine',{verdict,points:bonus}))
  main.querySelector('.totals').append(row)
 }
 if(allCorrect)fanfare('finish')
 controls([fact.clipKey])
 readClue([fact.clipKey])
 if(allCorrect&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(let i=0;i<42;i++){
   const bit=document.createElement('i')
   bit.className='confetti'
   bit.style.left=Math.random()*98+'%'
   bit.style.background=['#ee6553','#00b29a','#ffc436','#449bef'][i%4]
   bit.style.animationDelay=Math.random()*.5+'s'
   bit.onanimationend=()=>bit.remove()
   main.querySelector('.result').append(bit)
  }
 }
 main.querySelector('h2').textContent=t('ui.flagResult',{player:name(turn),points:flagPoints})
 const advance=main.querySelector('.primary')
 const last=schedule&&round===schedule.length
 if(schedule)advance.textContent=t(last?'ui.showStandings':'ui.nextDuel')+' →'
 advance.onclick=last?standings:next
 main.querySelector('.help').onclick=home
 window.scrollTo(0,0)
}
