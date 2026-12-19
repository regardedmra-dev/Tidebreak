import {neckBinding,shoulderBinding,pelvisBinding,hipShader,fittedRows} from './fit'
import {tailoring,seams} from './uniform'
import {strapPoint,foundation,thigh,sleeve,shapeBody,sealRings,sections,insert} from './anatomy'
import {fitHeadgear} from './elevation'
import {lashes} from './lashes'
import {paintFaceMap,paintPlanes,keyDirection} from './anime-light'
import {sculpt,makeup,cornea} from './redesign'
import {makeDynamics,bendShader} from './dynamics'
import * as T from 'three'

// Rin – swim rescue uniform in local metres. Batch all clothing in each moving joint.
export function makeRin(parent) {
 const vec=(...v)=>new T.Vector3(...v),{sin,cos,PI}=Math
 const cutwork=tailoring(),panel=id=>cutwork.panel(pos.length,id)
 const uniforms={wear:{value:0},motion:{value:new T.Vector4()},dash:{value:0},gesture:{value:new T.Vector3()}}
 const clothMotion=makeDynamics(uniforms)
 const material=new T.ShaderMaterial({uniforms,vertexShader:`
 uniform float wear; attribute float sectionId; varying vec4 garment;
 attribute vec3 paint;
 attribute vec3 cloth;
 uniform vec4 motion;
 uniform float dash; uniform vec3 gesture;
 uniform vec3 drape[7];
 ${bendShader}
 ${hipShader}
 varying vec3 N,V,L,C; varying vec2 hair;
 void main(){
   vec3 p=position,flowNormal=normal;
   float w=cloth.x;
   float t=motion.x;
   float speed=motion.y;
   float turn=motion.z;
   float phase=cloth.y;
   if(cloth.z==2.){
      follow(p,flowNormal,w,true);
   }else if(cloth.z==3.){
      float index=clamp(w*8.43,0.,5.999);
      int k=int(index);
      vec3 offset=mix(drape[k],drape[k+1],fract(index));
      float ripple=.037*sin(t*3.04-5.3*w+phase)+.013*cos(5.1*t-7.1*w-phase);
      p+=offset+vec3(.48*ripple,ripple,.69*ripple)*w;
      flowNormal=normalize(normal+vec3(offset.x,offset.z,-offset.y)*.45);
   }else if(cloth.z==6.){
      joinNeck(p,flowNormal);
   }else if(cloth.z==9.){
      guardPlate(p,flowNormal,phase);
   }else if(cloth.z==5.){
      float angle=(.095+(.167-.107*phase)*speed+(.445-.382*phase)*dash+.12*motion.w+.075*sin(1.75*t+phase)+.16*gesture.x+.1*gesture.y+(.39-.33*phase)*gesture.z);
      if(sectionId==4.||sectionId==7.)joinArm(p,flowNormal,phase);
      hinge(p,flowNormal,vec2(2.297,.028),.302,angle);
   }else if(cloth.z==4.){
      joinHip(p,flowNormal,phase);
      float bend=-(.075+(.254+.146*phase)*speed+(.314+.105*phase)*motion.w+(.321+.278*phase)*dash+.08*gesture.z*(phase+1.));
      hinge(p,flowNormal,vec2(1.115,-.025),.36,bend);
   }
   #ifdef EDGE
    if(cloth.z==6.)p-=flowNormal*.002;else p+=flowNormal*(cloth.z==1.? .0027:.0039);
   #endif
   N=normalize(normalMatrix*flowNormal);
   L=mat3(viewMatrix)*vec3(-.45,.75,-.5);
   vec4 mv=modelViewMatrix*vec4(p,1.);
   V=-mv.xyz; C=paint;hair=vec2(cloth.z==1.?1.:0.,position.y+.034*sin(18.*position.x+phase*.75));
   garment=vec4(position,sectionId);
   // Whole panels share an ID. Clip hidden panels before rasterization.
   if(sectionId>4.5&&(wear<.5||(sectionId==7.||sectionId==9.)&&wear<2.5)||
      sectionId>.5&&sectionId<4.5&&(wear>2.5||wear>1.5&&sectionId>1.5&&sectionId<3.5)){
     gl_Position=vec4(2.,2.,2.,1.);
     return;
   }
 gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`
 ${seams.replaceAll("RESCUE","true").replaceAll("ACCENT","vec3(.04,.82,.87)")}
 varying vec3 N,V,L,C; varying vec2 hair;
 void main(){
 vec3 tint=C; tailor(tint);
 #ifdef EDGE
  gl_FragColor=vec4(.062,.069,.171,1.);
 #else
   vec3 n=normalize(N),v=normalize(V);
   float f=clamp(dot(n,v),0.,1.);
   float light=dot(n,L);
   vec3 base=mix(tint*vec3(.67,.71,.84)+vec3(.017,.018,.05),tint,smoothstep(-.58,-.515,light));
   base=mix(base,tint*vec3(1.055,1.046,1.018)+.025,smoothstep(.26,.35,light));
   float rim=smoothstep(.71,.78,1.-f)*smoothstep(.05,.65,light);
   if(hair.x>.5){
      float shadow=smoothstep(.14,.20,light+.58);
      base=mix(C*vec3(.61,.715,.84)+vec3(.02,.01,.07),C,shadow);
      base+=vec3(.22,.20,.13)*smoothstep(.13,.22,light);
      base*=mix(vec3(1.),vec3(.74,.79,.96),smoothstep(3.05,3.16,hair.y));
      float streak=1.-smoothstep(.013,.021,abs(hair.y-2.963));
      float streak2=1.-smoothstep(.005,.009,abs(hair.y-2.887));
      base=mix(base,vec3(.96,1.,1.),min(1.,streak+.62*streak2)*smoothstep(.33,.71,f));
   }
   // Lacquer highlights follow the moving camera on the gold trim.
   if(C.r>.72 && C.g>.42 && C.b<C.g*.78){
     float g=dot(n,normalize(L+.95*v));
     base+=vec3(.27,.25,.16)*smoothstep(.87,.946,g);
     base+=vec3(.21,.18,.14)*smoothstep(.976,.99,g);
   }
   if(C.b>C.r+.041 && C.r<.34){
     float spec=dot(n,normalize(L+1.21*v));
     base+=vec3(.093,.105,.142)*smoothstep(.76,.96,spec);
     base+=vec3(.046,.043,.097)*smoothstep(.21,.93,f)*(1.-smoothstep(.51,.99,f));
     base+=vec3(.075,.117,.162)*smoothstep(.98,.997,spec)*(garment.w==3.?.19:1.);
   }
   base+=rim*vec3(.25,.32,.37);
   base+=vec3(.13,.22,.31)*smoothstep(.79,.82,1.-f)*(1.-smoothstep(-.85,-.15,light));
   if(garment.w<4.5&&C.r>.922 && C.b>.57 && C.b<.82 && C.g<.88 && C.g>.677){ base=C*mix(vec3(.948,.865,.849),vec3(1.,1.,1.),smoothstep(-.65,.13,light)); } if(C.r>1.1 || C.g>1.1)base=C;
   bool clothSkin=garment.w<.5&&C.r>.975&&C.g>.794&&C.g<.89&&C.b>.67&&C.b<.82;
   if((garment.w>=4.5||clothSkin)&&tint.r>.91&&tint.r>tint.g+.07&&tint.b>.6){
      float key=smoothstep(-.74,.49,light);
      base=tint*mix(vec3(.86,.695,.674),vec3(1.018,1.,.998),key);
      base+=vec3(.036,.019,.016)*rim;
      if(garment.w==5.&&garment.z<0.){
        vec2 uv=vec2(abs(garment.x),garment.y);
        float center=1.-smoothstep(.0,.018,uv.x);
        float soft=exp(-pow(abs(uv.y-2.302)/.138,2.));
        vec2 d=(uv-vec2(0.,2.244))/vec2(.008,.014);
        float hollow=exp(-dot(d,d));
        float oblique=exp(-pow(abs(uv.x-.122+.16*(uv.y-2.27))/.019,2.));
        base*=1.-vec3(.32,.55,.59)*(.68*hollow+soft*(.079*center+.096*oblique));
      }
   }
   // The same broad highlight runs across the fabric and its piping.
   if(garment.w==1.||garment.w==5.){
    vec3 local=garment.xyz;
    float front=1.-smoothstep(-.14,-.025,local.z);
    float top=front*exp(-pow(abs(local.y-2.58)/.095,2.));
    float fold=exp(-pow(abs(local.y-2.486-.095*abs(local.x))/.022,2.));
    float glint=smoothstep(.915,.994,dot(n,normalize(L+1.2*v)));
    base*=1.-front*.108*fold;
    base+=top*glint*vec3(.096,.082,.075);
    if(garment.w==5.&&local.y<2.46&&local.y>2.096)
     base*=1.-.092*exp(-pow(abs(local.y-2.447)/.031,2.));
   }
   if((garment.w==5.||garment.w==6.||garment.w==8.)&&tint.b>tint.r+.067){
    float sheen=dot(n,normalize(L+v));
    base+=vec3(.041,.059,.094)*smoothstep(.71,.98,sheen);
   }
   gl_FragColor=vec4(clamp(base,0.,1.),1.);
 #endif
 gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(2.2));
 #include <colorspace_fragment>
 }`})
 const ink=material.clone();ink.uniforms=uniforms;ink.defines={EDGE:1};ink.side=T.BackSide
 const nav=0x18213e,blk=0x0c1024,steel=0x3c4b72,slate=0x263157,red=0xfa2140,rose=0xb40b38,pale=0xd5e2ff,
  cloth=0xf8f9ff,gold=0xffc152,amber=0xc77b29,white=0xffffff,skin=0xffd6be,shadow=0xf3b7ab,ice=0x11ffffe,
  silver=0xeff6ff,blue=0x9bb8ee,deep=0x647cc5
 const paint=c=>c===ice?[.2,1.13,1.1]:[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]
 const group=(par,x=0,y=0,z=0)=>{let o=new T.Group();par.add(o);o.position.set(x,y,z);return o}
 const joins=[]
 let pos=[],indices=[],colors=[],cloths=[]
 function surface(n,m,fn,col,flip=false){
  let off=pos.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,p=fn(u,v,i,j),[x,y,z,w=0,ph=0,k=0]=p
   const color=typeof col==='function'?col(u,v,i,j):col
   pos.push(x,y,z);colors.push(...(Array.isArray(color)?color:paint(color)));cloths.push(w,ph,k)
   if(i&&j){
    const a=off+j*(n+1)+i,b=a-n-1
    if(flip)indices.push(b-1,a,b,b-1,a-1,a)
    else indices.push(b-1,b,a,b-1,a,a-1)
   }
  }
 }
 function commit(par,outline=true){
  if(par===upper)shapeBody(pos,'trunk',true)
  let g=new T.BufferGeometry()
  for(let [k,a] of [['position',pos],['paint',colors],['cloth',cloths]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
  g.setAttribute('sectionId',new T.BufferAttribute(cutwork.finish(pos.length/3),1))
  g.setIndex(indices);g.computeVertexNormals()
  sealRings(g.attributes.normal,joins)
  par.add(new T.Mesh(g,material));if(outline)par.add(new T.Mesh(g,ink))
  pos=[];indices=[];colors=[];cloths=[]
 }
 // [height, half-width, half-depth, z, x]
 function loft(rows,col,n=18,style=p=>p){
  const start=pos.length/3
  for(let j=0;j<rows.length;j++){
   const first=start+j*(n+1)
   joins.push([first,first+n])
  }
  surface(n,rows.length-1,(u,v,i,j)=>{
   let [y,w,d=w,z=0,x=0]=rows[j],a=u*2*PI
   return style([x+w*sin(a),y,z+d*cos(a)],a,j,i)
  },col)
 }
 function oval(x,y,z,w,h,d,col,n=8,tilt=0){
  let rows=[]
  for(let i=0;i<=6;i++){
   let t=PI*i/6
   rows.push([y-h*cos(t),w*sin(t),d*sin(t),z,x])
  }
  loft(rows,col,n,([a,b,c])=>[a+(b-y)*tilt,b,c])
 }
 function line(coords,r,col,n=6){
  let crv=new T.CatmullRomCurve3(coords.map(p=>vec(...p)))
  let path=crv.getPoints(Math.ceil(coords.length*1.52)),frames=crv.computeFrenetFrames(path.length-1,false)
  surface(n,path.length-1,(u,v,i,j)=>{
   let radius=typeof r==='function'?r(v):r
   return path[j].clone().addScaledVector(frames.normals[j],cos(u*2*PI)*radius).addScaledVector(frames.binormals[j],sin(u*2*PI)*radius).toArray()
  },col)
 }
 function star(x,y,z,w,h,col,back=1){
  let pts=[]
  for(let i=0;i<=8;i++){
   let a=i*PI/4,l=i%2?.34:1
   pts.push([w*l*sin(a),h*l*cos(a)])
  }
  surface(8,1,(u,v,i)=>[x+pts[i][0]*v,y+pts[i][1]*v,z+back*(1-v)*.025],col,back<0)
 }
 const body=group(parent,0,1.91),upper=group(body,0,-1.91),neck=group(upper,0,2.935),head=group(neck,0,-2.935)
 // Officer's dress. Patterns are given in local tailoring coordinates,
 // so each applique follows the same curve and flutter as its panel.
 parent.scale.set(.963,1,.969)
 const boots=[],arms=[]
 neck.scale.set(.968,.959,.977)
 neck.position.y+=.021
 const fittedBody=(part,side=1)=>insert(part,side,pos,indices,colors,cloths,paint,skin)

 // Rin, Rescue Division. A one-piece competition springsuit with a
 // quick-release rescue belt, sealed radio, ankle jets, and tow straps.
 const carbon=0x101426,indigo=0x242947,pool=0x00ced1,tide=0x007b99,coral=0xff5521,
       amber8=0xffaa32,canvas=0xfff9e7,cloud=0xe9f0fa,rubber=0x242839,graph=0x39445d
 function casing(x,y,z,w,h,d,c,r=.006,lean=0){
   let rows=[[-1,.84],[-1+.5*r/h,.96],[-1+r/h,1],[1-r/h,1],[1-.5*r/h,.96],[1,.84]]
   surface(20,rows.length+1,(u,v,k,j)=>{
      const [a,b]=j===0?[-1,0]:j>rows.length?[1,0]:rows[j-1]
      const bend=n=>Math.sign(n)*Math.pow(Math.abs(n),.32)
      return [x+w*b*bend(sin(PI*2*u))+lean*h*a,y+h*a,z+d*b*bend(cos(PI*2*u))]
   },c)
 }
 function plus(x,y,z,r,c){
   casing(x,y,z,r,.31*r,.002,c,.001)
   casing(x,y,z,.31*r,r,.0022,c,.001)
 }
 function medic(x,y,z,r,dir=1){
   casing(x,y,z,r,r,.007,carbon)
   casing(x,y,z+.008*dir,r*.86,r*.86,.004,coral)
   plus(x,y,z+.014*dir,r*.55,canvas)
 }
 // Graded sections measured on the uploaded torso, with extra clearance at hips
 // for independent hip rotation. The racing stripes follow the panel seams.
 fittedBody(0);
 panel(0)
 const bodyShell=[
 [1.81,.106,.139,.006],[1.936,.303,.19,.004],[2.002,.328,.224,.003],[2.086,.299,.201,0],[2.163,.255,.172,0],[2.246,.228,.158,0],[2.337,.214,.15,0],[2.417,.219,.156,-.004],[2.494,.236,.171,-.012],[2.555,.273,.207,-.028],[2.611,.287,.218,-.024],[2.678,.288,.195,-.018],[2.729,.309,.165,-.011],[2.775,.302,.145,0],[2.804,.25,.124,0],[2.836,.174,.108,0],[2.858,.124,.102,0],[2.901,.116,.098,0]]
 const suit=fittedRows(bodyShell)
 const cut=(a,j,h=0)=>{
   let [y,w,d,z]=suit(j)
   return [(w+h)*sin(a),y,z-(d+h)*cos(a)]
 }
 const stations=[.89,.98,1.045,1.09,.934,.885,.862,.883,.827,.753,.698,.599,.506,.4,.316,.317,.313,.289]
 for(let side of [-1,1]){
  const panels=[[0,.07,3,carbon],[.07,.115,1,graph],[.115,.91,10,indigo],[.91,.962,2,pool],[.962,1.04,2,carbon],[1.04,1.37,5,canvas],[1.37,1.43,2,carbon],[1.43,1.51,2,coral],[1.51,2,6,carbon],[2,2.06,2,tide],[2.06,2.65,6,indigo],[2.65,2.75,2,pool],[2.75,3,7,carbon]]
  for(let [l,r,n,c] of panels)surface(n,3*(bodyShell.length-1),(u,v,k,row)=>{
   const j=row/3,st=T.MathUtils.lerp(stations[Math.floor(j)],stations[Math.ceil(j)],j%1)
   const b=[0,st,1.626+.212*cos(.36*j),PI],t=l+u*(r-l),m=Math.min(2,Math.floor(t))
   const a=b[m]+(b[m+1]-b[m])*(t-m)
   return cut(a*side,j)
  },(u,v,k,j)=>paint(c).map((col,channel)=>{
    let spec=Math.pow(sin(PI*u),3)*(.5+.5*sin(v*13.-1.))
    if(j<9)return paint(indigo)[channel]*(.95+.025*cos(3*u))
    return col*(.78+.22*cos((u-.48)*PI)+.047*sin(24*v))+(channel==2?.086:.054)*spec
  }),side>0)
  line(stations.slice(3).map((a,j)=>cut(a*.937*side,j+3,.004)),.0021,0x94fff7,4)
  line(stations.slice(5,16).map((a,j)=>cut(side*(a+.023),j+5,.004)),.002,graph,4)
  // Reflected chevrons at the collar bones
  for(let j=0;j<3;j++){
    const a=.81+j*.124
    line([cut(side*a,12,.006),cut(side*(a+.096),13,.006),cut(side*(a+.128),14,.006)],.006,j===2?coral:carbon,5)
  }
 }
 loft([[2.828,.144,.123],[2.85,.13,.115],[2.891,.122,.108],[2.906,.118,.104],[2.911,.092,.085]],carbon,32)
 loft([[2.872,.132,.121],[2.895,.128,.117]],pool,32)
 loft([[2.895,.129,.119],[2.904,.125,.113]],canvas,32)
 // Zip teeth, pull tab and radio harness
 line(bodyShell.slice(4).map((_,j)=>cut(0,j+4,.006)),.006,carbon,6)
 for(let j=5;j<17;j++){
   let a=vec(...cut(0,j,.011)),b=vec(...cut(0,j+1,.011))
   for(let k=0;k<4;k++){
      let v=a.clone().lerp(b,k/4)
      casing(.002*(k%2?1:-1),v.y,v.z,.0045,.0022,.002,0x97a0ae,.0007)
   }
 }
 casing(0,2.849,-.134,.019,.023,.013,graph)
 line([[.007,2.848,-.151],[.009,2.808,-.178],[.029,2.773,-.198]],.009,coral,7)
 casing(.028,2.773,-.199,.012,.009,.009,amber8)
 panel(1)
 // Molded quick-release shoulder straps.
 for(let i of [-1,1]){
   const points=[[.246,2.48,-.079],[.23,2.56,-.148],[.207,2.645,-.187],[.195,2.717,-.159],[.183,2.773,-.125],[.172,2.825,-.08],[.169,2.844,.01],[.175,2.813,.108],[.183,2.743,.147],[.153,2.66,.164]]
   const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>vec(i*x,y,z)))
   surface(10,40,(u,v)=>{
      let c=path.getPoint(v),d=path.getTangent(v),q=2*PI*u
      return [c.x+.031*sin(q),c.y-d.z*.012*cos(q),c.z+d.y*.012*cos(q)]
   },(u,v,k)=>[graph,indigo,graph,carbon,nav,graph,indigo,carbon,graph,carbon,graph][k])
   for(let side of [-1,1])line(path.getPoints(17).map(p=>[p.x+side*.026,p.y,p.z-(p.z<0?.007:-.007)]),.00195,0x76849f,4)
   casing(.197*i,2.724,-.178,.037,.043,.011,cloud,.004,-.2*i)
   casing(.197*i,2.724,-.191,.027,.031,.007,carbon,.003,-.2*i)
   casing(.197*i,2.72,-.201,.028,.005,.004,graph,.002)
   casing(.215*i,2.626,-.17,.032,.019,.015,graph,.004,-.21*i)
   casing(.215*i,2.626,-.186,.021,.007,.002,cloud,.002)
 }
 // Load-bearing belt, twin clips, waterproof pouch
 const belt=strapPoint(true)
 for(const [lo,hi,col] of [[0,.12,carbon],[.12,.22,pool],[.22,.29,carbon],[.29,.87,graph],[.87,1,carbon]]){
  surface(52,lo===.29?5:2,(u,v)=>belt(2*PI*u,lo+v*(hi-lo)),col)
 }
 for(const end of [0,1])surface(52,1,(u,v)=>belt(2*PI*u,end,-.03*v),carbon,!end)
 casing(0,2.09,-.213,.089,.053,.022,carbon)
 casing(0,2.09,-.234,.078,.041,.008,0xe1e5ed)
 casing(0,2.09,-.2349,.056,.027,.005,carbon)
 for(let i=-1;i<2;i++)casing(i*.027,2.09,-.25,.006,.018,.002,coral,.002,.38)
 for(let i of [-1,1]){
   casing(.165*i,2.087-.013*i,-.19,.021,.065,.02,carbon)
   casing(.165*i,2.087-.013*i,-.211,.012,.046,.005,i===1?pool:coral)
 }
 casing(.288,2.043,-.081,.091,.102,.084,carbon,.02,.095)
 casing(.29,2.041,-.122,.086,.082,.048,coral,.018,.095)
 casing(.29,2.078,-.166,.082,.018,.012,amber8)
 plus(.289,2.023,-.175,.031,canvas)
 casing(-.296,2.101,-.074,.069,.094,.078,indigo,.015)
 casing(-.296,2.143,-.144,.057,.042,.017,carbon)
 for(let j=0;j<3;j++)casing(-.295,2.12+j*.02,-.163,.044,.004,.004,j===1?ice:graph)
 panel(0)
 // Externally mounted float packs above the hips, with an inset rescue emblem
 for(let i of [-1,1]){
   casing(.124*i,2.24,.179,.067,.181,.064,carbon,.018,.2*i)
   casing(.122*i,2.24,.208,.054,.165,.052,coral,.015,.2*i)
   for(let j of [-1,1])casing(.124*i+i*j*.018,2.24+.111*j,.25,.059,.017,.012,canvas)
   line([[.148*i,2.38,.182],[.205*i,2.526,.137],[.148*i,2.715,.131],[.127*i,2.797,.111]],.021,rubber)
   line([[.148*i,2.38,.198],[.207*i,2.526,.157],[.151*i,2.715,.152],[.127*i,2.791,.129]],.007,pool)
 }
 panel(1)
 medic(0,2.622,.175,.082)
 // Distinct number on back, thick stencil strokes
 for(const stroke of [[[-.06,2.514],[-.037,2.539],[-.037,2.45]],[[.004,2.539],[.063,2.539],[.063,2.497],[.004,2.497],[.004,2.451],[.063,2.451]]]){
   for(let j=1;j<stroke.length;j++)line(stroke.slice(j-1,j+1).map(([x,y])=>[x,y,.157]),.009,cloud,5)
 }
 panel(0);foundation(loft,skin,true);panel(5)
 // Rescue collar and the centre of the radio clasp.
 loft([[2.842,.153,.124],[2.855,.142,.114],[2.897,.124,.108],[2.903,.103,.094]],carbon,32)
 loft([[2.849,.15,.123],[2.857,.142,.118]],pool,32)
 casing(0,2.87,-.119,.027,.024,.007,amber8,.005)
 commit(upper)
 // Quick-release orange webbing with heat-sealed edges.
 for(let i of [-1,1]){
   if(i===1)continue;const len=.614
   surface(6,24,(u,t,k,j)=>{
     const a=t*PI
     return [i*(.295+.17*t+.023*sin(a))+.025*cos(a)*(2*u-1),2.084-len*t,.116+.288*t+.06*sin(2*a)+(u-.5)*.047*sin(a),t*t*.51,i,3]
   },(u,t,k,j)=>j===21||j===18?canvas:k===0||k===6?carbon:coral,i===1)
 }
 panel(0)
 commit(upper,false)
 upper.children.at(-1).material=material.clone()
 upper.children.at(-1).material.uniforms=uniforms
 upper.children.at(-1).material.side=T.DoubleSide
 for(let i of [-1,1]){
   const hip=group(parent,i*.161,1.93,.01),leg=group(hip,0,-1.93)
   boots.push(hip)
   hip.scale.set(1,1.046,1);hip.position.y=1.93*hip.scale.y
   fittedBody(i<0?8:9);panel(0)
   // Racing suit legs, inset panel follows the outer thigh.
   const thighs=sections([[1.324,.132,.154],[1.37,.139,.166],[1.48,.15,.179],[1.62,.17,.198],[1.715,.178,.197],[1.775,.18,.205],[1.83,.182,.218],[1.888,.18,.227],[1.941,.163,.204],[1.978,.145,.169],[2.034,.119,.127]])
   // The shorts and the outer stripe share one shaped seat.
   function shortPoint(x,y,z){
    const lift=T.MathUtils.smoothstep(y,1.54,1.9)
    const back=Math.max(0,z/.226)
    const seat=Math.exp(-(((y-1.88)/.099)**2))
    return [x-i*.013*lift,y,z+back*(seat*.035+.009*lift)-.008*lift]
   }
   loft(thighs,(u,v,k,j)=>paint(indigo).map((c,z)=>c*(.85+.135*sin(PI*v))+(z===2?.094:.059)*Math.pow(Math.abs(cos(2*PI*u+.5*i)),8)*sin(PI*v)),40,([x,y,z])=>shortPoint(x,y,z))
   for(let [a,b,c] of [[-.49,-.39,pool],[-.39,-.05,carbon],[-.05,.29,cloud],[.29,.36,coral],[.36,.62,carbon]]){
     surface(4,thighs.length-1,(u,v,k,j)=>{
       let [y,w,d]=thighs[j],q=PI/2+a+(b-a)*u+.372-.096*v+.122*sin(PI*v)
       return shortPoint(i*(w+.004)*sin(q),y,(d+.004)*cos(q))
     },c,i<0)
   }
   loft([[1.284,.129,.155],[1.321,.141,.165],[1.371,.144,.171]],carbon,28)
   loft([[1.323,.144,.169],[1.342,.146,.173]],i===1?coral:pool,28)
   loft([[1.246,.127,.151],[1.298,.134,.159]],0x24283f,26)
   panel(3);thigh(loft,skin,i,true);panel(i<0?8:6)
 // Neoprene knee cuffs, fitted calf and strapped water shoes
   loft(sections([[.405,.089,.1,.018],[.526,.098,.109,.013],[.626,.111,.128,.016],
    [.715,.118,.138,.021],[.784,.116,.131,.017],[.865,.108,.121,.009],
    [.935,.102,.112,-.001],[1.015,.109,.124,-.009],[1.078,.108,.121,-.002],
    [1.15,.114,.135,.001],[1.235,.12,.145,.003],[1.306,.131,.156,0]]),
    (u,v)=>paint(skin).map((c,k)=>c*(1-[0,.061,.04][k]*Math.exp(-(((v-.692)/.092)**2)))),30)
   panel(0)
   // A split strap wraps the pad and the pressure cuff on the opposite leg.
   if(i===-1){
    loft([[1.207,.127,.152],[1.24,.13,.154]],carbon,28)
    loft([[1.218,.13,.156],[1.226,.131,.157]],coral,28)
   }
   if(i===1){
     loft([[.904,.112,.129],[.98,.113,.138,-.009],[1.086,.123,.134],[1.165,.126,.15]],carbon,20)
     loft([[1.10,.126,.145],[1.126,.129,.15]],pool,20)
     casing(.004,1.015,-.124,.086,.119,.034,carbon,.022)
     casing(.004,1.015,-.143,.076,.097,.025,graph,.021)
     for(const side of [-1,1])oval(side*.067,1.081,-.166,.007,.009,.004,amber8,8)
     plus(.005,1.02,-.172,.032,canvas)
   }
   panel(3)
   // The flotation boot has a fitted sock, padded tongue and crossed laces.
   loft([[.12,.098,.128],[.3,.107,.119],[.401,.117,.13],[.52,.108,.121,.012],[.575,.108,.125,.02]],carbon,22)
   loft([[.508,.113,.131,.012],[.55,.112,.128,.018]],canvas,22)
   loft([[.55,.114,.13,.018],[.571,.112,.128,.02]],coral,22)
   loft([[.012,.044,.063,-.154],[.024,.134,.271,-.108],[.083,.144,.292,-.107],[.142,.144,.29,-.103],[.175,.126,.252,-.093],[.245,.124,.189,-.035],[.322,.117,.141,.001]],carbon,22)
   loft([[.044,.142,.284,-.108],[.078,.148,.299,-.11],[.113,.148,.303,-.104]],canvas,22)
   loft([[.113,.146,.301,-.102],[.136,.145,.298,-.102]],pool,22)
   loft([[.133,.141,.155,-.244],[.153,.131,.149,-.243],[.20,.099,.132,-.2]],cloud,18)
   loft([[.174,.095,.041,-.232],[.232,.102,.046,-.172],[.315,.092,.031,-.126],[.36,.077,.022,-.119]],graph,16)
   for(let k=0;k<3;k++)for(const sign of [-1,1]){
    const y=.19+k*.043,z=-.244+k*.049
    line([[sign*.105,y,z+.029],[0,y+.028,z-.009],[-sign*.091,y+.05,z+.055]],.009,k===1?coral:canvas,5)
    oval(sign*.103,y,z+.025,.017,.013,.017,graph,8)
   }
   for(let j of [-1,1]){
     casing(.109*j,.311,-.01,.026,.083,.095,graph,.013)
     casing(.136*j,.315,-.01,.005,.041,.075,canvas)
     casing(.142*j,.314,-.028,.006,.012,.037,coral)
     line([[.113*j,.138,-.247],[.136*j,.167,-.169],[.123*j,.212,-.079],[.106*j,.235,.06]],.008,cloud)
   }
   // Dark tongue, arched white toe protection and exposed vamp straps.
   loft([[.118,.145,.162,-.242],[.157,.143,.151,-.243],[.178,.133,.14,-.234]],canvas,28)
   for(let k=0;k<3;k++){
    const y=.175+k*.045,z=-.292+.055*k
    line([[-.106,y,z+.043],[-.076,y+.021,z],[0,y+.032,z-.021],[.076,y+.021,z],[.106,y,z+.043]],.014,k===1?coral:cloud,7)
   }
   casing(0,.269,.133,.114,.135,.09,graph,.025)
   for(let [z,r,c] of [[.223,.089,carbon],[.246,.076,coral],[.257,.061,carbon],[.267,.046,ice],[.278,.024,white]])oval(0,.27,z,r,r,.015,c,14)
   for(let j=0;j<pos.length;j+=3){cloths[j]=T.MathUtils.smoothstep(1.09-pos[j+1],0,.22);cloths[j+1]=i;cloths[j+2]=4}
   shapeBody(pos,'leg',true,i)
  commit(leg)
   const joint=group(upper,i*.306,2.703,0),arm=group(joint,0,-2.703)
   if(i===1)parent.userData.grip=group(arm,0,1.77,-.085)
   arms.push(joint);joint.scale.set(.895,1.043,.917)
   fittedBody(3,-i)
   loft([[1.786,.046,.058,-.087],[1.824,.072,.071,-.088],[1.884,.084,.091,-.078]],carbon,18)
   panel(0)
   loft([[1.841,.064,.063,-.085],[2.109,.083,.091,-.041],[2.195,.089,.091,-.018],[2.234,.086,.088,-.008],[2.32,.078,.084],[2.405,.077,.081],[2.478,.086,.092],[2.6,.094,.103]],skin,26)
   loft([[2.505,.091,.104],[2.55,.103,.113],[2.675,.116,.132],[2.741,.116,.126],[2.798,.081,.094],[2.827,.003,.003]],carbon,26)
   loft([[2.572,.108,.119],[2.698,.122,.139],[2.755,.116,.131],[2.806,.08,.099],[2.828,.023,.031],[2.829,.001,.001]],i===1?coral:pool,26)
   loft([[2.521,.099,.112],[2.541,.105,.116]],canvas,26)
   // Wrap the rescue insignia around the outside of the sleeve.
   for(const [w,h,d,col] of [[.066,.057,.006,carbon],[.044,.013,.011,cloud],[.013,.04,.012,cloud]]){
    surface(10,4,(u,v)=>{
     const a=i*(1.16+(u-.5)*w*15)
     return [(.122+d)*sin(a),2.666+(v-.5)*2*h,-(.139+d)*cos(a)]
    },col,i>0)
   }
   loft([[2.553,.11,.122],[2.566,.111,.123]],i===1?coral:pool,26)
   panel(4);sleeve(loft,skin,true,i);panel(7)
   if(i===-1){
    loft([[2.496,.094,.111],[2.548,.098,.113],[2.599,.1,.117]],pool,28)
    casing(-.09,2.549,-.042,.015,.058,.055,graph,.007)
    casing(-.105,2.549,-.046,.009,.041,.035,coral,.005)
    panel(9)
   }
   loft([[1.814,.068,.081,-.091],[1.935,.096,.117,-.064],[2.11,.102,.117,-.035],[2.145,.09,.101,-.022]],carbon,18)
   loft([[1.864,.082,.098,-.077],[1.904,.096,.114,-.065]],coral,20)
   loft([[1.962,.105,.125,-.06],[2.094,.112,.125,-.034]],cloud,18)
   loft([[2.088,.116,.128,-.037],[2.121,.108,.122,-.03]],pool,20)
   casing(.078*i,2.024,-.104,.059,.073,.049,carbon,.012)
   casing(.079*i,2.023,-.15,.047,.056,.012,graph)
   for(let k=0;k<3;k++)casing(.078*i,1.997+k*.026,-.163,.029,.006,.002,k===0?coral:ice,.001)
   for(let j=0;j<pos.length;j+=3){cloths[j]=T.MathUtils.smoothstep(2.4-pos[j+1],0,.21);cloths[j+1]=i;cloths[j+2]=5}
   shapeBody(pos,'arm',true,i)
  commit(arm)
 }

 // Soft lobes bridge the fine original ear rim to the new jaw.
 for(let side of [-1,1]){
   oval(.14*side,3.049,-.034,.023,.034,.032,0xf8baa0,16,.264*side)
   oval(.147*side,3.037,-.035,.013,.016,.019,skin,12,.13*side)
 }
 commit(head,false)
 const updateFace=(()=>{
   const bin=require('./face10.bin')
   const faceMap=paintFaceMap(true)
   let offset=0
   const look={value:new T.Vector3()},expression={value:0}
   {
     const [nv,ni]=new Uint32Array(bin.buffer,offset,2);offset+=8
     const a=new T.InterleavedBuffer(new Float32Array(bin.buffer,offset,nv*9),9);offset+=nv*36
     const geom=new T.BufferGeometry()
     for(let [key,size,off] of [['position',3,0],['normal',3,3],['uv',2,6],['part',1,8]])
      geom.setAttribute(key,new T.InterleavedBufferAttribute(a,size,off))
     geom.setIndex(new T.BufferAttribute(new Uint16Array(bin.buffer,offset,ni),1))
     offset+=2*(ni+(ni%2))
     {
       const morph=require('./rev15/rinKeys.bin')
       const keys=new T.InterleavedBuffer(new Int16Array(morph.buffer,morph.byteOffset,nv*6),6)
       geom.setAttribute('cheek',new T.InterleavedBufferAttribute(keys,3,0,false))
       geom.setAttribute('smile',new T.InterleavedBufferAttribute(keys,3,3,false))
     }
     const tex=new T.TextureLoader().load(require('./kaiFace.webp'))
     tex.flipY=false;tex.anisotropy=4
     const m=new T.ShaderMaterial({side:T.DoubleSide,
      uniforms:{tex:{value:tex},look,faceMap,gesture:uniforms.gesture,expression},
      vertexShader:`
       
       ${sculpt(true)}
       attribute float part; uniform vec3 look;

       attribute vec3 cheek,smile;
       uniform float expression;
       uniform vec3 gesture;

       varying vec2 faceLight; varying vec3 local; varying vec2 coord; flat varying float kind; varying float facing; varying vec3 projected; varying vec2 faceDir; varying float elevation;
       void main(){
        local=position;coord=uv;kind=part;
        vec3 p=position;
         float x=abs(position.x),y=position.y;
         float closed=3.092+.011*sin(29.*(x-.036));
         float surfaceZ=-.183+.03*smoothstep(.055,.144,x)+4.9*pow(abs(x-.066),2.);
         if((part==0.||part==23.) && position.z<-.103){
           float w=smoothstep(.021,.046,x)*(1.-smoothstep(.143,.17,x))*smoothstep(3.05,3.08,y)*(1.-smoothstep(3.144,3.189,y));
           p.y=mix(y,closed,w*look.z);
           p.z=mix(p.z,min(p.z,surfaceZ-.006),w*look.z);
         }else if(part==4.||part==12.){
           p.y=mix(y,closed+.45*(y-3.138)+.003,look.z);
           p.z=mix(p.z,min(p.z-.007,surfaceZ-.012),look.z);
         }else if(part==2.||part==3.){
           p.y-=.032*look.z;
           p.z-=.006*look.z;
         }else if(part>=21. && part<23.){
           float row=part==22.?3.147:3.084;
           p.y=mix(y,closed+(y-row)*.24,look.z);
           p.z=mix(p.z,min(p.z-.008,surfaceZ-.009),look.z);
         }else if(part==7.||part==11.||(part>16.&&part<21.)){
           p.y=mix(y,closed,look.z);
         }else if(part==13.||part==15.||part==24.){
           p.z+=.014*look.z-.0021;
         }else if(part==5.||part==6.){
           p.y-=.009*smoothstep(.05,.117,x);
         }
         p+=(cheek+smile*expression*gesture.z)*.000001;
 
        vec3 toViewer=-normalize((modelViewMatrix*vec4(0.,3.096,-.193,1.)).xyz);
        elevation=dot(toViewer,normalize(normalMatrix[1]));
        faceDir=normalize(vec2(dot(toViewer,normalize(normalMatrix[0])), -dot(toViewer,normalize(normalMatrix[2]))));
        facing=abs(faceDir.x);
        // The far lid folds behind the bridge as the head turns away.
        if(part==2.||part==3.||part==4.||part==12.||part==22.){
          float farLid=(1.-smoothstep(.22,.56,faceDir.y))*step(position.x*faceDir.x,0.);
          p.z+=farLid*(.008+.025*look.z);
        }
        projected=profile(p);
        vec4 v=modelViewMatrix*vec4(projected,1.);
        ${keyDirection}
        gl_Position=projectionMatrix*v;
       }`,
      fragmentShader:`
       uniform float expression; uniform vec3 look,gesture; uniform sampler2D tex,faceMap; varying vec2 faceLight; varying vec3 local; varying vec2 coord; flat varying float kind; varying float facing; varying vec3 projected; varying vec2 faceDir; varying float elevation;
       void main(){
         vec3 c=texture2D(tex,coord).rgb;
           if(kind<.5 || abs(kind-8.)<.1 || abs(kind-10.)<.1){
             float x=-local.x*1000.,y=1000.*(3.118-local.y);
             ${paintPlanes(true)}
             ${makeup(true)}
             c=mix(mix(warm,vec3(.91,.593,.528),.35),base,smoothstep(-.021,.052,-local.z));
           }else if(kind>=23.){
             c=mix(vec3(.996,.816,.789),vec3(1.,.88,.811),smoothstep(.046,.082,abs(local.x)));
           }else if(kind==21. || kind==22.){
             c=kind==21.?vec3(.484,.217,.222):vec3(.173,.055,.103);
           }else if(kind==13. || kind==15.){
             ${cornea(true)}
           }else if(kind==14.||kind==16.||kind==9.||kind==1.){
             c=vec3(.74,.308,.328);
           }else if(kind==4.||kind==12.||kind==7.||kind==11.){
             c=c*.21+vec3(.078,.024,.052);
             c+=vec3(.132,.035,.031)*smoothstep(.092,.158,abs(local.x));
           }
  
         gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
         #include <colorspace_fragment>
       }`})
     head.add(new T.Mesh(geom,m),new T.Mesh(lashes(geom),m))
     {
       const edgeGeometry=new T.BufferGeometry()
       edgeGeometry.setAttribute('position',geom.attributes.position)
       edgeGeometry.setAttribute('cheek',geom.attributes.cheek)
       edgeGeometry.setAttribute('smile',geom.attributes.smile)
       edgeGeometry.setAttribute('normal',geom.attributes.normal)
       const outline=[]
       for(let i=0;i<ni;i+=3){
         const k=geom.index.array[i]
         if(geom.attributes.part.getX(k)===0)outline.push(k,geom.index.array[i+1],geom.index.array[i+2])
       }
       edgeGeometry.setIndex(outline)
       head.add(new T.Mesh(edgeGeometry,new T.ShaderMaterial({
         side:T.BackSide,uniforms:{expression,gesture:uniforms.gesture},vertexShader:`
          uniform float expression;
          uniform vec3 gesture;
          attribute vec3 cheek,smile;
          ${sculpt(true)}
          varying vec3 pt;
          void main(){
            pt=position;
            vec3 P=profile(position+(cheek+smile*gesture.z*expression)*.000001);
            vec4 V=modelViewMatrix*vec4(P,1.);
            // A screen-plane expansion and ray offset keep interior creases
            // from drawing dark lines on the cheeks at grazing angles.
            vec2 outward=(normalMatrix*normal).xy;
            V.xy+=.00147*outward;
            V.xyz+=normalize(V.xyz)*(.014+.034*smoothstep(2.98,3.037,pt.y)*(1.-smoothstep(.04,.091,abs(pt.x))));
            gl_Position=projectionMatrix*V;
          }`,fragmentShader:`
          varying vec3 pt;
          void main(){
            if(pt.z>-.017 && pt.y<2.99)discard;
            gl_FragColor=vec4(.205,.049,.063,1.);
            #include <colorspace_fragment>
          }`
       })))
     }
   }
   return (t,x,y)=>{
     const time=t%12.8
     expression.value=T.MathUtils.smoothstep(Math.cos(t*.73-.38),.38,.94)
     const shut=at=>1-T.MathUtils.smoothstep(Math.abs(time-at),.012,time<at?.095:.139)
     look.value.set(x*.006+sin(t*1.8)*.00075,y*.0043,Math.max(shut(2.82),shut(6.27),shut(6.59),shut(10.04)))
   }
 })()

 // Crown, fringe and silver streamers. Coordinates are root-to-tip centre lines.
 {
  const moon=0xe4e5ff,snow=0xfffaff,lilac=0xc5c4e3,irisBlue=0x788feb,lavender=0xa9baff
  const fibre=new T.ShaderMaterial({uniforms,vertexShader:`
    attribute vec3 paint;
    attribute vec3 cloth;
    uniform vec4 motion;
    uniform float dash; uniform vec3 gesture;
 uniform vec3 drape[7];
 ${bendShader}
    varying vec3 tint,ns,eye,thread;
    void main(){
      float t=motion.x,s=motion.y,d=motion.z,w=cloth.x,q=cloth.y;
      vec3 p=position;
      vec3 strandNormal=normal;
      follow(p,strandNormal,cloth.x,false);
      #ifdef EDGE
        p+=strandNormal*.00125;
      #endif
      vec4 mv=modelViewMatrix*vec4(p,1.);
      tint=paint; thread=vec3(cloth.z,position.y,q);
      ns=normalize(normalMatrix*strandNormal);eye=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,fragmentShader:`
    varying vec3 tint,ns,eye,thread;
    void main(){
      #ifdef EDGE
      vec3 rgb=vec3(.029,.033,.093);
      #else
      vec3 n=normalize(ns);
      float facing=max(.0,dot(n,normalize(eye))),u=thread.x,y=thread.y,q=thread.z;
      float lit=dot(n,mat3(viewMatrix)*vec3(-.6,.68,-.27));
      float edge=1.-smoothstep(.04,.38,facing);
      float angle=lit+.113*sin(u*3.9+q);
      float fine=u+.08*sin(4.8*y+q)+.033*sin(7.1*y+2.6*q);
      float aa=1.-smoothstep(.015,.18,fwidth(fine));
      float wave=y+.024*cos(u*4.+q)+.039*sin(q*1.4);
      float band=min(abs(wave-3.197),min(abs(wave-3.52),abs(wave-2.872)));
      float spec=1.-smoothstep(.009,.029,band);
      float streak=aa*pow(max(cos(17.*fine+.27*sin(y*4.+q)),0.),6.);
      float gloss=pow(max(0.,cos(4.3*fine-q*.53)),2.);
      vec3 rgb=tint*mix(vec3(.44,.48,.61),vec3(1.04,1.03,1.04),smoothstep(-.27,-.06,angle));
      rgb+=vec3(.091,.12,.189)*smoothstep(.21,.77,angle)*gloss;
      rgb+=vec3(.145,.196,.244)*(gloss+.24)*spec*smoothstep(-.12,.51,angle);
      rgb+=vec3(.082,.102,.141)*streak*(.43+gloss);
      rgb+=vec3(.12,.22,.27)*edge*smoothstep(-.32,.45,lit);
      rgb+=vec3(.118,.104,.233)*spec*(.63+streak)*(.52+.48*gloss);
      rgb+=vec3(.09,.19,.183)*smoothstep(.28,.63,tint.g)*(.45+gloss);
      rgb+=vec3(.22,.118,.18)*smoothstep(.58,.77,lit)*pow(max(cos(13.*fine+q),0.),9.)*aa;
      float comb=.5+.5*cos(14.3*fine+q+.72*sin(y*7.));
      float crest=pow(max(0.,cos(5.7*fine+.52*sin(q+6.*y))),4.);
      rgb+=vec3(.034,.042,.061)*gloss+vec3(.041,.047,.065)*aa*comb;
      rgb+=vec3(.086,.075,.108)*aa*crest*(.46+spec)*smoothstep(.12,.83,facing);
      rgb-=vec3(.036,.049,.068)*pow(comb,3.)*aa;
      float sweep=y+.022*sin(5.*fine+q)+.035*sin(1.7*q);
      float silk=1.-smoothstep(.005,.016,abs(sweep-3.239));
      float flick=pow(max(0.,cos(fine*10.2+q*2.6+.532*cos(y*9.))),12.);
      float violet=1.-smoothstep(.2,.55,tint.g);
      rgb+=vec3(.26,.248,.409)*violet*silk*(.31+.69*flick);
      rgb+=vec3(.148,.144,.23)*aa*flick*smoothstep(.14,.61,facing);
      rgb+=vec3(.163,.171,.19)*smoothstep(.5,.91,tint.g)*gloss;
      rgb*=1.-.18*pow(abs(u),4.);
      #endif
      gl_FragColor=vec4(pow(clamp(rgb,0.,1.),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`})
  const fibreInk=fibre.clone()
  fibreInk.uniforms=uniforms;fibreInk.defines={EDGE:1};fibreInk.side=T.BackSide
  function strands(){
    commit(head)
    const children=head.children
    children[children.length-2].material=fibre
    children[children.length-1].material=fibreInk
  }
  function lock(path,ph=0,col=snow,end=lavender,wind=1,twist=.24,edges=9,density=3){
    const plume=path[0][1]>3.37 && path[0][2]>.18
    if(plume) path=path.map(([x,y,z,w,h],k)=>{
       let s=k/(path.length-1),f=T.MathUtils.smoothstep(3.58-y+.19*(z-.43),.02,1.12)*T.MathUtils.smoothstep(s,0,.35)
       return [x+.227*f+.112*sin(8.8*s+ph*.76)*f+.11*f*sin(ph*4.5),y-.075*sin(PI*s)+.092*f+.068*f*sin(2.1*ph),z*(1-.124*f),w*(1-.28*f),h]
    })
    const fringe=path[0][2]<-.084 && path.length<=9 && path.at(-1)[1]<3.21
    if(fringe){
       wind=Math.max(wind,.073+.037*sin(ph))
       edges=Math.max(11,edges)
    }
    const m=(path.length-1)*(density+(fringe?4:1))
    let points=new T.CatmullRomCurve3(path.map(([x,y,z])=>vec(x,y,z))).getPoints(m)
    const first=clothMotion.chain(points,ph,wind)
    const rootColor=paint(col),tipColor=paint(end)
    let widths=new T.CatmullRomCurve3(path.map(([x,y,z,w,h=w*.48])=>vec(w,h,0))).getPoints(m)
    let left,front,phase,centre,radius
    surface(edges,m,(u,v,i,j)=>{
      if(!i){
        centre=points[j];radius=widths[j]
        let axis=points[Math.min(m,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize()
        let swing=twist*sin(v*5.5+ph)+.086*v*sin(7.25*v+ph*1.39)
        left=vec(cos(swing),0,sin(swing))
        left.addScaledVector(axis,-axis.dot(left)).normalize()
        front=left.clone().cross(axis)

      }
      let a=2*PI*(u+.248)
      let p=centre.clone().addScaledVector(left,sin(a)*Math.max(.0005,radius.x)).addScaledVector(front,cos(a)*Math.max(.00042,radius.y))
      return [p.x,p.y,p.z,first?first+j:0,ph,sin(a)]
    },(u,v,i,j)=>{
      let w=T.MathUtils.smoothstep(v,plume?.365+.078*sin(1.95*ph):.43,plume?.86+.129*cos(3.13*ph):1)*.98
      return rootColor.map((k,l)=>k*(1-w)+tipColor[l]*w)
    })
  }
  // Deep ink roots, peacock underside, highlighted pieces alongside the fringe.
  const ink8=0x131631,navy8=0x2b2957,blue8=0x43437b,aqua8=0x39fff9,mid8=0x00a5bb
  loft([[2.988,.052,.073,.094],[3.05,.178,.131,.081],[3.129,.217,.179,.069],[3.206,.23,.212,.037],[3.253,.235,.235,-.004],[3.325,.231,.238,-.009],[3.395,.196,.19,.008],[3.45,.11,.118,.018],[3.468,.001,.001,.022]],navy8,48)
  // Radial crown sections gathered into the high tie
  for(let i=-5;i<=5;i++){
    const a=i/5,x=.185*a,z=.177*Math.sqrt(1-.9*a*a)
    lock([[x*.95,3.224,-.206+.121*a*a,.016],[x*1.13,3.303,-.231+.113*a*a,.058],[x,3.417-.093*a*a,-.132+.055*a*a,.063],[x*.83,3.47-.056*a*a,-.012,.055],[x*.71,3.452-.048*a*a,.116,.051],[x*.49+.021,3.415,.221,.05],[.036,3.449,.258,.008]],i*.64,i%3?navy8:blue8,ink8,0,.21,10)
  }
  for(let i of [-1,1]){
    for(let k=0;k<5;k++){
      lock([[.13*i,3.302-.031*k,-.112,.046],[.215*i,3.308-k*.044,-.068,.062],[.221*i,3.331-k*.049,.049,.061],[.188*i,3.339-k*.044,.172,.066],[.127*i,3.395-k*.023,.21,.042],[.044,3.442,.243,.014]],k+i*.2,k%2?navy8:ink8,navy8,0,.63,9)
    }
    lock([[.146*i,3.304,-.157,.04],[.18*i,3.211,-.149,.037],[.199*i,3.163,-.126,.026],[.177*i,3.074,-.116,.021],[.152*i,3.024,-.137,.0007]],i*2.11,navy8,mid8,.099,.62)
    lock([[.16*i,3.25,-.153,.016],[.181*i,3.156,-.139,.015],[.175*i,3.092,-.133,.007],[.145*i,3.062,-.153,.001]],i*1.7,blue8,aqua8,.042)
    lock([[.164*i,3.139,.115,.035],[.17*i,3.068,.127,.041],[.169*i,3.023,.106,.034],[.128*i,2.938,.14,.006],[.113*i,2.902,.171,.0006]],i,navy8,mid8,.34)
  }
  lock([[.107,3.398,-.15,.046],[.087,3.29,-.221,.085],[.042,3.227,-.246,.058],[.003,3.184,-.238,.032],[-.043,3.154,-.214,.0003]],2.04,blue8,navy8,0,.46)
  lock([[.048,3.395,-.159,.054],[.01,3.293,-.235,.073],[-.03,3.232,-.244,.046],[-.072,3.201,-.232,.027],[-.111,3.177,-.21,.0007]],1.03,navy8,ink8,0,.39)
  lock([[-.024,3.396,-.167,.034],[-.069,3.299,-.213,.071],[-.087,3.248,-.228,.047],[-.14,3.202,-.201,.03],[-.199,3.162,-.16,.0006]],1.96,ink8,navy8,0)
  lock([[.115,3.383,-.183,.037],[.124,3.315,-.208,.058],[.136,3.251,-.219,.047],[.151,3.191,-.188,.029],[.17,3.124,-.156,.001]],.16,navy8,mid8,0)
  lock([[.107,3.352,-.196,.014],[.101,3.281,-.241,.019],[.096,3.219,-.243,.01],[.117,3.174,-.212,.001]],1.17,blue8,mid8,0)
  lock([[.07,3.322,-.226,.012],[.039,3.268,-.264,.013],[-.017,3.211,-.257,.009],[-.053,3.159,-.233,.0005]],.83,mid8,aqua8,0)
  lock([[-.022,3.324,-.23,.01],[-.054,3.26,-.25,.009],[-.096,3.212,-.233,.003],[-.153,3.19,-.209,.0003]],2.72,blue8,mid8,0)
  // Separate tapering tips over the brow.
  lock([[.087,3.30,-.233,.014],[.052,3.237,-.258,.021],[.007,3.186,-.254,.014],[-.028,3.149,-.235,.005],[-.049,3.131,-.221,.0003]],.38,blue8,navy8,0,.38)
  lock([[.08,3.30,-.239,.009],[.056,3.243,-.263,.006],[.028,3.193,-.263,.004],[.014,3.158,-.245,.0003]],1.38,blue8,mid8,0,.36)
  lock([[-.033,3.292,-.25,.014],[-.074,3.227,-.25,.023],[-.11,3.188,-.226,.012],[-.137,3.17,-.208,.0004]],1.5,blue8,navy8,0,.42)
  // Crest and high, windswept plume. Individually sprung layers and tapered tips.
  for(let i=-5;i<=5;i++){
     const f=i/5,h=sin(i*5.1),b=cos(i*5.1)
     const run=(x,y,z,w)=>[x+.13*f,y+.066*h,z+.074*b,w,w*.71]
     lock([[.034+.044*f,3.38,.198,.051],[.05+.07*f,3.51,.26,.053],run(.116,3.626,.367,.083),run(.229,3.574,.558,.095),run(.266,3.349,.688,.084),run(.221,3.083,.762,.101),run(.117,2.785+.09*h,.761,.092),run(.067-.08*b,2.532+.17*h,.852,.068),run(.151-.14*b,2.32+.22*h,.996,.035),run(.24-.22*b,2.31+.28*h,1.109,.0007)],i*.42,[navy8,blue8,ink8][(i+6)%3],i%3?mid8:aqua8,.82+.026*i,.58,10,4)
  }
  for(let i=0;i<5;i++){
    let a=sin(i*2.39),b=cos(i*2.39),d=.031*i
    lock([[.04,3.403,.198,.02],[.115,3.567,.313,.021],[.23+.13*a,3.69+.043*b,.478,.017],[.326+.182*a,3.655+.061*b,.624,.015],[.397+.17*a,3.512,.788,.012],[.408+.153*a,3.295,.911,.009],[.331+.157*a,3.079-.04*i,.959,.007],[.282+.143*a,2.924-.075*i,.964,.004],[.329+.148*a,2.823-.095*i,1.036,.0002]],.72*i,i%2?navy8:blue8,i%3?mid8:aqua8,.8,.44,8,6)
  }
  lock([[.021,3.392,.197,.025],[-.044,3.527,.191,.025],[-.15,3.59,.22,.015],[-.21,3.583,.278,.006],[-.232,3.515,.31,.0002]],.11,navy8,mid8,.33)
  for(let i=0;i<7;i++){
    const f=i/6,a=2*PI*f
    lock([[.032,3.413,.199,.021],[.062,3.538,.292,.024],[.15+.186*sin(a),3.637+.069*cos(a),.4,.043],[.241+.236*sin(a),3.56+.12*cos(a),.564,.034],[.271+.229*sin(a),3.357+.092*cos(a),.745,.036],[.19+.258*sin(a),3.131+.137*cos(a),.806,.031],[.106+.245*sin(a),2.911+.151*cos(a),.878,.029],[.077+.261*sin(a),2.623+.189*cos(a),.893,.023],[.012+.275*sin(a),2.484+.167*cos(a),1.043,.016],[-.056+.269*sin(a),2.409+.17*cos(a),1.158,.0008]],i*.617,navy8,i%3?mid8:aqua8,.81+.17*f,.56,9,4)
  }
  // Two rows of swept, interleaved braids above the radio.
  for(let sign of [-1,1]){
    for(let j=0;j<3;j++){
      const braid=[]
      for(let k=0;k<=54;k++){
        let u=k/54,a=u*2.02-.88,b=PI*7*u+j*2*PI/3
        let r=.274+.012*sin(b*2)-.021*u
        braid.push([sign*r*cos(a),3.234+.103*u+.019*sin(b),r*sin(a),.014,.014])
      }
      lock(braid,j*.82,[ink8,blue8,navy8][j],navy8,0,.4,8,1)
    }
    for(let k=0;k<2;k++){
      let f=.012*k
      lock([[sign*(.159+f),3.263,-.16,.012],[sign*(.189+f),3.175,-.128,.017],[sign*(.165+f),3.083-f,-.137,.012],[sign*(.123+f*2),3.061-f*1.52,-.157,.0002]],k*.9,navy8,k===0?mid8:aqua8,.03)
    }
  }
  lock([[.099,3.301,-.232,.022],[.074,3.251,-.259,.019],[.04,3.211,-.267,.012],[-.028,3.165,-.241,.0005]],.83,blue8,navy8,0)
  lock([[-.116,3.273,-.207,.018],[-.144,3.202,-.198,.018],[-.173,3.175,-.175,.012],[-.216,3.17,-.146,.0004]],1.7,blue8,mid8,0)
  // Floating edge strands and blue face-framing ribbons.
  for(let i of [-1,1]){
    lock([[.204*i,3.249,-.12,.024],[.203*i,3.16,-.123,.027],[.169*i,3.076,-.135,.02],[.15*i,3.021,-.142,.015],[.159*i,2.974,-.134,.009],[.19*i,2.941,-.109,.0005]],i*1.83,navy8,mid8,.176,.39,10)
    lock([[.177*i,3.252,-.138,.01],[.213*i,3.171,-.138,.012],[.185*i,3.094,-.127,.012],[.158*i,3.044,-.146,.005],[.164*i,3.009,-.136,.0003]],i*.92,blue8,aqua8,.134)
    lock([[.176*i,3.247,-.174,.007],[.214*i,3.203,-.16,.009],[.252*i,3.19,-.119,.005],[.274*i,3.207,-.077,.0004]],1.13*i,blue8,navy8,.153)
    if(i===1)for(let k=0;k<4;k++){
      const u=k/3
      lock([[.056,3.351,-.181,.006],[.015-.04*u,3.281,-.253,.009],[-.026-.062*u,3.233,-.261+.028*u,.009],[-.075-.066*u,3.198,-.247+.052*u,.006],[-.122-.061*u,3.193+.016*u,-.222+.068*u,.00025]],2.31+k*.48,k%2?navy8:blue8,k===2?mid8:ink8,.121)
    }
  }
  // Thin curved highlights threaded through the tied section.
  for(let j=0;j<8;j++){
    let f=j/7,b=sin(5.26*j),c=cos(5.26*j)
    lock([[.045,3.436,.221,.005],[.096+.096*b,3.562,.304,.011],[.163+.149*b,3.674+.066*c,.469,.014],[.271+.228*b,3.611+.117*c,.632,.013],[.304+.249*b,3.412+.167*c,.834,.015],[.25+.25*b,3.124+.199*c,.943,.012],[.106+.298*b,2.88+.223*c,.972,.008],[.077+.321*b,2.725+.236*c,.957,.006],[-.113+.352*b,2.564+.266*c,1.069,.003],[-.221+.37*b,2.595+.24*c,1.109,.0004]],j*.87+.24,j%3?blue8:navy8,j%2?0x7ffff8:mid8,.84+.191*f,.3,7,4)
  }
  strands()
  // Anodised orange ponytail ring and the comms earcups
  loft([[3.391,.096,.078,.226,.044],[3.431,.108,.091,.222,.045],[3.475,.109,.094,.242,.051],[3.49,.098,.096,.256,.05]],(u,v,i,j)=>[carbon,coral,amber8,carbon][j],24)
  for(let i of [-1,1]){
    for(let [x,w,r,c] of [[.213,.044,.092,carbon],[.242,.033,.078,cloud],[.26,.024,.069,graph],[.274,.018,.05,coral],[.286,.012,.038,carbon],[.293,.01,.019,ice]])
     oval(i*x,3.097,.012,w,r,r,c,18)
    line([[.218*i,3.126,-.044],[.235*i,3.195,-.048],[.226*i,3.282,-.068],[.191*i,3.343,-.118]],.018,carbon,9)
    line([[.238*i,3.137,-.051],[.249*i,3.203,-.055],[.241*i,3.265,-.087]],.007,pool,6)
    // Wraparound strap, hinge and contour-gasketed, gradient mirror lenses.
    line([[.173*i,3.326,-.196],[.229*i,3.309,-.125],[.258*i,3.282,.008],[.228*i,3.272,.136],[.12*i,3.271,.24],[0,3.272,.255]],.024,carbon,10)
    line([[.18*i,3.328,-.209],[.249*i,3.311,-.13],[.279*i,3.283,.01],[.244*i,3.273,.143],[.124*i,3.273,.26],[0,3.272,.279]],.006,coral,6)
    const lens=(u,v,z=0)=>{
      let a=u*PI*2,form=x=>Math.sign(x)*Math.pow(Math.abs(x),.74)
      let x=.103+.087*v*form(sin(a)),y=.061*v*form(cos(a))
      return [i*x,3.326+y+.125*(x-.118),-.303+.066*(x/.191)**2+.28*y+z]
    }
    for(let [r,c,w,z] of [[1,carbon,.015,.006],[.954,canvas,.009,-.006],[.835,carbon,.009,-.008]]){
      line(Array.from({length:41},(_,k)=>lens(k/40,r,z)),w,c,7)
    }
    surface(96,29,(u,v)=>lens(u,.87*v,-.009-.017*(1-v*v)),(u,v)=>{
      let [xx,y]=lens(u,.87*v)
      let k=T.MathUtils.clamp((y-3.263)*8,0,1)
      let X=(Math.abs(xx)-.103)/.087, Y=(y-3.326)/.061
      const cloud=Math.max(...[[.48,-.51,.23],[.21,-.47,.20],[.01,-.51,.31],[-.24,-.52,.147],[-.47,-.62,.24]].map(([a,b,r])=>r-Math.hypot(X-a,Y-b)))
      if(cloud>0&&Y>-.62)return paint(Y<-.5?0xffb336:0xffd263)
      return new T.Color().setRGB(...paint(0xffb637)).lerp(new T.Color().setRGB(...paint(0xff4129)),Math.min(1,2*k)).lerp(new T.Color().setRGB(...paint(0x431454)),Math.max(0,(k-.47)*1.92)).toArray()
    },i>0)
    for(let k=0;k<2;k++){
      const marks=[]
      for(let j=0;j<=8;j++)marks.push(lens(.826+j*.027,.64-k*.13,-.029))
      line(marks,v=>.0006+.0038*sin(v*PI),k?amber8:canvas,5)
    }
    casing(.202*i,3.327,-.216,.019,.026,.015,coral)
  }
  line([[-.022,3.32,-.307],[0,3.334,-.314],[.022,3.32,-.307]],.014,carbon)
  // Short radio stalk and paired hair clips
  line([[-.256,3.062,-.015],[-.253,3.022,-.073],[-.221,2.99,-.119],[-.175,2.98,-.139],[-.122,2.979,-.153]],.00455,carbon,10)
  oval(-.118,2.979,-.157,.019,.011,.011,carbon,16)
  oval(-.119,2.979,-.166,.009,.004,.004,pool,10)
  for(let j=0;j<2;j++)line([[.095,3.249-.02*j,-.256],[.142,3.227-.02*j,-.233],[.189,3.217-.02*j,-.194]],.0069,j?coral:amber8,7)
  commit(head,false)
  fitHeadgear(head,'goggles')
  fitHeadgear(head,'rin')
 }
 const fitNeck=neckBinding(neck,uniforms)
 const fitShoulders=shoulderBinding(arms,uniforms)
 const fitHips=pelvisBinding(body,boots,uniforms,1.999)
 return function(t=0,speed=0,strafe=0,lift=0,dash=0,lookX=0,lookY=0,motion={}){
  const {spin=0,roll=false,crouch=0,bank=0,glide:spread=0,dive=0,breath=0,down=0,shoot=0,wind=strafe,flow=speed,brake=0,yawRate=0,present=0}=motion
  uniforms.wear.value=motion.wear||0
 clothMotion.step(t,flow,wind,dash,lift,yawRate,brake,present)
  if(typeof updateFace!=="undefined")updateFace(t,lookX,lookY)
  uniforms.motion.value.set(t,flow,wind,lift)
  uniforms.dash.value=dash;uniforms.gesture.value.set(shoot,down,present)
  const push=dash*(.83+.17*speed),glide=.65*speed+.35*dash
  const settle=present*(.88+.12*sin(t*1.4))
  body.rotation.x=-.014-.237*speed-.291*push+.013*breath-.065*down-.19*crouch+.045*brake+.021*shoot
  body.position.y=1.999+breath*.012-.047*down-.12*crouch
  body.scale.y=1+breath*.004
  body.position.x=.024*settle
  body.scale.x=1-.01*breath
  body.rotation.z=-.024+.055*present-.158*strafe+.021*cos(t*1.52)
  body.rotation.y=.093+.105*push+.108*strafe+.023*sin(1.7*t)-lookX*.235-yawRate*.10-present*.39
  neck.rotation.y=-.102*push+.038*sin(t*1.96)-.141-.215*strafe-lookX*.35+present*.365
  neck.rotation.x=.026+.192*speed+.218*push+.013*cos(2.82*t)+lookY*.277+.035*dash-.017*shoot
  neck.rotation.z=.025-.064*present+.017*sin(2.14*t)+.065*strafe+.018*lookX
  const cut=motion.cut
  if(cut){
   body.rotation.y-=cut.weight*(cut.index===2?cut.turn:.36*cut.turn)
   body.rotation.z+=cut.weight*.13*Math.sin(cut.turn)
   neck.rotation.y+=cut.weight*.19*cut.turn
  }
  for(let k=0;k<2;k++){
    let i=k*2-1
    let arm=arms[k],leg=boots[k]
    arm.rotation.z=i*(.326+.058*present+.29*lift+.12*speed+.029*sin(2.9*t+k))-.11*strafe+i*(shoot*.059+.094*dash+.041*brake)
    arm.rotation.x=.048+i*.09-.38*speed-.25*lift+.036*sin(t*2.4-i)-.068*shoot+.083*down+.06*i*present
    arm.rotation.y=-i*(.14+.11*glide)-.05*settle
    arm.rotation.x+=push*(.101-.665*i)-.148*settle*i
    arm.rotation.x-=.49*dive
    arm.rotation.z+=i*(.55*spread+.36*Math.abs(bank)+.17*crouch)+.20*bank
    arm.rotation.z+=i*(-.166*push+.041*settle)+.076*settle
    if(cut){
     const f=cut.weight
     if(i===1){
      const a=cut.index===2?.46:cut.turn*.69
      arm.rotation.x+=(1.35-arm.rotation.x)*f
      arm.rotation.y+=(-a-arm.rotation.y)*f
      arm.rotation.z+=(.12+.35*Math.sin(a)-arm.rotation.z)*f
     }else{
      arm.rotation.x-=.86*f
      arm.rotation.z-=.44*f
     }
    }
    
    leg.rotation.z=(.102+.009*speed+.023*lift)*i+.116*strafe-.047*settle
    leg.rotation.x=.012+.066*i+speed*(.055+i*.152)+lift*(.088+i*.072)+push*(.369*i-.072)+.072*i*settle-.086*down+.037*sin(1.64*t+i)+.07*brake
    leg.rotation.x+=.19*i*crouch+.09*i*Math.abs(bank)
    // Rin tucks close to the axis, then unfolds before touchdown.
    arm.rotation.z-=spin*i*(roll?.48:.31)
    arm.rotation.x+=spin*1.12
    leg.rotation.x+=spin*((roll?.53:.97)+i*.11)
    leg.rotation.z-=spin*.048*i
    leg.rotation.y=i*(-.094-.061*settle)+.12*strafe+.076*lookX
  }
  fitNeck()
  fitShoulders()
  fitHips()
 }
}