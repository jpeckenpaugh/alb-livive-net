import atlas from 'world-atlas/countries-50m.json'
import {feature} from 'topojson-client'
import {geoNaturalEarth1,geoPath} from 'd3-geo'
import countries from './countries.json'

const world=feature(atlas,atlas.objects.countries)
const project=geoNaturalEarth1().fitExtent([[12,10],[988,490]],world)
const path=geoPath(project).digits(2)
const shapes=new Map(world.features.map(f=>[Number(f.id),f]))
const points=[]
const borders=countries.map(([code,id,,,,,,coordinates])=>{
 const shape=shapes.get(id)
 // Tiny islands and microstates need a visible target even at world scale.
 if(!shape||path.area(shape)<12){
  const polygons=shape?.geometry.type==='MultiPolygon'
   ?shape.geometry.coordinates.map(coordinates=>({type:'Polygon',coordinates}))
   :[shape]
  const largest=polygons.sort((a,b)=>path.area(b)-path.area(a))[0]
  const [x,y]=largest?path.centroid(largest):project([...coordinates].reverse())
  points.push(`<circle data-place="${code}" cx="${x}" cy="${y}" r="3"/>`)
 }
 return shape?`<path data-place="${code}" d="${path(shape)}"/>`:''
}).join('')

export function mountMap(svg,select){
 svg.innerHTML=borders+points.join('')
 const dots=svg.querySelectorAll('circle')
 let x=0,y=0,zoom=1,choice=null,moved=false
 const fingers=new Map()
 const clamp=(n,max)=>Math.max(0,Math.min(max,n))
 function draw(){
  x=clamp(x,1000-1000/zoom)
  y=clamp(y,500-500/zoom)
  svg.setAttribute('viewBox',[x,y,1000/zoom,500/zoom].join(' '))
  dots.forEach(dot=>dot.setAttribute('r',3/zoom))
 }
 function scale(ratio,px=500,py=250){
  const previous=zoom
  zoom=Math.max(1,Math.min(60,zoom*ratio))
  x+=px*(1/previous-1/zoom)
  y+=py*(1/previous-1/zoom)
  draw()
 }
 const tools=svg.parentNode.querySelector('.map-tools')
 tools.onclick=e=>{
  const action=e.target.dataset.zoom
  if(action==='reset'){zoom=1;draw()}
  else if(action)scale(Number(action))
 }
 function point(e){
  const r=svg.getBoundingClientRect()
  return [(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*500/r.height]
 }
 svg.onwheel=e=>{
  e.preventDefault()
  scale(e.deltaY<0?1.3:1/1.3,...point(e))
 }
 svg.onpointerdown=e=>{
  if(e.button!==0)return
  svg.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,point(e))
  moved=fingers.size>1
 }
 svg.onpointermove=e=>{
  const previous=fingers.get(e.pointerId)
  if(!previous)return
  const current=point(e)
  const dx=current[0]-previous[0],dy=current[1]-previous[1]
  if(!moved&&Math.hypot(dx,dy)<6)return
  moved=true
  fingers.set(e.pointerId,current)
  if(fingers.size===2){
   const other=[...fingers.values()].find(p=>p!==current)
   const distance=p=>Math.hypot(p[0]-other[0],p[1]-other[1])
   scale(distance(current)/Math.max(1,distance(previous)),...other)
  }else{
   x-=dx/zoom;y-=dy/zoom;draw()
  }
 }
 svg.onpointercancel=e=>fingers.delete(e.pointerId)
 svg.onpointerup=e=>{
  if(!fingers.delete(e.pointerId)||moved)return
  const hit=document.elementFromPoint(e.clientX,e.clientY)
  if(!svg.contains(hit)||!hit.dataset.place)return
  choice=hit.dataset.place
  svg.querySelectorAll('.chosen').forEach(el=>el.classList.remove('chosen'))
  svg.querySelectorAll('[data-place="'+choice+'"]').forEach(el=>el.classList.add('chosen'))
  select(choice)
 }
 draw()
}
