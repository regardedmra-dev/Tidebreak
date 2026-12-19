import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {oilAudio,fallAudio,splashNames} from './oil-audio'
import {makeFalls} from './barrage'
import {makeWreckage} from './wreckage'
import {sea} from './surf.mjs'
const hits=[],play=name=>hits.push(name),audio=fallAudio(play),oil=oilAudio(play)
const p=new Vector3()
for(let i=0;i<8;i++){
 audio.impact(p,i>=4,p)
 audio.step(i*2)
}
assert.deepEqual(hits,splashNames)
hits.length=0
audio.impact(new Vector3(300,0,0),true,p)
audio.step(20)
for(let i=0;i<50;i++)audio.impact(p,false,p)
audio.impact(p,true,p)
audio.step(21)
audio.impact(p,false,p)
audio.step(21.1)
assert.deepEqual(hits,['splashHeavy1'])
oil.draw([{amount:6}])
oil.draw([{amount:14}])
oil.draw([{amount:6},{amount:6}])
assert.deepEqual(hits.slice(1),['oilDraw','oilSurge','oilSurge'])
for(const [fly,height] of [[true,32],[false,4],[false,0]]){
 const scene=new Scene(),fx={pulse(){},streak(){}},wreck=makeWreckage(scene)
 const contacts=[]
 const falls=makeFalls(scene,fx,wreck,(q,heavy)=>contacts.push([q.clone(),heavy]))
 const e={o:new Scene(),swarm:true,kind:'Ray',fly}
 e.o.position.y=sea(0,0,0).h+height
 falls.down(e,0,{melee:!fly})
 assert.equal(contacts.length,height===0?1:0)
 for(let i=1;i<180;i++){
  falls.step(i/60,1/60)
  wreck.draw(i/60,p,fx)
 }
 assert.equal(contacts.length,1)
 assert.equal(contacts[0][1],fly)
}
