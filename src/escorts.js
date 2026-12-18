import {turretRounds} from './rounds.mjs'
import {intercept} from './gunnery.mjs'
import * as T from 'three'
import {sculpture} from './fleet'
import {pickContact} from './assault.mjs'

const V=(...xyz)=>new T.Vector3(...xyz)
const navy=0x112442,white=0xe8f6ff,steel=0x6985a7
export function turretPair(rig,count,rescue,sound){
 const tint=rescue?0x44f6ff:0xffbc46,paint=rescue?0xff651a:0xe62752
 const base=sculpture((box,gem,tower)=>{
  box(navy,-.58,0,0,1.42,.23,.37)
  box(steel,-.55,.09,0,1.34,.14,.31)
  box(white,-.53,.16,.045,1.03,.08,.24)
  box(paint,-.34,0,.22,.41,.13,.04)
  box(tint,-.9,0,.22,.42,.07,.04)
  tower(navy,0,.23,0,.27,.15,.27)
  tower(tint,0,.3,0,.22,.04,.22)
 })
 const pod=sculpture((box,gem,tower)=>{
  gem(navy,0,0,0,.46,.4,.72)
  box(steel,0,.02,0,.56,.33,.64)
  box(white,0,.18,.02,.5,.15,.6)
  box(navy,0,.06,.35,.4,.27,.1)
  box(tint,0,.08,.41,.31,.085,.04)
  box(paint,0,.26,.07,.16,.032,.56)
  for(const i of [-1,1]){
   box(paint,i*.27,.02,.04,.09,.23,.48)
   box(navy,i*.15,.05,-.59,.15,.15,.72)
   box(white,i*.15,.065,-.57,.17,.17,.33)
   box(tint,i*.15,.05,-.92,.165,.165,.08)
  }
 })
 const mat=new T.MeshBasicMaterial({vertexColors:true}),nodes=[]
 const barrels=sculpture((box,gem,tower)=>{
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   tower(i%2?0xffd469:0x718ba1,.19*Math.cos(a),.19*Math.sin(a),-1.07,.057,1.32,.057,0,Math.PI/2)
  }
  for(const z of [-.86,-1.45])tower(0x233854,0,0,z,.31,.12,.31,0,Math.PI/2)
 })
 const forward=V(0,0,-1)
 for(let j=0;j<count;j++){
  const side=j%2?1:-1,upper=j<2
  const socket=new T.Mesh(base,mat);rig.mount(side).add(socket)
  socket.position.set(upper?1.88:1.78,upper?.59:-.23,.73)
  if(!upper)socket.rotation.x=Math.PI
  const head=new T.Mesh(pod,mat);socket.add(head);head.position.y=.48
  const start=new T.Object3D();head.add(start);start.position.z=-.96
  const rotary=new T.Mesh(barrels,mat);head.add(rotary);rotary.visible=false
  nodes.push({rotary,spin:0,side,head,socket,start,next:.48+j*.085,contact:null})
 }
 const hold=new Set(),axis=V(),origin=V(),rotation=new T.Quaternion()
 let volleys=0,blocks=0,interceptAt=0
 function updateAim(node,dt,type){
  const {socket,head,contact}=node
  if(contact){
   head.getWorldPosition(origin)
   const speed=contact.enemy?292:turretRounds[type].speed
   const lead=intercept(origin,contact.o.position,contact.enemy?contact.v:contact.velocity,speed)
   socket.worldToLocal(axis.copy(lead)).sub(head.position).normalize()
   rotation.setFromUnitVectors(forward,axis)
  }else rotation.identity()
  head.quaternion.slerp(rotation,1-Math.exp(-dt*18))
  return head.quaternion.angleTo(rotation)<.24
 }
 function step(dt,t,p,yaw,foes,shots,locked,altitude,types,launch){
  hold.clear()
  for(const [i,node] of nodes.entries()){
   const type=types[i],rotary=type==='gatling'
   node.rotary.visible=rotary
   node.start.position.z=rotary?-1.74:-.96
   node.spin=T.MathUtils.damp(node.spin,rotary&&node.contact?29:0,9,dt)
   node.rotary.rotation.z+=node.spin*dt
   const {side}=node
   let contact=node.contact
   if(!contact||contact.enemy||contact.angry===false||contact.h<=0||contact.shielded||contact.o.position.distanceToSquared(p)>112**2||t>=node.next){
    contact=pickContact(foes,locked,p,hold,side,yaw)
   }
   if(rescue&&t>=interceptAt&&t>=node.next){
    const threat=shots.find(b=>b.enemy&&b.life>0&&b.o.position.distanceToSquared(p)<23*23&&axis.copy(p).sub(b.o.position).dot(b.v)>0)
    if(threat)contact=threat
   }
   node.contact=contact
   if(contact)hold.add(contact)
   if(!updateAim(node,dt,type)||!contact||t<node.next)continue
   const config=turretRounds[type]
   node.next=t+(rescue?.22:.19)*(contact.enemy?1:config.delay)
   if(contact.enemy){interceptAt=t+.66;node.contact=null}
   node.start.getWorldPosition(origin)
   launch(type,origin,contact,rescue?8:10,altitude,()=>blocks++)
   volleys++
   sound(rotary?255:rescue?920:710,rotary?.029:.047,rotary?.003:.006)
  }
 }
 return {step,draw:()=>({volleys,blocks}),hide(){for(const node of nodes)node.contact=null}}
}
