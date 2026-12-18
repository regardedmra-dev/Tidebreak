import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {awareness,tune,zoneAt} from './awareness.mjs'
const cfg=tune(),p=new Vector3(0,0,-650)
const group=Array.from({length:40},(_,i)=>({o:{position:new Vector3(50,0,-650),rotation:{}},kind:'Skitter',x:50,z:-650,speed:14,velocity:new Vector3(),id:i,h:1,height:3}))
const run=(safe=false)=>awareness(group,p,1,.01,cfg,safe).active
assert.equal(run(),12)
cfg.zones.Patrol.pack=1
assert.equal(run(),5)
assert.equal(run(true),0)
cfg.kinds.Skitter=20
assert.equal(run(),0)
group[0].alertUntil=5
assert.equal(run(),1)
p.x=290;assert.equal(run(),0)
p.set(0,0,-450);assert.equal(zoneAt(p),'Shelter');assert.equal(run(),0)
p.z=-1000;assert.equal(zoneAt(p),'Survival')
cfg.zones.Survival.sense=500;cfg.kinds.Skitter=110
assert.equal(run(),40)
cfg.zones.Survival.cap=0;assert.equal(run(),0)
console.log('Detection, group alerts, pursuit limits, zones and safe ports passed')
