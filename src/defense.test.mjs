import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {graze,convert} from './defense.mjs'
import {loadMounts} from './rounds.mjs'
const V=(...a)=>new Vector3(...a)
const bullet=x=>({o:{position:V(x,0,-1)},life:2,batched:true,enemy:true,v:V(0,0,13)})
const near=bullet(2.5)
assert(!graze(near,V()))
near.o.position.z=.3
assert(graze(near,V()))
assert(!graze(near,V()))
const direct=bullet(0)
direct.o.position.z=.1
assert(!graze(direct,V()))
const shots=Array.from({length:30},(_,i)=>bullet(i*.3))
const far=bullet(15)
shots.unshift(far)
assert.equal(convert(shots,V(),[{h:10,o:{position:V(0,0,-30)}}],shots[4]),16)
assert(shots[4].converted&&shots[4].v.z<0&&far.enemy)
assert.deepEqual(loadMounts(['pulse','gatling','bad'],'burst'),['pulse','gatling',...Array(8).fill('burst')])
console.log('One award per near miss, hit exclusion, conversion range, cap and loadout migration passed')
