import * as T from 'three'

// The lacquer is band shaded in sRGB, with a separate grazing light and
// unlit accents. All facets on a rigid part share a single draw call.
const steel = new T.ShaderMaterial({
  side:T.DoubleSide, fog:true, uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
  vertexShader:`
    attribute vec4 lacquer;
    varying vec3 surface;
    #include <fog_pars_vertex>
    void main(){
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      vec3 n=normalize(normalMatrix*normal);
      vec3 v=normalize(-mvPosition.xyz);
      vec3 sun=mat3(viewMatrix)*normalize(vec3(-.45,.75,-.5));
      vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
      float L=dot(n,sun)*.7+dot(n,up)*.3;
      vec3 key=mix(vec3(.48,.57,.74),vec3(.79,.865,.98),smoothstep(-.58,-.53,L));
      key=mix(key,vec3(1.08,1.06,1.),smoothstep(.06,.09,L));
      key+=.075*L;
      vec3 paint=key*lacquer.rgb;
      float edge=abs(dot(n,v));
      float spec=dot(n,normalize(sun*.55+v));
      paint+=vec3(.36,.54,.72)*(.34*(1.-smoothstep(.0,.25,edge))+.24*step(.96,spec)+.32*step(.995,spec));
      paint+=vec3(.022,.036,.068)*max(0.,-L);
      surface=mix(paint,lacquer.rgb,lacquer.a);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`
    varying vec3 surface;
    #include <fog_pars_fragment>
    void main(){
      gl_FragColor=vec4(pow(clamp(surface,0.,1.),vec3(2.2)),1.);
      #include <fog_fragment>
      #include <colorspace_fragment>
    }`
})
const ink=new T.MeshBasicMaterial({color:0x0c1332,side:T.BackSide})
const W=0xf5fbff,B=0x9fb8dc,D=0x19274a,K=0x080e20,S=0x42597e,G=0xffc452,R=0xff2443,
      CY=0x103efff,HI=0x1ecffff
const V=(...a)=>new T.Vector3(...a)
function hull(){
 const pos=[],paint=[],norm=[],contour=[]
 function tri(a,b,c,col){
   let n=V().subVectors(b,a).cross(V().subVectors(c,a)).normalize()
   for(let p of [a,b,c]){
     pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
     paint.push(((col>>16)&255)/255,((col>>8)&255)/255,(col&255)/255,(col>>24)&1)
   }
 }
 function strip(r,q,c){
   for(let i=0;i<r.length;i++){
     let j=(i+1)%r.length
     let color=Array.isArray(c)?c[i%c.length]:c
     tri(r[i],r[j],q[i],color)
     tri(q[i],r[j],q[j],color)
   }
 }
 const poly=(p,z,depth,c,bevel=.08,bcol=c,ecol=D,shift=[0,0],taper=1)=>{
   if(T.ShapeUtils.isClockWise(p.map(([x,y])=>new T.Vector2(x,y))))p=p.slice().reverse()
   let verts=p.map(([x,y,h=0])=>V(x,y,z+h))
   let a=verts.reduce((m,v)=>m.add(v),V()).divideScalar(p.length)
   let inset=verts.map(v=>v.clone().lerp(a,bevel))
   let mid=verts.map(v=>v.clone().add(V(0,0,-Math.min(bevel*.6,depth*.5))))
   let base=verts.map(v=>v.clone().lerp(a,1-taper).add(V(...shift,-depth)))
   let tris=T.ShapeUtils.triangulateShape(p.map(([x,y])=>new T.Vector2(x,y)),[])
   for(let [i,j,k] of tris){
     tri(inset[i],inset[j],inset[k],c)
     if(depth>0)tri(base[i],base[k],base[j],bcol)
   }
   if(bevel>0)strip(mid,inset,bcol)
   if(depth>0)strip(base,mid,ecol)
   if(depth>.10){
     const w=.011
     const edge=v=>v.clone().add(v.clone().sub(a).setZ(0).normalize().multiplyScalar(w))
     const bottom=base.map((v,i)=>v.clone().add(edge(verts[i]).sub(verts[i])).add(V(0,0,-w)))
     const rim=mid.map(edge)
     const top=inset.map(v=>v.clone().add(V(0,0,.002)))
     function add(a,b,c){contour.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)}
     for(let [i,j,k] of tris){
       add(top[i],top[j],top[k])
       add(bottom[i],bottom[k],bottom[j])
     }
     for(let i=0;i<p.length;i++){
       let j=(i+1)%p.length
       add(bottom[i],bottom[j],rim[i]);add(rim[i],bottom[j],rim[j])
       add(rim[i],rim[j],top[i]);add(top[i],rim[j],top[j])
     }
   }
 }
 const tag=(p,z,c)=>poly(p,z,0,c,0)
 const band=(a,b,w,z,c,depth=.012,bevel=.0,edges=D)=>{
   let x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y)
   let l=w*.5/len
   poly([[a[0]-y*l,a[1]+x*l],[a[0]+y*l,a[1]-x*l],[b[0]+y*l,b[1]-x*l],[b[0]-y*l,b[1]+x*l]],z,depth,c,bevel,c,edges)
 }
 const tube=(x,y,rings,n=12,phase=Math.PI/n)=>{
   let prev
   for(let [r,z,color] of rings){
     let row=Array.from({length:n},(_,i)=>V(x+Math.cos(i*2*Math.PI/n+phase)*r,y+Math.sin(i*2*Math.PI/n+phase)*r,z))
     if(prev)strip(prev,row,color)
     prev=row
   }
 }
 const flipZ=(addPlates)=>{
   const start=pos.length,contourStart=contour.length
   addPlates()
   for(let j=start+2;j<pos.length;j+=3){pos[j]=-pos[j];norm[j]=-norm[j]}
   for(let j=contourStart;j<contour.length;j+=9){
      for(let k=0;k<3;k++){
        let temp=contour[j+k];contour[j+k]=contour[j+k+3];contour[j+k+3]=temp
        contour[j+k*3+2]*=-1
      }
   }
 }
 const mesh=(parent)=>{
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
   g.setAttribute('lacquer',new T.Float32BufferAttribute(paint,4))
   let m=new T.Mesh(g,steel)
   if(contour.length){
      let outline=new T.BufferGeometry()
      outline.setAttribute('position',new T.Float32BufferAttribute(contour,3))
      m.add(new T.Mesh(outline,ink))
   }
   parent.add(m)
   return m
 }
 return {poly,band,tag,tube,mesh,flipZ}
}
let haloMap
function halo(parent,color,x,y,z,w,h=w,opacity=.8){
 if(!haloMap){
   let a=new Uint8Array(64*64*4)
   for(let i=0;i<4096;i++){
     let r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/31.5
     a.set([255,255,255,Math.round(255*Math.pow(Math.max(1-r,0),3))],i*4)
   }
   haloMap=new T.DataTexture(a,64,64)
   haloMap.magFilter=T.LinearFilter
   haloMap.needsUpdate=true
 }
 const mat=new T.SpriteMaterial({map:haloMap,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false})
 let spr=new T.Sprite(mat);spr.position.set(x,y,z);spr.scale.set(w,h,1)
 parent.add(spr)
 return spr
}
function binder(side,rescue=false){
 const R=rescue?0xff6226:0xff2443
 const {poly,tag,tube,band,mesh,flipZ}=hull()
 // Suspended drive block, bridge and forward bow
 poly([[-.82,.27],[-.45,.29],[.1,.2],[.15,-.25],[-.48,-.18],[-.82,.02]],.04,.42,D,.18,S,K)
 band([-.77,.11],[-.23,.025],.052,.067,CY)
 for(let i=0;i<2;i++)band([-.747+i*.068,-.008],[-.726+i*.068,.195],.033,.09,S,.08)

 poly([[-.58,.27],[-.19,.51],[.27,.43],[.51,.03],[.3,-.58],[-.32,-.54],[-.6,-.22]],.58,2.8,D,.14,S,K,[.54,.02],.3)
 poly([[-.57,.25],[-.12,.48],[.32,.39],[.28,.14],[-.31,-.01]],.26,2.35,W,.14,B,B,[.39,.07],.54)
 poly([[-.43,-.25],[.34,-.37],[.19,-.59],[-.22,-.68]],.38,2.73,R,.12,R,0xc81c40,[.6,.4],.28)
 for(let n of [-1,1]){
   const x=n*.167+.26
   tube(x,.4,[[.132,-.28],[.132,-1.59,D],[.1,-1.7,B],[.088,-2.53,S],[.11,-2.55,W],[.11,-2.83,K],[.074,-2.84,CY],[0,-2.84,K]],8)
 }
 // Port and starboard prow armor
 flipZ(()=>{
   poly([[.235,.167],[.342,.391],[.656,.337],[.927,.017],[.69,-.226],[.354,-.092]],2.413,1.98,W,.118,B,D,[-.57,-.083],1.57)
   poly([[.287,.239],[.536,.241],[.737,.114],[.714,.014],[.307,.063]],2.447,.17,D,.105,S,K)
   band([.34,.139],[.649,.119],.035,2.457,CY)
   poly([[.336,-.031],[.671,-.108],[.879,.039],[.714,-.251]],2.457,.16,R,.13,S,K)
   band([.732,.069],[.816,.074],.028,2.458,G)
   poly([[-.142,.415],[-.089,.579],[.611,.523],[.678,.29],[.308,.167],[-.107,.219]],1.49,1.44,W,.107,B,S,[-.183,.081],1.22)
   for(let i of [-1,1]){
      let x=i*.167+.26
      tube(x,.4,[[.146,1.49],[.143,1.61,D],[.113,1.658,G],[.103,1.75,D],[.094,1.763,W],[.094,1.96,S],[.09,1.96,K]],8)
      tube(x,.4,[[.088,2.36],[.099,2.39,K],[.099,2.455,W],[.12,2.475,S],[.12,2.586,W],[.11,2.696,D],[.112,2.708,CY],[.111,2.766,K]],8)
   }
   poly([[.27,.458],[.681,.927],[1.43,1.64],[1.226,1.124],[.684,.353]],.245,.16,W,.097,B,D)
   tag([[1.042,1.26],[1.394,1.59],[1.275,1.282],[1.011,1.023]],.252,R)
   band([.637,.692],[.935,1.119],.042,.26,D)
   poly([[.725,.386],[1.24,.93],[1.174,.541],[.797,.116]],.274,.175,K,.08,S,D)
   band([.844,.346],[1.158,.726],.048,.296,CY)
   poly([[.532,-.098],[.993,-.261],[1.156,-.743],[.779,-.573]],.435,.197,W,.099,B,S)
   tag([[.761,-.272],[1.002,-.32],[1.127,-.688],[.936,-.541]],.449,D)
   band([.822,-.299],[1.004,-.506],.054,.456,G)
   poly([[.892,-.312],[.996,-.506],[1.222,-.886],[1.089,-.82]],.312,.29,R,.089,R,K)
 })
 // Primary vane
 poly([[-.12,.29],[.41,1.03],[1.31,1.86],[1.13,1.06],[.54,.18],[.23,-.09]],.34,.54,D,.07,S,K,[.12,-.18])
 poly([[.72,1.24],[1.31,1.88],[1.22,1.47],[.79,1.02]],.36,.24,R,.085,R,D)
 poly([[.03,.63],[.39,1.16],[1.24,1.83],[.94,1.24],[.34,.51]],.4,.26,W,.095,B,D)
 band([.395,1.087],[.652,1.283],.028,.411,D)
 band([.409,1.067],[.599,1.21],.009,.412,S)
 tag([[.539,1.081],[.597,1.113],[.781,1.286],[.723,1.255]],.411,G)
 tag([[.76,1.407],[1.203,1.797],[1.072,1.573],[.739,1.323]],.409,R)
 poly([[.43,.46],[1.06,1.245],[.625,.43],[.33,.18]],.39,.12,B,.13,S,K)
 band([.56,.57],[.97,1.15],.036,.409,CY)
 poly([[.31,.325],[.71,.58],[1.28,1.2],[1.11,.61],[.7,.11],[.31,-.045]],.265,.46,K,.08,S,D)
 poly([[.51,.36],[1.29,1.21],[1.083,.62],[.74,.32]],.293,.1,W,.108,B,S)
 tag([[1.046,.926],[1.29,1.21],[1.172,.877],[1.023,.73]],.3,D)
 tag([[.971,.846],[1.01,.886],[.99,.707],[.949,.668]],.31,G)
 band([.75,.205],[1.06,.535],.058,.297,CY)
 // Lower keel with vents
 poly([[.02,-.28],[.51,.07],[.94,-.39],[1.045,-1.21],[.73,-1.07],[.25,-.74]],.41,.67,K,.07,S,D,[.2,.31])
 poly([[.43,-.38],[.87,-.33],[1.056,-1.22],[.644,-.871]],.46,.27,R,.077,R,D)
 poly([[.24,-.35],[.59,-.23],[.8,-.49],[.94,-1.075],[.44,-.722]],.51,.21,W,.098,B,S)
 tag([[.5,-.61],[.764,-.714],[.904,-1.03],[.605,-.806]],.518,D)
 tag([[.582,-.445],[.704,-.473],[.77,-.588],[.73,-.569]],.524,D)
 band([.414,-.527],[.7,-.627],.036,.521,G)
 poly([[-.26,-.36],[.32,-.43],[.48,-1.09],[.275,-1.015],[-.05,-.74]],.515,.55,S,.08,D,K)
 tag([[.01,-.55],[.265,-.580],[.392,-.93],[.232,-.818]],.533,K)
 band([.113,-.618],[.346,-.877],.051,.538,CY)
 // Shield shoulder and high-contrast countersunk seams
 poly([[-.58,.22],[-.116,.88],[.28,.93],[.56,.52],[.62,.19],[.22,-.16],[-.15,-.29],[-.53,-.08]],.70,.62,K,.092,S,D)
 poly([[-.54,.178],[-.151,.87],[.28,.918],[.506,.57],[.49,.42],[.10,.27],[-.24,.095]],.737,.24,W,.092,B,S)
 tag([[-.486,.228],[-.183,.765],[-.148,.751],[-.36,.214]],.746,D)
 tag([[-.139,.836],[.226,.861],[.238,.813],[-.157,.79]],.746,R)
 tag([[.25,.889],[.45,.579],[.381,.563],[.18,.859]],.746,D)
 for(let i=0;i<3;i++)band([-.304+i*.036,.374+i*.05],[-.22+i*.036,.374+i*.05],.023,.75,G)
 tag([[-.352,.227],[-.298,.362],[-.193,.362],[-.215,.299]],.749,K)
 // Stenciled hull number, mirrored gill markings
 let x0=side===1?.035:.146
 if(rescue){
   const num=(a,b,c,d)=>band([x0+a*side,b],[x0+c*side,d],.03,.752,D)
   num(.026,.51,.026,.68);num(-.018,.642,.032,.68)
   num(.084,.678,.195,.678);num(.192,.68,.192,.594)
   num(.084,.595,.197,.595);num(.085,.596,.085,.51);num(.084,.51,.197,.51)
 }else{
 for(let i of [-1,1])band([x0+i*.05,.512],[x0+i*.05,.677],.034,.752,D)
 for(let y of [.51,.678])band([x0-.054,y],[x0+.053,y],.03,.752,D)
 band([x0+.111*side,.678],[x0+.207*side,.678],.03,.752,D)
 band([x0+.205*side,.681],[x0+.145*side,.51],.032,.752,D)
 }
 poly([[.21,.27],[.52,.491],[.79,.025],[.712,-.287],[.364,-.488],[.204,-.231]],.732,.45,R,.12,0xcd1742,D)
 poly([[.447,.25],[.682,.19],[.827,-.143],[.639,-.412],[.436,-.485],[.477,-.17]],.764,.48,W,.13,B,K)
 for(let i=0;i<3;i++)band([.521+i*.04,-.323+i*.081],[.655+i*.04,-.287+i*.081],.039,.778,D)
 poly([[-.54,.045],[-.22,-.08],[.11,-.51],[-.183,-.61],[-.48,-.42]],.733,.56,B,.115,S,D)
 band([-.453,-.113],[-.27,-.483],.04,.75,CY)
 // Armored magnetic nozzle 
 for(let i=0;i<8;i++){
   let a=(i+.5)*Math.PI/4
   const point=d=>[.005+Math.cos(a)*d,-.066+Math.sin(a)*d]
   band(point(.274),point(.348),.018,.855,D)
 }
 tube(.005,-.066,[[.41,.54],[.468,.745,D],[.46,.776,K],[.42,.819,[B,D,D]],[.405,.821,K],[.39,.842,K],[.34,.846,[G,G,S,S]],[.33,.838,K],[.28,.839,CY],[.24,.856,S],[.237,.881,D],[.19,.888,K],[.173,.87,CY],[0,.879,HI]],16)
 return mesh
}
function plume(){
 const {tube,mesh}=hull()
 tube(0,0,[[.177,0],[.135,.265,CY],[0,1,0x10bb6ff]],9)
 tube(0,0,[[.122,0],[0,.79,HI]],8)
 let r=mesh(new T.Group())
 // Slender ion sparks are part of the cone, so the streams animate
 // together without a draw call for each particle.
 let {array}=r.geometry.attributes.position, points=Array.from(array)
 for(let i=1;i<=18;i++){
   for(let [x,y] of [[-1,0],[1,0],[0,1]])points.push(x,y,i+2)
 }
 r.geometry=new T.BufferGeometry()
 r.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 r.geometry.boundingSphere=new T.Sphere(V(0,0,.5),1.12)
 r.material=new T.ShaderMaterial({
   uniforms:{clock:{value:0}},
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`
     varying vec3 p;
     varying float spark;
     uniform float clock;
     void main(){
       p=position;
       spark=0.;
       if(p.z>1.5){
         float seed=p.z;
         float a=seed*2.4+clock*.7;
         float u=fract(clock*(1.84+sin(seed)*.7)+seed*.711);
         float size=sin(u*3.14159);
         vec2 dir=vec2(cos(a),sin(a));
         vec2 width=vec2(sin(a),-cos(a))*.014*p.x*size;
         p=vec3(dir*(.11+.24*u)+width,u+p.y*.108*size);
         spark=.05+size;
       }
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying vec3 p;
     varying float spark;
     void main(){
       if(spark>0.)gl_FragColor=vec4(.39,.99,1.,spark*.88);
       else gl_FragColor=vec4(.12,1.-.84*p.z,1.,.86*pow(max(1.-p.z,0.),1.7));
     }`
 })
 return r
}
export function makeRig(parent,rescue=false){
 const halves=[],tail=plume()
 for(let i of [-1,1]){
   let hand=new T.Group();parent.add(hand);hand.scale.x=i
   let mount=new T.Group();hand.add(mount)
   binder(i,rescue)(mount)
   let glow=halo(mount,0x00bfff,.005,-.066,1,2.04)
   let star=halo(mount,0x82ffff,.005,-.066,1,2.3,.145)
   let flame=tail.clone();mount.add(flame);flame.position.set(.005,-.066,.865)
   let shot=halo(mount,0xffb44c,.28,.46,-2.95,1.9)
   const slide=new T.Group();mount.add(slide);slide.position.set(.28,.46,-1.38)
   slide.add(shot);shot.position.set(0,0,-1.57)
   const metal=new T.MeshBasicMaterial({color:0x24304a}),trim=new T.MeshBasicMaterial({color:0x69faff})
   const rods=[]
   for(let j=-1;j<=1;j++){
    const barrel=new T.Mesh(new T.CylinderGeometry(.088,.144,1.54,8),metal)
    barrel.rotation.x=Math.PI/2;barrel.position.set(.22*j,0,-.76)
    const ring=new T.Mesh(new T.CylinderGeometry(.12,.12,.19,8),trim)
    ring.position.y=.62;barrel.add(ring);slide.add(barrel);rods.push(barrel)
   }
   halves.push({i,mount,flame,glow,star,shot,slide,rods,trim,last:-10})
 }
 const aimRig=function(t,speed=0,strafe=0,lift=0,dash=0,shoot=0,x=0,y=0,side=1,bank=0,glide=0,dive=0,spin=0,surge=false){
   const pulseMotion=.026*Math.sin(t*1.84)
   tail.material.uniforms.clock.value=t
   for(let {i,mount,flame,glow,star,shot} of halves){
     let active=Math.min(1,speed*.63+lift*.46+dash)
     let pulse=Math.sin(35*t+i)*.045+Math.sin(49*t)*.038
     mount.position.set(1.47+.57*glide-.17*dive+lift*.11+dash*.095,1.77+.056*Math.sin(t*2.1+i*.53)+lift*.09,.02+(side===i?Math.min(1,shoot)*.23:0)+dash*.23)
     mount.rotation.set(.023-.22*dive+.14*lift-.122*speed+.29*y+pulseMotion,.054+.13*dash+i*strafe*.078-i*.225*x,.09*lift-.14*active+.031*Math.cos(t*1.7)+i*strafe*.083-i*bank*.16-.64*glide+.29*dive)
     mount.position.x-=spin*(rescue?.39:.21)
     mount.rotation.z+=spin*(rescue?.29:-.23)
     flame.rotation.x=.52+.39*lift
     flame.scale.z=(.38+pulse+active*1.42+dash*1.23)*(1-.68*glide)
     glow.material.opacity=.77+active*.22+pulse
     glow.material.color.setHex(surge?0xff9f2f:0x00bfff)
     star.material.color.setHex(surge?0xffed68:0x82ffff)
     star.material.opacity=surge?.86:.145
     star.scale.x=(surge?4.5:2.25)+active*.92+pulse
     shot.material.opacity=side===i?Math.min(1,shoot*1.7):0
   }
 }
 aimRig.kick=(side,point,t)=>{
  const a=halves[side===1?1:0]
  a.last=t
  const v=a.mount.worldToLocal(point.clone()).sub(a.slide.position).normalize()
  a.slide.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),v)
 }
 aimRig.style=(main,level,t,color)=>{
  for(const a of halves){
   const f=Math.max(0,1-(t-a.last)/.19)
   a.slide.position.z=-1.38+.47*f*f
   a.slide.scale.set(1+Math.min(3,level/4)*.13,1+main*.07,1+Math.min(3,level/4)*.075)
   a.shot.material.opacity=f
   if(!f)a.slide.quaternion.slerp(new T.Quaternion(),.19)
   a.trim.color.setHex(color)
   a.rods.forEach((o,j)=>o.visible=j===1||main===1||main>=4||level>=5)
  }
 }
 aimRig.mount=side=>halves[side===1?1:0].mount
 aimRig.exhaust=i=>halves[i===1?1:0].flame.getWorldPosition(new T.Vector3())
 aimRig.socket=side=>halves[side===1?1:0].shot.getWorldPosition(new T.Vector3())
 return aimRig
}
const E=0x351944,A=0x763071,F=0x1ff1562,P=0x1fff5e7,X=0x1ac0041,L=0x1ff98a9
function makeCarapace(boss){
 const {poly,band,tube,mesh}=hull()
 const gem=boss?G:0xb03968
 // Razor lash arms, extending toward center under the core
 poly([[.5,.37],[1.36,.64],[1.85,.18],[1.65,-.3],[1.07,-.63],[.42,-.4]],.37,1.18,E,.15,A,K)
 band([.77,-.08],[1.81,.194],.12,.404,F)
 poly([[1.24,.56],[1.87,.53],[1.97,-.3],[1.56,-1.07],[1.04,-1.45],[1.32,-.65],[1.29,-.15]],.62,1.36,K,.14,E,K,[.24,.32])
 poly([[1.53,.13],[1.9,-.26],[1.42,-1.17],[1.23,-1.27],[1.45,-.54]],.698,.46,E,.09,A,K)
 poly([[1.36,-.61],[1.42,-.77],[1.05,-1.42],[.76,-1.6]],.627,.23,F,.12,L,X)
 for(let i=0;i<3;i++)band([1.58+i*.073,-.613+i*.14],[1.4+i*.073,-.513+i*.14],.043,.718,F)
 poly([[1.28,.61],[1.62,.79],[2.06,.45],[1.78,-.12],[1.29,-.349]],.84,.64,D,.17,E,K)
 poly([[1.31,.438],[1.625,.67],[1.787,.248],[1.43,-.089]],.866,.26,E,.13,A,K)
 tube(1.48,.337,[[.22,.846],[.188,1,E],[.118,1.023,gem],[.064,.99,K],[0,.999,F]],6)
 // Scythe forewings
 poly([[.63,.45],[1.41,.87],[2.35,1.09],[3.19,1.72],[2.68,.53],[2.04,.012],[1.31,.063]],.113,1.08,K,.072,E,D,[.31,.04])
 poly([[.812,.438],[2.38,1.08],[3.15,1.67],[2.57,.783],[2.12,.423],[1.16,.18]],.2,.6,E,.103,A,K)
 poly([[2.05,.864],[2.67,1.07],[3.02,1.47],[2.4,1.14]],.218,.18,gem,.07,A,K)
 poly([[1.6,.55],[2.416,.835],[1.903,.414],[1.53,.269]],.269,.14,F,.095,X,E)
 band([2.06,.184],[2.627,.56],.071,.17,F)
 poly([[1.33,.097],[2.24,.25],[2.815,.414],[2.44,-.158],[1.81,-.22]],-.31,.61,E,.11,A,K)
 poly([[2.28,.049],[2.752,.335],[2.226,-.332],[2.01,-.472]],-.28,.45,K,.079,F,K)
 // Crown fins
 poly([[.36,.536],[1.163,1.325],[1.31,1.916],[1.45,1.12],[1.14,.546]],-.29,1.16,D,.138,A,K,[.4,-.38])
 poly([[.454,.409],[1.15,1.196],[1.178,.758],[.821,.421]],-.084,.4,E,.06,A,D)
 band([.83,.577],[1.164,1.067],.076,-.06,F)
 poly([[.35,.38],[.88,.855],[1.996,1.13],[1.22,.412],[.46,.12]],.655,.71,K,.09,E,K)
 poly([[.48,.307],[.79,.63],[1.544,.922],[1.144,.533]],.697,.23,E,.15,A,K)
 band([.745,.363],[1.39,.768],.059,.713,F)
 if(boss){
   poly([[1.71,.577],[2.1,1.264],[2.286,2.035],[2.376,1.19],[1.954,.83]],-.233,.59,E,.07,gem,K)
   poly([[2.085,-.23],[2.53,.03],[3.084,-.941],[2.9,-1.664],[2.69,-.823],[2.07,-.748]],-.019,1.45,K,.083,E,K,[.16,.4])
   band([2.25,-.28],[2.91,-.755],.105,.005,F)
   poly([[2.11,-.31],[2.61,-.655],[2.02,-1.69],[2.206,-.875]],.02,1,E,.14,gem,K,[.1,.22])
   poly([[1.126,.643],[1.9,1.01],[2.9,1.19],[2.48,.75],[1.123,.389]],.713,.83,E,.09,gem,K)
   band([1.36,.625],[2.34,.942],.081,.738,gem)
   for(let i=0;i<3;i++)tube(2.117+i*.191,.66+i*.048,[[.115,.677],[.106,1.1+i*.075,E],[.091,1.11+i*.075,F],[0,1.104+i*.075,K]],8)
 }
 return mesh
}
function centerCore(boss){
 const {poly,band,tube,mesh}=hull()
 const gem=boss?G:A
 tube(0,0,[[0,-1.63],[.72,-1.37,K],[1.1,-.346,E],[.98,.28,D],[.85,.612,E],[.74,.703,[A,K]],[.716,.734,X],[.641,.73,F],[.58,.761,K],[.49,.889,[A,E]],[.371,.926,K],[.351,.927,F],[.306,.961,X],[.271,.962,F],[.12,1.026,L],[0,1.05,P]],12)
 for(let q of [-1,1]){
   let mirror=p=>p.map(([x,y])=>[q*x,y])
   poly(mirror([[.18,.445],[.751,.694],[1.26,.291],[1.022,-.363],[.635,-.56],[.693,.033]]),.8,.82,E,.16,A,K)
   poly(mirror([[.384,.451],[.926,.485],[1.287,.389],[.88,.144],[.57,.118]]),.937,.39,K,.131,gem,E)
   band([.577*q,.23],[1.011*q,.367],.063,.956,F)
   poly(mirror([[.21,-.451],[.464,-.276],[.753,-.523],[.593,-.878],[.25,-.712]]),.696,.58,K,.157,E,D)
   poly(mirror([[.377,.66],[.51,1.38],[.745,.76],[.812,.38]]),.427,.725,K,.135,gem,E)
   if(boss)poly(mirror([[.218,.61],[.577,1.27],[1.01,1.6],[.741,.888]]),.51,.44,E,.12,G,K)
 }
 poly([[0,.41],[-.315,.794],[0,boss?1.92:1.16],[.315,.794]],.729,.71,K,.19,gem,E,[0,-.41],1.4)
 poly([[0,.64],[-.091,.806],[0,boss?1.4:1.04],[.091,.806]],.747,.2,F,.115,F,X)
 poly([[0,-.514],[-.458,-.781],[0,-1.499],[.458,-.781]],.603,1.63,K,.18,E,D,[0,.555])
 band([0,-.686],[0,-1.118],.072,.624,F)
 return mesh
}
const fleetCache=[]
export function makeFoe(parent,boss=false){
 let model=fleetCache[+boss]
 if(!model){
   model=new T.Group()
   centerCore(boss)(model)
   let arm=makeCarapace(boss)
   for(let sign of [-1,1])arm(model).scale.x=sign
   fleetCache[+boss]=model
 }
 let body=model.clone();parent.add(body)
 let glow=halo(parent,0xff0845,0,0,1.11,boss?4.45:3.6)
 let ray=halo(parent,0xff224c,0,0,1.12,boss?6.3:4.21,.309)
 let crown
 if(boss){
   const {tube,poly,mesh}=hull()
   for(let j=0;j<12;j++){
     let a=j*Math.PI/6
     let v=(r,b)=>[Math.sin(a+b)*r,Math.cos(a+b)*r]
     poly([v(2.68,0),v(2.264,.042),v(2.045,0),v(2.264,-.042)],-1.46,.083,K,.131,G,K)
     poly([v(2.54,0),v(2.264,.02),v(2.17,0),v(2.264,-.02)],-1.449,0,F,0)
   }
   tube(0,0,[[2.39,-1.67],[2.39,-1.54,D],[2.351,-1.49,G],[2.19,-1.49,[E,K,E,K]],[2.16,-1.5,F],[2.14,-1.52,K]],48)
   tube(0,0,[[2.56,-1.59],[2.535,-1.6,[F,F,F,F,F,X,X,X]]],48)
   crown=mesh(parent)
 }
 return function(t,stun=0){
   let intensity=stun>0?.32:.91+.08*Math.sin(t*5.55)
   glow.material.opacity=intensity
   ray.material.opacity=intensity
   if(crown)crown.rotation.z=t*.29
 }
}
