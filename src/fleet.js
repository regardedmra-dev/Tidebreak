import {sceneryMaterial} from './tempest'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {sea} from './surf.mjs'
import {breeds} from './assault.mjs'

// Build one vertex-colored model per silhouette, then draw the fleet in batches.
export function sculpture(build){
 const parts=[]
 const add=(shape,c,x,y,z,w,h,d,roll=0,pitch=0)=>{
  const g=shape.index?shape.toNonIndexed():shape
  g.scale(w,h,d).rotateZ(roll).rotateX(pitch).translate(x,y,z)
  const color=new T.Color(c),n=g.attributes.normal,values=[]
  for(let i=0;i<n.count;i++){
   const light=.79+.2*n.getY(i)+.1*n.getZ(i)-.14*n.getX(i)
   values.push(color.r*light,color.g*light,color.b*light)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(values,3))
  parts.push(g)
 }
 build((...a)=>add(new T.BoxGeometry(),...a),(...a)=>add(new T.OctahedronGeometry(1),...a),(...a)=>add(new T.CylinderGeometry(.8,1,1,8),...a))
 return mergeGeometries(parts)
}
const shell=0x16132c,steel=0x615790,crimson=0xff2958,gold=0xffbe42,white=0xfff7d0
const paints={Reaver:0xff602d,Mender:0x49ffdd,Ray:0x9f86ff,Dreadnought:0xffab21,Harrier:0xff4eff,Skitter:0xff2a41,Bloom:0xc3ff43,Colossus:0xffbd3e}
function silhouette(type){
 const tint=paints[type],wing=type==='Ray'||type==='Harrier'
 return sculpture((box,gem)=>{
  gem(shell,0,0,0,wing?4.3:3,wing?.93:1.35,1.85)
  gem(tint,0,.2,1.13,wing?2.9:1.75,.7,1.3)
  if(wing)for(const k of [-1,1])gem(shell,2.55*k,.52,0,2.5,.34,1,k*.58)
 })
}
export function beast(type){
 if(type==='Reaver')return sculpture((box,gem)=>{
  gem(shell,0,0,0,1.65,1.24,3)
  gem(0xff6129,0,.5,1.33,1.16,.69,1.95)
  gem(white,0,.51,2.16,.52,.34,1.4)
  for(const k of [-1,1]){
   gem(0x481e3b,1.66*k,.16,1.36,.53,1.05,2.86,-k*.55)
   gem(0xff7535,1.56*k,.07,2.44,.43,.43,2.01)
   gem(white,1.57*k,.12,3.12,.22,.21,1.55)
   gem(0xe5352e,1.11*k,1.11,-.63,.46,1.77,.62,-k*.65,-.35)
  }
 })
 if(type==='Mender')return sculpture((box,gem,tower)=>{
  tower(0x123751,0,.16,0,2.23,1.33,2.23)
  tower(0x34f5c4,0,.64,0,2.55,.52,2.55)
  gem(0x266278,0,1.32,0,2.8,1.39,2.8)
  gem(0x93fff1,0,1.9,0,1.02,1.29,1.02)
  for(let i=0;i<8;i++){
   const x=1.8*Math.cos(i*.7854),z=1.8*Math.sin(i*.7854)
   gem(steel,x,-1.45,z,.32,2,.37,-x*.14)
   gem(0x93fff1,x*1.24,-2.85,z*1.24,.18,.8,.23)
  }
 })
 if(type==='Ray')return sculpture((box,gem)=>{
  gem(shell,0,0,-.8,1.74,.88,4.47)
  gem(0xa57bff,0,.3,1.31,.96,.81,2.41)
  for(const k of [-1,1]){
   gem(0x311f63,k*2,.38,-.5,3.4,.65,2.52,k*.21)
   gem(0x9370ec,k*3.76,1.18,-1.06,2.68,.42,1.02,k*.47)
   gem(0x60dafa,k*1.91,.32,.96,2.7,.21,1.08,k*.29)
   gem(white,k*.57,.4,2.21,.45,.29,1.4)
  }
 })
 if(type==='Dreadnought')return sculpture((box,gem,tower)=>{
  gem(shell,0,0,0,3,2.62,3.2)
  gem(0xa83a32,0,.35,2.67,1.95,1.98,1.05)
  gem(gold,0,.35,3.28,1.48,1.64,.9)
  gem(white,0,.35,3.86,.56,1.08,.55)
  for(const k of [-1,1]){
   gem(0x211734,k*4,.13,0,4.9,1.52,2.02,k*.22)
   gem(0xb44249,k*4,.29,1.2,4.07,1.06,1.67,k*.22)
   gem(gold,k*4,.5,2.39,3.9,.21,.84,k*.22)
   for(let j=0;j<4;j++){
    const x=k*(2.13+j*1.06)
    tower(shell,x,1.53+j*.5,-.3,.54,3+j*.3,.92,k*-.24)
    gem(gold,x,3.33+j*.61,-.3,.35,1.31,.6,k*-.24)
    gem(steel,x,-1.53+j*.28,-.37,.66,2.04-j*.27,.89,k*-.31)
   }
  }
 })

 if(type==='Bloom')return sculpture((box,gem)=>{
  gem(0x142741,0,0,0,2,2,1.65)
  gem(0xb5fc3c,0,0,1,1.53,1.53,1.42)
  gem(0xffffcc,0,0,2,.89,.89,.79)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=Math.sin(a),y=Math.cos(a)
   gem(0x14324c,1.91*x,1.91*y,.04,.86,1.53,.91,-a)
   gem(0x4ec17e,2.14*x,2.14*y,.6,.46,1.21,.48,-a)
   gem(0xd0ff4f,2.58*x,2.58*y,.79,.26,.85,.35,-a)
  }
 })
 const flying=type==='Harrier',large=type==='Colossus',tint=large?gold:flying?0xeb56ff:crimson
 return sculpture((box,gem,tower)=>{
  gem(shell,0,0,0,1.6,1.45,1.9)
  gem(steel,0,.41,.28,1.35,1.18,1.6)
  gem(shell,0,0,1.35,1.12,.99,1)
  gem(tint,0,.08,2,.76,.7,.53)
  gem(white,0,.08,2.44,.38,.25,.26)
  for(const k of [-1,1]){
   gem(shell,1.68*k,.31,0,1.83,.71,.98,k*.45)
   gem(tint,1.85*k,.32,.82,1.55,.14,.23,k*.48)
   gem(steel,1.46*k,-.47,.04,.53,1.31,.58,-k*.54)
   if(flying){
    gem(steel,k*2.2,1.13,-.35,2.38,.72,.86,k*.65)
    gem(tint,k*2.65,1.63,-.14,1.69,.22,.55,k*.65)
    gem(shell,k*2.03,.05,-.3,2.42,.21,.69,-k*.39)
   }else{
    gem(shell,k*1.62,-1.22,-.13,.29,1.18,.36,k*.6)
    gem(tint,k*.78,1,.45,.21,1,.44,-k*.25)
   }
   if(large){
    tower(shell,k*1.51,.28,-.15,.64,4,.85)
    for(let i=0;i<4;i++)box(gold,k*1.51,i*.48+.42,.64,.98,.13,.16)
    gem(tint,k*1.51,2.48,0,.37,1,.52)
   }
  }
 })
}
export function fleetRenderer(scene,size){
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 // Add a per-instance hit tint after vertex color multiplication so even
 // the darkest armor lights up, without changing the rest of its batch.
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 impact;\n'+shader.vertexShader.replace('#include <color_vertex>',
   '#include <color_vertex>\n vColor.rgb+=impact;')
 }
 const batches={},distant={},matrix=new T.Matrix4(),rotation=new T.Matrix4()
 for(const kind of Object.keys(breeds)){
  const geometry=beast(kind)
  geometry.setAttribute('impact',new T.InstancedBufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage))
  const batch=new T.InstancedMesh(geometry,mat,size)
  batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batches[kind]=batch;scene.add(batch)
  const small=new T.InstancedMesh(silhouette(kind),new T.MeshBasicMaterial({vertexColors:true}),size)
  small.count=0;small.frustumCulled=false;small.instanceMatrix.setUsage(T.DynamicDrawUsage)
  distant[kind]=small;scene.add(small)
 }
 // Each panel has its own batch so either side can break off independently.
 const armorMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const armor=[-1,1,0].map(side=>{
  const shape=sculpture((box,gem)=>{
   if(!side){
    gem(0xff4820,0,0,2.5,1.02,1.22,.6)
    gem(0xffdf4b,0,0,2.85,.72,.83,.48)
    gem(white,0,0,3.14,.28,.58,.29)
    return
   }
   gem(0x261936,side*.96,.06,2.2,1.42,1.8,.9,-side*.32)
   gem(0xb66935,side*.96,.06,2.4,1.28,1.62,.83,-side*.32)
   gem(0xffcb66,side*.97,.12,2.7,1.06,1.45,.63,-side*.32)
   gem(0x453657,side*.97,.19,2.92,.77,1.1,.49,-side*.32)
   gem(0xff812d,side*.97,.21,3.29,.21,.82,.18,-side*.32)
  })
  const b=new T.InstancedMesh(shape,armorMat,size)
  b.frustumCulled=false;b.count=0;scene.add(b);return b
 })
 const amber=new T.MeshBasicMaterial({color:0xffcf35,side:T.DoubleSide})
 const halos=new T.InstancedMesh(new T.RingGeometry(1.02,1.055,48),amber,16)
 halos.count=0;halos.frustumCulled=false;scene.add(halos)
 const decks=new T.InstancedMesh(sculpture((box,gem)=>{
  box(0x24243d,0,2.8,0,4.9,.55,7)
  for(const d of [-1,1])box(0xff6444,d*2.2,3.12,0,.3,.16,7)
  for(const z of [-2,0,2])box(0xffd163,0,3.12,z,.32,.16,1.2)
 }),new T.MeshBasicMaterial({vertexColors:true}),16)
 decks.frustumCulled=false;scene.add(decks)
 const seal=new T.Object3D(),frustum=new T.Frustum(),bounds=new T.Sphere()
 const groups=[...armor,...Object.values(distant),halos,decks,...Object.values(batches)]
 function upload(attribute,n){
  attribute.clearUpdateRanges()
  attribute.addUpdateRange(0,n*attribute.itemSize)
  attribute.needsUpdate=true
 }
 return (foes,t,camera)=>{
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  decks.count=halos.count=0
  for(const b of Object.values(distant))b.count=0
  for(const b of armor)b.count=0
  for(const b of Object.values(batches))b.count=0
  for(const e of foes)if(e.swarm&&!e.lost&&!e.cloaked){
   const q=e.o.position,d2=q.distanceToSquared(camera.position)
   bounds.center.copy(q)
   bounds.radius=18+Math.sqrt(d2)*.05
   if(!e.large&&!e.command&&!frustum.intersectsSphere(bounds))continue
   const near=d2<285**2||e.large||e.command||e.kind==='Bloom'
   const b=(near?batches:distant)[e.kind]
   e.o.updateMatrix()
   const appearance=e.entry?T.MathUtils.smoothstep(t-e.born,0,e.entry):1
   const size=(1+Math.min(.68,d2*.00000048))*appearance
   matrix.copy(e.o.matrix)
   if(size!==1)matrix.scale(seal.scale.setScalar(size))
   if(!near){b.setMatrixAt(b.count++,matrix);continue}
   if(e.command){
    if(e.deck>0)decks.setMatrixAt(decks.count++,matrix)
    seal.position.copy(q)
    seal.quaternion.copy(camera.quaternion)
    seal.scale.setScalar(appearance*Math.max(21,.033*Math.sqrt(d2))*(1+.06*Math.sin(t*4)))
    seal.updateMatrix();halos.setMatrixAt(halos.count++,seal.matrix)
   }
   const f=Math.max(0,1-(t-(e.struck??-1))/.18)
   const k=f*f*(e.strength||0)
   const flash=e.warn>t?.75+.2*Math.sin(38*t):0
   b.geometry.attributes.impact.setXYZ(b.count,k+flash,k*.69+flash*.18,k*.39)
   if(e.kind==='Bloom')matrix.multiply(rotation.makeRotationZ(t*.92+e.id))
   if(f)matrix.multiply(rotation.makeRotationX(-k*.45))
   b.setMatrixAt(b.count++,matrix)
   if(e.plates)armor.forEach((part,i)=>{
    if(i<2?e.plates[i]:!e.plates[0]&&!e.plates[1])part.setMatrixAt(part.count++,matrix)
   })
  }
  for(const part of groups)if(part.count){
   upload(part.instanceMatrix,part.count)
   if(part.geometry.attributes.impact)upload(part.geometry.attributes.impact,part.count)
  }
 }
}

