import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Plunge,parryTarget,counter,assistTarget,diveAim} from './actions.mjs'
import {pickContact} from './assault.mjs'
const foe=(x,z,extra={})=>({o:{position:new Vector3(x,3,z)},h:25,...extra})
const p=new Vector3()
const reaver=foe(0,-19,{reaver:true,warn:5,until:5.8,connected:false})
const near=foe(0,0),far=foe(65,0,{command:true}),titan=foe(1,0,{titan:true})
const group=[reaver,near,far,titan]
assert(!parryTarget(group,p,4.74))
assert.equal(parryTarget(group,p,4.76),reaver)
assert(!parryTarget(group,p,5.35))
counter(reaver,group,5)
assert(reaver.stun===2&&reaver.connected&&!reaver.until)
assert(!parryTarget(group,p,5.1))
assert.equal(near.slowUntil,7.6)
assert(!far.slowUntil&&!titan.slowUntil)
const raid=foe(32,-12,{carrier:true}),convoy={position:new Vector3(33,0,0)}
group.push(raid)
assert.equal(assistTarget(1,group,p,far),near)
assert.equal(assistTarget(2,group,p,far,convoy),raid)
assert.equal(assistTarget(3,group,p,null),far)
assert.equal(assistTarget(3,group,p,reaver),reaver)
assert.equal(assistTarget(4,group,p,reaver),null)
assert(!pickContact([titan],titan,p,new Set(),1,0))
assert(!assistTarget(3,[titan],p,titan))
p.y=20
assert.deepEqual(diveAim(p,group,0,far),{x:65,z:0})
assert.deepEqual(diveAim(p,[],0,null),{x:0,z:-32})
const water={h:0},plunge=new Plunge()
plunge.arm(1)
assert(!plunge.begin(2.66,p,water,group,0))
plunge.arm(3)
assert(plunge.begin(3.9,p,water,group,0,reaver))
assert(!plunge.begin(4,p,water,group,0))
const v=new Vector3(),rider={canSkim:h=>h<11}
assert(plunge.steer(rider,p,20,v,true)&&v.z<0)
assert(!plunge.steer(rider,p,7,v,false)&&plunge.skim)
plunge.reset()
plunge.arm(5);plunge.begin(5.1,p,water,group,0)
assert(plunge.steer(rider,p,18,v,false))
assert(plunge.steer(rider,p,7,v,false)&&!plunge.skim)
console.log('Counter timing, slow radius, wingmate priorities, finisher and release timing passed')
