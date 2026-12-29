import '@fontsource-variable/nunito'
import {controls,stopVoice,answer,spinSound,readClue} from './audio.js'
import atlas from 'world-atlas/countries-110m.json'
import {feature} from 'topojson-client'
import {geoPath,geoOrthographic,geoNaturalEarth1} from 'd3-geo'

const world=feature(atlas,atlas.objects.countries)
const sizes=[8,16,24]
import {questions,labels,clipKey} from './questions.mjs'
import countries from './countries.json'
let quick=true
const main=document.querySelector('main'), dialog=document.querySelector('dialog')
const flag=c=>`<img alt="" src="${new URL(`./assets/banderas/${c}.svg`,import.meta.url).href}">`
const globe=geoPath(geoOrthographic().scale(69).translate([75,75]).rotate([33,-15]))
const art=`<div class="art"><svg viewBox="0 0 500 166" aria-hidden="true">
<path d="M18 104 Q60 19 132 78 C193 137 87 145 136 94 S280 134 371 83 Q451 41 481 91" stroke="#68baba" stroke-width="3" stroke-dasharray="6 8" fill="none"/>
<g transform="translate(175 8)"><circle cx="75" cy="77" r="74" fill="white"/><circle cx="75" cy="75" r="69" fill="#44bdf5"/><path d="${globe(world)}" fill="#75da83"/><path d="M12 46 A69 69 0 0 0 138 103 Q42 163 12 46" fill="#114685" opacity=".17"/></g></svg>
${['jp','br','fr','ca'].map(flag).join('')}</div>`
const icon=(n)=>`<svg width="27" height="24" viewBox="0 0 30 24" fill="currentColor">${n<2?[...(n?[9,21]:[15])].map(x=>`<circle cx="${x}" cy="${y}" r="3" fill="#f14936"/><circle cx="${x}" cy="6" r="5"/><path d="M${x-7} 22v-3a7 7 0 0 1 14 0v3Z"/>`).join(''):[...Array(n-1)].map((_,i)=>`<rect rx="2" x="${15-(n-1)*4+i*8}" y="${14-i*6}" width="6" height="${8+i*6}"/>`).join('')}</svg>`
let players=1,level=0,names=['','','',''],scores,turn,round,board,target,clues,remaining,ready,busy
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
 stopVoice()
 main.innerHTML=`<header>${art}<h1>Adivina la <span>Bandera</span></h1></header>
 <form><label>Jugadores</label>${group(['1','2','3','4'],players-1,0)}
 <label class="quick"><input type="checkbox" ${quick?'checked':''}> Modo rápido · usar números</label>
 <div class="names" ${quick?'hidden':''}>${names.slice(0,players).map((_,i)=>`<label>Nombre${players>1?' del jugador '+(i+1):''}<input maxlength="18" placeholder="Jugador ${i+1}" autocomplete="off"></label>`).join('')}</div>
 <label>Dificultad</label>${group(['Fácil · 8','Media · 16','Difícil · 24'],level,2)}
 <button class="primary">▶ &nbsp; Jugar</button></form><button class="help">ⓘ &nbsp;Cómo jugar</button>`
 controls()
 main.querySelector('.quick input').onchange=e=>{quick=e.target.checked;home()}
 main.querySelectorAll('.names input').forEach((el,i)=>{el.value=names[i];el.oninput=()=>names[i]=el.value})
 main.querySelectorAll('.choices').forEach((g,j)=>g.onclick=e=>{
 const b=e.target.closest('button')
 if(b){if(j) level=+b.dataset.i;else players=+b.dataset.i+1;home()}
 })
 main.querySelector('form').onsubmit=e=>{e.preventDefault();scores=Array(players).fill(0);turn=0;round=0;target=null;next()}
 main.querySelector('.help').onclick=()=>{
 dialog.innerHTML='<h2>Cómo jugar</h2><p>Gira la ruleta para revelar una pista sobre la bandera secreta. Elige una bandera. Si fallas, queda descartada y pasa el turno.</p><p>Compartan el dispositivo y las pistas. Cada acierto vale 100 puntos. Jueguen tantas rondas como quieran.</p><p>El modo rápido identifica a los jugadores por número. Las pistas de color se refieren a los colores principales, sin detalles pequeños. Fácil tiene 8 banderas, media 16 y difícil 24.</p><a href="/creditos.txt" target="_blank" rel="noopener">Créditos</a><button class="primary">Entendido</button>'
 dialog.querySelector('button').onclick=()=>dialog.close();dialog.showModal()
 }
}
home()
const name=i=>(!quick&&names[i].trim())||'Jugador '+(i+1)
function next(){
 stopVoice()
 window.scrollTo(0,0)
 turn=round++%players
 target=pick(countries.filter(c=>c!==target))
 board=shuffle([target,...shuffle(countries.filter(c=>c!==target)).slice(0,sizes[level]-1)])
 remaining=questions.map((_,i)=>i)
 clues=[]
 ready=busy=false
 main.innerHTML=`<section class="game"><div class="turn"><button class="back">← Inicio</button> Ronda ${round}<div id="score"></div><h2></h2>
 <div class="wheel"><div class="disk">${labels.map((q,i)=>`<b style="transform:rotate(${45*i}deg) translateY(-77px)">${q}</b>`).join('')}</div><button id="spin">Girar</button></div>
 <p role="status"></p><div id="history"></div></div><div class="grid">${board.map(c=>`<button disabled>${flag(c[0])}${c[2]}</button>`).join('')}</div></section>`
 controls()
 const spin=main.querySelector('#spin'),status=main.querySelector('p'),buttons=main.querySelectorAll('.grid button')
 main.querySelector('.back').onclick=home
 main.querySelector('#score').textContent=scores.slice(0,players).map((s,i)=>name(i)+' · '+s+' pts').join('   |   ')
 function update(msg){
 main.querySelector('h2').textContent='Turno de '+name(turn)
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
 answer(board[i][0],board[i]===target,players>1?(turn+1)%players:null)
 if(board[i]===target){scores[turn]+=100;result();return}
 b.classList.add('out')
 turn=(turn+1)%players
 ready=!remaining.length
 main.querySelector('#history').innerHTML=clues.map(q=>'<small>'+q+'</small>').join('')
 update('👎 No era '+board[i][2]+'. '+(ready?'Elige otra bandera':'Gira de nuevo'))
 main.querySelector('h2').scrollIntoView({block:'nearest'})
 })
}
function result(){
 const [code,id,country,region,capital,language]=target
 const land=world.features.find(f=>+f.id===id)
 const projection=geoNaturalEarth1().fitSize([500,260],world),path=geoPath(projection)
 const [x,y]=projection([...target[7]].reverse())
 main.innerHTML=`<section class="result"><div class="country"><h2></h2>${flag(code)}<h1>${country}</h1>${region}</div>
 <svg viewBox="0 0 500 260"><path fill="#9bcac9" stroke="white" stroke-width=".6" d="${path(world)}"/><path fill="#f14936" d="${land?path(land):''}"/><circle cx="${x}" cy="${y}" r="3" fill="#f14936"/><circle cx="${x}" cy="${y}" r="13" stroke="#f14936" fill="none" stroke-width="2"/></svg>
 <div class="facts">${['ps','nr','ch'].includes(code)?'Sede de gobierno':'Capital'} · ${capital}<br>Un idioma · ${language}<br><button id="replay">▶ Escuchar de nuevo</button><button class="primary">Siguiente ronda →</button><button class="help">Volver al inicio</button></div></section>`
 controls(code)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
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
 main.querySelector('h2').textContent='👍 ¡Bien, '+name(turn)+'! +100 puntos'
 main.querySelector('.primary').onclick=next
 main.querySelector('.help').onclick=home
 window.scrollTo(0,0)
}
