import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scoreRound} from './scoring.mjs'
import countries from './countries.json' with {type:'json'}

test('only a matching map selection earns the bonus for all 195 targets',()=>{
 for(const [target] of countries){
  for(const place of [null,...countries.map(c=>c[0])]){
   const [result]=scoreRound([{player:0,place}],0,target)
   assert.equal(result.points,place===target?150:100)
   assert.equal(result.bonus,place===target?50:0)
  }
 }
})
test('a missed flag, map miss and pass each earn zero for that activity',()=>{
 const outcomes=scoreRound([
  {player:2,place:'fr'},{player:3,place:'cu'},{player:0,place:null},{player:1,place:'br'}
 ],2,'cu')
 assert.deepEqual(outcomes.map(o=>o.points),[100,50,0,0])
 assert.deepEqual(outcomes.map(o=>o.correct),[false,true,false,false])
})
