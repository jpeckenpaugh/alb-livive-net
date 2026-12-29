export const flagPoints=100
export const bonusPoints=50

export function scoreRound(picks,winner,targetCode){
 return picks.map(({player,place})=>{
  const won=player===winner
  const correct=Boolean(place)&&place===targetCode
  const bonus=correct?bonusPoints:0
  return {player,place,won,correct,bonus,points:(won?flagPoints:0)+bonus}
 })
}
