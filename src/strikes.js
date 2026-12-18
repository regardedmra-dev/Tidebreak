import * as T from 'three'

// Bounded, shared draw batches for impact sparks, debris and shock fronts.
// Each effect samples simulation time, including in pause and photo mode.
export function strikes(scene,camera){
 const matrix=new T.Object3D(),tint=new T.Color(),temp=new T.Vector3()
 function batch(geo,capacity){
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
  const mesh=new T.InstancedMesh(geo,mat,capacity)
  mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;scene.add(mesh)
  return mesh
 }
 const chips=batch(new T.OctahedronGeometry(1),540)
 const fronts=batch(new T.RingGeometry(.967,1,36),40)
 const bursts=[],gold=0xffaa32,white=0xfff9df
 function stamp(mesh,color){
  if(mesh.count>=mesh.instanceMatrix.count)return
  matrix.updateMatrix()
  mesh.setMatrixAt(mesh.count,matrix.matrix)
  mesh.setColorAt(mesh.count++,tint.setHex(color))
 }
 function emit(point,dir,t,color,weight,breakup=false){
  const parts=[]
  const count=breakup?26:weight>.7?14:5
  const normal=dir.clone().normalize()
  const u=new T.Vector3(0,Math.abs(normal.y)>.95?0:1,Math.abs(normal.y)>.95?1:0).cross(normal).normalize()
  const v=u.clone().cross(normal)
  for(let i=0;i<count;i++){
   const a=i*2.4+point.y
   const debris=breakup&&i%3===1
   const velocity=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a))
   velocity.addScaledVector(normal,(breakup?.52:-.15)-Math.random())
   velocity.setLength((debris?9:17+Math.random()*22)*Math.sqrt(weight))
   if(debris)velocity.y+=7
   parts.push({velocity,life:debris?.64:.19+Math.random()*.18,
    tone:debris?(i%2?0x161633:0x716ba2):i%3===1?white:i%3===2?color:gold,
    width:(debris?.42:.075+Math.random()*.085)*weight,
    length:(debris?.83:.88+Math.random()*1.55)*weight,debris})
  }
  if(bursts.length>=40)bursts.shift()
  bursts.push({point:point.clone(),start:t,parts,color,weight,breakup})
 }
 function draw(t){
  chips.count=fronts.count=0
  for(let i=bursts.length-1;i>=0;i--){
   const {point,start,parts,color,weight,breakup}=bursts[i],age=t-start
   if(age>.66){bursts.splice(i,1);continue}
   if(age<.18&&weight>=.8){
    const f=age/.18
    matrix.position.copy(point)
    matrix.quaternion.copy(camera.quaternion)
    matrix.scale.setScalar((.65+3.2*(1-(1-f)**3))*weight)
    stamp(fronts,f<.26?white:color)
   }
   for(const part of parts){
    const {velocity,life,tone,debris,length,width}=part
    if(age>=life)continue
    const f=age/life,drag=debris?1:1-.42*f
    matrix.position.copy(point).addScaledVector(velocity,age*drag)
    matrix.position.y-=(debris?18:7)*age*age
    if(debris)matrix.rotation.set(age*11,velocity.y+age*8,velocity.x)
    else matrix.lookAt(temp.copy(matrix.position).add(velocity))
    const k=debris?1-f**3:1-f*f
    matrix.scale.set(width*k,width*k,length*k)
    stamp(chips,tone)
   }
  }
  for(const mesh of [chips,fronts])if(mesh.count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
 return {emit,draw}
}

// Use a shared short noise sample for the transient and a descending low
// tone for body. Several simultaneous turret hits should sound like one.
export function impactAudio(){
 let noise,quiet=-1,loud=-1
 return function play(audio,t,heavy,aux){
  if(!audio||audio.state!=='running')return
  if((aux&&!heavy&&t-quiet<.14)||(heavy&&t-loud<.09))return
  if(heavy)loud=t
  quiet=t
  const n=audio.currentTime,duration=heavy?.23:aux?.072:.125
  const vol=heavy?.105:aux?.018:.055
  if(!noise){
   noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.12),audio.sampleRate)
   const raw=noise.getChannelData(0)
   for(let i=0;i<raw.length;i++)raw[i]=Math.random()*2-1
  }
  const snap=audio.createBufferSource(),filter=audio.createBiquadFilter()
  snap.buffer=noise;filter.type='lowpass'
  filter.frequency.setValueAtTime(heavy?3200:6100,n)
  filter.frequency.exponentialRampToValueAtTime(520,n+duration*.55)
  snap.connect(filter)
  function envelope(source,peak,length){
   const gain=audio.createGain()
   source.connect(gain);gain.connect(audio.fxOutput||audio.destination)
   gain.gain.setValueAtTime(.0001,n)
   gain.gain.linearRampToValueAtTime(peak,n+.003)
   gain.gain.exponentialRampToValueAtTime(.0001,n+length)
  }
  envelope(filter,vol*1.7,duration*.62)
  snap.start(n);snap.stop(n+duration*.62)
  const thump=audio.createOscillator()
  thump.frequency.setValueAtTime(heavy?142:235,n)
  thump.frequency.exponentialRampToValueAtTime(heavy?35:65,n+duration)
  envelope(thump,vol,duration)
  thump.start(n);thump.stop(n+duration)
 }
}

// Consolidate rapid manual hits per target, never cover the aim point.
export function hitLabels(camera){
 const entries=[],hud=document.getElementById('hud'),projected=new T.Vector3()
 for(let i=0;i<6;i++){
  const node=document.createElement('span')
  node.className='points';node.hidden=true;hud.append(node)
  entries.push({node,last:-1})
 }
 function post(e,t,damage,tag){
  let row=entries.find(r=>r.target===e)
  if(!row)row=entries.reduce((a,b)=>a.last<b.last?a:b)
  if(row.target!==e||t-row.first>.32||tag==='GUARD'||row.tag==='GUARD'||tag==='BREAK'){
   row.sum=0;row.first=t;row.target=e;row.tag=''
  }
  row.sum+=damage;row.last=t;row.tag=tag||row.tag
  row.node.textContent=(row.sum?Math.round(row.sum)+' ':'')+row.tag
  row.node.dataset.tag=row.tag
 }
 function draw(t,enabled){
  for(const row of entries){
   const {node,target,last}=row,f=(t-last)/.56
   if(!enabled||f>=1||!target||(target.shielded&&row.tag!=='GUARD')){node.hidden=true;continue}
   projected.copy(target.o.position).project(camera)
   const {x,y,z}=projected
   node.hidden=z>1||z< -1||Math.abs(x)>.94||Math.abs(y)>.9
   if(node.hidden)continue
   node.style.left=50*(1+x)+'%'
   node.style.top=50*(1-y)+'%'
   node.style.opacity=Math.min(1,(1-f)*3)
   const right=x<.46
   node.style.transform='translate('+(right?'3.3rem':'calc(-100% - 3.3rem)')+',-'+(2.45+f*2.1)+'rem) scale('+(1+.29*Math.max(0,1-6*f))+')'
  }
 }
 return {post,draw}
}
