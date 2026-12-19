import * as T from 'three'
import {sea,wake} from './surf.mjs'
import {beast} from './fleet'

const V=(...args)=>new T.Vector3(...args)
const up=V(0,1,0),forward=V(0,0,1)
export const hostileLimit=420

// Rotate around the vertical axis to keep a fan at the player's altitude
// as it crosses their lane. Alternate straight and staggered openings.
export function pattern(origin,aim,serial,elite=false){
 const axis=aim.clone().sub(origin).normalize()
 const count=elite?17:11,step=elite?.098:.122
 const rows=[]
 for(let i=0;i<count;i++){
  const a=(i-(count-1)/2+(serial%2?.5:0))*step
  const speed=(serial%3===0?29:23)+(i%2?1:0)
  rows.push({v:axis.clone().applyAxisAngle(up,a).multiplyScalar(speed),tint:serial%2?0xff365d:0xf332a1})
 }
 if(elite||serial%3===0){
  const n=elite?32:22
  for(let i=0;i<n;i++){
   const angle=serial*.34+i*Math.PI*2/n
   rows.push({v:axis.clone().applyAxisAngle(up,angle).multiplyScalar(17),tint:0xff7336})
  }
 }
 if(serial%3===1||elite)rows.push({v:axis.clone().multiplyScalar(34),missile:true,tint:0xffbd36})
 return rows
}

