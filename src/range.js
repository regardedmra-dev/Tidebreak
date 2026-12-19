import * as T from 'three'
import {sea} from './surf.mjs'

const V=(...a)=>new T.Vector3(...a)
export function firingRange(scene,fx){
 const targets=[],events=[]
 const marker=new T.RingGeometry(.93,1,48),core=new T.OctahedronGeometry(1)
 const panel=document.getElementById('mission')
 document.body.classList.add('range48')
 panel.innerHTML='<small>Training range　/　<em id="goal"></em></small><div id="dps48"></div><span id="report48"></span><span id="aux"></span>'
 const stats=document.getElementById('report48'),dps=document.getElementById('dps48')
 const api={targets,unlimited:false,pattern:0,fire:false,auto:true,total:0,hitCount:0,graze:0,received:0,step,draw,hit,reset}
 for(const [i,[x,z,y,span]] of [[0,-24,3,6],[-23,-47,5,11],[18,-59,15,14],[0,-82,27,23],[37,-78,5,9]].entries()){
  const o=new T.Group(),tint=y>10?0xffbf55:0x39f9ff
  const mat=new T.MeshBasicMaterial({color:tint,side:T.DoubleSide})
  const disk=new T.Mesh(core,new T.MeshBasicMaterial({color:0x102343}))
  disk.scale.set(2.1,2.1,.95);o.add(disk)
  for(const r of [1,2.45]){
   const ring=new T.Mesh(marker,mat);ring.position.z=1;ring.scale.setScalar(r);o.add(ring)
  }
  const bull=new T.Mesh(core,mat);bull.position.z=1;bull.scale.setScalar(.68);o.add(bull)
  scene.add(o)
  targets.push({dummy:true,kind:'Drone '+(i+1),o,x,z,y,span,i,fly:y>10,velocity:V(),h:500,max:500,
   heat:0,stun:0,reach:2.45,animate(){},mat,tint})
 }
 let next=0
 function reset(){
  events.length=0;api.total=api.hitCount=api.graze=api.received=0
  for(const e of targets){e.h=e.max;e.ice=0;e.flash=0}
 }
 function step(t,dt,p,volley){
  for(const e of targets){
   const q=e.o.position
   e.velocity.copy(q)
   const phase=api.pattern===1?t*.46:t*(.5+.08*e.i)*(api.pattern===2?2.25:1)+e.i
   q.set(e.x+(api.pattern===1?6:e.span)*Math.sin(phase),0,e.z)
   q.y=(api.pattern===2?4+3.5*Math.sin(phase*2):0)+e.y+sea(q.x,q.z,t).h+(e.fly?3*Math.sin(t+e.i):0)
   e.velocity.sub(q).multiplyScalar(-1/dt)
   e.o.lookAt(p.x,p.y+2,p.z)
   e.mat.color.setHex(t<e.flash?0xffffff:e.tint)
  }
  if(api.fire&&t>=next){
   volley(targets[1].o.position,p.clone().add(V(0,2,0)),true,false)
   next=t+1.35
  }
 }
 function hit(e,n,t,point){
  api.total+=n;api.hitCount++;events.push({t,n})
  e.flash=t+.08;e.h-=n
  if(e.h<=0){e.h=e.max;fx.pulse(e.o.position,6,e.tint,.35)}
  fx.flash(point,2.3,e.tint,.09)
 }
 function draw(t,results){
  while(events.length&&t-events[0].t>5)events.shift()
  dps.textContent=Math.round(events.reduce((sum,e)=>sum+e.n,0)/5)+' DPS · '+Math.round(api.total)+' DAMAGE'
  stats.textContent=api.hitCount+' HITS   /   TURRET AIM '+(results.resolved?Math.round(results.hits/results.resolved*100)+'%':'—')+
    '\n'+api.graze+' GRAZES   /   '+api.received+' HITS TAKEN'
  document.getElementById('aux').textContent='F  AUTO '+(api.auto?'ON':'OFF')+'   ·   G   RETURN FIRE '+(api.fire?'ON':'OFF')+'  ·  N '+['PATROL','LINE','EVADE'][api.pattern]+'  ·  I '+(api.unlimited?'FREE':'RELOAD')
 }
 return api
}
