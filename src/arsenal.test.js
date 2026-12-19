import assert from 'node:assert/strict'
import {Scene,Vector3,Group} from 'three'
import {capacity,slots,loadArsenal,upgrade,active,spec} from './arsenal.mjs'
import {heavyBattery} from './heavy'
import {turretPair} from './escorts'
import {Oil} from './oil.mjs'
import {loadMounts} from './rounds.mjs'
import {Gunnery} from './gunnery.mjs'
for(const [level,count] of [[0,0],[1,2],[2,2],[3,4],[5,6],[11,6],[12,8],[19,8],[20,10],[30,10]])assert.equal(capacity(level),count)
assert.deepEqual([0,9,10,17,18,30].map(slots),[1,1,2,2,3,3])
const oil=new Oil({wallet:200}),a=loadArsenal({slot:2,orders:[-1,3]})
assert.equal(active(a,0),0);assert.equal(active(a,30),2)
assert.equal(upgrade(oil,a.tuning,0),true)
assert.equal(oil.wallet,170)
assert.equal(spec(a,0).branch,0)
a.mastery[0]=40;a.branch[0]=2
assert.equal(spec(a,0).branch,2)
assert.deepEqual(loadArsenal(JSON.parse(JSON.stringify(a))),a)
const v=(...args)=>new Vector3(...args)
const p=v(),scene=new Scene(),mount=new Group()
scene.add(mount)
const rig={mount:()=>mount,payload:{muzzle:side=>v(side,6,0),fire(){}},kick(){}}
const fx={link(){},flash(){},streak(){},boom(){},pulse(){}}
const spawn=(x,z)=>({o:{position:v(x,2,z)},h:1000,reach:3,velocity:v()})
const first=spawn(0,-35),other=spawn(3,-18)
const foes=[first,other],types=loadMounts([],'pulse')
const fire=()=>{}

const aim=v(0,2,-200)
function check(mode,count,trigger=true,order=-1){
 const commands=loadArsenal({command:mode,orders:[order]})
 const state={a:commands,level:30,limit:count,enabled:true,aim,trigger,hp:1}
 const local=turretPair(rig,10,false,fire)
 const hits=[]
 const incoming={enemy:true,life:2,o:{position:v(0,2,-9)},v:v(0,0,40)}
 for(let i=0;i<60;i++)local.step(.01,i*.01,p,0,foes,[incoming],first,0,types,(type,from,contact,damage,alt,cb,index)=>hits.push({contact,index,t:i}),state)
 return hits
}
assert.equal(check(0,0).length,0)
const focus=check(0,10)
assert.equal(new Set(focus.map(h=>h.index)).size,10)
assert(focus.every(h=>h.contact===first))
assert(check(1,4).every(h=>h.contact.aimOnly))
assert(check(2,4).some(h=>h.contact===other))
assert(check(3,4).some(h=>h.contact.enemy))
assert.equal(check(4,4).length,0)
other.fly=true
assert(check(4,4).every(h=>h.contact===other))
const broad=check(5,10)
assert.equal(broad.filter(h=>h.t===broad[0].t).length,10)
assert.equal(check(6,10,false).length,0)
assert.equal(check(7,10).length,0)
assert(check(7,10,true,0).some(h=>h.index===0))
for(let id=0;id<10;id++)for(const held of [false,true]){
 const a=loadArsenal({bank:[id]}),guns=new Gunnery()
 const h=heavyBattery(scene,fx,{hit:fire},fire,fire)
 const hits=[]
 const data={a,rank:30,p,yaw:0,mark:first,aim:first.o.position.clone(),foes:[first],rig,guns,
 damage(e,n){assert(Number.isFinite(n));hits.push(n)},altitude:2}
 guns.press('R',0)
 for(let j=0;j<240;j++){
  const t=j/60
  if(j===(held?62:4))guns.release('R',t)
  h.step(1/60,t,data);guns.pending.length=0
 }
 assert(hits.length,'no hits '+id+' held '+held)
 assert(a.mastery[id]>0)
 h.gain(100);h.activate(4,24);assert.equal(h.report().drive,0)
 h.activate(4,25);assert(h.step(.02,4.02,data))
 assert(!h.step(.02,12.02,data))
 h.reset()
}
console.log('Zero to ten mounts, eight orders, tap and hold attacks, mastery and overdrive passed')
