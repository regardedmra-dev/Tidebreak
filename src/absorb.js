import * as T from 'three'
import {sea} from './surf.mjs'
import {poolRadius} from './slick.mjs'

const tau=Math.PI*2,steps=54,sides=8,limit=18
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const V=()=>new T.Vector3()
const ink=new T.ShaderMaterial({
 vertexShader:`
 varying vec3 eye,n;
 void main(){
  vec4 local=vec4(position,1.);
  #ifdef USE_INSTANCING
   local=instanceMatrix*local;
  #endif
  vec4 v=modelViewMatrix*local;
  eye=-v.xyz;n=normalMatrix*normal;
  gl_Position=projectionMatrix*v;
 }`,
 fragmentShader:`
 varying vec3 eye,n;
 void main(){
  vec3 N=normalize(n),V=normalize(eye),L=normalize(vec3(-.45,.88,.34));
  float f=pow(1.-abs(dot(N,V)),2.);
  float s=pow(max(0.,dot(N,normalize(V+L))),24.);
  vec3 c=mix(vec3(.064,.001,.015),vec3(.91,.007,.088),smoothstep(-.65,.92,dot(N,L)));
  c+=f*vec3(1.,.095,.22)+s*vec3(1.4,.89,.75);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`
})
// Sweep a variable-width liquid strand along the moving centerline.
function strand(scene){
 const geo=new T.BufferGeometry(),index=[]
 const attribute=name=>{
  const a=new T.BufferAttribute(new Float32Array((steps+1)*sides*3),3)
  geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage));return a
 }
 const vertices=attribute('position'),normals=attribute('normal')
 for(let j=0;j<steps;j++)for(let i=0;i<sides;i++){
  const a=j*sides+i,b=j*sides+(i+1)%sides
  index.push(a,b,a+sides,b,b+sides,a+sides)
 }
 geo.setIndex(index)
 const mesh=new T.Mesh(geo,ink)
 mesh.frustumCulled=false;scene.add(mesh)
 const centers=Array.from({length:steps+1},V),dir=V(),axis=V(),cross=V(),n=V()
 function sweep(path,start,stop,width,age){
  for(let j=0;j<=steps;j++)path(start+(stop-start)*j/steps,centers[j])
  axis.set(1,0,0)
  for(let j=0;j<=steps;j++){
   const u=j/steps,q=centers[j]
   dir.subVectors(centers[Math.min(steps,j+1)],centers[Math.max(0,j-1)]).normalize()
   if(Math.abs(dir.dot(axis))>.995)axis.set(0,1,0)
   cross.crossVectors(dir,axis).normalize();axis.crossVectors(cross,dir).normalize()
   const r=width*Math.pow(Math.sin(Math.PI*u),.52)*(.75+.24*Math.cos(28*u-26*age)+.33*Math.pow(.5+.5*Math.cos(44*u-56*age),5))
   for(let i=0;i<sides;i++){
    const a=i*tau/sides,k=j*sides+i
    n.copy(axis).multiplyScalar(Math.cos(a)).addScaledVector(cross,Math.sin(a))
    vertices.setXYZ(k,q.x+r*n.x,q.y+r*n.y,q.z+r*n.z)
    normals.setXYZ(k,n.x,n.y,n.z)
   }
  }
  vertices.needsUpdate=normals.needsUpdate=true
 }
 return {mesh,sweep}
}
export function absorption(scene,fx,sound){
 let draining=[],flows=[]
 const tubes=[],ends=[V(),V()],proxy=new T.Object3D(),q=V()
 const beads=new T.InstancedMesh(new T.SphereGeometry(1,9,6),ink,limit*28)
 beads.frustumCulled=false;beads.count=0;scene.add(beads)
 const tint=0xff4670
 function begin(pools,t,p,level){
  if(!level)return
  const list=pools.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))
  const count=level===1?1:list.length<3?4:list.length<6?2:1
  list.forEach((pool,i)=>{
   const radius=poolRadius(pool,t,level)
   draining.push({...pool,drain:t,initial:radius})
   if(i>=limit)return
   const distance=Math.hypot(pool.x-p.x,pool.z-p.z)
   for(let j=0;j<count;j++){
    const side=(i+j)%2
    flows.push({pool,side,start:t+.065*j+.012*i,phase:j*tau/count+i*2.4,
     radius:Math.min(5.7,radius*.54),width:(level===1?.075:.125)*(j>1?.58:1),
     height:Math.min(8,2.4+distance*.095)+.7*j,duration:1.14+Math.min(.48,distance*.009)})
   }
  })
  flows=flows.slice(-limit)
  sound(335,.23,.025)
 }
 function clear(){
  draining=[];flows=[];beads.count=0
  for(const {mesh} of tubes)mesh.visible=false
 }
 function draw(t,rig,level){
  if(!level){clear();return}
  if(!flows.length&&!draining.length)return
  draining=draining.filter(pool=>t-pool.drain<1)
  ends.forEach((v,i)=>rig.mount(i?1:-1).localToWorld(v.set(0,-.066,1.04)))
  beads.count=0
  let used=0
  for(const flow of flows){
   const {pool,side,start,phase,radius,height,duration,width}=flow
   const a=(t-start)/duration
   if(a<0||a>=1)continue
   const end=ends[side],base=sea(pool.x,pool.z,t).h
   const lead=Math.min(1,a/.67),tail=smooth(a,.45,1)
   function path(u,out){
    const f=smooth(u,.17,1),theta=phase+u*9.2+a*4.2+.11*Math.sin(18*u-11*a)
    const r=radius*(1-u)**1.22*(1-.4*a)
    const x=pool.x+(end.x-pool.x)*f+r*Math.cos(theta)
    const z=pool.z+(end.z-pool.z)*f+r*Math.sin(theta)
    const surface=u<.32?sea(x,z,t).h:base
    const y=base+(surface-base)*(1-smooth(u,.09,.32))+(end.y-base)*f
    out.set(x,y+.08*(1-u)+height*Math.sin(Math.PI*u)*smooth(u,0,.31),z)
   }
   if(!tubes[used])tubes.push(strand(scene))
   const tube=tubes[used++];tube.mesh.visible=true
   tube.sweep(path,tail,lead,width*Math.min(1,(lead-tail)*5),a)
   for(let i=0;i<28;i++){
    const u=(i*.618+a*1.4)%1
    if(u<tail||u>lead)continue
    path(u,q)
    const b=phase+i*7.85+a*4,spread=(.25+.57*(i%4)/3)*Math.sin(Math.PI*u)
    const size=width*(.21+(i%5)*.114)*Math.min(1,(lead-tail)*5)
    proxy.position.copy(q).addScaledVector(proxy.up,Math.sin(b*2)*spread)
    proxy.position.x+=spread*Math.sin(b);proxy.position.z+=spread*Math.cos(b)
    proxy.scale.set(size,1.35*size,size);proxy.updateMatrix()
    beads.setMatrixAt(beads.count++,proxy.matrix)
   }
   if(a>.67&&!flow.arrived){
    flow.arrived=true
    fx.flash(end,2.6,tint,.32)
    if(phase===0)sound(740,.19,.026)
   }
   if(a>.9&&!flow.done){
    flow.done=true;fx.flash(end,1.1,0xffd3b1,.14)
   }
  }
  for(let i=used;i<tubes.length;i++)tubes[i].mesh.visible=false
  if(beads.count)beads.instanceMatrix.needsUpdate=true
  flows=flows.filter(f=>t-f.start<f.duration)
 }
 return {begin,draw,clear,get draining(){return draining}}
}
