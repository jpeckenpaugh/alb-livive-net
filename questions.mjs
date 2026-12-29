export const labels=['Color','☰','Estrella','Zona','▥','Capital','Idioma','Letras']
export const questions=['rojo','azul','verde','amarillo','estrellas','franjas horizontales','blanco','franjas verticales','negro'].map((item,i)=>({
 sector:i===4?2:i===5?1:i===7?4:0,
 ask:'¿Tiene '+([4,5,7].includes(i)?'':'color ')+item+'?',answer:c=>c[6].includes(i)?'Sí':'No'
}))
questions.push(
 {sector:3,ask:'¿En qué región del mundo está?',answer:c=>c[3]},
 {sector:5,ask:'¿Con qué letra empieza su capital o sede de gobierno?',answer:c=>c[4][0]},
 {sector:6,ask:'¿Qué idioma se habla en el país?',answer:c=>c[5].split(' y ')[0]},
 {sector:7,ask:'¿Cuántas letras tiene el nombre del país?',answer:c=>c[2].match(/\p{L}/gu).length}
)

export function clipKey(text){
 return 'clue-'+String(text).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9 ]/g,'').replaceAll(' ','-')
}
