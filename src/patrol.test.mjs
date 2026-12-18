import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {itinerary,positionAt,hullContact} from './crossings.mjs'
import {byId,openLane,progress} from './voyage.mjs'
import {reports,restoreFronts,repel,advanceFronts} from './fronts.mjs'
import {dispatch,dismiss,runPatrols,wingForRaid,tracked,distance} from './patrol.mjs'
import {FollowUp} from './actions.mjs'

for(const supply of [true,false]){
 const direct=itinerary(supply,'squall'),outer=itinerary(supply,'outer')
 assert(outer.duration>direct.duration&&direct.waves<outer.waves)
 for(const site of supply?['salvage','east','hunt','endless','race','escort'].map(id=>byId[id]):[byId.escort]){
  for(const f of [0,1]){
   const a=positionAt(direct,site,direct.duration*f),b=positionAt(outer,site,outer.duration*f)
   assert(distance(a,b)<1e-6)
  }
  for(const plan of [direct,outer]){
   for(let i=0;i<=120;i++){
    const t=plan.duration*i/120
    const q=positionAt(plan,site,t),next=positionAt(plan,site,t+.0001)
    assert(!openLane(q.x,q.z))
    if(i<120){
     assert(Math.abs((next.x-q.x)*10000-q.vx)<.001)
     assert(Math.abs((next.z-q.z)*10000-q.vz)<.001)
    }
    const ship={position:{x:q.x,z:q.z,y:0},userData:{heading:q.yaw}}
    assert(hullContact(ship,{x:q.x+15*Math.cos(q.yaw),z:q.z-15*Math.sin(q.yaw),y:3},supply))
    assert(!hullContact(ship,{x:q.x+11*Math.sin(q.yaw),z:q.z+11*Math.cos(q.yaw),y:3},supply))
   }
  }
 }
}
const f=restoreFronts()
dispatch(f,byId.east);dispatch(f,byId.east)
assert.equal(f.patrols.length,1)
for(let i=0;i<500;i++){
 advanceFronts(f,.1,byId)
 runPatrols(f,reports(f,byId),byId,.1)
}
const raid=reports(f,byId)[0]
assert(wingForRaid(f,raid,raid))
assert(!wingForRaid(f,raid,byId.haven))
assert.deepEqual(progress(JSON.parse(JSON.stringify({fronts:f}))).fronts,f)
repel(f,0)
runPatrols(f,reports(f,byId),byId,.1)
assert.equal(tracked(f).target,'salvage')
dismiss(f,'east')
assert(!tracked(f)&&!f.patrols.length)
dispatch(f,byId.east);f.fallen.push('east')
runPatrols(f,[],byId,.1)
assert(!tracked(f)&&!f.patrols.length)
assert.deepEqual(restoreFronts({patrols:[null,{home:'haven',x:1,z:1},{home:'east',x:'a',z:2}]}),restoreFronts())
const pair=new FollowUp(),p=new Vector3(),ship={position:new Vector3(120,0,0)}
const foe=(x,extra={})=>({h:1,o:{position:new Vector3(x,0,0)},...extra})
const foes=[foe(3,{titan:true}),foe(4,{shielded:true}),foe(1,{h:0}),foe(90),...Array.from({length:8},(_,i)=>foe((i+1)*10))]
const shots=[foe(96,{life:1,enemy:true}),foe(36,{life:1,enemy:false}),foe(16,{life:0,enemy:true})]
pair.arm(1)
const first=pair.take(1.15,'kai',p,foes,shots,ship)
assert.equal(first.targets.length,6)
assert.equal(first.targets[0].o.position.x,10)
assert(!first.rescue&&!first.clear.length)
assert(!pair.take(1.2,'kai',p,foes,shots))
pair.arm(3)
const second=pair.take(4.59,'rin',p,foes,shots,ship)
assert(second.rescue&&second.targets.includes(foes[3]))
assert.deepEqual(second.clear,[shots[0]])
pair.arm(5);assert(!pair.take(6.61,'rin',p,foes,shots))
console.log('Both crossings, local hull contact, patrol assignment and joint attacks passed')
