import {publicRoot} from './static.js'
import {scoreRound,flagPoints,bonusPoints} from './scoring.mjs'
import {study,factCard,roundFact} from './study.js'
import {roster,showProfiles,portrait,record} from './profiles.js'
import {mountMap} from './bonus.js'
import '@fontsource-variable/nunito'
import {controls,stopVoice,answer,spinSound,readClue,fanfare,introduceRound,mapHandoff,announceStandings} from './audio.js'
import atlas from 'world-atlas/countries-110m.json'
import {feature} from 'topojson-client'
import {geoPath,geoOrthographic,geoNaturalEarth1} from 'd3-geo'

const world=feature(atlas,atlas.objects.countries)
const sizes=[8,16,24]
import {questions,labels,clipKey} from './questions.mjs'
import countries from './countries.json'
let quick=!roster().length||localStorage.getItem('quick')==='yes'
let tournament=false, schedule, active, team
const pairings={
 3:[[0,1],[1,2],[2,0]],
 4:[[0,1],[2,3],[1,2],[3,0],[0,2],[1,3]]
}
const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const flag=c=>`<img alt="" src="${import.meta.env.MODE==='pages'?'/assets/banderas/'+c+'.svg':new URL(`./assets/banderas/${c}.svg`,import.meta.url).href}">`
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
 return '<div class="choices">'+labels.map((l,i)=>`<button type="button" aria-pressed="${selected===i}" data-i="${i}">${start===0?'':icon(start+i)}${l}</button>`).join('')+'</div>'
}
function home(){
 const entering=!main.querySelector('header')
 stopVoice()
 main.innerHTML=`<header>${art}<h1>Adivina la <span>Bandera</span></h1></header>
 <form><div class="roster-title">Jugadores<button type="button" class="manage">Mis jugadores →</button></div>
 ${group(['1','2','3','4'],players-1,0)}
 <div class="lineup"></div>
 <label class="quick"><input type="checkbox" ${quick?'checked':''}> Modo rápido · sin historial</label>
 ${players>=3?`<label class="quick league"><input type="checkbox" ${tournament?'checked':''}> Torneo · ${pairings[players].length} duelos de dos</label>`:''}
 <label>Dificultad</label>${group(['Fácil · 8','Media · 16','Difícil · 24'],level,2)}
 <button class="primary">▶ &nbsp; Jugar</button></form><nav class="home-links"><button class="manage book">📖 Enciclopedia</button><button class="help">ⓘ Cómo jugar</button></nav>`
 if(entering)main.querySelector('header').classList.add('opening')
 controls()
 main.querySelector(".book").onclick=()=>study(main,home,flag,shuffle)
 const manage=()=>showProfiles(main,home,()=>{
  players=roster().length
  quick=false
  localStorage.setItem('quick','no')
  home()
 })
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
 if(b){if(j) level=+b.dataset.i;else players=+b.dataset.i+1;home()}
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
 dialog.innerHTML='<h2>Cómo jugar</h2><p>Gira la ruleta para revelar una pista sobre la bandera secreta. Elige una bandera. Si fallas, queda descartada y pasa el turno.</p><p>Compartan el dispositivo y las pistas. La bandera vale 100 puntos. Después, cada jugador puede ganar 50 puntos si encuentra el país en el mapa. Cada uno confirma una sola respuesta. Jueguen tantas rondas como quieran.</p><p>El modo rápido usa números y no guarda estadísticas. En un torneo todos se enfrentan una vez. Gana quien sume más puntos, incluido el mapa. Si hay empate, se comparte el primer puesto. Las pistas de color se refieren a los colores principales, sin detalles pequeños. Fácil tiene 8 banderas, media 16 y difícil 24.</p><a href="'+publicRoot+'/creditos.txt"  target="_blank" rel="noopener">Créditos</a><button class="primary">Entendido</button>'
 dialog.querySelector('button').onclick=()=>dialog.close();dialog.showModal()
 }
}
home()
const name=i=>team[i]?.name||'Jugador '+(i+1)
const playerLabel=i=>team[i]?'Jugador '+(i+1)+' · '+name(i):name(i)
const rotate=steps=>active[(active.indexOf(turn)+steps)%active.length]
function identify(el,i,text){
 el.textContent=text
 if(team[i])el.prepend(portrait(team[i]))
}
function standings(){
 stopVoice()
 main.innerHTML=`<section class="profiles"><div class="reward">🏆 Torneo completado</div>
 <h1>Clasificación final</h1><div class="ranking"></div>
 <button class="primary">Volver al inicio</button></section>`
 const order=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a])
 const winners=order.filter(i=>scores[i]===scores[order[0]])
 announceStandings(winners,players)
 for(const i of order){
  const row=document.createElement('div')
  const rank=order.findIndex(j=>scores[j]===scores[i])+1
  identify(row,i,(rank===1?'🏆 ':rank+'. ')+playerLabel(i)+' · '+scores[i]+' pts')
  main.querySelector('.ranking').append(row)
 }
 main.querySelector('button').onclick=home
 window.scrollTo(0,0)
}
function next(){
 stopVoice()
 window.scrollTo(0,0)
 active=schedule?schedule[round]:scores.map((_,i)=>i)
 turn=schedule?active[0]:round%players
 round++
 fanfare(round===1?'start':'round')
 introduceRound(round===1,players>1?turn:null)
 target=pick(countries.filter(c=>c!==target))
 board=shuffle([target,...shuffle(countries.filter(c=>c!==target)).slice(0,sizes[level]-1)])
 remaining=questions.map((_,i)=>i)
 clues=[]
 ready=busy=false
 main.innerHTML=`<section class="game"><div class="turn"><button class="back">← Inicio</button> <b class="marquee">${schedule?'Duelo '+round+' de '+schedule.length:'Ronda '+round}</b><div id="score"></div><h2></h2>
 <div class="wheel"><div class="disk">${labels.map((q,i)=>`<b style="transform:rotate(${45*i}deg) translateY(-77px)">${q}</b>`).join('')}</div><button id="spin">Girar</button></div>
 <p role="status"></p><div id="history"></div></div><div class="grid">${board.map(c=>`<button disabled>${flag(c[0])}${c[2]}</button>`).join('')}</div></section>`
 controls()
 const spin=main.querySelector('#spin'),status=main.querySelector('p'),buttons=main.querySelectorAll('.grid button')
 main.querySelector('.back').onclick=home
 for(const i of active){
  const badge=document.createElement('div')
  identify(badge,i,(team[i]?(i+1)+'. ':'')+name(i)+' · '+scores[i]+' pts')
  main.querySelector('#score').append(badge)
 }
 function update(msg){
 identify(main.querySelector('h2'),turn,'Turno de '+name(turn))
 Array.from(main.querySelector('#score').children).forEach((badge,i)=>badge.classList.toggle('leading',active[i]===turn))
 spin.disabled=ready||busy
 buttons.forEach(b=>b.disabled=!ready||b.classList.contains('out'))
 status.textContent=msg
 }
 update('Gira la ruleta para obtener una pista')
 let angle=0
 spin.onclick=()=>{
 busy=true;update('Buscando una pista…')
 const useful=remaining.filter(i=>board.some((c,j)=>!buttons[j].classList.contains('out')&&questions[i].answer(c)!==questions[i].answer(target)))
 const pool=useful.length?useful:remaining
 const sector=pick([...new Set(pool.map(i=>questions[i].sector))])
 const i=pick(pool.filter(i=>questions[i].sector===sector))
 remaining=remaining.filter(k=>k!==i)
 const rotation=1080-angle%360-sector*45
 angle+=rotation
 spinSound(rotation/45,1.2)
 main.querySelector('.disk').style.transform='rotate('+angle+'deg)'
 setTimeout(()=>{
 if(!spin.isConnected)return
 busy=false;ready=true
 const {ask,answer:resolve}=questions[i]
 const value=resolve(target)
 const clue=ask+' '+value
 readClue([clipKey(ask),clipKey(value)])
 clues.unshift(clue)
 main.querySelector('#history').innerHTML=clues.slice(1).map(q=>'<small>'+q+'</small>').join('')
 update(clue+' · Elige una bandera')
 },1250)
 }
 buttons.forEach((b,i)=>b.onclick=()=>{
 answer(board[i][0],board[i]===target,players>1?rotate(1):null)
 if(board[i]===target){bonus([]);return}
 b.classList.add('out')
 turn=rotate(1)
 ready=!remaining.length
 main.querySelector('#history').innerHTML=clues.map(q=>'<small>'+q+'</small>').join('')
 update('👎 No era '+board[i][2]+'. '+(ready?'Elige otra bandera':'Gira de nuevo'))
 main.querySelector('h2').scrollIntoView({block:'nearest'})
 })
}
function bonus(picks){
 const player=rotate(picks.length)
 const [code,,country]=target
 main.innerHTML=`<section class="handoff">
 <strong class="marquee"></strong>${flag(code)}<h1>${country}</h1>
 <div class="reward">Bonus de mapa · ${bonusPoints} puntos si aciertas</div>
 <h2></h2><p>${players>1?'Pasa el dispositivo y deja que cada persona elija en privado.':'Encuentra el país en el mapa. Tienes un intento.'}</p>
 <button class="primary">Abrir mapa →</button></section>`
 main.querySelector('strong').textContent=picks.length?'Respuesta guardada':name(turn)+' acertó la bandera · +'+flagPoints+' puntos'
 identify(main.querySelector('h2'),player,'Turno de '+playerLabel(player))
 if(picks.length)mapHandoff(player)
 window.scrollTo(0,0)
 main.querySelector('button').onclick=()=>{
  main.innerHTML=`<section class="bonus">
  <div class="reward"></div>
  <h2>${flag(code)} ¿Dónde está ${country}?</h2>
  <p>Elige un país o un punto. Amplía el mapa para distinguir los países pequeños.</p>
  <div class="atlas"><svg role="img" aria-label="Mapa del mundo sin nombres"></svg>
  <div class="map-tools"><button data-zoom="2" aria-label="Acercar">+</button><button data-zoom="0.5" aria-label="Alejar">−</button><button data-zoom="reset">Ver todo</button></div></div>
  <div class="actions"><button class="help">Pasar</button><button class="primary" disabled>Confirmar ubicación</button></div>
  </section>`
  main.querySelector('.reward').textContent=name(player)+' · '+(picks.length+1)+' de '+active.length+' · '+bonusPoints+' pts si aciertas'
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
 const [code,id,country,region,capital,language]=target
 const fact=roundFact(target)
 const land=world.features.find(f=>+f.id===id)
 const projection=geoNaturalEarth1().fitSize([500,260],world),path=geoPath(projection)
 const [x,y]=projection([...target[7]].reverse())
 main.innerHTML=`<section class="result"><div class="country"><h2></h2>${flag(code)}<h1>${country}</h1>${region}<div class="totals" role="status"></div></div>
 <div class="discovery"><svg viewBox="0 0 500 260"><path fill="#9bcac9" stroke="white" stroke-width=".6" d="${path(world)}"/><path fill="#f14936" d="${land?path(land):''}"/><circle cx="${x}" cy="${y}" r="3" fill="#f14936"/><circle cx="${x}" cy="${y}" r="13" stroke="#f14936" fill="none" stroke-width="2"/></svg>${factCard(target,fact.topic)}</div>
 <div class="facts">${['ps','nr','ch'].includes(code)?'Sede de gobierno':'Capital'} · ${capital}<br>Un idioma · ${language}<br><button id="replay">▶ Escuchar · ${fact.title}</button><button class="primary">Siguiente ronda →</button><button class="help">Volver al inicio</button></div></section>`
 const allCorrect=outcomes.every(o=>o.correct)
 for(const {player,place,correct,bonus} of outcomes){
  const row=document.createElement('div')
  const guess=countries.find(c=>c[0]===place)?.[2]
  row.className=correct?'hit':place?'miss':'pass'
  const verdict=correct?'✓ Acierto':place?'✗ Incorrecto':'Pasó'
  const label=document.createElement('b')
  label.textContent=name(player)+' · '+scores[player]+' pts en total'
  row.append(label,document.createElement('br'), 'Mapa · '+verdict+(guess?' · '+guess:'')+' · +'+bonus+' pts')
  main.querySelector('.totals').append(row)
 }
 if(allCorrect)fanfare('finish')
 controls(code,fact.clips)
 readClue(fact.clips)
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
 main.querySelector('h2').textContent='Bandera · '+name(turn)+' · +'+flagPoints+' pts'
 const advance=main.querySelector('.primary')
 const last=schedule&&round===schedule.length
 if(schedule)advance.textContent=last?'Ver clasificación →':'Siguiente duelo →'
 advance.onclick=last?standings:next
 main.querySelector('.help').onclick=home
 window.scrollTo(0,0)
}
