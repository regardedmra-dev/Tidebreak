import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Combo,moves} from './combo.mjs'
import {Style,ranks} from './style.mjs'
import {sea,trench} from './surf.mjs'
for(const seq of Object.keys(moves)){
 const c=new Combo()
 for(const key of seq)c.queue(1,key)
 let now=1
 for(const key of seq){
  assert(c.step(now,false,0,new Vector3(),null,[]))
  now=c.ready+.005
 }
 assert.equal(c.chain,seq)
 assert.equal(c.move,moves[seq])
 assert(!c.step(now,false,0,new Vector3(),null,[]))
 c.queue(now+1,'R')
 c.step(now+1,false,0,new Vector3(),null,[])
 assert.equal(c.chain,'R')
}
const style=new Style()
assert.equal(style.bonus,1)
for(let i=0;i<30;i++)style.hit(i,i%2?'Gun':'Sweep',!!(i%2))
assert.equal(ranks[style.tier],'SSS')
assert.equal(style.bonus,1.3)
style.hurt()
assert.equal(style.tier,5)
style.step(40,20)
assert.equal(style.score,0)
const water=t=>[sea(0,-30,t).h,sea(6,-30,t).h]
const original=water(1),closed=water(2)
trench.set([0,0,0,0])
assert(water(1)[0]<original[0]-4)
assert(water(1)[1]>original[1]+2)
assert.deepEqual(water(2),closed)
console.log('Attack branches, rank bonus, damage penalty, decay and ocean recovery passed')
