import * as T from 'three'
import {beast} from './fleet'
import {contact} from './combo.mjs'
import {sea} from './surf.mjs'

// Clip each triangle against two parallel planes in model space. Keep
// interpolated paint at the cuts, including the original mission's lacquer.
function clip(poly,x,side,axis){
 const out=[]
 let a=poly.at(-1)
 for(const b of poly){
  const inside=(b[axis]-x)*side>=0
  if(inside!==((a[axis]-x)*side>=0)){
   const f=(x-a[axis])/(b[axis]-a[axis])
   out.push(a.map((v,i)=>v+(b[i]-v)*f))
  }
  if(inside)out.push(b)
  a=b
 }
 return out
}
function carve(e,normal,second,bisect=false){
 const root=e.swarm?new T.Mesh(beast(e.kind)):e.o
 root.updateWorldMatrix(true,true)
 const inverse=root.matrixWorld.clone().invert(),vertices=[],v=new T.Vector3(),c=new T.Color()
 let low=Infinity,high=-Infinity,lo2=Infinity,hi2=-Infinity
 root.traverseVisible(m=>{
  if(!m.isMesh||m===e.ring||m.material.transparent||m.material.side===T.BackSide||m.geometry.type==='RingGeometry')return
  const matrix=inverse.clone().multiply(m.matrixWorld)
  const {position,color,lacquer}=m.geometry.attributes,index=m.geometry.index
  for(let j=0;j<(index?.count??position.count);j++){
   const i=index?index.getX(j):j
   v.fromBufferAttribute(position,i).applyMatrix4(matrix)
   const height=v.dot(normal)
   low=Math.min(low,height);high=Math.max(high,height)
   if(color)c.fromBufferAttribute(color,i)
   else if(lacquer)c.fromBufferAttribute(lacquer,i).convertSRGBToLinear()
   else c.copy(m.material.color)
   const other=second?v.dot(second):0
   lo2=Math.min(lo2,other);hi2=Math.max(hi2,other)
   vertices.push([v.x,v.y,v.z,c.r,c.g,c.b,height,other])
  }
 })
 const centerPlane=(high+low)*.5,cut=(high-low)*.16
 const pieces=bisect?[[-1,0],[1,0]]:second?[[-1,-1],[-1,1],[1,-1],[1,1]]:[[-1,0],[0,0],[1,0]]
 return pieces.map(([side,other])=>{
  const planes=bisect?[[centerPlane,side,6]]:second?[[centerPlane,side,6],[(lo2+hi2)*.5,other,7]]:
   side?[[centerPlane+side*cut,side,6]]:[[centerPlane-cut,1,6],[centerPlane+cut,-1,6]]
  const pos=[],rgb=[],seam=[],edges=planes.map(()=>[])
  function vertex(a,hot){
   pos.push(a[0],a[1],a[2]);rgb.push(a[3],a[4],a[5]);seam.push(hot)
  }
  for(let i=0;i<vertices.length;i+=3){
   let poly=vertices.slice(i,i+3)
   for(const plane of planes)poly=clip(poly,...plane)
   if(poly.length<3)continue
   for(let k=2;k<poly.length;k++)for(const a of [poly[0],poly[k-1],poly[k]])vertex(a,0)
   for(let j=0;j<planes.length;j++){
    const [offset,,axis]=planes[j]
    const pair=poly.filter(a=>Math.abs(a[axis]-offset)<1e-5)
    if(pair.length===2)edges[j].push(pair)
   }
  }
  // Connect boundary segments to their shared center to shade exposed faces.
  for(const segments of edges){
   if(!segments.length)continue
   const pivot=[0,0,0,.11,.012,.025]
   for(const pair of segments)for(const a of pair)for(let k=0;k<3;k++)pivot[k]+=a[k]/(segments.length*2)
   for(const [a,b] of segments){
    vertex(pivot,.55)
    for(const point of [a,b])vertex([...point.slice(0,3),.23,.025,.012],1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('seam',new T.Float32BufferAttribute(seam,1))
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.computeBoundingBox()
  const center=g.boundingBox.getCenter(new T.Vector3())
  g.translate(-center.x,-center.y,-center.z)
  g.computeBoundingSphere()
  return {side,other,g,center,live:[]}
 }).filter(b=>b.g.attributes.position.count)
}

export function makeWreckage(scene){
 const cache=new Map(),mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 // The instance color stores heat, leaving the cached mesh shared across kills.
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float seam;\n'+shader.vertexShader.replace('#include <color_vertex>',
    'vColor.rgb = color + vec3(2.7,.45,.035) * seam * instanceColor.r;')
 }
 const recycled=[]
 const heat=new T.Color()
 const stamp=new T.Object3D(),spin=new T.Quaternion()
 // Keep the remaining sections on the live enemy until the next cut.
 function sever(e,t,dir){
  if(e.boss||e.titan||e.large||e.command||e.shielded||e.lost>=2)return
  const key='live:'+(e.kind||'Sentinel')
  const n=new T.Vector3(1,0,0)
  if(!cache.has(key))cache.set(key,carve(e,n))
  const parts=cache.get(key)
  if(parts.length!==3)return
  if(!e.lost){
   e.lost=0;e.shell=new T.Group()
   for(const b of parts){
    const mesh=new T.Mesh(b.g,armor)
    mesh.position.copy(b.center);e.shell.add(mesh)
   }
   e.o.add(e.shell)
   if(e.swarm&&!e.o.parent)scene.add(e.o)
   for(const m of e.o.children)if(m!==e.shell)m.visible=false
  }
  const i=e.lost?2:0
  e.shell.children[i].visible=false;e.lost++
  eject(parts[i],e.o,t,{dir,melee:true},n)
  if(e.fly){e.fly=false;e.height=3;e.air={vy:-16,until:t,dir:new T.Vector3(),slam:true}}
  e.stun=Math.max(e.stun,.35)
 }
 const armor=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 function split(e,t,hit,onLand){
  const o=e.o,normal=new T.Vector3(1,0,0)
  let plane='vertical'
  if(hit.melee){
   // Quantize in model space so large fleets reuse a bounded set of meshes.
   normal.copy(hit.normal||new T.Vector3(0,1,0)).applyQuaternion(o.quaternion.clone().invert())
   if(normal.y<0)normal.negate()
   const angle=Math.round(Math.atan2(normal.z,normal.x)*4/Math.PI)*Math.PI/4
   const tilt=Math.round(Math.acos(Math.min(1,normal.y))/.273)*.273
   normal.set(Math.sin(tilt)*Math.cos(angle),Math.cos(tilt),Math.sin(tilt)*Math.sin(angle))
   plane=tilt?tilt+':'+angle:'level'
  }
  const second=hit.cross?new T.Vector3(-normal.x,normal.y,-normal.z):null
  if(second)plane+='cross'
  const key=(e.kind||(e.boss?'Flagship':'Sentinel'))+plane+':'+(e.lost||0)
  if(!cache.has(key))cache.set(key,carve(e.lost?{o:e.shell}:e,normal,second))
  const landing=onLand?{notify:onLand}:null
  for(const b of cache.get(key))eject(b,o,t,hit,normal,second,landing)
 }
 function eject({side,other,center,live},o,t,hit,normal,second,landing=null){
   const origin=center.clone().multiply(o.scale).applyQuaternion(o.quaternion).add(o.position)
   const velocity=new T.Vector3(hit.melee?side*3:0,6+Math.random()*3,side?1:-4)
    .addScaledVector(normal,side*5)
   if(second)velocity.addScaledVector(second,other*5)
   velocity.applyQuaternion(o.quaternion)
   if(hit.dir)velocity.addScaledVector(hit.dir,hit.melee?2:5)
   live.push(Object.assign(recycled.pop()||{},{origin,velocity,rotation:o.quaternion.clone(),scale:o.scale.clone(),born:t,
    phase:Math.random()*6.28,land:null,landing,duration:5,small:hit.small}))
 }
 // Use the cached fragment geometry itself as the input for a second cut.
 // One generation keeps the number of live fragments bounded.
 function recut(t,p,combo,fx){
  if(!combo.move||t>=combo.ready)return
  const f=(t-combo.start)/combo.move[2]
  if(f<.16||f>.78)return
  for(const batches of cache.values())for(const b of batches){
   for(let i=b.live.length-1;i>=0;i--){
    const a=b.live[i]
    if(a.small||!a.floatPose||t-a.land>=a.duration)continue
    const o=a.floatPose,q=o.position
    if(!contact(combo.index,Math.max(.16,f-.05),f,q.x-p.x,q.y-p.y-2,q.z-p.z,combo.yaw,1.4,combo.move[4]))continue
    const key='recut:'+b.g.uuid,n=new T.Vector3(1,0,0)
    if(!cache.has(key))cache.set(key,carve({o:new T.Mesh(b.g,armor)},n,null,true))
    for(const half of cache.get(key))eject(half,o,t,{melee:true,small:true},n)
    fx.flash(q,4,0xffdc84,.14);b.live.splice(i,1)
    if(!b.live.length&&b.mesh){scene.remove(b.mesh);b.mesh.dispose();b.mesh=null}
   }
  }
 }
 function clear(){
  for(const batches of cache.values())for(const b of batches){
   b.live.length=0
   if(b.mesh){scene.remove(b.mesh);b.mesh.dispose()}
   b.g.dispose()
  }
  cache.clear()
 }
 function draw(t,player,fx){
  for(const batches of cache.values())for(const b of batches){
   const {live,g,side}=b
   if(!live.length)continue
   if(!b.mesh||live.length>b.mesh.instanceMatrix.count){
    if(b.mesh){scene.remove(b.mesh);b.mesh.dispose()}
    b.mesh=new T.InstancedMesh(g,mat,T.MathUtils.ceilPowerOfTwo(Math.max(4,live.length)))
    b.mesh.frustumCulled=false
    b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(b.mesh)
   }
   const mesh=b.mesh
   mesh.count=0
   for(let i=live.length-1;i>=0;i--){
    const a=live[i],age=t-a.born,{origin,velocity,phase}=a
    const sink=a.land===null?0:Math.max(0,(t-a.land-a.duration)/.85)
    if(sink>=1){if(recycled.length<600)recycled.push(a);live[i]=live[live.length-1];live.pop();continue}
    const p=stamp.position
    p.copy(origin).addScaledVector(velocity,1.35*(1-Math.exp(-age/1.35)))
    p.x+=age*.28
    p.y=origin.y+velocity.y*age-12*age*age
    if(a.land!==null&&(p.x-player.x)**2+(p.z-player.z)**2>450**2)continue
    const water=sea(p.x,p.z,t)
    if(a.land===null&&p.y<=water.h&&age>.2){
     a.land=t
     if(a.landing?.notify){
      a.landing.notify(p)
      a.landing.notify=null
     }
     if(p.distanceToSquared(player)<100**2)fx.pulse(p.clone().setY(water.h),2.8,0xcaffff,.35)
    }
    const flight=(a.land??t)-a.born
    const afloat=a.land===null?0:t-a.land
    if(a.land!==null){
     const depth=g.boundingSphere.radius*a.scale.x+3
     p.y=water.h+.18*Math.sin(2.1*afloat+phase)-.45*Math.sin(7*afloat)*Math.exp(-2*afloat)-depth*sink*sink
    }
    stamp.rotation.set(1.5*flight+.16*Math.sin(afloat+phase)*Math.min(1,afloat*3)+sink,phase*(.24*flight+.026*afloat),-side*2*flight+.17*Math.sin(1.7*afloat))
    spin.copy(stamp.quaternion)
    stamp.quaternion.copy(a.rotation).multiply(spin)
    stamp.scale.copy(a.scale);stamp.updateMatrix()
    if(a.land!==null&&!a.small){
     a.floatPose??=new T.Object3D()
     a.floatPose.position.copy(p);a.floatPose.quaternion.copy(stamp.quaternion);a.floatPose.scale.copy(a.scale)
    }
    mesh.setColorAt(mesh.count,heat.setRGB(Math.max(0,1-age*.18-afloat*.7),0,0))
    mesh.setMatrixAt(mesh.count++,stamp.matrix)
   }
   mesh.visible=mesh.count>0
   if(mesh.visible)mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
   if(!live.length){scene.remove(mesh);mesh.dispose();b.mesh=null}
  }
 }
 return {split,sever,recut,draw,clear}
}
