import {neckBinding,shoulderBinding,pelvisBinding,hipShader,fittedRows} from './fit'
import {tailoring,seams} from './uniform'
import {strapPoint,foundation,thigh,sleeve,shapeBody,sealRings,sections,insert} from './anatomy'
import {fitHeadgear} from './elevation'
import {lashes} from './lashes'
import {paintFaceMap,paintPlanes,keyDirection} from './anime-light'
import {sculpt,makeup,cornea} from './redesign'
import {makeDynamics,bendShader} from './dynamics'
import * as T from 'three'

// Kai – sculpted profiles in local metres. Batch all clothing in each moving joint.
export function makePilot(parent) {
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
   if(cloth.z==8.&&sectionId<4.5){
      float front=1.-smoothstep(-.116,.114,p.z);
      float nearLeg=smoothstep(-.28,.138,p.x);
      float liftHem=(.341*speed+.498*dash+.167*motion.w)*(.603+.397*nearLeg);
      float weight=1.-smoothstep(1.798,2.146,p.y);
      float swing=front*liftHem*weight;
      mat2 R=mat2(cos(swing),sin(swing),-sin(swing),cos(swing));
      p.yz=R*(p.yz-vec2(1.986,.025))+vec2(1.986,.025);
      flowNormal.yz=R*flowNormal.yz;
      float wave=sin(phase+2.94*t-w*4.3);
      p.x+=w*(.046*wave-.072*turn);
      p.z+=w*(.058*wave-.113*dash);
      p.x*=1.+(.103*speed+.095*dash)*weight;
      p.z-=(.042*speed+.089*dash+.055*motion.w)*weight*front;
   }else if(cloth.z==2.){
      follow(p,flowNormal,w,false);
   }else if(cloth.z==3.){
      float index=clamp(w*8.43,0.,5.999);
      int k=int(index);
      vec3 offset=mix(drape[k],drape[k+1],fract(index));
      float ripple=.037*sin(t*3.04-5.3*w+phase)+.013*cos(5.1*t-7.1*w-phase);
      if(w<=.215&&p.z>0.){
       p.x*=1.+(.106*speed+.137*dash)*(1.-smoothstep(1.78,2.154,p.y));
       p.z+=.049*dash*(1.-smoothstep(1.78,2.154,p.y));
      }
      p+=offset+vec3(.48*ripple,ripple,.69*ripple)*w;
      flowNormal=normalize(normal+vec3(offset.x,offset.z,-offset.y)*.45);
   }else if(cloth.z==6.){
      joinNeck(p,flowNormal);
   }else if(cloth.z==9.){
      guardPlate(p,flowNormal,phase);
   }else if(cloth.z==5.){
      float angle=(.095+(.167-.107*phase)*speed+(.445-.382*phase)*dash+.12*motion.w+.075*sin(1.75*t+phase)+.16*gesture.x+.1*gesture.y+(.27+.14*phase)*gesture.z);
      if(sectionId==4.||sectionId==7.)joinArm(p,flowNormal,phase);
      hinge(p,flowNormal,vec2(2.297,.028),.302,angle);
   }else if(cloth.z==4.){
      joinHip(p,flowNormal,phase);
      float bend=-(.075+(.254+.146*phase)*speed+(.314+.105*phase)*motion.w+(.321+.278*phase)*dash+.08*gesture.z*(phase+1.));
      hinge(p,flowNormal,vec2(1.084,-.025),.36,bend);
   }
   #ifdef EDGE
    if(cloth.z==6.)p-=flowNormal*.002;else p+=flowNormal*(cloth.z==1.? .0027:.0033);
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
 ${seams.replaceAll("RESCUE","false").replaceAll("ACCENT","vec3(.96,.24,.27)")}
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
   base+=rim*vec3(.43,.39,.29);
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
  cloth=0xf8f9ff,gold=0xffc152,amber=0xc77b29,white=0xffffff,skin=0xffdfcb,shadow=0xf3b7ab,ice=0x11ffffe,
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
  if(par===upper)shapeBody(pos,'trunk',false)
  if(par===upper){
    for(let n=0;n<pos.length;n+=3){
      if(pos[n+1]<2.16 && pos[n+2]<.09 && (cloths[n+2]===3||cloths[n+2]===0)){
        cloths[n+2]=8
      }
    }
  }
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
 parent.scale.set(.921,1,.948)
 const boots=[],arms=[]
 neck.scale.set(.948,.941,.961)
 neck.position.y+=.042
 const fittedBody=(part,side=1)=>insert(part,side,pos,indices,colors,cloths,paint,skin)

 {
 // Low-relief four-point pins. Their central crystals are flush to
 // prevent the expanded ink pass from obscuring their highlights.
 function pin(x,y,z,w,h,c,side=1,crystal=glint){
    surface(8,1,(u,v,k)=>{
       let d=(k%2?.346:1)*v
       return [x+w*d*sin(u*2*PI),y+h*d*cos(u*2*PI),z+side*(1-v)*.006]
    },c,side<0)
    facet(x,y,z+side*.007,w*.265,h*.263,.0003,crystal,side,4)
 }
 const braid=0xffdf99, glint=0xffefbc, inkblue=0x172144, cord=0xac552e, wine=0x98153a
 const satin=0xf6f4ff,pearl=0xe5e6fa
 function facet(x,y,z,w,h,r,col,side=-1,steps=8){
   surface(steps,1,(u,v)=>{
      let d=.007+.993*v
      return [x+w*d*sin(u*PI*2),y+h*d*cos(u*PI*2),z+side*r*(1-v)]
   },col,side<0)
 }
 function clasp(x,y,z,r,side=-1){
   facet(x,y,z,r*1.06,r*1.06,.004,cord,side,16)
   const loop=[]
   for(let j=0;j<=12;j++)loop.push([x+sin(PI*j/6)*r*.9,y+cos(PI*j/6)*r*.9,z+.003*side])
   line(loop,r*.096,(u,v)=>v<.33?glint:amber,4)
   facet(x,y,z+.004*side,.86*r,.86*r,.004,gold,side)
   surface(8,1,(u,v,k)=>{
      let d=(.018+.982*v)*(k%2?.309:.766)
      return [x+r*d*sin(2*PI*u),y+r*d*cos(2*PI*u),z+side*(.009+.0003*(1-v))]
   },glint,side<0)
 }
 // Two entwined ropes follow each suspended shoulder cord.
 function rope(via,diameter,turns){
   const path=new T.CatmullRomCurve3(via.map(q=>vec(...q)))
   const n=turns*7,frames=path.computeFrenetFrames(n,false)
   for(let side of [-1,1]){
     const pts=[]
     for(let j=0;j<=n;j++){
       const a=j*turns*2*PI/n
       pts.push(path.getPointAt(j/n).addScaledVector(frames.normals[j],side*diameter*.51*cos(a)).addScaledVector(frames.binormals[j],side*diameter*.51*sin(a)).toArray())
     }
     line(pts,.59*diameter,(u,v,k,j)=>[0x914018,0xc97927,0xffd072,0xffe9b0,0xe2a345][k%5],5)
   }
 }
 function trapeze(map,c,u0,u1,v0,v1,h,flip=false,steps=1,rows=1){
   surface(steps,rows,(u,v)=>{
    let t=v0+(v1-v0)*v,a=typeof u0==='function'?u0(t):u0,b=typeof u1==='function'?u1(t):u1
    return map(a+(b-a)*u,t,h)
   },c,flip)
 }
 // Elliptic waist and chest. The overlapping rows share a silhouette, while
 // the underarm seams, crimson piping and front darts have independent normals.
 // Jacket stations measured from the glTF torso plus seam and shoulder allowances.
 const shape=[[2.075, 0.2879, 0.1991, 0, 0.696], [2.185, 0.2605, 0.1711, 0, 0.68], [2.254, 0.2375, 0.1545, 0, 0.673], [2.343, 0.2169, 0.1415, 0, 0.651], [2.443, 0.2117, 0.1531, -0.007, 0.657], [2.517, 0.251, 0.179, -0.016, 0.67], [2.605, 0.286, 0.206, -0.026, 0.71], [2.687, 0.2936, 0.1894, -0.019, 0.729], [2.751, 0.3198, 0.1598, -0.01, 0.605], [2.788, 0.3117, 0.14, -0.006, 0.49], [2.82, 0.2304, 0.1225, 0, 0.33], [2.86, 0.202, 0.1028, 0, 0.3]]
 const jacket=fittedRows(shape)
 function uniformPoint(a,j,r=0){
   const [y,w,d,z]=jacket(j)
   return [(w+r)*sin(a),y,z-(d+r)*cos(a)]
 }
 for(let i of [-1,1]){
   for(let [start,end,segments,c] of [[0,1,7,satin],[1,1.05,1,red],[1.05,2,4,inkblue],[2,2.03,1,wine],[2.03,3,4,nav],[3,4,7,pearl]]){
     surface(segments,3*(shape.length-1),(u,v,k,row)=>{
       const j=row/3,b=[0,jacket(j)[4],1.268+.065*sin(j*.82),2.53,PI]
       function angle(t){let n=Math.floor(t);return b[n]+(t-n)*((b[n+1]||PI)-b[n])}
       return uniformPoint(i*((1-u)*angle(start)+u*angle(end)),j)
     },(u,v,k,j)=>{
       j/=3
       let occlusion=.93+.07*cos((u-.14)*PI)
       let sheen=1.
       if(start===0){
         const stops=[.89,.95,.96,.934,.816,.774,.988,1.041,1.,.851,.813,.86]
         sheen=T.MathUtils.lerp(stops[Math.floor(j)],stops[Math.ceil(j)],j%1)
         occlusion=.925+.08*cos((u-.22)*PI)-.104*Math.exp(-((j-3.5-.79*cos(3*u+i*.4))**2)*1.7)
       }
       if(start===1.05){
         sheen=.82+.45*sin(u*PI)
       }
       return paint(c).map((p,t)=>p*occlusion*sheen+(t===2?.035:0))
     },i===1)
   }

   rope([[i*.309,2.763,-.132],[i*.303,2.671,-.179],[i*.265,2.598,-.191],[i*.221,2.554,-.189],[i*.171,2.543,-.177],[i*.139,2.57,-.197]],.013,9)
   rope([[i*.311,2.751,-.109],[i*.287,2.615,-.166],[i*.231,2.528,-.167],[i*.16,2.504,-.168],[i*.135,2.53,-.169]],.0078,11)
   // Piped lapels and pale metallic top-stitching.
   for(let [delta,r,c] of [[0,.0048,red],[.035,.0018,0xffb378],[.28,.0029,0x515578]]){
     line(shape.slice(1,9).map((row,j)=>uniformPoint(i*(row[4]+delta),j+1,.005)),r,c,5)
   }
   for(let k=0;k<3;k++){
     let [x,y,z]=uniformPoint(i*.717,2*k+1,.021)
     line([[x-.011,y,z-.005],[x+.011,y,z-.005]],.0018,glint,4)
   }
   clasp(i*.146,2.551,-.197,.025)
   // Overlapping back seams and piping behind the windblown braid.
   line([[i*.174,2.233,.116],[i*.22,2.501,.12],[i*.269,2.653,.112],[i*.23,2.771,.147]],.008,red,5)
   line([[i*.126,2.244,.157],[i*.107,2.565,.173],[i*.18,2.657,.168],[i*.238,2.766,.139]],.0057,0xb0b6dd,5)
   line([[i*.238,2.764,-.135],[i*.188,2.729,-.17],[i*.127,2.702,-.194],[i*.001,2.69,-.218]],.0083,gold,5)
 }
 surface(1,24,(u,v,k,j)=>{
   const [y,w,d,z]=jacket(j/3)
   return [.013+u*.003,y,z-d-.003]
 },0x7984a9,true)
 // Soft shadow darts follow the new jacket depth.
 for(let side of [-1,1]){
    surface(1,9,(u,v)=>{
      let a=side*(.14+.47*v)
      let p=uniformPoint(a,4,.002),q=uniformPoint(a,5,.002)
      const w=.16+.31*v+.085*(1-v)*u
      return p.map((c,j)=>c*(1-w)+q[j]*w)
    },0xc9cbe9,side===1)
 }
 // Twin rows sit just inside the red jacket piping.
 for(const side of [-1,1])for(const j of [2,4,6,7]){
   const [x,y,z]=uniformPoint(side*(j===6?.405:.367),j,.01)
   clasp(x,y,z,.022)
 }
 // Neck, scarf base and asymmetric white hip belt
 panel(1)
 fittedBody(0)
 loft([[2.716,.276,.224],[2.768,.346,.196],[2.84,.226,.174],[2.91,.174,.16]],nav,24)
 loft([[2.772,.288,.205],[2.809,.319,.221],[2.858,.253,.213,.006],[2.892,.199,.192],[2.915,.15,.146]],(u,v,i,j)=>[wine,red,rose,red,rose][j],28,([x,y,z],a)=>[x,y+.018*sin(a*2)+.01*sin(a*3),z])
 // Overlapping satin folds around the neck and a gilt compass brooch.
 for(let j=0;j<3;j++){
    surface(44,5,(u,v)=>{
      const a=(u-.5)*PI*1.43
      const b=sin(PI*v),r=.014*b+.009*sin(a*3+j)*b
      return [(.312-.031*j+r)*sin(a),2.767+.031*j+.038*v-.036*cos(a-j*.67)+.016*sin(a*3.1+j),-(.223-.009*j+r)*cos(a)]
    },(u,v)=>paint([0x8f0b2c,0xcd1134,0xef1c3d][j]).map((v0,k)=>v0*(.7+.35*sin(v*PI))+(k===0?.185:.08)*Math.exp(-((v-.68)**2)*55)),true)
 }
 loft([[2.861,.143,.124],[2.926,.131,.121],[2.943,.123,.11],[2.947,.092,.086]],nav,30)
 loft([[2.931,.13,.119],[2.941,.126,.116]],gold,32)
 oval(.097,2.754,-.223,.033,.033,.025,amber,18)
 clasp(.097,2.754,-.242,.032)
 line([[-.026,2.928,-.12],[-.039,2.894,-.121],[-.055,2.856,-.137]],.005,braid)
 line([[.026,2.928,-.12],[.039,2.894,-.121],[.055,2.856,-.137]],.005,braid)
 panel(0)
 for(let side of [-1,1]){
   let route=shape.slice(4,9).map((row,j)=>uniformPoint(side*(1.16-.08*j),4+j,.006))
   line(route,.0028,0xb20c32,4)
 }
 panel(1)
 const belt=([x,y,z])=>[x*.916,y+x*.024-.008*cos(z*8)+.009,z*.892]
 loft([[2.084,.314,.216],[2.106,.329,.259],[2.205,.304,.225],[2.225,.26,.201]],inkblue,30,belt)
 loft([[2.124,.335,.263],[2.196,.31,.234]],silver,30,belt)
 loft([[2.107,.333,.262],[2.121,.335,.265]],gold,30,belt)
 for(let i of [-1,1]){
   clasp(.111*i,2.17,-.202,.034)
   line([[i*.185,2.118,-.176],[i*.187,2.167,-.175],[i*.183,2.216,-.154]],.011,braid)
 }
 // Crisp knife pleats, each with a folded shadow and double brass border
 const blades=20
 function pleat(t,v,r=0){
   const a=2*PI*(t/blades+.015)+.158*(1-v),f=1-v
   const w=.305+.123*f+.013*f*f,d=.217+.082*f+.019*f*f
   const sw=.016*sin(a+.33)-.012*cos(a*2)+.009*cos(a*6)
   return [(w+r*f)*sin(a),1.619+.472*v+sw*f,(d+r*f)*cos(a),f*f*.21,a,3]
 }
 for(let j=0;j<blades;j++)for(let [l,r,d0,d1,c] of [[0,.75,-.003,.025,0x283661],[.75,.81,.025,-.054,blk],[.81,1,-.054,-.003,0x162142]]){
   let cut=(u,v,h=0)=>pleat(j+l+u*(r-l),v,d0+u*(d1-d0)+h)
   let n=l===0?6:1
   surface(n,7,(u,v)=>cut(u,v),(u,v)=>paint(c).map((x,k)=>x*(.94-.22*cos(3.57*u)-.32*v+.22*sin(PI*u))+(k===2?.17:.115)*Math.exp(-((v-.39)**2)*38)*sin(PI*u)))
   for(let [a,b,color] of [[.039,.072,l===0?braid:amber],[.099,.12,l===0?gold:cord]]){
      trapeze(cut,color,0,1,a,b,.004,false,n)
   }
 }
 // Cropped white front panel, a red piped edge on either side
 const bib=(u,v,h=0)=>{
   const a=(u-.5)*(1.176+.278*v),x=(.435-.149*v+h)*sin(a)
   return [x,1.874+.315*v+(.012*cos(a*4)-.009*sin(a*1.9))*(1-v),-(.316-.11*v+h)*cos(a)]
 }
 surface(24,14,(u,v)=>bib(u,v),(u,v)=>paint(satin).map((c,k)=>c*(.964-.065*cos(8*u-4*v)-.113*v*v-.1*Math.exp(-((v-.72-.1*cos(5*u))**2)*130))+(k===2?.07:0)),true)
 trapeze(bib,0xb7c0e4,.484,.491,0,.978,.008,true,1,5)
 trapeze(bib,gold,0,1,0,.035,.005,true,16)
 for(let side of [0,1]){
    trapeze(bib,red,side?.969:0,side?1:.031,0,.615,.007,true,1,4)
    for(let v of [.185,.49,.749]){
      let [x,y,z]=bib(side?.832:.168,v,.01)
      clasp(x,y,z,.024)
    }
 }
 panel(1)
 // Angled service belt, twin brass welts and fasteners.
 const sash=strapPoint(false)
 for(const [lo,hi,col] of [[0,.057,inkblue],[.057,.137,gold],[.137,.18,cord],[.18,.86,nav],[.86,.937,gold],[.937,1,inkblue]]){
  surface(56,lo===.18?6:2,(u,v)=>sash(2*PI*u,lo+v*(hi-lo)),col)
 }
 // Edge returns prevent a sliver of daylight under the rims from above.
 for(const end of [0,1])surface(56,1,(u,v)=>sash(2*PI*u,end,-.021*v),cord,!end)
 const [bx,by,bz]=sash(PI+.651,.5,.005)
 clasp(bx,by,bz,.035)
 for(const side of [-1,1]){
   // Shoulder straps dive under the epaulettes. The angled hip straps
   // taper into the belt instead of ending midway across the torso.
   line([[side*.215,2.596,-.166],[side*.192,2.674,-.17],[side*.157,2.759,-.129],[side*.117,2.836,-.103]],.011,nav,6)
   line([[side*.203,2.628,-.166],[side*.177,2.718,-.151],[side*.131,2.819,-.113]],.003,gold,5)
   const loop=Array.from({length:23},(_,j)=>sash(PI-side*(.36+2.11*j/22),.81+.51*sin(j*PI/22),.004))
   line(loop,.012,nav,7)
   const [cx,cy,cz]=loop[4];clasp(cx,cy,cz-.01,.018)
 }

 oval(0,2.593,-.222,.037,.042,.019,inkblue,18)
 clasp(0,2.593,-.229,.028)
 // Twin gold arcs follow the front of the fitted vest.
 for(const i of [-1,1]){
  line([[0,2.591,-.238],[i*.065,2.618,-.259],[i*.122,2.643,-.232],[i*.171,2.661,-.179],[i*.203,2.683,-.132]],.0055,gold,6)
  line([[i*.005,2.581,-.234],[i*.068,2.607,-.26],[i*.125,2.631,-.231],[i*.177,2.65,-.179],[i*.21,2.675,-.126]],.004,inkblue,6)
 }
 // Layered sash ends attach to the belt, clear of the animated knee.
 for(let n=0;n<2;n++){
  surface(8,12,(u,v)=>{
   const d=1-v
   return [-.324-.112*d-.026*sin(d*4.)-.084*(u-.5),2.06-d*(.456+n*.097)+.069*u,.14*(u-.5)-.093+n*.023+.049*d,.051*d,-1,3]
  },(u,v)=>v<.062||Math.abs(v-.19)<.033?gold:n?wine:inkblue,n===1)
 }
 panel(9)
 foundation(loft,skin,false);panel(5)
 commit(upper)
 // Overlapping swallowtails. The folded lining is crimson and the outer
 // fabric has gold piping, an embroidered chevron, laurels and compass star.
 for(let i of [-1,1]){
   const flip=i<0
   let sail=(u,v,h=0)=>{
      const t=1-v,twist=sin(PI*t),width=.254+.296*sin(.5*PI*t)+.041*twist
      const x=.132+.407*t-.017*twist+.006*i*t*t+width*(u-.5)-.052*t**6
      const y=2.155-1.598*t+t*t*(.524*Math.abs(u-.718)+.052*u)+.027*t*sin(u*5)
      const z=.189+.213*t+.106*twist-(u-.5)*(.15+.057*t)+.061*sin(u*PI)+.023*t*sin(u*PI*3)+h
      return [i*x,y,z,Math.pow(t,1.53)*.711,i*.71+(u-.5)*.24,3]
   }
   surface(12,12,(u,v)=>sail(u,v),(u,v)=>paint(satin).map((c,j)=>c*(.91+.088*sin(u*PI*3+v*.6)+.033*v-.12*Math.exp(-((u-.52-v*.17)**2)*64))+(j===2?.079:0)),flip)
   surface(12,12,(u,v)=>sail(u,v,-.012),(u,v)=>paint(inkblue).map((c,k)=>c*(.848+.275*sin(8*u+.5*v))+(k===2?.046:0)),!flip)
   // Bound lining and folded cuffs visible in a banking turn.
   for(let [l,r,c] of [[0,.042,gold],[.042,.133,inkblue],[.845,.96,inkblue],[.96,1,gold]]){
     trapeze(sail,c,l,r,0,1,-.018,!flip,1,12)
   }
   trapeze(sail,inkblue,0,1,0,.104,-.026,!flip,12,2)
   trapeze(sail,inkblue,v=>.148+.788*(v-.09),v=>.83-.743*(v-.09),.093,.527,-.027,!flip,6,6)
   trapeze(sail,gold,v=>.157+.782*(v-.09),v=>.185+.77*(v-.09),.109,.505,-.036,!flip,1,7)
   trapeze(sail,braid,v=>.811-.736*(v-.09),v=>.84-.752*(v-.09),.109,.505,-.036,!flip,1,7)
   for(let [w,h,c,b] of [[.17,.102,gold,-.035],[.061,.05,wine,-.042]]){
      surface(8,1,(u,v,k)=>{
        let r=(k%2?.23:1)*v
        return sail(.493+r*w*sin(PI*u*2),.24+r*h*cos(PI*u*2),b)
      },c,!flip)
   }
   trapeze(sail,braid,0,1,.093,.111,-.032,!flip,12)
   trapeze(sail,gold,0,1,0,.021,-.032,!flip,12)
   for(let a of [0,1])surface(1,12,(u,v)=>sail(a,v,-.019+.029*u),inkblue,flip!==(a===1))
   surface(12,1,(u,v)=>sail(u,0,-.019+.029*v),inkblue,flip)

   for(let [a,b,c] of [[0,.012,blk],[.012,.057,gold],[.057,.099,inkblue],[.896,.931,red],[.931,.98,gold],[.98,1,inkblue]]){
      trapeze(sail,c,a,b,0,1,.009,flip,1,12)
   }
   for(let [a,b,c] of [[0,.008,blk],[.008,.024,braid],[.024,.09,inkblue],[.09,.107,gold],[.107,.139,red]]){
      trapeze(sail,c,.011,.981,a,b,.012,flip,12,1)
   }
   const D=v=>.194+.444*(v-.10),F=v=>.899-.686*(v-.10)
   trapeze(sail,inkblue,D,F,.139,.726,.016,flip,8,9)
   trapeze(sail,gold,D,v=>D(v)+.025,.139,.673,.021,flip,1,8)
   trapeze(sail,red,v=>F(v)-.057,F,.139,.662,.021,flip,1,7)
   // A tapering branch formed from small curved satin stitches
   let blade=(x0,y0,x1,y1,w,c)=>{
      let dx=x1-x0,dy=y1-y0
      surface(2,3,(u,v)=>sail(x0+dx*v+w*(u-.5)*sin(PI*v),y0+dy*v-dx*.096*(u-.5)*sin(PI*v),.032+(u===.5?.004:0)),c,flip)
   }
   for(let k=0;k<4;k++){
     let x=.526-.01*k,y=.291+k*.049
     blade(x,y,x-.112+k*.014,y+.078,.064,braid)
     blade(x+.015,y+.018,x+.124-k*.023,y+.096,.062,gold)
   }
   blade(.484,.473,.486,.575,.057,glint)
   let mark=(a,b,w,h,col,r)=>{
      surface(8,1,(u,v,k)=>{
         let l=k%2?.365:1;v=.026+.974*v
         return sail(a+w*l*v*sin(u*2*PI),b+h*l*v*cos(u*2*PI),r+.011*(1-v))
      },col,flip)
   }
   for(let j=0;j<6;j++){
      let h=.159+j*.051
      for(let sign of [-1,1])surface(2,5,(u,v)=>sail(.48+sign*.134*v+(u-.5)*.109*sin(PI*v),h+.086*v,-.045),sign===1?braid:gold,!flip)
   }
   mark(.54,.222,.172,.072,gold,.034)
   mark(.54,.222,.068,.03,glint,.05)
   for(let y of [.177,.297]){
      surface(8,1,(u,v)=>sail(.147+.05*v*sin(u*2*PI),y+.015*v*cos(u*2*PI),.018+.015*(1-v)),gold,flip)
   }
   // Brass fasteners follow the curved outer welt on each tail.
   for(const h of [.36,.5,.64,.78]){
    const [x,y,z,w,ph,kind]=sail(.93,h,.02)
    surface(10,4,(u,v)=>[x+.017*cos(PI*2*u)*sin(PI*v),y+.02*cos(PI*v),z+.012*sin(PI*2*u)*sin(PI*v),w,ph,kind],gold)
   }
   // Short navy facings form the curved cut-away over the pleated skirt.
   let flap=(u,v,h=0)=>{
      const a=.461+.136*v+u*(1.956-.206*v)
      const f=1-v
      let q=.27+.216*f+.023*sin(f*PI)
      return [i*(q+h)*sin(a),2.125-f*(.177+.32*u+.054*sin(PI*u)), -(.181+.196*f+h)*cos(a),.037*f*f,i,3]
   }
   surface(12,6,(u,v)=>flap(u,v),(u,v)=>paint(satin).map((c,j)=>c*(.938+.059*sin(11.*u+v)-.13*v*v)+(j===2?.041:0)),!flip)
   trapeze(flap,inkblue,0,1,0,.248,.011,!flip,12,2)
   trapeze(flap,gold,0,1,.017,.053,.019,!flip,12)
   for(let n=0;n<3;n++){
      for(let sign of [-1,1]){
        surface(2,3,(u,v)=>flap(.117+.042*n+.041*v,.153+.084*v*sign+(u-.5)*.069*sin(v*PI),.035),sign===1?braid:gold,flip)
      }
   }
   trapeze(flap,red,0,.018,0,.6,.014,!flip,1,5)
 }
 // Centre back panel with a shallow inverted pleat and split at the hem.
 for(const side of [-1,1]){
  const back=(u,v,bias=0)=>{
   const t=1-v,w=.145+.184*t
   const x=side*(w*u+.019*t*t)
   const y=2.139-t*(.908+.157*u*u)+.012*cos(6*u)*t
   const z=.238+.199*t+.069*sin(t*PI)-.088*u*u+.012*cos(9*u)*t+bias
   return [x,y,z,t*t*.352,side*u,3]
  }
  surface(15,14,(u,v)=>back(u,v),(u,v)=>paint(u<.09?inkblue:pearl).map(c=>c*(.913+.063*cos(u*9.))),side<0)
  for(const [a,b,col] of [[0,.032,nav],[.032,.056,gold],[.056,.073,cord]])
   trapeze(back,col,0,1,a,b,.006,side<0,15)
  trapeze(back,gold,.047,.071,0,1,.006,side<0,1,14)
 }
 panel(2)
 commit(upper,false)
 for(let i of [-1,1]){
  const hip=group(parent,i*.162,1.93,.03),leg=group(hip,0,-1.93)
  boots.push(hip)
   hip.scale.set(.955,1.077,.972);hip.position.y=1.93*hip.scale.y
   fittedBody(i<0?8:9);panel(0)
  loft(sections([[.762,.12,.137,.016],[.858,.114,.134,.006],[.955,.115,.127,0],[1.021,.117,.128,-.009],[1.112,.116,.132,0],[1.22,.126,.151,0],[1.348,.142,.166,0],[1.474,.155,.18,0],[1.633,.17,.196,0],[1.795,.172,.204,0],[1.934,.146,.172,0]]),(u,v,k,j)=>{
    const spec=Math.pow(Math.abs(cos(u*2*PI-.384*i)),8)*sin(v*PI)
    return paint(0x242441).map((x,l)=>x*(.848+.13*sin(v*PI))+(l===2?.133:.091)*spec)
  },36)
  panel(3);thigh(loft,skin,i,false);panel(i<0?8:6)
  const greaveStart=pos.length
 loft([[.866,.057,.054,-.108],[.996,.094,.081,-.106],[1.098,.092,.065,-.097],[1.147,.024,.034,-.102]],nav,8)
  loft([[.913,.036,.042,-.153],[1.016,.077,.048,-.157],[1.104,.063,.017,-.145],[1.15,.004,.002,-.135]],steel,6)
  pin(0,1.01,-.206,.022,.049,gold,-1)
  line([[-.084,.961,-.159],[-.054,.845,-.18],[0,.719,-.169],[.054,.845,-.18],[.084,.961,-.159]],.0045,braid)
  for(let side of [-1,1]){
    oval(.12*side,.293,.051,.04,.067,.063,nav,16)
    oval(.147*side,.293,.051,.019,.052,.052,gold,16)
    oval(.156*side,.293,.051,.019,.041,.041,ice,16)
  }
  // The enamel shin covers narrow toward the ankle, above a split heel.
  for(const side of [-1,1]){
   const path=[[.089,.411,-.108],[.097,.52,-.111],[.102,.659,-.115],[.104,.787,-.113],[.093,.914,-.098]]
   line(path.map(([x,y,z])=>[x*side,y,z]),.0056,blue,5)
   line(path.map(([x,y,z])=>[(x+.008)*side,y,z+.009]),.003,gold,5)
  }
  // Recessed front trim follows the boot cuff down to the instep.
  for(const side of [-1,1]){
   line([[side*.056,.326,-.127],[side*.051,.259,-.145],[side*.062,.206,-.226],[side*.09,.162,-.31]],.009,pearl)
   oval(side*.078,.232,-.158,.011,.016,.012,gold)
  }
  // Hard shell calves, heel spurs, cyan running lights
  loft([[.23,.092,.117],[.365,.113,.128,.014],[.69,.141,.155,.037],[.88,.126,.147]],blk,10)
  loft([[.248,.109,.131],[.358,.122,.156,.013],[.726,.143,.163,.044],[.823,.137,.16,.028],[.952,.13,.151]],cloth,20,([x,y,z],a,j)=>[x,y+(j===4?.116:.026)*(-cos(a)),z])
  loft([[.361,.13,.167,.016],[.425,.134,.174,.019]],nav,10)
  loft([[.338,.129,.166,.012],[.36,.132,.17,.015]],gold,10)
  loft([[.491,.02,.016,.192],[.633,.061,.045,.194],[.80,.064,.037,.175],[.898,.048,.021,.144]],nav,6)
  loft([[.565,.006,.007,.242],[.613,.017,.016,.244],[.765,.025,.019,.214],[.802,.012,.01,.201]],ice,6)
  // Angled greave flashes and ankle spurs
  for(let side of [-1,1]){
    line([[side*.104,.425,-.081],[side*.116,.672,-.067],[side*.124,.858,-.036],[side*.111,.934,-.024]],.009,inkblue,5)
    line([[side*.125,.424,.019],[side*.138,.634,.057],[side*.14,.755,.094],[side*.09,.844,.134]],.0085,gold,4)
  }
  loft([[.765,.012,.007,-.154],[.856,.053,.024,-.141],[.966,.068,.025,-.134]],inkblue,6)
  pin(0,.882,-.173,.027,.058,braid,-1)
  loft([[.69,.007,.007,-.147],[.778,.014,.013,-.144],[.826,.019,.014,-.154]],red,6)
  loft([[.012,.079,.073,.096],[.041,.082,.076,.096],[.12,.087,.086,.09]],red,12)
  loft([[.041,.081,.079,.096],[.128,.09,.088,.093]],inkblue,12)
  loft([[.008,.001,.001,-.219],[.021,.114,.146,-.214],[.08,.117,.235,-.139],[.15,.117,.27,-.105],[.24,.094,.154,-.025],[.33,.09,.115,.01]],nav,14)
  loft([[.018,.113,.166,-.2],[.032,.122,.221,-.156],[.068,.123,.195,-.193]],red,14)
  loft([[.09,.121,.157,-.226],[.149,.122,.148,-.238],[.183,.112,.129,-.231],[.241,.098,.107,-.143],[.282,.085,.092,-.102]],cloth,12)
  loft([[.113,.096,.094,.095],[.18,.11,.095,.114],[.274,.093,.077,.087]],steel,8)
  oval(0,.18,.208,.073,.073,.026,nav)
  oval(0,.18,.227,.057,.057,.017,ice)
  facet(0,.18,.245,.031,.031,.007,white,1)
  line([[-.103,.127,-.311],[0,.09,-.37],[.103,.127,-.311]],.007,gold,4)
  line([[-.044,.207,-.224],[0,.185,-.254],[.044,.207,-.224]],.012,inkblue,4)
  // End the hard shell below the kneecap. Move every trim and jet
  // with its panel, preserving the boot contact plane.
  for(let j=greaveStart;j<pos.length;j+=3){
   const h=pos[j+1]
   pos[j+1]-=.165*T.MathUtils.smoothstep(h,.42,1.16)
   pos[j]*=1-.055*T.MathUtils.smoothstep(h,.51,.93)
  }
  for(let j=0;j<pos.length;j+=3){
    cloths[j]=T.MathUtils.smoothstep(1.09-pos[j+1],0,.22)
    cloths[j+1]=i;cloths[j+2]=4
  }
  shapeBody(pos,'leg',false,i)
  commit(leg)
  const joint=group(upper,i*.308,2.703,0),arm=group(joint,0,-2.703)
  if(i===1)parent.userData.grip=group(arm,0,1.77,-.085)
   arms.push(joint);joint.scale.set(.818,1.057,.906)
  // Cotton creases caught between two articulated armour shells.
  loft([[1.849,.048,.057,-.086],[2.153,.084,.089,-.036],[2.295,.069,.071],[2.464,.069,.068]],nav,12)
  loft([[2.11,.092,.098,-.058],[2.185,.082,.085,-.029],[2.212,.097,.097,-.021],[2.229,.081,.087,-.016],[2.292,.084,.087],[2.318,.08,.086],[2.339,.091,.088],[2.438,.096,.099],[2.613,.102,.105]],(u,v,k,j)=>[pale,satin,cloth,blue,silver,0xadb5d2,cloth,satin,pearl][j],12,([x,y,z],a,j)=>[x,y+([0,.017,.029,.018,-.026,.01,.022,0,0][j])*sin(a*1+1.7),z])
  loft([[2.438,.098,.103],[2.475,.105,.11],[2.564,.108,.114],[2.61,.104,.11]],inkblue,16)
  loft([[2.482,.11,.115],[2.54,.112,.116]],silver,16)
  for(let j of [-1,1])clasp(0,2.51,.111*j,.016,j)
  loft([[2.56,.112,.119],[2.578,.113,.12]],red,16)
  // A continuous sleeve cap remains beneath the independently tilted plate.
  loft([[2.52,.101,.113],[2.605,.109,.122],[2.672,.118,.124],[2.74,.108,.111],[2.794,.073,.076],[2.809,.004,.004]],satin,24)
  panel(4);sleeve(loft,skin,false,i);panel(7)
  const boardStart=pos.length
  // Shoulder boards with a raised polished rim, braided loop, band and
  // graduated gold bullion fringe.
  loft([[2.588,.117,.128],[2.704,.149,.162],[2.779,.122,.154],[2.812,.068,.107],[2.814,.001,.001]],inkblue,14)
  loft([[2.681,.156,.17],[2.716,.15,.166],[2.764,.14,.152],[2.786,.094,.141]],nav,16)
  loft([[2.728,.155,.172],[2.741,.161,.173],[2.76,.159,.168],[2.806,.127,.145],[2.816,.11,.125],[2.825,.002,.002]],(u,v,k,j)=>[cord,amber,braid,gold,braid,gold][j],18)
  loft([[2.812,.121,.143],[2.827,.118,.131],[2.83,.001,.001]],inkblue,16)
  for(let j=0;j<21;j++){
    let a=(j/20-.5)*PI*1.232,x=cos(a)*i,z=sin(a),y0=2.607+.048*cos(a)+.015*sin(a)+.007*cos(23*a)
    loft([[y0,.008,.008,z*.188,x*.185],[y0+.009,.014,.014,z*.185,x*.182],[y0+.018,.0115,.0115,z*.184,x*.18],[2.693,.012,.012,z*.177,x*.174],[2.722,.011,.011,z*.17,x*.158],[2.752,.012,.012,z*.16,x*.151]],(u,v,k,n)=>[cord,gold,amber,k%2?gold:braid,amber,braid][n],5)
  }
  const boardEnd=pos.length
  for(let j=0;j<2;j++){
    let a=i*(.174+j*.029),b=.192-j*.02
    line([[i*.061,2.76,-.13],[i*.124,2.598,-.132],[a,2.518-j*.046,-.05],[a,2.504-j*.03,.077],[i*.113,2.526,.156],[i*.052,2.7,b]],.012,(u,v,k,n)=>[amber,gold,braid,gold,amber][(k+n+j)%5],5)
  }
  // Keep the trim attached to its sleeve and slope the outer rim down.
  for(let j=boardStart;j<pos.length;j+=3){
    const outer=T.MathUtils.smoothstep(i*pos[j],-.12,.16)
    pos[j+1]-=(.016+.037*outer)*T.MathUtils.smoothstep(pos[j+1],2.49,2.71)
    pos[j+2]*=.92
  }
  panel(0)
  // Braided aiguillette, stitched shoulder badge and folded sleeves.
  rope([[i*.032,2.733,-.161],[i*.111,2.568,-.159],[i*.172,2.479,-.079],[i*.18,2.46,.063],[i*.104,2.538,.149],[i*.058,2.698,.175]],.011,14)
  for(let k=0;k<4;k++){
    surface(18,4,(u,v)=>{
      let a=u*2*PI,fold=sin(v*PI),w=.092+.004*k+.013*fold
      return [sin(a)*w,2.212+.061*k+.066*v+.017*sin(a+.8*k)+.011*fold*cos(3*a+k),cos(a)*w-.017*(1-k*.31)]
    },(u,v)=>paint(pearl).map((z,k)=>z*(.78+.23*sin(v*PI))+(k===2?.045:0)))
  }
  panel(4)
 // Ornamental navy bracer with raised ivory rims, red enamel and cyan vents.
  loft([[1.855,.066,.08,-.084],[1.938,.107,.12,-.067],[2.032,.112,.122,-.054],[2.143,.108,.117,-.032],[2.174,.1,.104,-.034]],inkblue,16)
  loft([[2.127,.112,.123,-.04],[2.147,.112,.121,-.037]],red,16)
  loft([[2.145,.115,.124,-.04],[2.177,.111,.116,-.032],[2.211,.098,.108,-.023]],cloth,16)
  loft([[2.155,.117,.126,-.033],[2.168,.116,.125,-.031]],gold,16)
  loft([[1.92,.114,.126,-.068],[1.958,.114,.126,-.064]],cloth,16)
  loft([[1.897,.095,.106,-.08],[1.925,.103,.116,-.068]],nav,12)
  loft([[1.901,.103,.113,-.079],[1.917,.106,.118,-.074]],(u,v,k)=>k%3?ice:steel,24)
  loft([[1.818,.074,.082,-.082],[1.866,.086,.097,-.085],[1.895,.087,.097,-.083]],silver,12,([x,y,z])=>[x,y-i*x*.164,z])
  loft([[1.821,.077,.083,-.085],[1.836,.083,.088,-.087]],gold,12,([x,y,z])=>[x,y-i*x*.164,z])
  pin(0,2.041,.077,.049,.073,gold)
  for(let k=0;k<3;k++)for(let d of [-1,1]){
    let y=1.994+k*.04
    line([[0,y,-.185],[.026*d,y+.024,-.183],[.043*d,y+.047,-.168]],u=>.001+.012*sin(u*PI),d===1?gold:braid,7)
  }
  for(let j=0;j<3;j++){
   const x=i*.109,y=1.976+j*.032
   line([[x,y,-.074],[x+i*.006,y+.026,-.092],[x-i*.003,y+.047,-.101]],v=>.012*(.02+sin(PI*v)),braid,4)
   line([[x,y-.01,-.063],[x+i*.005,y+.012,-.037],[x-i*.002,y+.032,-.023]],v=>.012*(.02+sin(PI*v)),gold,4)
  }
  for(let j=-1;j<=1;j++){
    let a=PI*i*.51+j*.35
    line([[.105*sin(a),1.962,-.064+.11*cos(a)],[.116*sin(a),2.056,-.055+.126*cos(a)],[.111*sin(a),2.129,-.04+.126*cos(a)]],.0027,steel,4)
    oval(.123*sin(a),1.938,-.068+.139*cos(a),.006,.006,.006,amber)
  }
  panel(4)
  // The reference's short white wrist guards replace the armored sleeves.
  loft([[1.835,.072,.078,-.083],[1.856,.088,.089,-.081],
        [1.977,.093,.101,-.061],[1.99,.084,.092,-.061]],pearl,24)
  for(const h of [1.85,1.955]){
   const z=-.082+(h-1.85)*.18
   loft([[h,.094,.103,z],[h+.018,.095,.104,z]],nav,24)
   loft([[h+.017,.096,.105,z],[h+.024,.096,.105,z]],gold,24)
  }
  pin(0,1.923,-.178,.023,.033,gold,-1)
  panel(9)
  // Navy flight gloves fitted to the supplied hand mesh
  fittedBody(3,-i)
  loft([[1.796,.05,.058,-.087],[1.824,.073,.071,-.088],[1.883,.082,.091,-.082]],nav,18)
  for(let k=-1;k<2;k++)
    if(i<0)line([[i*.037,1.821,-.085+k*.017],[i*.045,1.784,-.087+k*.018],[i*.05,1.753,-.089+k*.019]],.0037,steel,4)
  for(let j=0;j<pos.length;j+=3){
   cloths[j]=T.MathUtils.smoothstep(2.4-pos[j+1],0,.21)
   cloths[j+1]=i;cloths[j+2]=j>=boardStart&&j<boardEnd?9:5
  }
  shapeBody(pos,'arm',false,i)
  commit(arm)
 }
 }

 // Local-space meshes reconstructed from the provided glTF, including separate
 // lash ribbons, brows, sclerae, mouth interior, irises and specular highlights.
 // Soft lobes bridge the fine original ear rim to the new jaw.
 for(let side of [-1,1]){
   oval(.14*side,3.049,-.034,.023,.034,.032,0xf8baa0,16,.264*side)
   oval(.147*side,3.037,-.035,.013,.016,.019,skin,12,.13*side)
 }
 commit(head,false)
 const updateFace=(()=>{
   const bin=require('./face10.bin')
   const faceMap=paintFaceMap(false)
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
       const morph=require('./rev15/kaiKeys.bin')
       const keys=new T.InterleavedBuffer(new Int16Array(morph.buffer,morph.byteOffset,nv*6),6)
       geom.setAttribute('cheek',new T.InterleavedBufferAttribute(keys,3,0,false))
       geom.setAttribute('smile',new T.InterleavedBufferAttribute(keys,3,3,false))
     }
     const tex=new T.TextureLoader().load(require('./kaiFace.webp'))
     tex.flipY=false;tex.anisotropy=4
     const m=new T.ShaderMaterial({side:T.DoubleSide,
      uniforms:{tex:{value:tex},look,faceMap,expression,gesture:uniforms.gesture},
      vertexShader:`
       
       ${sculpt(false)}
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
        float highPose=smoothstep(.10,.55,elevation);
        if(part==4.||part==12.||part==21.||part==22.||part==7.||part==11.){
          float nearWing=step(0.,position.x*faceDir.x)*smoothstep(.58,.97,facing);
          projected.x+=faceDir.x*.006*nearWing*highPose*(1.-look.z);
        }
        if(part==5. || part==6.){
          projected.y+=highPose*(.001+.14*(x-.087));
          projected.z-=highPose*.006;
        }
        if(part==13.||part==15.){
          float nearLid=step(0.,position.x*faceDir.x)*smoothstep(.72,.98,facing);
          projected.x+=faceDir.x*.0006*nearLid*highPose*(1.-look.z);
        }
        if(part==4.||part==12.){
          projected.y+=highPose*(1.-look.z)*(.001+.1*max(-.005,y-3.14)+.002*smoothstep(.118,.15,x));
        }
        if(part==22. || part==21.){
          projected.z-=highPose*(1.-look.z)*(part==22.?.004:.001);
          projected.y+=highPose*(1.-look.z)*(part==22.?.003+.48*max(-.004,y-3.149):.0006);
        }
        if(part==25.||part==26.){
          float wing=step(0.,position.x*faceDir.x)*smoothstep(.58,.97,facing);
          projected.x+=faceDir.x*.006*wing*highPose;
          projected.z-=.004*highPose;
          projected.y+=highPose*(part==25.?.003+.55*(y-3.149):.004-.06*(y-3.085));
        }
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
             ${paintPlanes(false)}
             base=mix(base,base*vec3(1.,.942,.963),.57*smoothstep(.1,.56,elevation));
             ${makeup(false)}
             c=mix(mix(warm,vec3(.91,.593,.528),.35),base,smoothstep(-.021,.052,-local.z));
           }else if(kind>=25.){
             float taper=smoothstep(.15,.51,elevation)*(1.-smoothstep(.05,.63,look.z));
             if(local.x*faceDir.x<0.)taper*=1.-smoothstep(.36,.60,facing);
             if(taper==0.)discard;
             c=mix(vec3(.96,.78,.74),kind==25.?vec3(.15,.038,.08):vec3(.36,.136,.164),taper);
           }else if(kind>=23.){
             c=mix(vec3(.996,.816,.789),vec3(1.,.88,.811),smoothstep(.046,.082,abs(local.x)));
           }else if(kind==21. || kind==22.){
             c=kind==21.?vec3(.484,.217,.222):vec3(.173,.055,.103);
           }else if(kind==13. || kind==15.){
             ${cornea(false)}
           }else if(kind==14.||kind==16.||kind==9.||kind==1.){
             c=vec3(.74,.308,.328);
           }else if(kind==4.||kind==12.||kind==7.||kind==11.){
             c=c*.21+vec3(.078,.024,.052);
             c+=vec3(.132,.035,.031)*smoothstep(.092,.158,abs(local.x));
           }
  
         if(kind==5.||kind==6.)c=mix(c,vec3(.28,.21,.33),.83*smoothstep(.1,.54,elevation));
         gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
         #include <colorspace_fragment>
       }`})
     head.add(new T.Mesh(geom,m),new T.Mesh(lashes(geom,true),m))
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
          ${sculpt(false)}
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
     expression.value=.28+.67*T.MathUtils.smoothstep(Math.cos(t*.57-.42),-.4,.78)
     const shut=at=>1-T.MathUtils.smoothstep(Math.abs(time-at),.012,time<at?.095:.139)
     look.value.set(x*.006+sin(t*1.8)*.00075,y*.0043,Math.max(shut(2.82),shut(6.27),shut(6.59),shut(10.04)))
   }
 })()

 // Crown, fringe and silver streamers. Coordinates are root-to-tip centre lines.
 {
  const moon=0xe4e5ff,snow=0xfffaff,lilac=0xc5c4e3,irisBlue=0xa6a1d6,lavender=0xc2bdec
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
        p+=strandNormal*.00055;
      #endif
      vec4 mv=modelViewMatrix*vec4(p,1.);
      tint=paint; thread=vec3(cloth.z,position.y,q);
      ns=normalize(normalMatrix*strandNormal);eye=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,fragmentShader:`
    varying vec3 tint,ns,eye,thread;
    void main(){
      #ifdef EDGE
      vec3 rgb=vec3(.391,.319,.53);
      #else
      vec3 n=normalize(ns);
      float facing=max(.0,dot(n,normalize(eye))),u=thread.x,y=thread.y,q=thread.z;
      float lit=dot(n,mat3(viewMatrix)*vec3(-.6,.68,-.27));
      float edge=1.-smoothstep(.04,.38,facing);
      float angle=lit+.16*sin(u*3.9+q);
      vec3 rgb=tint*mix(vec3(.69,.632,.76),vec3(.975,.957,.983),smoothstep(-.48,-.035,angle));
      rgb+=vec3(.128,.102,.082)*smoothstep(.28,.75,angle);
      rgb-=vec3(.06,.035,.018)*(1.-smoothstep(1.61,2.74,y));
      rgb*=mix(vec3(1.),vec3(.80,.735,.89),smoothstep(3.175,3.31,y));
      float wave=y+.019*cos(u*3.73+q*1.2)+.004*cos(14.*u-q)+.03*sin(q*1.6);
      float d=min(abs(wave-3.165),abs(wave-2.68)*.8);
      d=min(d,abs(wave-1.989)*.55);
      float highlight=(1.-smoothstep(.011,.02,d))+.74*(1.-smoothstep(.004,.008,abs(d-.034)));
      rgb=mix(rgb,vec3(1.,1.,1.),.84*highlight*smoothstep(.39,.79,facing)*smoothstep(-.34,.05,angle));
      float fine=u+.084*sin(y*5.2+q);
      // Soft vertical ribbons with finer streaks inside each lock, similar to painted hair cards.
      float part=sin(14.*fine+.42*cos(y*8.+q)+q*5.);
      float shortwave=sin(fine*34.+.35*sin(7.*y)+q*3.);
      float grad=exp(-pow(abs(y-2.57+.07*sin(4.*u+q))*3.45,2.));
      float filterWidth=1.-smoothstep(.03,.14,fwidth(fine));
      rgb+=vec3(1.,.855,.58)*(.055*grad+.036*part+.029*shortwave*filterWidth);
      rgb+=vec3(.14,.135,.11)*smoothstep(.86,1.,part)*grad;
      rgb*=1.-.102*pow(abs(u),4.);
      float tip=(1.-smoothstep(1.49,2.46,y));
      rgb=mix(rgb,rgb*vec3(.94,.903,1.01)+vec3(.007,.018,.043),tip*.87);
      float silk=pow(max(0.,cos(9.8*fine+q*.42+sin(y*4.7))),10.);
      float strand=pow(max(0.,cos(41.*fine+1.5*sin(y*3.9-q))),5.)*filterWidth;
      rgb+=vec3(1.,.94,.99)*(.087*silk+.033*strand)*smoothstep(.08,.79,facing);
      rgb-=vec3(.061,.055,.032)*pow(max(0.,cos(18.*fine+2.6*q+.4*sin(3.1*y))),13.)*filterWidth;
      float stroke=1.-smoothstep(.004,.023,abs(fine-.55));
      rgb-=vec3(.14,.12,.08)*stroke*smoothstep(.25,.71,facing);
      rgb+=vec3(.17,.15,.12)*(1.-smoothstep(.006,.035,abs(fine+.42)));
      rgb+=vec3(.35,.23,.13)*edge*smoothstep(-.21,.1,lit);
      rgb=mix(rgb,vec3(.287,.26,.48),.48*edge*(1.-smoothstep(-.8,-.11,lit)));
      // Preserve streaks on the sunlit side even when looking into the wake.
      float backlight=smoothstep(.48,.94,lit)*(1.-smoothstep(2.97,3.2,y));
      rgb-=backlight*(vec3(.094,.081,.043)+vec3(.036,.032,.015)*part);
      rgb=mix(rgb,vec3(1.,.98,.96),backlight*highlight*.47);
      // Lavender half-tones keep fine lit strands visible against one another.
      rgb=mix(rgb,vec3(.84,.759,.936),.18*smoothstep(2.84,3.15,y));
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
    if(path.length<40)path=path.map(([x,y,z,w,h],k)=>{
      const f=1-T.MathUtils.smoothstep(y,1.72,3.13),rear=T.MathUtils.smoothstep(z,.015,.31)
      const curl=.076*sin(7.8*y+ph)*f*rear
      return [x+.18*f*rear+curl,y-.158*f*rear,z-.106*f*rear,w,h]
    })
    if(path[0][2]<-.09)path=path.map(([x,y,z,...w])=>{
      const sweep=T.MathUtils.smoothstep(Math.abs(x),.105,.182)*(1-T.MathUtils.smoothstep(y,3.116,3.245))*T.MathUtils.smoothstep(y,2.833,2.974)
      return [x,y,z+.041*sweep,...w]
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
      let w=T.MathUtils.smoothstep(v,.43,1)*.95
      return rootColor.map((k,l)=>k*(1-w)+tipColor[l]*w)
    })
  }
  // Smooth shell under the segmented bangs. This ends below the cap band.
  loft([[3.067,.196,.151,.087],[3.168,.205,.187,.073],[3.243,.214,.227,.021],[3.33,.216,.217,.009],[3.41,.163,.166,.016],[3.456,.001,.001]],lilac,32)
  // Swept fringe, fine temple locks and the long wisps in front of the ears
  for(let side of [-1,1]){
    const bang=(path,ph,col=snow,tip=moon,wind=0)=>lock(path.map(([x,y,z,...p])=>{
      const sweep=T.MathUtils.smoothstep(x,.11,.212)*(1-T.MathUtils.smoothstep(y,3.13,3.318))
      const drift=1-T.MathUtils.smoothstep(y,2.793,2.988)
      return [x*side*(.936+drift*.064),y,z+sweep*(.075-.067*drift),...p]
    }),ph*side,col,tip,wind,.23,8)
    bang([[.109,3.287,-.213,.022],[.141,3.235,-.226,.028],[.175,3.18,-.207,.022],[.189,3.11,-.177,.01],[.178,3.064,-.145,.0007]],.35,snow,moon)
    bang([[.122,3.295,-.202,.015],[.145,3.243,-.244,.014],[.154,3.198,-.233,.007],[.138,3.166,-.219,.0007]],.51,moon,snow)
    // Fine silver wisps sweep toward the cheek under the longer sidelock.
    bang([[.142,3.272,-.158,.014],[.17,3.189,-.167,.019],[.183,3.086,-.175,.009],[.172,3.05,-.163,.005],[.152,3.036,-.145,.0003]],.41,snow,moon,.093)
    bang([[.168,3.239,-.171,.019],[.187,3.154,-.163,.016],[.179,3.096,-.169,.009],[.166,3.065,-.161,.004],[.147,3.054,-.146,.0003]],1.17,moon,snow,.08)
    // V17: turn behind the ear above the jaw, then fall behind the epaulette.
    // Plain lock coordinates avoid the collar's forward drift in bang().
    const sweepBack=(path,phase,color,wind)=>lock(path.map(([x,...rest])=>[side*x,...rest]),side*phase,color,lilac,wind,.31,12)
    sweepBack([[.16,3.29,-.158,.034],[.193,3.19,-.122,.034],[.208,3.111,-.086,.025],[.22,3.058,-.045,.017],[.24,3.023,.038,.013],[.248,2.961,.129,.011],[.225,2.874,.219,.014],[.253,2.749,.263,.01],[.28,2.62,.32,.0006]],.51,moon,.11)
    sweepBack([[.17,3.29,-.164,.01],[.2,3.165,-.123,.01],[.214,3.072,-.117,.006],[.208,3.023,-.104,.004],[.209,2.974,-.066,.003],[.228,2.91,.072,.0004]],2.19,snow,.075)
    bang([[.073,3.358,-.152,.069],[.104,3.284,-.209,.082],[.131,3.242,-.213,.048],[.16,3.209,-.187,.031],[.187,3.165,-.177,.001]],2,moon)
    bang([[.148,3.34,-.145,.055],[.187,3.222,-.15,.051],[.197,3.127,-.131,.031],[.184,3.052,-.126,.017],[.171,3.004,-.106,.001]],1.64)
    bang([[.187,3.346,-.115,.052],[.208,3.218,-.128,.041],[.223,3.099,-.135,.024],[.232,3.045,-.097,.012],[.26,3.008,-.024,.0005]],3.05,moon,moon,.063)
    bang([[.17,3.323,-.14,.039],[.221,3.176,-.129,.036],[.23,3.089,-.115,.022],[.255,3.027,-.072,.016],[.295,2.985,.013,.008],[.357,2.956,.146,.0005]],2.32,snow,moon,.16)
    bang([[.126,3.305,-.219,.027],[.174,3.227,-.195,.014],[.223,3.179,-.147,.008],[.243,3.113,-.122,.002]],2.46)
    bang([[.16,3.325,-.149,.022],[.199,3.244,-.147,.023],[.219,3.197,-.137,.013],[.25,3.161,-.119,.007],[.286,3.133,-.06,.005],[.335,3.121,.001,.0007]],1.13)
    bang([[.187,3.317,-.13,.021],[.197,3.252,-.18,.016],[.191,3.174,-.18,.012],[.194,3.082,-.177,.006],[.185,3.035,-.175,.003],[.18,2.996,-.143,.0004]],.08,snow,moon,.061)
    bang([[.183,3.321,-.159,.014],[.207,3.266,-.157,.009],[.249,3.199,-.106,.007],[.298,3.16,-.022,.003],[.323,3.122,.097,.001]],.83)
  }
  // Overlapping curved ribbons from the crown to a fine asymmetric part.
  lock([[-.031,3.335,-.206,.066],[-.028,3.282,-.24,.065],[-.013,3.229,-.252,.047],[.007,3.181,-.26,.025],[.021,3.149,-.254,.012],[.046,3.128,-.243,.0004]],.7,snow,moon,0,.36,14)
  lock([[-.043,3.312,-.231,.026],[-.032,3.266,-.253,.027],[-.019,3.216,-.257,.019],[.003,3.154,-.258,.009],[.016,3.13,-.25,.005],[.043,3.116,-.235,.0004]],1.92,moon,lilac,0,.23,12)
  lock([[-.012,3.312,-.251,.014],[-.004,3.248,-.282,.019],[.014,3.198,-.281,.012],[.031,3.158,-.271,.004],[.046,3.126,-.249,.00025]],1.3,snow,moon,0)
  lock([[-.033,3.352,-.208,.045],[-.071,3.286,-.229,.053],[-.091,3.24,-.238,.041],[-.114,3.221,-.222,.02],[-.161,3.205,-.196,.0009]],-1.9,snow,moon,0)
  lock([[.051,3.366,-.222,.05],[.075,3.272,-.231,.045],[.076,3.235,-.236,.022],[.054,3.195,-.259,.009],[.019,3.176,-.268,.0009]],1.9,snow,moon,0)
  lock([[.007,3.309,-.245,.011],[.029,3.25,-.277,.016],[.032,3.193,-.271,.009],[.035,3.164,-.268,.003],[.04,3.128,-.254,.0003]],.61,moon,snow,0)
  lock([[-.013,3.302,-.25,.01],[-.011,3.224,-.277,.008],[-.026,3.175,-.259,.004],[-.057,3.15,-.223,.0004]],1.93,snow,moon,0)
  lock([[-.043,3.311,-.224,.031],[-.066,3.265,-.25,.024],[-.074,3.221,-.242,.013],[-.097,3.185,-.226,.0009]],2.52,moon,moon,0)
  lock([[.008,3.315,-.252,.009],[.014,3.267,-.276,.013],[.029,3.23,-.283,.005],[.015,3.182,-.275,.001]],-2.13,snow,snow,0)
  lock([[-.068,3.288,-.225,.01],[-.074,3.242,-.248,.009],[-.031,3.183,-.257,.004],[-.024,3.137,-.252,.003],[.012,3.114,-.239,.0003]],1.05,moon,snow,.06)
  // Short feathered locks fold across the brow below the cap.
  lock([[.087,3.324,-.188,.04],[.056,3.276,-.246,.041],[.001,3.234,-.262,.026],[-.041,3.19,-.252,.012],[-.083,3.163,-.224,.0005]],.46,moon,lilac,0,.29,12)
  lock([[.107,3.314,-.179,.017],[.064,3.247,-.254,.024],[.048,3.222,-.273,.015],[.021,3.185,-.26,.0003]],1.53,snow,moon,0)
  lock([[-.083,3.325,-.187,.037],[-.091,3.26,-.235,.042],[-.124,3.216,-.218,.031],[-.174,3.17,-.172,.022],[-.191,3.114,-.134,.0006]],1.72,moon,snow,0)
  for(let i of [-1,1]){
    lock([[.178*i,3.22,-.126,.012],[.191*i,3.116,-.158,.015],[.179*i,3.068,-.139,.006],[.172*i,3.04,-.121,.003],[.177*i,3.018,-.097,.0004]],i*.37,snow,moon,.09)
  }
  // Fine curved layers across the temple. Keep the long ends aft of the jaw.
  for(const side of [-1,1]){
    const feather=(points,phase,base=snow)=>lock(points.map(([x,...rest])=>[side*x,...rest]),phase*side,base,moon,.085,.32,12)
    feather([[.077,3.319,-.216,.043],[.118,3.255,-.235,.037],[.153,3.204,-.226,.025],[.194,3.187,-.183,.014],[.245,3.183,-.119,.0004]],1.54)
    feather([[.093,3.295,-.222,.023],[.124,3.223,-.236,.016],[.148,3.179,-.219,.008],[.176,3.157,-.195,.004],[.209,3.151,-.151,.0004]],2.4,moon)
    feather([[.133,3.318,-.166,.044],[.171,3.23,-.202,.035],[.195,3.184,-.174,.024],[.225,3.15,-.115,.014],[.278,3.151,-.034,.0004]],1.13)
    feather([[.156,3.255,-.173,.016],[.189,3.156,-.184,.018],[.175,3.104,-.18,.006],[.15,3.076,-.18,.002],[.117,3.068,-.171,.00025]],.68)
    feather([[.166,3.25,-.163,.009],[.191,3.153,-.171,.008],[.175,3.091,-.175,.004],[.153,3.049,-.175,.0018],[.128,3.038,-.159,.00025]],1.68)
    feather([[.178,3.236,-.154,.012],[.205,3.121,-.135,.013],[.201,3.023,-.113,.009],[.205,2.941,-.102,.006],[.251,2.854,-.017,.004],[.343,2.808,.104,.0003]],2.78,moon)
  }
  // Interleaved locks. Broad underlayers carry the volume and shadow.
  for(let side of [-1,1]){
    const wave=(path,ph,col=snow,tip=lavender,wind=1,twist=.38,n=9)=>lock(path.map(([x,y,z,w,h],k)=>[side*x,y-(side===1?.103:0)*k/(path.length-1),z,w,h]),ph*side,col,tip,wind,twist,n)
    wave([[.113,3.361,.091,.089,.093],[.131,3.14,.143,.109,.104],[.121,2.912,.206,.147,.089],[.126,2.72,.27,.17,.106],[.152,2.38,.387,.19,.106],[.215,2.13,.478,.141],[.19,1.864,.602,.097],[.081,1.64,.727,.057],[.15,1.473,.765,.0008]],.5,lilac,0x9a96cb,.93)
    wave([[.178,3.335,.041,.046],[.195,3.153,.069,.063,.045],[.199,2.982,.086,.071],[.28,2.837,.146,.076],[.478,2.725,.189,.074],[.539,2.57,.259,.046],[.505,2.383,.343,.041],[.549,2.237,.44,.019],[.658,2.175,.459,.001]],1.2,moon,irisBlue,.88)
    wave([[.119,3.298,.14,.078],[.183,3.06,.165,.09,.08],[.203,2.911,.227,.106,.084],[.285,2.702,.282,.14,.087],[.335,2.441,.432,.104],[.315,2.176,.523,.117],[.426,1.893,.676,.077],[.51,1.715,.753,.024],[.491,1.602,.807,.001]],2.45,moon,irisBlue,.92)
    wave([[.123,3.327,.155,.058],[.173,3.123,.203,.081],[.192,2.938,.253,.068],[.23,2.781,.352,.094],[.31,2.596,.489,.101],[.443,2.528,.57,.066],[.516,2.395,.618,.043],[.483,2.228,.682,.016],[.419,2.22,.728,.001]],3.65,snow,lavender,.8,.65)
    wave([[.034,3.333,.203,.088],[.079,3.119,.261,.123,.083],[.093,2.912,.306,.14,.081],[.092,2.706,.389,.147,.082],[.134,2.453,.535,.138],[.212,2.239,.633,.117],[.259,2.014,.748,.097],[.225,1.785,.869,.084],[.149,1.59,.925,.04],[.201,1.43,.967,.001]],.38,snow,lavender,1,.46,10)
    wave([[.125,3.227,.22,.057],[.178,3.113,.231,.081],[.201,2.973,.27,.062],[.201,2.827,.35,.077],[.173,2.655,.461,.069],[.157,2.417,.582,.083],[.138,2.183,.713,.067],[.23,1.998,.821,.05],[.365,1.916,.935,.034],[.409,1.784,1.026,.001]],2.88,moon,lavender,1,.69)
    wave([[.2,3.261,.08,.019],[.244,3.097,.087,.028],[.262,2.985,.164,.034],[.334,2.817,.244,.044],[.497,2.73,.319,.029],[.661,2.74,.381,.011],[.758,2.821,.401,.001]],3.2,snow,snow,.75)
    wave([[.193,3.098,.17,.014],[.246,2.926,.212,.023],[.292,2.666,.317,.026],[.411,2.582,.535,.023],[.628,2.541,.584,.018],[.748,2.417,.655,.01],[.729,2.265,.732,.001]],1.93,snow,moon,.93,.78,7)
    wave([[.086,3.205,.262,.016],[.088,2.963,.36,.02],[.087,2.8,.433,.026],[.139,2.6,.53,.021],[.264,2.488,.59,.013],[.361,2.351,.631,.001]],1.87,snow,snow,.85,.2,6)
    // Swept hook ends, silver arcs and wind-carried flyaways.
    wave([[.063,3.134,.241,.043],[.092,2.963,.288,.068],[.154,2.743,.366,.082],[.285,2.547,.492,.073],[.374,2.383,.606,.096],[.362,2.221,.719,.086],[.429,2.067,.816,.073],[.556,2.019,.943,.059],[.64,2.072,1.029,.034],[.663,2.15,1.067,.017],[.625,2.198,1.109,.001]],1.24,snow,lavender,.9,.35,9)
    wave([[.122,3.154,.181,.023],[.161,2.96,.213,.031],[.213,2.765,.304,.047],[.346,2.701,.493,.034],[.454,2.745,.595,.022],[.563,2.85,.674,.01],[.711,2.891,.701,.001]],2.19,snow,snow,.75,.93,7)
    wave([[.131,3.142,.235,.017],[.158,2.97,.277,.027],[.228,2.829,.346,.026],[.432,2.688,.418,.009],[.625,2.697,.484,.003],[.719,2.73,.535,.001]],.82,snow,moon,.64,.38,6)
    // Swept silver loops with icier undersides around the main flowing mass.
    wave([[.144,3.226,.105,.043],[.201,3.02,.177,.053],[.267,2.822,.303,.055],[.293,2.605,.414,.044],[.466,2.373,.506,.063],[.622,2.218,.674,.054],[.693,2.035,.877,.042],[.625,1.942,.991,.03],[.527,1.925,1.05,.01],[.484,1.969,1.08,.0004]],2.83,moon,irisBlue,.97,.74)
    wave([[.137,3.21,.136,.03],[.197,3.042,.188,.035],[.242,2.866,.285,.042],[.417,2.689,.386,.033],[.594,2.601,.499,.036],[.745,2.48,.629,.031],[.773,2.382,.69,.015],[.73,2.285,.772,.006],[.663,2.257,.83,.0003]],.76,snow,lavender,.87,.74)
    wave([[.14,3.176,.134,.025],[.192,2.822,.298,.031],[.205,2.495,.435,.037],[.328,2.251,.58,.039],[.416,2.028,.731,.035],[.456,1.746,.864,.029],[.4,1.554,.956,.016],[.24,1.433,1.06,.0005]],2.04,snow,irisBlue,1,.6)
    for(let j=0;j<3;j++){
      wave([[.166,3.181,.17,.004],[.203,2.928,.23,.007],[.237+j*.041,2.693,.309,.008],[.45+j*.071,2.484,.467,.009],[.556+j*.072,2.369,.622,.007],[.72+j*.053,2.413+j*.059,.795,.004],[.775+j*.045,2.506+j*.078,.878,.0004]],2.14+j*.37,snow,moon,.82,.61,5)
      wave([[.069,3.185,.231,.004],[.166,2.833,.366,.011],[.219,2.488,.498,.012],[.287+j*.063,2.245,.651,.01],[.323+j*.082,1.812,.785,.011],[.292+j*.05,1.594,.892,.006],[.205+j*.044,1.503+j*.04,1.102,.0004]],1.26+j*.35,snow,lilac,.96,.33,5)
    }
    // Narrow escaping filaments around the main silhouette.
    for(let j=0;j<3;j++)wave([[.131,3.125,.241,.004],[.227,2.812,.296,.006],[.337,2.585,.448,.008],[.446+j*.092,2.374+j*.055,.537,.012],[.58+j*.085,2.19+j*.051,.645,.007],[.59+j*.063,2.013+j*.064,.776,.005],[.49+j*.1,1.896+j*.108,.812,.001]],1.47+j*.71,snow,moon,.9,.44,5)
    wave([[.117,3.01,.299,.008],[.177,2.72,.413,.011],[.128,2.52,.585,.012],[.19,2.25,.782,.016],[.332,2.08,.872,.012],[.454,1.91,.962,.009],[.426,1.714,1.114,.004],[.307,1.669,1.166,.0007]],.74,snow,lavender,1,.33,6)
   }
   lock([[0,3.345,.226,.075],[.011,3.17,.276,.084],[-.032,3.021,.319,.097],[-.026,2.846,.376,.09],[.04,2.614,.492,.099],[.061,2.401,.624,.118],[-.026,2.19,.793,.088],[-.083,1.932,.852,.066],[-.038,1.704,.963,.041],[.08,1.622,1.083,.001]],.12,snow,0xadc1ff,1,.7)
   lock([[-.056,3.284,.257,.017],[-.032,3.092,.331,.046],[.002,2.981,.354,.039],[.017,2.82,.427,.059],[-.042,2.627,.546,.047],[-.119,2.509,.643,.034],[-.171,2.36,.687,.032],[-.13,2.191,.811,.019],[-.022,2.128,.954,.001]],1.32,snow,moon,.98,.51)
   lock([[.033,3.27,.229,.021],[.034,3.059,.328,.028],[.049,2.795,.439,.032],[.086,2.611,.516,.046],[.112,2.373,.676,.058],[.169,2.134,.775,.032],[.164,1.882,.92,.023],[.075,1.815,1.025,.001]],3.28,snow,lavender,.91,.74)
   lock([[-.093,3.272,.242,.011],[-.06,3.063,.335,.016],[.014,2.81,.464,.013],[.128,2.6,.573,.011],[.094,2.437,.69,.006],[-.086,2.239,.748,.001]],.2,snow,snow,.96,.6,6)
   lock([[.086,3.269,.249,.027],[.067,3.099,.322,.051],[.093,2.883,.377,.054],[.129,2.7,.486,.062],[.109,2.435,.622,.062],[.04,2.17,.809,.071],[.094,1.915,.944,.063],[.211,1.786,1.008,.057],[.328,1.813,1.082,.033],[.352,1.899,1.127,.013],[.308,1.967,1.173,.0007]],.76,snow,lavender,.95,.56)
   // True three-strand braid, flattened figure-eight cross section.
   for(let side of [-1,1]){
     for(let j=0;j<3;j++){
       let knots=[]
       for(let i=0;i<=96;i++){
         let w=i/96,a=2.248*(1-w),b=w*PI*7.2+j*2*PI/3
         let r=.019*sin(2*b),x=side*(.248+.018*sin(PI*w)+r)*sin(a),z=(.278+r)*cos(a)+.002+.092*w+.018*sin(w*PI)
         const root=1-T.MathUtils.smoothstep(w,0,.15)
         knots.push([x*(1-.26*root),3.256-.214*w-.016*sin(PI*w)+.028*sin(b)+.069*root,z+.016*root])
       }
       lock(knots.map((p,k)=>{const r=.023*T.MathUtils.smoothstep(k,-1,10);return [...p,r,r]}),j,[0xf4eeff,0xc8c6ed,0xfffaff][j],moon,0,0,12,1)
     }
   }
   // Wispy cheek curls and long, loose outer strands in silver and periwinkle.
   for(let i of [-1,1]){
    lock([[i*.148,3.26,-.156,.009],[i*.182,3.183,-.167,.011],[i*.161,3.106,-.166,.005],[i*.14,3.064,-.17,.002],[i*.107,3.049,-.158,.00025]],1.77*i,moon,snow,.117)
    lock([[i*.179,3.273,-.148,.007],[i*.197,3.219,-.146,.008],[i*.22,3.155,-.133,.007],[i*.229,3.119,-.12,.004],[i*.211,3.063,-.112,.00035]],1.95*i,snow,lavender,.085)
    lock([[.142*i,3.207,-.177,.006],[.176*i,3.137,-.168,.008],[.184*i,3.02,-.167,.004],[.179*i,2.968,-.136,.003],[.21*i,2.939,-.131,.0004]],i*.28,snow,moon,.152)
    for(let j=0;j<4;j++){
      const f=j*.25
      lock([[i*.19,3.156,.106,.012],[i*(.244+.024*f),2.992,.216,.016],[i*(.327+.06*f),2.763,.294,.025],[i*(.481+.116*f),2.544,.366+.241*f,.02],[i*(.509+.18*f),2.317,.471+.231*f,.017],[i*(.436+.248*f),2.12+.128*f,.672+.25*f,.011],[i*(.327+.25*f),2.031+.092*f,.769+.217*f,.006],[i*(.268+.184*f),2.04+.09*f,.837+.171*f,.0005]],j*1.54*i,snow,lavender,.84+.106*f,.83,7,4)
    }
   }
   strands()
   star(0,3.04,.386,.058,.078,gold)
   star(0,3.04,.404,.034,.053,nav)
   oval(0,3.04,.42,.014,.022,.009,red)
   commit(head)
   // Gold drop earrings and central ruby at the braid clasp
   for(let sign of [-1,1]){
     let x=sign*.194
     oval(x,3.06,-.018,.014,.014,.015,gold,9)
     oval(x,3.062,-.026,.009,.008,.009,0xfff3cc,7)
     line([[x,3.05,-.02],[x+sign*.003,3.028,-.012],[x+sign*.002,3.01,-.003]],.0027,gold,4)
     loft([[2.966,.0001,.0001,-.005,x],[2.996,.012,.012,-.005,x],[3.015,.002,.002,-.005,x]],gold,6)
     oval(x,2.996,-.012,.005,.011,.006,white,6)
   }
   commit(head,false)
   // Naval officer's cap, curved peak and gilt braid.
   const hat=group(head,0,3.359,0)
   const braid=0xf4bd6b,trim=0xffdf96,coffee=0x863e16,steelblue=0x202947
   hat.rotation.z=.021;hat.scale.set(.91,.965,.954)
   hat.rotation.x=-.027
   const sculpt=([x,y,z])=>[x,y-.141*z-.036*Math.abs(x),z]
   loft([[-.07,.252,.281],[-.058,.273,.302],[-.048,.273,.308],[.051,.282,.315],[.057,.254,.291],[.069,.001,.001]],blk,42)
   loft([[-.049,.275,.309],[.038,.282,.318]],0x151d3b,42)
   loft([[.023,.281,.319],[.071,.32,.342],[.116,.356,.365],[.15,.35,.359],[.162,.308,.318],[.173,.2,.207],[.179,.001,.001]],nav,44,sculpt)
   loft([[.144,.352,.36],[.161,.316,.327],[.176,.211,.223],[.186,.001,.001]],steelblue,40,sculpt)
   // Bill is a curved shell spanning the front of the hat.
   function visor(a,r,h=0){
     return [(.268+.03*r)*sin(a),-.022-.055*r-.036*sin(a)**2+h,-(.301+.123*r)*cos(a)]
   }
   surface(38,4,(u,v,i,j)=>{
     let a=(u-.5)*2.26,dy=[-.002,0,-.004,-.022,-.024][j],l=[0,.93,1,.985,0][j]
     return visor(a,l,dy)
   },(u,v,i,j)=>[slate,blk,blk,nav,blk][j])
   commit(hat)
   loft([[-.044,.278,.315],[-.037,.279,.317]],braid,44)
   loft([[.032,.284,.319],[.037,.284,.32]],braid,44)
   loft([[.115,.357,.367],[.123,.358,.368]],red,44,sculpt)
   // Welt along the crown and a pair of cap seams.
   loft([[.124,.358,.368],[.131,.358,.369]],0xe0a356,44,sculpt)
   for(let i of [-1,1]){
     line([[.144*i,.028,.273],[.169*i,.059,.304],[.184*i,.084,.316]],.0017,slate,4)
   }
   // Gold cord across the band with alternating twisted highlights.
   for(let direction of [-1,1]){
     let cord=[]
     for(let i=0;i<=108;i++){
       let a=(i/108-.5)*2.53,u=a*33,r=.008*direction*cos(u)
       cord.push([(.281+r)*sin(a),-.004+.02*a*a+direction*.008*sin(u),-(.323+r)*cos(a)])
     }
     line(cord,.0081,(u,v,k,j)=>[0x996020,0xf2b761,0xffdf97,0xffeaad,0xd19044,0x945219][k%6],7)
   }
   for(let side of [-1,1]){
     surface(1,1,(u,v)=>visor(1.13*side,u,-.002-v*.021),blk,side>0)
   }
   let seam=[]
   for(let a=-1.12;a<=1.13;a+=.07)seam.push(visor(a,.98,-.006))
   line(seam,.0029,trim,4)
   // Edge stitching and piping follow the peak, including the underside.
   line(Array.from({length:46},(_,j)=>visor((j/45-.5)*2.25,.997,-.017)),.0019,0xf4b448,6)
   line(Array.from({length:46},(_,j)=>visor((j/45-.5)*2.25,.854,.0004)),.00113,0x69607c,5)
   for(let i of [-1,1]){
      let u=i*.272
      oval(u,.002,-.094,.019,.036,.036,coffee,12)
      oval(u+i*.004,.002,-.096,.02,.031,.031,trim,12)
      oval(u+i*.014,.002,-.097,.011,.024,.025,braid,9)
      oval(u+i*.02,.009,-.108,.009,.006,.008,0xfff3c7)
      oval(i*.141,0,-.283,.015,.025,.016,braid)
      // Gilt laurel sprigs follow the curved peak.
      let twig=[]
      for(let k=0;k<10;k++)twig.push(visor(i*(.19+k*.086),.478,.004))
      line(twig,.003,braid,4)
      for(let j=0;j<6;j++)for(let dir of [-1,1]){
        let a=.193+j*.119,r=.48
        let tip=[visor(i*a,r,.004),visor(i*(a+.076),r+dir*.116,.008),visor(i*(a+.146),r+dir*.185,.005)]
        line(tip,k=>.0006+.006*sin(k*PI),dir>0?trim:braid,4)
      }
      // Enamel rivet and embossed star on each cap button.
      oval(u+i*.025,.004,-.105,.004,.011,.012,amber,10)
      oval(u+i*.027,.004,-.106,.004,.007,.008,trim,8)
      // Paired, stepped feathers and star insignia
      for(let j=0;j<3;j++){
        let y=.122-j*.017,w=.143-j*.017
        let a=[i*.026,y,-.365],b=[i*w,y+.067-j*.012,-.341],c=[i*(w-.018),y+.036-j*.012,-.344],d=[i*.016,y-.014,-.364]
        let e=[i*.089,y+.013,-.371]
        let t=(a,b,c,col)=>i<0?triCap(a,b,c,col):triCap(c,b,a,col)
        t(a,e,b,trim);t(e,c,b,braid);t(c,e,d,0xc58140);t(d,e,a,braid)
      }
   }
   function triCap(a,b,c,col){
     let k=pos.length/3
     for(let p of [a,b,c]){pos.push(...p);colors.push(...paint(col));cloths.push(0,0,0)}
     indices.push(k,k+1,k+2)
   }
   // Cast enamel medallion seats the wing emblem into the crown.
   oval(0,.117,-.35,.062,.065,.03,coffee,24)
   oval(0,.117,-.368,.051,.055,.019,braid,24)
   oval(0,.117,-.378,.043,.046,.015,0x822135,24)
   star(0,.116,-.39,.067,.079,trim,-1)
   star(0,.116,-.399,.037,.064,nav,-1)
   oval(0,.117,-.415,.014,.022,.013,0x2a9ecb,14)
   oval(.003,.124,-.426,.004,.008,.003,white,12)
   // Back patch and ribbon tabs
   for(let i of [-1,1]){
      line([[.034*i,.056,.357],[.071*i,.068,.353],[.094*i,.081,.348]],k=>.008*(1-k)+.0002,trim,4)
   }
   star(0,.046,.362,.044,.056,braid)
   star(0,.046,.376,.023,.032,nav)
   for(let i of [-1,1]){
     line([[i*.032,.041,.36],[i*.078,.042,.35],[i*.126,.055,.34]],k=>.008*(1-k)+.0002,braid,4)
     line([[i*.029,.03,.355],[i*.061,.03,.348],[i*.1,.037,.34]],k=>.006*(1-k)+.0002,trim,4)
   }
   commit(hat,false)
   fitHeadgear(hat,'cap')
   fitHeadgear(head,'kai')
 }

 // Scarf split ends. Parametric cut, contrasting piping, staggered waves.
 oval(-.208,2.844,.14,.114,.099,.117,red)
 function ribbon(phase,len,width){
   const n=60
   const spine=f=>vec(-.154-(.33+.17*phase)*f+.066*sin(7*f+phase)-.104*sin(PI*f),2.85-f*len+.053*sin(7*f+phase)*f,.178+.262*sin(PI*f*.8)+.34*f+.09*f*sin(8*f+phase))
   const start=clothMotion.chain(Array.from({length:n+1},(_,j)=>spine(j/n)),phase,1.23,false)
   surface(18,n,(u,v,i,j)=>{
     const a=u*2*PI,b=cos(a),q=sin(a),f=v-.033*(1-Math.abs(b))*v**14
     const p=spine(f),w=(.61+.45*sin(2.66*f))*width,t=.54*sin(6.8*f+phase)
     return [p.x+w*b*cos(t),p.y-.016*b,p.z+w*b*sin(t)+w*q*.09,start+j,phase,2]
   },(u,v,i,j)=>j===56||j===53?gold:paint(0xdd1239).map((k,l)=>k*(.872+.21*sin(v*11.+phase)+.096*sin(u*18.85+v*5))+(l===0?.063:.019)+.094*Math.pow(Math.abs(sin(PI*2*u)),6)))
 }
 ribbon(0,1.655,.127)
 ribbon(-1.345,1.27,.101)
 const pennant=group(upper,0,0,0)
 commit(pennant)
 const fitNeck=neckBinding(neck,uniforms)
 const fitShoulders=shoulderBinding(arms,uniforms)
 const fitHips=pelvisBinding(body,boots,uniforms,2.058)
 return function(t=0,speed=0,strafe=0,lift=0,dash=0,lookX=0,lookY=0,motion={}){
  const {spin=0,roll=false,crouch=0,bank=0,glide:spread=0,dive=0,breath=0,down=0,shoot=0,wind=strafe,flow=speed,brake=0,yawRate=0,present=0}=motion
  uniforms.wear.value=motion.wear||0
 clothMotion.step(t,flow,wind,dash,lift,yawRate,brake,present)
  if(typeof updateFace!=="undefined")updateFace(t,lookX,lookY)
  uniforms.motion.value.set(t,flow,wind,lift)
  uniforms.dash.value=dash;uniforms.gesture.value.set(shoot,down,present)
  pennant.rotation.y=-.48*speed-.24*dash-.08*present
  pennant.position.z=present*.038
  const push=dash*(.83+.17*speed),glide=.65*speed+.35*dash
  const settle=present*(.88+.12*sin(t*1.4))
  body.rotation.x=-.014-.237*speed-.244*push+.013*breath-.065*down-.19*crouch+.045*brake+.021*shoot
  body.position.y=2.058+breath*.012-.047*down-.12*crouch
  body.scale.y=1+breath*.004
  body.position.x=.024*settle
  body.scale.x=1-.01*breath
  body.rotation.z=-.037-.039*present-.158*strafe+.021*cos(t*1.52)
  body.rotation.y=.093+.105*push+.108*strafe+.023*sin(1.7*t)-lookX*.235-yawRate*.10-present*.39
  neck.rotation.y=-.102*push+.038*sin(t*1.53)-.141-.215*strafe-lookX*.35+present*.365
  neck.rotation.x=.026+.192*speed+.189*push+.013*cos(2.82*t)+lookY*.277+.035*dash-.017*shoot
  neck.rotation.z=.025+.077*present+.017*sin(2.14*t)+.065*strafe+.018*lookX
  const cut=motion.cut
  if(cut){
   body.rotation.y-=cut.weight*(cut.index===2?cut.turn:.36*cut.turn)
   body.rotation.z+=cut.weight*.13*Math.sin(cut.turn)
   neck.rotation.y+=cut.weight*.19*cut.turn
  }
  for(let k=0;k<2;k++){
    let i=k*2-1
    let arm=arms[k],leg=boots[k]
    arm.rotation.z=i*(.326+.29*lift+.12*speed+.029*sin(2.9*t+k))-.11*strafe+i*(shoot*.059+.094*dash+.041*brake)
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
    
    leg.rotation.z=(-.004+.05*speed+.023*lift)*i+.116*strafe-.047*settle
    leg.rotation.x=.012+.066*i+speed*(.055+i*.152)+lift*(.066+i*.034)+push*(.251*i-.167)+.072*i*settle-.086*down+.037*sin(1.64*t+i)+.07*brake
    leg.rotation.x+=.19*i*crouch+.09*i*Math.abs(bank)
    // Kai extends the leading arm and scissors her legs.
    arm.rotation.z+=spin*i*(roll?.64:.25)
    arm.rotation.x+=spin*(i*.61-.25)
    leg.rotation.x+=spin*(.34*i+.18)
    leg.rotation.z+=spin*.12*i
    leg.rotation.y=i*(-.094-.061*settle)+.12*strafe+.076*lookX
  }
  fitNeck()
  fitShoulders()
  fitHips()
 }
}
