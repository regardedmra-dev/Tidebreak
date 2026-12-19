import assert from 'node:assert/strict'
import {foundation,thigh,sleeve,shapeBody,insert,sections} from './anatomy'

const landmarks=[[0,.8],[1,.2],[2,.6],[3,.85]]
const sampled=sections(landmarks,8)
for(const [y,width] of sampled){
 const j=Math.min(2,Math.floor(y))
 assert(width>=Math.min(landmarks[j][1],landmarks[j+1][1])-1e-8)
 assert(width<=Math.max(landmarks[j][1],landmarks[j+1][1])+1e-8)
}
function inspect(part,rescue,side=1){
 const vertices=[]
 function loft(rows,material,n,style){
  let last=-1
  for(const [y,w,d,z,x] of rows){
   assert(y>last&&w>0&&d>0)
   last=y
   for(let k=0;k<n;k++){
    const a=k*2*Math.PI/n
    vertices.push(...style([x+w*Math.sin(a),y,z+d*Math.cos(a)],a))
   }
  }
 }
 if(part==='leg')thigh(loft,0,side,rescue)
 if(part==='arm')sleeve(loft,0,rescue,side)
 if(part==='trunk')foundation(loft,0,rescue)
 shapeBody(vertices,part,rescue,side)
 assert(vertices.every(Number.isFinite))
 return vertices
}
for(const rescue of [false,true]){
 for(const part of ['arm','leg']){
  const left=inspect(part,rescue,-1),right=inspect(part,rescue,1)
  assert.equal(left.length,right.length)
  const sum=arr=>arr.reduce((total,v,i)=>i%3===0?total+v:total,0)
  assert(Math.abs(sum(left)+sum(right))<1e-6)
 }
}
assert.notDeepEqual(inspect('trunk',false),inspect('trunk',true))
for(const id of [0,3,8,9]){
 const pos=[],triangles=[],colors=[],cloth=[]
 insert(id,1,pos,triangles,colors,cloth,()=>[1,1,1],0)
 assert(triangles.length>0&&triangles.every(i=>i>=0&&i<pos.length/3))
 assert.equal(colors.length,pos.length)
 assert.equal(cloth.length,pos.length)
}

import {strapPoint} from './anatomy'
// The two rims must close, and the same point on the binding must always
// lie outside the underlying profile before the shared deformation.
for(const rescue of [false,true]){
 const belt=strapPoint(rescue)
 for(const height of [0,.25,.5,.75,1]){
  const a=belt(0,height),b=belt(2*Math.PI,height)
  assert(Math.hypot(...a.map((x,k)=>x-b[k]))<1e-8)
 }
 for(let j=0;j<128;j++){
  const angle=2*Math.PI*j/128
  const panel=belt(angle,.5),edge=belt(angle,.5,-.01)
  assert(panel.every(Number.isFinite))
  assert(belt(angle,0)[1]<panel[1]&&panel[1]<belt(angle,1)[1])
  assert(Math.abs(Math.hypot(panel[0]-edge[0],panel[2]-edge[2])-.01)<1e-7)
 }
}
