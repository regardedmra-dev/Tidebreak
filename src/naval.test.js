import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {navalStep} from './naval'
const V=(...a)=>new Vector3(...a)
const fx={flash(){},streak(){},pulse(){}}
const foe=(x,y,z)=>({o:{position:V(x,y,z)},h:100,fly:y>8})
const track=(e,n)=>e.h-=n
const shot=special=>({special,v:V(0,0,-170),life:3,altitude:0,foam:0,passed:special==='pierce'?new Set():null})
const rows=Array.from({length:5},(_,j)=>foe(0,2,-j*19))
const dart=shot('pierce')
for(const e of rows)if(dart.life>0)navalStep(dart,e.o.position,0,.01,rows,fx,track)
assert.deepEqual(rows.map(e=>e.h),[44,44,44,44,100])
const flyer=foe(6,12,0),neighbor=foe(12,12,0),remote=foe(40,12,0)
navalStep(shot('flak'),V(0,12,0),0,.01,[flyer,neighbor,remote],fx,track)
assert(flyer.h<neighbor.h&&neighbor.h<100&&remote.h===100)
const torp=shot('torpedo'),boat=foe(1,2,0),high=foe(0,19,0)
navalStep(torp,V(),0,.01,[boat,high],fx,track)
assert(boat.h<100&&high.h===100&&torp.life===0)
console.log('Piercing limit, flak proximity and torpedo blast height passed')