// Three shared draws for the bright cores, colored shells and soft halos.
export function tracerField(scene){
 const cap=1024
 const layer=(geo,mat)=>{
  const mesh=new T.InstancedMesh(geo,mat,cap)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;mesh.visible=false;mesh.count=0;scene.add(mesh)
  return mesh
 }
 const shell=layer(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial())
 const core=layer(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xfff8e9}))
 const halo=layer(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 v;varying vec3 tint;
  void main(){v=uv-.5;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;varying vec3 tint;
  void main(){float a=max(0.,1.-length(v)*2.);gl_FragColor=vec4(tint,.78*a*a);}`
 }))
 const obj=new T.Object3D(),col=new T.Color(),axis=V()
 return (shots,camera)=>{
  let n=0
  for(const b of shots){
   if(!b.batched||b.life<=0||n>=cap)continue
   const distance=camera.position.distanceTo(b.o.position)
   if(distance<1)continue
   const scale=Math.min(1,distance/9)
   const radius=scale*(b.enemy?(b.missile?.59:.39):.20)
   const length=scale*(b.enemy?(b.missile?1.65:.61):2.65)
   obj.position.copy(b.o.position)
   obj.quaternion.setFromUnitVectors(forward,axis.copy(b.v).normalize())
   obj.scale.set(radius,radius,length);obj.updateMatrix()
   col.setHex(b.tint)
   shell.setMatrixAt(n,obj.matrix);shell.setColorAt(n,col)
   obj.scale.set(radius*.63,radius*.63,length*1.23);obj.updateMatrix()
   core.setMatrixAt(n,obj.matrix)
   obj.quaternion.copy(camera.quaternion);obj.scale.setScalar(radius*9);obj.updateMatrix()
   halo.setMatrixAt(n,obj.matrix);halo.setColorAt(n,col)
   n++
  }
  for(const mesh of [shell,core,halo]){
   mesh.count=n;mesh.visible=n>0
   if(n){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
  }
 }
}

export function threatDisplay(){
 const root=document.getElementById('incoming46')
 const icons=Array.from({length:5},()=>{
  const node=document.createElement('i');root.append(node);return node
 })
 const q=V(),screen=V(),future=V(),inverse=new T.Quaternion()
 return (shots,c,p,visible)=>{
  root.hidden=!visible
  if(!visible)return
  inverse.copy(c.quaternion).invert()
  const sectors=new Map()
  for(const b of shots){
   if(!b.enemy||b.life<=0)continue
   q.copy(b.o.position).sub(p);q.y-=2
   const eta=-q.dot(b.v)/Math.max(1,b.v.lengthSq())
   if(eta<.02||eta>1.9||eta>b.life||future.copy(q).addScaledVector(b.v,eta).lengthSq()>100)continue
   screen.copy(b.o.position).project(c)
   const outside=Math.abs(screen.x)>1||Math.abs(screen.y)>1||Math.abs(screen.z)>1
   if(!outside&&!b.missile)continue
   q.applyQuaternion(inverse)
   const angle=Math.atan2(q.z,q.x)
   const key=outside?Math.round(angle*4/Math.PI):'missile'
   if(!sectors.has(key)||sectors.get(key).eta>eta)sectors.set(key,{angle,eta,outside,x:screen.x,y:screen.y,missile:b.missile})
  }
  const threats=[...sectors.values()].sort((a,b)=>a.eta-b.eta)
  icons.forEach((el,i)=>{
   const a=threats[i];el.hidden=!a
   if(!a)return
   el.className=a.outside?'warn46':'rocket46'
   el.style.color=a.missile?'#ffca46':'#ff4966'
   el.style.left=(50+(a.outside?40*Math.cos(a.angle):50*a.x))+'%'
   el.style.top=(50+(a.outside?36*Math.sin(a.angle):-50*a.y))+'%'
   el.style.transform='translate(-50%,-50%) rotate('+(a.outside?a.angle:0)+'rad)'
  })
 }
}

// Waves share the same samples as the ocean shader and the buoyancy model.
export function makeFalls(scene,fx,wreckage,impact=()=>{}){
 const falling=[],geometry=new Map(),paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 let slot=8
 function swell(q,t,size){
  const h=sea(q.x,q.z,t).h
  if(Math.abs(h-q.y)>9)return
  wake(slot,q.x,q.z,t,size);slot=slot===11?8:slot+1
  fx.pulse(q.clone().setY(h+.12),size*5,0xbffaff,.55)
 }
 function down(e,t,hit){
  const q=e.o.position
  if(!(e.fly||e.kind==='Bellwraith')||q.y<sea(q.x,q.z,t).h+5||falling.length>=32){
   const heavy=!!(e.large||e.boss||e.command)
   // Above the surface, the first fragment supplies the actual landing position.
   if(q.y>sea(q.x,q.z,t).h+1){
    wreckage.split(e,t,hit,point=>impact(point,heavy))
   }else{
    wreckage.split(e,t,hit)
    impact(q,heavy)
   }
   swell(q,t,heavy?3.3:1.3);return
  }
  let mesh
  if(e.swarm){
   if(!geometry.has(e.kind))geometry.set(e.kind,beast(e.kind))
   mesh=new T.Mesh(geometry.get(e.kind),paint)
  }else mesh=e.o.clone()
  mesh.position.copy(q);mesh.quaternion.copy(e.o.quaternion);mesh.scale.copy(e.o.scale)
  scene.add(mesh)
  falling.push({mesh,e,hit,start:t,next:t,origin:q.clone(),sign:falling.length%2?1:-1})
 }
 function step(t,dt){
  for(let i=falling.length-1;i>=0;i--){
   const a=falling[i],{mesh,origin,sign}=a,u=t-a.start,q=mesh.position
   q.set(origin.x+sign*5*Math.sin(4*u),origin.y-5*u-15*u*u,origin.z+6*(1-Math.cos(4*u)))
   mesh.rotation.z+=sign*dt*7;mesh.rotation.x+=dt*2
   if(t>=a.next){a.next=t+.085;fx.streak(q,0xff9035,V(0,7,1),3,.37,.4,4)}
   const h=sea(q.x,q.z,t).h
   if(q.y>h)continue
   q.y=h+.1;scene.remove(mesh)
   const {e,hit}=a
   wreckage.split({...e,o:mesh},t,hit)
   impact(q,!!(e.command||e.large||e.boss||origin.y-h>=18))
   swell(q,t,e.command?3.5:2.3)
   for(let j=0;j<16;j++)fx.streak(q,0xb8ffff,V(Math.cos(j)*10,13+j%7,Math.sin(j)*10),3,.24,.68,25)
   falling.splice(i,1)
  }
 }
 function clear(){
  for(const {mesh} of falling)scene.remove(mesh)
  falling.length=0
 }
 return {down,step,clear,swell}
}
