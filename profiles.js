import {publicRoot} from './static.js'
const key='banderas.profiles.v1'
const saved=JSON.parse(localStorage.getItem(key)||'{}')
const profiles=saved.profiles||[]
let selected=saved.selected||[]
export function roster(){
 return selected.map(id=>profiles.find(p=>p.id===id)).filter(Boolean)
}
function save(){
 localStorage.setItem(key,JSON.stringify({profiles,selected}))
}
export function portrait(person){
 const image=new Image()
 image.src=publicRoot+'/avatars/'+person.avatar+'.svg'
 image.className='portrait'
 image.alt=''
 return image
}
export function record(person,{won,correct,points}){
 if(!person)return
 person.rounds++
 person.wins+=Number(won)
 person.maps+=Number(correct)
 person.points+=points
 save()
}
function editor(person,done){
 const dialog=document.querySelector('dialog')
 let avatar=person?.avatar??profiles.length%24
 dialog.innerHTML=`<form class="editor">
 <h2>${person?'Editar perfil':'Nuevo perfil'}</h2>
 <label>Nombre<input required maxlength="18" autocomplete="off" placeholder="Tu nombre"></label>
 <p>Elige un avatar</p><div class="faces"></div>
 <button class="primary">Guardar perfil</button><button type="button" class="help">Cancelar</button></form>`
 const input=dialog.querySelector('input')
 input.value=person?.name||''
 input.oninput=()=>input.setCustomValidity('')
 const faces=dialog.querySelector('.faces')
 for(let i=0;i<24;i++){
  const button=document.createElement('button')
  button.type='button'
  button.setAttribute('aria-label','Avatar '+(i+1))
  button.setAttribute('aria-pressed',avatar===i)
  button.append(portrait({avatar:i}))
  button.onclick=()=>{
   faces.children[avatar].setAttribute('aria-pressed',false)
   avatar=i
   button.setAttribute('aria-pressed',true)
  }
  faces.append(button)
 }
 dialog.querySelector('.help').onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const name=input.value.trim()
  if(!name||profiles.some(p=>p!==person&&p.name.localeCompare(name,'es',{sensitivity:'accent'})===0)){
   input.setCustomValidity(name?'Ese nombre ya tiene perfil.':'Escribe un nombre.')
   input.reportValidity()
   return
  }
  if(person)Object.assign(person,{name,avatar})
  else{
   const id=crypto.randomUUID?.()??String(Date.now())
   profiles.push({id,name,avatar,rounds:0,wins:0,maps:0,points:0})
   if(selected.length<4)selected.push(id)
  }
  save()
  dialog.close()
  done()
 }
 dialog.showModal()
}
export function showProfiles(main,back,apply){
 const draft=[...selected]
 function render(){
  main.innerHTML=`<section class="profiles">
  <button class="back">← Inicio</button>
  <h1>Mis jugadores</h1>
  <p>Elige hasta 4 perfiles. El historial se guarda en este navegador.</p>
  <button class="create">＋ Nuevo perfil</button>
  <div class="people"></div><p class="reward"></p>
  <button class="primary"></button></section>`
  main.querySelector('.back').onclick=()=>{selected=draft;save();back()}
  main.querySelector('.create').onclick=()=>editor(null,render)
  for(const person of [...profiles].sort((a,b)=>b.points-a.points)){
   const row=document.createElement('div')
   row.className='person'
   row.innerHTML='<button class="choose"><div><b></b><div class="stats"></div></div><strong></strong></button><button class="edit">Editar</button>'
   const choose=row.querySelector('button')
   choose.prepend(portrait(person))
   const index=selected.indexOf(person.id)
   choose.setAttribute('aria-pressed',index>=0)
   choose.disabled=index<0&&selected.length===4
   row.querySelector('b').textContent=person.name+' · '+person.points+' pts'
   row.querySelector('.stats').textContent='Rondas ganadas · '+person.wins+'/'+person.rounds+' · Aciertos en el mapa · '+person.maps
   row.querySelector('strong').textContent=index<0?'＋':index+1
   choose.onclick=()=>{
    if(index<0)selected.push(person.id)
    else selected.splice(index,1)
    render()
   }
   row.querySelector('.edit').onclick=()=>editor(person,render)
   main.querySelector('.people').append(row)
  }
  main.querySelector('.reward').textContent=selected.length===4?'Para cambiar un jugador, desmarca uno primero.':selected.length+' de 4 seleccionados'
  const use=main.querySelector('.primary')
  use.textContent=selected.length?'Continuar con '+selected.length+(selected.length===1?' jugador':' jugadores'):'Selecciona un perfil'
  use.disabled=!selected.length
  use.onclick=()=>{save();apply()}
 }
 render()
 window.scrollTo(0,0)
}
