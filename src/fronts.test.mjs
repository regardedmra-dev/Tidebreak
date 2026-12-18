import {itinerary,positionAt} from './crossings.mjs'
import assert from 'node:assert/strict'
import {restoreFronts,reports,advanceFronts,repel,reclaim} from './fronts.mjs'
import {byId,progress,openLane} from './voyage.mjs'
import {sea,tideRing,Surfer} from './surf.mjs'

const f=restoreFronts()
assert.deepEqual(progress({anchor:'east',visited:['east']}).fronts,f)
assert.deepEqual(restoreFronts({fallen:['haven','east','east',null],lanes:[{index:-1,elapsed:'a'}]}).fallen,['east'])
assert.equal(reports(f,byId)[0].seconds,112)
assert.deepEqual(advanceFronts(f,56,byId),[])
const half=reports(f,byId)[0]
assert.equal(half.f,.5)
assert.equal(half.x,(byId.escort.x+byId.east.x)/2)
assert.equal(half.z,(byId.escort.z+byId.east.z)/2)
assert.deepEqual(advanceFronts(f,56,byId),['east'])
const saved=progress(JSON.parse(JSON.stringify({fronts:f})))
assert.deepEqual(saved.fronts,f)
reclaim(f,'east')
assert.deepEqual(f.fallen,[])
repel(f,1)
assert.deepEqual(advanceFronts(f,35,byId),[])
assert(reports(f,byId).every(v=>!v.active))
for(let i=0;i<1100;i++){
 advanceFronts(f,1,byId)
 for(const lane of reports(f,byId))if(lane.active)assert(!openLane(lane.x,lane.z))
}
assert(!f.fallen.includes('haven'))
assert.equal(f.fallen.length,6)
for(const id of f.fallen){
 const site=byId[id]
 const plan=itinerary(true,'squall'),convoyTime=plan.duration
 assert.equal(positionAt(plan,site,convoyTime).x-positionAt(plan,site,0).x,175)
 for(let t=0;t<=convoyTime;t++){
  const q=positionAt(plan,site,t)
  assert(!openLane(q.x,q.z))
 }
}
// Match surface slope and the extra lift at the wave crest. No residual
// displacement may survive the encounter.
const base=sea(29,0,1)
tideRing.set([0,0,0,15])
const crest=sea(29,0,1)
assert(Math.abs(crest.h-base.h-15)<.001&&crest.surge>.99)
const d=.0001,x=19,z=15.2,slope=sea(x,z,1)
assert(Math.abs(slope.dx-(sea(x+d,z,1).h-sea(x-d,z,1).h)/(2*d))<1e-6)
assert(Math.abs(slope.dz-(sea(x,z+d,1).h-sea(x,z-d,1).h)/(2*d))<1e-6)
const surf=new Surfer()
surf.press();surf.release()
assert.equal(surf.step(.01,{y:crest.h},crest,0,0,false,false,100,false).event,'Giant launch')
assert.equal(sea(203,0,7).surge,0)
tideRing.fill(0)
assert.deepEqual(sea(29,0,1),base)
console.log('Route timing, occupation, saves, clear lanes, ring lift and slope passed')
