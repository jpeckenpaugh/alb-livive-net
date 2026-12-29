import {approximate,comparison} from './figures.mjs'
import countries from './countries.json'
import facts from './facts.json'
import {controls,stopVoice} from './audio.js'

const all=[...countries].sort((a,b)=>a[2].localeCompare(b[2],'es'))
const byCode=new Map(all.map(c=>[c[0],c]))
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`
const capital=c=>['ps','nr','ch'].includes(c[0])?'Sede de gobierno':'Capital'

function factRows(c){
 const [id]=c
 const {area,population,site,money,tld,near}=facts[id]
 return [
  ['site',...(site?['Patrimonio mundial',`${site[0]} · inscripción en ${site[1]}`]:['Moneda',`Se usa el ${money}.`])],
  ['geo','Geografía',near?'Comparte una frontera terrestre con '+byCode.get(near)[2]+'.':'El mar rodea su territorio.'],
  ['pop',...(population?['Población en 2023',approximate(population,'habitantes')]:['Moneda','Se usa el euro.'])],
  ['area','Superficie',approximate(area,'km²')],
  ['web','Internet','Su dominio territorial es '+tld+'.']
 ]
}

let lastTopic
export function roundFact(c){
 const choices=factRows(c).filter(([topic])=>topic!==lastTopic)
 const [topic,title]=choices[Math.floor(Math.random()*choices.length)]
 lastTopic=topic
 const code=c[0]
 const clips=topic==='geo'?geography(code):['fact-'+topic+'-'+code]
 return {topic,title,clips}
}

export function factCard(c,highlight){
 const [id]=c
 const {site,population}=facts[id]
 const rows=factRows(c)
 return `<article class="learn"><h3>Cinco datos de ${c[2]}</h3>
 ${rows.map(([topic,title,detail])=>`<div${topic===highlight?' class="featured"':''}><b>${title}</b> ${detail}</div>`).join('')}
 <details><summary>Fuentes</summary>
 ${site?link('https://whc.unesco.org/en/list/'+site[2]+'/','UNESCO'):''}
 ${population?link('https://data.worldbank.org/indicator/SP.POP.TOTL?locations='+id.toUpperCase(),'Banco Mundial'):''}
 ${link('https://github.com/mledoze/countries','World Countries')}
 </details></article>`
}

function geography(id){
 const {near}=facts[id]
 return near?['geo-border',near]:['geo-island']
}

export function study(main,home,flag,shuffle){
 let query='',region='',list=all,scroll=0
 function screen(html){
  stopVoice()
  main.innerHTML='<section class="study">'+html+'</section>'
  window.scrollTo(0,0)
 }
 function browse(){
  screen(`<nav><button class="back">← Inicio</button><button class="manage quiz">Verdadero o falso →</button></nav>
   <h1>Enciclopedia</h1>
   <div class="filters"><input type="search" aria-label="Buscar país o capital" placeholder="Buscar país o capital">
   <select aria-label="Región"><option value="">Todas las regiones</option>
   ${[...new Set(all.map(c=>c[3]))].sort((a,b)=>a.localeCompare(b,'es')).map(r=>`<option>${r}</option>`).join('')}</select></div>
   <p class="count" role="status"></p><div class="shelf"></div>`)
  main.querySelector('.back').onclick=home
  main.querySelector('.quiz').onclick=()=>quiz()
  const search=main.querySelector('input'),filter=main.querySelector('select')
  search.value=query
  filter.value=region
  function refresh(){
   query=search.value
   region=filter.value
   list=all.filter(c=>(!region||c[3]===region)&&normalize(c[2]+' '+c[4]).includes(normalize(query.trim())))
   main.querySelector('.count').textContent=list.length?list.length+(list.length===1?' país':' países'):'Sin resultados. Prueba con otro nombre o región.'
   main.querySelector('.quiz').disabled=!list.length
   main.querySelector('.shelf').innerHTML=list.map((c,i)=>`<button data-index="${i}">${flag(c[0])}<b>${c[2]}</b><em>${c[4]}</em></button>`).join('')
  }
  search.oninput=filter.onchange=refresh
  main.querySelector('.shelf').onclick=e=>{
   const button=e.target.closest('button')
   if(button){scroll=window.scrollY;detail(+button.dataset.index)}
  }
  refresh()
  window.scrollTo(0,scroll)
 }
 function detail(i){
  const c=list[i]
  screen(`<nav><button class="back">← Enciclopedia</button><b>${i+1} de ${list.length}</b></nav>
   <div class="spread"><div>${flag(c[0])}<h1>${c[2]}</h1><p>${c[3]}</p>
   <p>${capital(c)} · ${c[4]}<br>Un idioma · ${c[5]}</p>
   <button id="replay">▶ Escuchar país y capital</button></div>${factCard(c)}</div>
   <nav><button class="prev">← Anterior</button><button class="next">Siguiente →</button></nav>`)
  main.querySelector('.back').onclick=browse
  const prev=main.querySelector('.prev'),next=main.querySelector('.next')
  prev.disabled=i===0
  next.disabled=i===list.length-1
  prev.onclick=()=>detail(i-1)
  next.onclick=()=>detail(i+1)
  controls(c[0])
 }
 function quiz(){
  const deck=shuffle(list).slice(0,5)
  let index=0,score=0
  const types=shuffle(['area','region','domain','population','flag','capital'])
  function ask(){
   const c=deck[index],f=facts[c[0]]
   const other=all.filter(x=>x[3]!==c[3])
   const alt=other[Math.floor(Math.random()*other.length)]
   const truth=Math.random()<.5
   const option=truth?c:alt
   let type=types[index]
   if(type==='population'&&!f.population)type='area'
   if(type==='area'&&f.site&&Math.random()<.6)type='heritage'
   const statements={
    capital:[`Su ${capital(c).toLowerCase()} es ${option[4]}.`,`Su ${capital(c).toLowerCase()} es ${c[4]}.`],
    heritage:f.site&&[`«${f.site[0]}» se inscribió en la Lista del Patrimonio Mundial en ${Number(f.site[1])-(truth?0:10)}.`,`La UNESCO inscribió «${f.site[0]}» en ${f.site[1]}.`],
    area:comparison(f.area,'km²','Su superficie es de ',truth),
    region:[`Está en ${option[3]}.`,`Está en ${c[3]}.`],
    domain:[`Su dominio territorial es ${facts[option[0]].tld}.`,`Su dominio territorial es ${f.tld}.`],
    population:f.population&&comparison(f.population,'habitantes','En 2023 tenía ',truth),
    flag:[`Esta bandera representa a ${option[2]}.`,`Es la bandera de ${c[2]}.`]
   }
   const [claim,correct]=statements[type]
   screen(`<nav><button class="back">← Enciclopedia</button>Pregunta ${index+1} de ${deck.length}</nav>
    <div class="question">${flag(c[0])}<h2>${type==='flag'?'¿De quién es la bandera?':c[2]}</h2>
    <p>${claim}</p><div class="choices"><button>Verdadero</button><button>Falso</button></div>
    <p role="status"></p><button hidden class="continue">${index+1===deck.length?'Ver resultado':'Siguiente →'}</button></div>`)
   main.querySelector('.back').onclick=browse
   const buttons=main.querySelectorAll('.question .choices button')
   buttons.forEach((btn,i)=>btn.onclick=()=>{
    const right=(i===0)===truth
    if(right)score++
    buttons.forEach(b=>b.disabled=true)
    buttons[truth?0:1].classList.add('right')
    if(!right)btn.classList.add('wrong')
    main.querySelector('[role=status]').textContent=(right?'¡Correcto! ':'La respuesta es '+(truth?'verdadero. ':'falso. '))+correct
    const advance=main.querySelector('.continue')
    advance.hidden=false
    advance.onclick=()=>{
     if(++index<deck.length){ask();return}
     screen(`<h1>${score} de ${deck.length} aciertos</h1><p>Práctica terminada. El marcador de tus partidas no cambia.</p>
     <button class="manage">Practicar otra vez</button> <button class="back">Volver a la enciclopedia</button>`)
     main.querySelector('.manage').onclick=quiz
     main.querySelector('.back').onclick=browse
    }
   })
  }
  ask()
 }
 browse()
}
