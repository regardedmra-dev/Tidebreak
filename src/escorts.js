import {prefer} from './arsenal.mjs'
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
 const outer=sculpture((box,gem,tower)=>{
  const width=rescue?.33:.47
  box(steel,0,0,.1,.35,.26,1.7)
  gem(white,0,.02,0,width,.24,1.52)
  box(paint,0,0,.32,width*1.72,.14,.92)
  for(const k of [-1,1]){
   box(tint,k*width*.62,.125,.1,.048,.055,1.12)
   gem(navy,k*width*.5,.04,.95,.16,.19,.58)
   box(tint,k*width*.5,.04,1.35,.15,.12,.13)
  }
  if(rescue)gem(white,.28,.18,.55,.08,.55,.39,-.48)
  else for(let j=-1;j<=1;j++)box(navy,j*.19,.2,.11,.145,.1,.52)
  tower(steel,0,.22,-.24,.25,.22,.25)
 })
 const rail=sculpture(box=>{
  box(steel,.5,0,0,1,.135,.15)
  box(tint,.5,.07,0,.94,.032,.065)
 })
 const dish=sculpture((box,gem,tower)=>{
  tower(navy,0,.28,0,.045,.6,.045)
  box(white,0,.55,0,.69,.17,.1);box(tint,0,.55,-.06,.61,.07,.04)
 })
 const rack=sculpture((box,gem)=>{
  for(let j=-1;j<=1;j++){
   box(navy,j*.16,0,0,.145,.19,.8)
   gem(paint,j*.16,0,-.43,.086,.086,.18)
  }
 })
 const emitter=sculpture((box,gem,tower)=>{
  for(let j=0;j<4;j++)tower(j%2?0x61ffdb:navy,0,0,-.68-.16*j,.24,.15,.24,0,Math.PI/2)
  gem(0xafffff,0,0,-1.27,.128,.128,.29)
 })
 const slots=[[1.66,.79,.55],[1.92,-.53,.12],[2.68,.29,1.1],[3.25,1.21,.52],[3.78,-.26,-.16]]
 const forward=V(0,0,-1)
 for(let j=0;j<count;j++){
  const side=j%2?1:-1,index=j>>1,root=new T.Group()
  rig.mount(side).add(root)
  const socket=new T.Mesh(base,mat),arm=new T.Mesh(rail,mat)
  root.add(socket,arm)
  const hull=new T.Mesh(outer,mat);socket.add(hull)
  const radar=new T.Mesh(dish,mat);hull.add(radar);radar.position.set(0,.12,.86)
  const head=new T.Mesh(pod,new T.MeshBasicMaterial({vertexColors:true}));socket.add(head)
  head.position.set(0,.46,-.24)
  const start=new T.Object3D();head.add(start);start.position.z=-.96
  const rotary=new T.Mesh(barrels,mat);head.add(rotary)
  const lens=new T.Mesh(emitter,mat);head.add(lens)
  const launcher=new T.Mesh(rack,mat);head.add(launcher)
  launcher.position.set(0,.38,-.34)
  const solid=[]
  root.traverse(o=>{
   if(!o.isMesh)return
   const ghost=o.material.clone()
   ghost.transparent=true;ghost.opacity=.24;ghost.depthWrite=false
   solid.push([o,o.material,ghost])
  })
  nodes.push({solid,lens,root,arm,hull,radar,launcher,rotary,spin:0,side,head,socket,start,next:0,contact:null,heat:0,kick:0,index})
 }
 const hold=new Set(),axis=V(),origin=V(),rotation=new T.Quaternion()
 let volleys=0,blocks=0,extension=0
 const threats=new Set(),broad=[]
 const cursor={o:{position:V()},h:1,aimOnly:true}
 function pose(n,t,fold,type,hp,drive){
  const {head,socket,arm,index}=n,[x,y,z]=slots[index]
  socket.position.set(.69+(x-.69)*fold,y*(.55+.45*fold),z+2.1*(1-fold)+index*.18)
  arm.scale.x=socket.position.length()
  arm.quaternion.setFromUnitVectors(axis.set(1,0,0),origin.copy(socket.position).normalize())
  socket.scale.setScalar((rescue?.8:.91)*(.6+.4*fold))
  n.radar.rotation.y=t*2.4
  n.rotary.visible=type==='gatling'
  n.lens.visible=type==='laser'
  n.launcher.visible=type==='rockets'
  n.launcher.rotation.x=-.25-.7*n.kick
  n.start.position.z=n.rotary.visible?-1.74:n.lens.visible?-1.49:-.96
  head.position.z=-.24+.24*n.kick
  head.material.color.setRGB(1+n.heat*1.3,1-n.heat*.52,drive?1.8:1-n.heat*.76)
  n.hull.rotation.z=hp<.5&&index%2===0?.43*(1-hp):0
  n.radar.visible=index===0&&hp>.25
  n.hull.rotation.x=drive?-.12:0
  n.hull.scale.y=hp<.25&&index%2===1?.6:1
 }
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
 function step(dt,t,p,yaw,foes,shots,locked,altitude,types,launch,state){
  const {a,level,trigger,aim,drive,melee,hp,enabled,limit}=state
  const focus=locked?.h>0&&!locked.shielded&&locked.o.position.distanceToSquared(p)<200**2?locked:null
  const fallback=focus||(limit&&enabled?prefer(foes,p,a.priority):null)
  cursor.o.position.copy(aim)
  extension=T.MathUtils.damp(extension,melee?.14:drive?1.16:fallback||trigger?1:.52,7,dt)
  hold.clear()
  let air
  threats.clear();broad.length=0
  for(const [i,node] of nodes.entries()){
   node.root.visible=i<limit
   if(!node.root.visible){node.contact=null;continue}
   const type=types[i],rotary=type==='gatling'
   const mode=a.orders[i]<0?a.command:a.orders[i]
   node.kick=Math.max(0,node.kick-dt*6)
   node.heat=drive||state.freeReload?0:Math.max(0,node.heat-dt*(node.hot?.48:.19))
   if(node.heat<.32||drive)node.hot=false
   pose(node,t,mode===7?.22:extension,type,hp,drive)
   node.spin=T.MathUtils.damp(node.spin,rotary&&node.contact?29:0,9,dt)
   node.rotary.rotation.z+=node.spin*dt
   let contact=null
   if(enabled&&!melee&&mode!==7){
    if(drive&&fallback)contact=fallback
    else if(mode===3){
     if(t>=node.next||node.contact?.enemy)contact=shots.find(b=>!threats.has(b)&&b.enemy&&b.life>0&&b.o.position.distanceToSquared(p)<36**2&&axis.copy(p).sub(b.o.position).dot(b.v)>0)
     if(contact)threats.add(contact)
    }else if(mode===2)contact=pickContact(foes,null,p,hold,node.side,yaw)
    else if(mode===4)contact=air??=prefer(foes,p,a.priority,true)
    else if(mode===1)contact=cursor
    else if(mode===6)contact=trigger?(focus||cursor):null
    else contact=focus||(trigger?cursor:fallback)
   }
   node.contact=contact
   if(contact)hold.add(contact)
   const aligned=updateAim(node,dt,type)
   if(!contact||contact.aimOnly&&!trigger||node.hot&&!drive)continue
   if(mode===5&&!drive){broad.push({node,i,aligned});continue}
   if(aligned&&t>=node.next)shoot(node,i)
  }
  if(broad.length&&broad.every(b=>b.aligned&&b.node.next<=t))
   for(const {node,i} of broad)shoot(node,i)
  function shoot(node,i){
   const contact=node.contact,type=types[i],tune=a.tuning[i],config=turretRounds[type]
   const speed=[.74,1,1.32][a.rates[i]]
   node.next=t+Math.max(.046,(rescue?.22:.19)*(contact.enemy?1:config.delay)/(speed*(1+.045*tune)*(drive?1.8:1)))
   if(contact.enemy){node.next=t+.39;node.contact=null}
   node.start.getWorldPosition(origin)
   launch(type,origin,contact,(rescue?8:10)*(1+.08*tune+.03*Math.min(5,Math.floor(a.turretXP[i]/60)))*(level===30?1.15:1)*(level>=8&&['laser','rockets','breaker'].includes(type)?1.18:1),altitude,()=>blocks++,i,
    Math.max(.3,1-.09*tune-(level>=15?.18:0)+(speed-1)*.42),a.color)
   node.kick=1
   node.heat=Math.min(1,node.heat+(drive?0:type==='gatling'?.027:.081)*speed)
   if(node.heat>=1)node.hot=true
   volleys++
   if(i%2===0)sound(type==='gatling'?255:rescue?920:710,.033,.005)
  }
 }
 // Fade only the mounts projected across the aiming reticle.
 function clearSight(camera,enabled){
  for(const node of nodes){
   if(!node.root.visible)continue
   node.socket.getWorldPosition(origin)
   origin.project(camera)
   const fade=enabled&&origin.z<1&&origin.z>0&&Math.abs(origin.x)<.15&&Math.abs(origin.y)<.23
   if(node.faded===fade)continue
   node.faded=fade
   for(const [o,normal,ghost] of node.solid)o.material=fade?ghost:normal
  }
 }
 function display(n,types,t=0){
  nodes.forEach((node,i)=>{
   node.root.visible=i<n
   if(i<n)pose(node,t,1,types[i],1,false)
  })
 }
 display(0,[])
 return {step,display,clearSight,draw:()=>({volleys,blocks,heat:nodes.filter(n=>n.root.visible).map(n=>n.heat)}),hide(){for(const node of nodes){node.contact=null;node.root.visible=false}}}
}
