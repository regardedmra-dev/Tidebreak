// Bundle using esbuild for Node, like the game build resolves Three.js imports.
import assert from 'node:assert/strict'
import * as T from 'three'
import {cutNormal,makeBlade} from './blade'
import {makeWreckage} from './wreckage'
import {sea} from './surf.mjs'

const s=new T.Scene(),p=new T.Vector3(),fx={streak(){},pulse(){}}
const wreck=makeWreckage(s)
for(const slope of [-.28,0,.28]){
 const n=cutNormal(0,slope)
 const o=new T.Mesh(new T.BoxGeometry(4,4,4),new T.MeshBasicMaterial())
 wreck.split({o,kind:'box'},0,{melee:true,normal:n})
 wreck.draw(0,p,fx)
 assert.equal(s.children.length,3)
 const bounds=s.children.map(mesh=>{
  const matrix=new T.Matrix4()
  mesh.getMatrixAt(0,matrix)
  const pos=mesh.geometry.attributes.position,dist=[]
  for(let i=0;i<pos.count;i++)dist.push(new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(matrix).dot(n))
  return [Math.min(...dist),Math.max(...dist)]
 })
 for(let i=1;i<3;i++)assert(Math.abs(bounds[i][0]-bounds[i-1][1])<.01)
 wreck.clear()
}
const blade=makeBlade(s,fx,()=>{})
blade.impact(1,75)
assert.equal(blade.consume(.05),0)
assert(Math.abs(blade.consume(.05)-.025)<1e-6)
blade.begin(0)
blade.cancel()
blade.release(1,p,0,0)
assert.equal(blade.pose(1,0),null)
const original=sea(8,0,1).h
p.y=sea(0,0,0).h
blade.splash(p,0,2)
assert(sea(8,0,1).h>original+.9)
blade.clear()
assert.equal(sea(8,0,1).h,original)
console.log('Directional cuts, hit stop, charge cancellation and water displacement passed')
const box=new T.Mesh(new T.BoxGeometry(4,4,4),new T.MeshBasicMaterial())
wreck.split({o:box,kind:'box'},0,{melee:true,cross:true,normal:cutNormal(0,.65)})
wreck.draw(0,p,fx)
const parts=s.children.filter(m=>m.isInstancedMesh)
assert.equal(parts.length,4)
for(const m of parts){
 assert(m.geometry.attributes.seam.array.includes(1))
 assert.equal(m.instanceColor.getX(0),1)
}
for(let i=1;i<60;i++)wreck.draw(i*.1,p,fx)
for(const m of parts)assert.equal(m.instanceColor.getX(0),0)
wreck.draw(25,p,fx)
assert(!s.children.some(m=>m.isInstancedMesh))
console.log('Four-piece cross, seam cooling and cleanup passed')
wreck.clear()
const live=new T.Group()
live.add(box)
live.position.set(0,4,-12)
s.add(live)
const foe={o:live,h:30,stun:0,fly:true,kind:'training'}
wreck.sever(foe,0)
assert(!foe.fly&&foe.air.slam&&foe.lost===1&&!box.visible)
wreck.sever(foe,0)
assert.equal(foe.shell.children.filter(m=>m.visible).length,1)
const count=()=>s.children.reduce((n,m)=>n+(m.isInstancedMesh?m.count:0),0)
for(let i=0;i<40;i++)wreck.draw(i/10,p,fx)
assert.equal(count(),2)
const swing={start:4,ready:5,move:[2,'TEST',1,100,50],index:2,yaw:0}
for(let i=0;i<80;i++){
 const t=4+i*.01
 wreck.recut(t,p,swing,{flash(){}})
 wreck.draw(t,p,fx)
}
assert.equal(count(),4)
wreck.split(foe,5,{melee:true})
wreck.draw(5,p,fx)
assert.equal(count(),7)
wreck.draw(7,p,fx)
wreck.draw(28,p,fx)
assert.equal(count(),0)
console.log('Progressive damage, flyer crash, second cut and cleanup passed')