export function seaBattle(scene){
 const mat=sceneryMaterial()
 const ship=sculpture((box,gem,tower)=>{
  box(0x142540,0,0,0,30,4,7)
  box(0xb5c9df,0,1.68,0,31,1.35,7.3)
  gem(0x566681,13,1,0,9,2.42,4)
  box(0x3c4b66,-2,3,0,16,2.9,5)
  for(let k of [-1,1]){
   box(0x142540,0,1,k*3.68,29,.45,.22)
   box(0x83ffff,-4,6,k*2.04,6,.46,.38)
   box(0xffac51,10,1,k*3.81,3,.52,.22)
   tower(0x273454,9*k,4.1,0,2.3,2.6,2.3)
   box(0x131d35,10*k,5,2.3,1,.7,4)
  }
  box(0xb3cce3,-4,5.3,0,6,5,4)
  tower(0x232743,-4,11,0,.38,10,.38)
  box(0xff8036,-4,16.2,0,.5,.72,.5)
  box(0x3d547b,-4,11,0,6,.53,.75)
 })
 const ships=[[-61,-113,.42],[61,-128,-.24],[-118,-89,-.3],[126,-26,1.3],[72,133,-.5],[-80,111,.5],[-36,-178,.2],[40,-187,-.3],[-168,56,1.6],[154,63,-1]].map(([x,z,yaw],i)=>{
  const obj=new T.Mesh(ship,mat);scene.add(obj);obj.rotation.y=yaw
  obj.position.set(x,0,z)
  const wreck=i===1||i===5||i===8
  if(wreck)obj.rotation.z=-.28
  const light=new T.Mesh(new T.ConeGeometry(6,95,10).translate(0,-47.5,0),
    new T.MeshBasicMaterial({color:0xa6ebff,transparent:true,depthWrite:false,opacity:.115,blending:T.AdditiveBlending}))
  light.position.set(-4,10,0)
  if(!wreck)obj.add(light)
  return {obj,x,z,light,wreck}
 })
 const fire=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),60)
 const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,opacity:.48,depthWrite:false}),36)
 const traces=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),24)
 for(const o of [fire,smoke,traces]){scene.add(o);o.frustumCulled=false}
 const part=new T.Object3D(),col=new T.Color()
 function stamp(o,i,shade){
  part.updateMatrix();o.setMatrixAt(i,part.matrix);o.setColorAt(i,col.setHex(shade))
 }
 const animate=t=>{
  let f=0,m=0
  ships.forEach(({obj,x,z,light,wreck},i)=>{
   obj.position.y=sea(x,z,t).h*.61-(wreck?1:0)
   obj.rotation.x=.07*Math.sin(t+i)
   light.rotation.set(-2.24,.6*Math.sin(t*.42+i),.65*Math.sin(t*.7+i))
   if(!wreck)return
   for(let j=0;j<20;j++){
    const k=(t*1.22+j*.33)%1
    part.position.set(x+Math.sin(j*3.32)*6+k*2,obj.position.y+2+k*9,z+Math.sin(j)*2)
    part.scale.set(2-k,3.3-2*k,2-k);part.rotation.set(0,j,-.25)
    stamp(fire,f++,k<.33?0xffde68:k<.7?0xff7315:0xed3020)
   }
   for(let j=0;j<12;j++){
    const k=(t*.195+j/12)%1
    part.position.set(x+Math.sin(j*2.1)*3+k*k*22,8+39*k,z+Math.cos(j)*3)
    part.scale.setScalar(3+5*Math.sin(k*3.14))
    stamp(smoke,m++,j%2?0x172037:0x34324b)
   }
  })
  for(let i=0;i<24;i++){
   const start=ships[(i*3)%10].obj.position,end=ships[(i*3+3)%10].obj.position
   const f=(t*(.45+i%4*.08)+i*.61)%1
   part.position.lerpVectors(start,end,f);part.position.y+=6+Math.sin(f*Math.PI)*(10+i%5*5)
   part.lookAt(end.x,end.y+6,end.z);part.scale.set(.12,.12,4)
   stamp(traces,i,i%2?0xffa744:0x7cdaff)
  }
  for(const o of [fire,smoke,traces])o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true
 }
 animate.avoid=p=>{
  for(const {x,z,obj} of ships){
   if(p.y>obj.position.y+12)continue
   const c=Math.cos(obj.rotation.y),s=Math.sin(obj.rotation.y)
   const dx=p.x-x,dz=p.z-z
   const u=dx*c-dz*s, v=dx*s+dz*c
   const a=u-T.MathUtils.clamp(u,-13,14),dist=Math.hypot(a,v)
   if(dist>=7)continue
   const f=7/Math.max(.001,dist)-1
   p.x+=f*(a*c+v*s);p.z+=f*(v*c-a*s)
  }
 }
 return animate
}
