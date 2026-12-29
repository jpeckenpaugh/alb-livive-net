const spanish=new Intl.NumberFormat('es-ES',{useGrouping:'always'})
export const rounded=n=>Number(n.toPrecision(2))

export function quantity(n,unit){
 if(n<1e6)return spanish.format(n)+' '+unit
 const millions=n/1e6
 return (millions===1?'1 millón':spanish.format(millions)+' millones')+' de '+unit
}

export function approximate(n,unit){
 return 'aproximadamente '+quantity(rounded(n),unit)
}

// A quiz boundary must never equal the estimate shown in the explanation.
export function comparison(n,unit,prefix,truth){
 const estimate=rounded(n)
 const base=10**Math.floor(Math.log10(estimate))
 const threshold=estimate===2*base?base:2*base
 const relation=truth===(n>threshold)?'más de ':'menos de '
 return [prefix+relation+quantity(threshold,unit)+'.',prefix+approximate(n,unit)+'.']
}
