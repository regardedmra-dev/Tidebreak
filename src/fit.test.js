import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3} from 'three'
import {pelvisBinding,fittedRows} from './fit'
for(const [height,stretch] of [[2.058,1.077],[1.999,1.046]]){
 const hips=[-1,1].map(side=>{
  const hip=new Group()
  hip.position.set(.162*side,1.93*stretch,.03)
  hip.scale.set(.955,stretch,.97)
  return hip
 })
 const torso=new Group(),uniforms={}
 torso.position.y=height
 const update=pelvisBinding(torso,hips,uniforms,height)
 update()
 const [a,b]=uniforms.pelvis.value
 for(const transform of [a,b])transform.elements.forEach((v,i)=>assert(Math.abs(v-Number(i%5===0))<1e-10))
 const local=new Vector3(.026,1.93,.12)
 const points=hips.map(leg=>local.clone().sub(new Vector3(0,1.93,0)).applyMatrix4(leg.matrix))
 for(const turn of [-1,0,1]){
  torso.rotation.set(-.38,turn,.12)
  torso.position.y=height-.09
  hips.forEach((leg,i)=>leg.rotation.set(i?.67:-.29,.15,.04))
  update()
  hips.forEach((leg,i)=>{
   const attached=local.clone().applyMatrix4(uniforms.pelvis.value[i]).sub(new Vector3(0,1.93,0)).applyMatrix4(leg.matrix)
   const desired=points[i].clone().applyMatrix4(new Matrix4().makeTranslation(0,-height,0)).applyMatrix4(torso.matrix)
   assert(attached.distanceTo(desired)<1e-8)
  })
 }
}
const anchors=[[2,.28,.18],[2.3,.2,.13],[2.62,.27,.21]]
const fitted=fittedRows(anchors)
anchors.forEach((row,i)=>assert.deepEqual(fitted(i),row))

import {shoulderBinding} from './fit'
// Verify the shoulder anchor follows the socket through the swing, with
// the wrist free to rotate independently below the blend region.
for(const [width,scale] of [[.308,[.864,1.066,.926]],[.306,[.924,1.059,.937]]]){
 const arms=[-1,1].map(side=>{
  const joint=new Group()
  joint.position.set(side*width,2.703,0)
  joint.scale.set(...scale)
  return joint
 })
 const uniforms={},update=shoulderBinding(arms,uniforms)
 const origin=new Vector3(0,2.703,0),test=new Vector3(.065,2.664,.025)
 const bind=arms.map(arm=>test.clone().sub(origin).applyMatrix4(arm.matrix))
 for(const turn of [-.86,.05,1.35]){
  arms.forEach((arm,i)=>arm.rotation.set(turn,.14,i?.35:-.35))
  update()
  arms.forEach((arm,i)=>{
   const p=test.clone().applyMatrix4(uniforms.shoulder.value[i]).sub(origin).applyMatrix4(arm.matrix)
   assert(p.distanceTo(bind[i])<1e-8)
  })
 }
}

import {neckBinding} from './fit'
import {bearing} from './combo.mjs'

// Sweep the full winding angle in both directions with asymmetric legs.
// At the old singularity a leg was almost 180 degrees out of alignment.
for(const [height,stretch,width,offset] of [[2.058,1.077,.162,.042],[1.999,1.046,.161,.021]]){
 const body=new Group(),uniforms={}
 body.position.y=height
 const legs=[-1,1].map(side=>{
  const g=new Group()
  g.position.set(side*width,1.93*stretch,.01)
  g.scale.y=stretch
  return g
 })
 const solve=pelvisBinding(body,legs,uniforms,height)
 const neck=new Group()
 neck.position.set(0,2.935+offset,0)
 neck.scale.set(.948,.941,.961)
 const turn=neckBinding(neck,uniforms)
 const chin=new Vector3(.031,.06,-.073)
 const rest=chin.clone().applyMatrix4(neck.matrix)
 for(let frame=0;frame<=128;frame++){
  const f=frame/128,yaw=bearing(2,f)
  body.rotation.set(-.53,yaw,.24)
  body.position.y=height-.116*Math.sin(f*Math.PI)
  legs.forEach((leg,i)=>leg.rotation.set(i?1.11:-.47,.094*(2*i-1),.15))
  solve()
  const across=legs[1].position.clone().sub(legs[0].position)
  assert(across.distanceTo(new Vector3(2*width,0,0).applyQuaternion(body.quaternion))<1e-9)
  legs.forEach((leg,i)=>{
   assert(leg.quaternion.angleTo(body.quaternion)<1.180001)
   assert(uniforms.pelvis.value[i].determinant()>.99)
  })
  neck.rotation.set(Math.sin(yaw)*.77,yaw*.32,.16)
  turn()
  assert(rest.clone().applyMatrix4(uniforms.throat.value).distanceTo(chin.clone().applyMatrix4(neck.matrix))<1e-9)
  assert(neck.position.clone().applyMatrix4(uniforms.throat.value).distanceTo(neck.position)<1e-9)
 }
}
// The board should rise over the sleeve without shearing the cap.
{
 const arms=[new Group(),new Group()],uniforms={}
 const solve=shoulderBinding(arms,uniforms)
 for(const a of [0,.36,.81,1.23,1.57]){
  arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*a)
  solve()
  arms.forEach((arm,i)=>{
   const board=uniforms.board.value[i]
   const center=new Vector3(0,2.703,0).applyMatrix4(board)
   center.y-=2.703
   center.applyMatrix4(arm.matrix)
   assert(center.y>=(a>1.2?.07:.011))
   assert(Math.abs(board.determinant()-1)<1e-10)
   assert(uniforms.boardNormal.value[i].elements.every(Number.isFinite))
  })
 }
}
