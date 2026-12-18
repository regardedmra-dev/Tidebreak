import * as T from 'three'

// World-space plasma ribbons follow each thruster. Age the samples in seconds
// rather than frames so long boosts stay consistent on different GPUs.
export function trails(scene){
 const count=26
 const material=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`attribute float fade;varying float power;varying float h;
    void main(){power=fade;h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float power;varying float h;
    void main(){float z=1.-abs(h*2.-1.);
      vec3 col=mix(vec3(.03,.44,1.),vec3(.46,1.,1.),pow(z,3.));
      gl_FragColor=vec4(col,power*(.25+.75*z));}`
 })
 const wings=[-1,1].map(sign=>{
   let geo=new T.BufferGeometry()
   const pos=new T.BufferAttribute(new Float32Array(count*6),3)
   const fade=new T.BufferAttribute(new Float32Array(count*2),1)
   const uv=[],idx=[]
   for(let j=0;j<count;j++){
     uv.push(j/count,0,j/count,1)
     let a=j*2
     if(j)idx.push(a-2,a-1,a,a,a-1,a+1)
   }
   geo.setIndex(idx);geo.setAttribute('position',pos);geo.setAttribute('fade',fade)
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const strip=new T.Mesh(geo,material);strip.frustumCulled=false
   scene.add(strip)
   return {pos,fade,sign,samples:[],strip}
 })
 let last=-1
 return (t,speed,dash,exhaust,spin)=>{
   if(t===last)return
   last=t
   for(let {pos,fade,sign,samples,strip} of wings){
     const point=exhaust(sign)
     let power=Math.min(1,speed*.61+dash*1.6+spin*.84)
     samples.unshift({t,point,power})
     while(samples.length>count||t-samples.at(-1).t>.24)samples.pop()
     strip.visible=samples.some(a=>a.power>.18)
     if(!strip.visible)continue
     for(let i=0;i<count;i++){
       const a=samples[Math.min(samples.length-1,i)]
       const age=(t-a.t)/.24,w=.135*a.power*(1.-age)
       const h=a.point.y-age*(.66+.15*Math.sin(t*8+sign))-.15
       let opacity=i>=samples.length-1?0:a.power*(1.-age)*.87
       pos.setXYZ(i*2,a.point.x,h+w,a.point.z)
       pos.setXYZ(i*2+1,a.point.x,h-w,a.point.z)
       fade.setX(i*2,opacity);fade.setX(i*2+1,opacity)
     }
     pos.needsUpdate=true;fade.needsUpdate=true
   }
 }
}

// Each foot leaves a widening ribbon fixed to the water, including on turns.
// Samples are stored in world space and reprojected as each swell passes.
export function foamTrails(scene,sea){
 const n=42,history=[]
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute float strength; varying float a; varying vec2 q;
    void main(){a=strength;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float a; varying vec2 q;
    void main(){
     float w=q.y+.065*sin(q.x*87.)+.07*sin(37.*q.x);
     float cut=smoothstep(.0,.32,w)*(1.-smoothstep(.52,1.,w));
     float flecks=.63+.23*cos(q.x*99.+w*13.)+.14*sin(q.x*174.-w*23.);
     gl_FragColor=vec4(.76,.99,1.,a*cut*flecks);
    }`
 })
 const strips=[-1,1].map(sign=>{
  const g=new T.BufferGeometry(),idx=[]
  function attr(name,k){const a=new T.BufferAttribute(new Float32Array(n*2*k),k);g.setAttribute(name,a);return a}
  const pos=attr('position',3),uv=attr('uv',2),alpha=attr('strength',1)
  for(let j=2;j<2*n;j+=2)idx.push(j-2,j-1,j,j,j-1,j+1)
  g.setIndex(idx)
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;scene.add(mesh)
  return {pos,uv,alpha,sign,mesh}
 })
 let last=-1
 return (p,vel,t,touching)=>{
  if(t===last)return
  const speed=vel.length()
  if(history.length&&Math.hypot(history[0].x-p.x,history[0].z-p.z)>17)history.length=0
  if(t-last>=.014){
   history.unshift({x:p.x,z:p.z,t,rx:-vel.z/(speed||1),rz:vel.x/(speed||1),a:touching?Math.min(speed/30,1):0})
   last=t
  }
  while(history.length>n||history.at(-1)?.t<t-.65)history.pop()
  for(const {pos,uv,alpha,sign,mesh} of strips){
   mesh.visible=history.length>1&&history.some(q=>q.a>.05)
   if(!mesh.visible)continue
   for(let j=0;j<n;j++){
    const q=history[Math.min(j,history.length-1)],age=(t-q.t)/.65
    for(let k=0;k<2;k++){
     const offset=sign*(.15+2.6*age+k*(.64+1.75*age))
     const x=q.x+offset*q.rx,z=q.z+offset*q.rz,i=j*2+k
     pos.setXYZ(i,x,sea(x,z,t).h+.083,z)
     uv.setXY(i,age,k);alpha.setX(i,j>=history.length?0:q.a*(1-age))
    }
   }
   pos.needsUpdate=uv.needsUpdate=alpha.needsUpdate=true
  }
 }
}
