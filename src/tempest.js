import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const reefs=[[-67,-48,32],[76,-76,43],[-105,23,35],[51,90,33],[-44,212,49],[-101,-212,63],[161,-143,39],[-243,-39,46],[253,18,47]]
// Bake the rock islands and beacon towers into one static colored mesh.
export function makeTempest(scene,weatherOnly=false){
 const blocks=[]
 let seed=103
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function stone(x,y,z,a,b,h,color,lean=0,n=7){
  const g=new T.CylinderGeometry(a,b,h,n).toNonIndexed()
  g.rotateY(x).rotateZ(lean).translate(x,y,z)
  const colors=[],tint=new T.Color(color),normal=g.attributes.normal
  for(let i=0;i<normal.count;i++){
   const l=.54+.33*normal.getY(i)+.19*normal.getZ(i)-.18*normal.getX(i)
   colors.push(tint.r*l,tint.g*l,tint.b*l)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  blocks.push(g)
 }
 if(!weatherOnly)for(const [x,z,h] of reefs){
  stone(x,-2,z,17,26,17,0x384e6e)
  for(let j=0;j<36;j++){
   const angle=2.4*j,r=3+random()*17,y=(h*.92)*(1-r/24)*(.4+random()*.75)
   stone(x+Math.sin(angle)*r,y/2-4,z+Math.cos(angle)*r,1+random()*3,4+random()*3,y+11,[0x314664,0x415678,0x223959,0x51678a][j%4],.12+random()*.23,5)
  }
  // Stacked storm beacons and amber signal slits.
  stone(x,h/2,z,3.3,6,h,0x233252)
  for(const k of [-7,-3,0,6]){
   stone(x,h+k,z,4.9,4.6,1.6,0x182440)
   stone(x,h+k+.88,z,4.6,4.6,.22,0x99efff)
  }
  stone(x,h+3,z,3.7,3.7,5,0xffb951)
  stone(x,h+9,z,.15,5.25,4.8,0x333d63)
  stone(x,h+13,z,.04,.42,9,0x88a1cd)
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4
   stone(x+3.8*Math.cos(a),h+3,z+3.8*Math.sin(a),.41,.41,6,0x172237)
  }
 }
 if(!weatherOnly)scene.add(new T.Mesh(mergeGeometries(blocks),sceneryMaterial()))
 // A camera-centered volume of rain. The streaks remain in world space as the camera turns.
 const count=3800,coords=new Float32Array(count*6)
 for(let j=0;j<count;j++){
  const x=random()*68,y=random()*47,z=random()*68
  coords.set([x,y,z,x,y,z],j*6)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(coords,3))
 const ends=new Float32Array(count*2)
 for(let j=1;j<ends.length;j+=2)ends[j]=1
 geo.setAttribute('endPoint',new T.BufferAttribute(ends,1))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0},wet:{value:1}},
 vertexShader:`
 attribute float endPoint;
 varying float opacity;
 uniform float clock,wet;
 void main(){
  vec3 box=vec3(68.,47.,68.);
  vec3 d=mod(position+vec3(8.,-35.,3.)*clock-cameraPosition+.5*box,box)-.5*box;
  d+=endPoint*vec3(.24,-1.05,.09);
  opacity=wet*(.1+.35*endPoint)*smoothstep(2.,8.,length(d))*(1.-smoothstep(18.,32.,length(d)));
  gl_Position=projectionMatrix*viewMatrix*vec4(d+cameraPosition,1.);
 }`,fragmentShader:`varying float opacity; void main(){gl_FragColor=vec4(.72,.88,1.,opacity);}`})
 const rain=new T.LineSegments(geo,mat)
 rain.frustumCulled=false;rain.renderOrder=6;scene.add(rain)
 if(!weatherOnly)scene.fog=new T.Fog(0x7384a9,1230,2480)
 return (t,wet=1)=>{mat.uniforms.clock.value=t;mat.uniforms.wet.value=wet;rain.visible=wet>.01}
}

// Fade only the portion of a reef or ship that crosses the camera-to-lock
// segment. Screen-door coverage keeps the rest of the opaque depth pass intact.
const sightline=new T.Vector4(0,0,0,0)
export function setSightline(target){
 if(!target||target.h<=0){sightline.w=0;return}
 const q=target.o.position
 sightline.set(q.x,q.y,q.z,target.boss?15:target.large?9:5)
}
export function sceneryMaterial(){
 const material=new T.MeshBasicMaterial({vertexColors:true})
 material.onBeforeCompile=shader=>{
  shader.uniforms.sightline={value:sightline}
  shader.vertexShader='varying vec3 terrainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n terrainPoint=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 terrainPoint;uniform vec4 sightline;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   if(sightline.w>0.){
    vec3 axis=sightline.xyz-cameraPosition,rel=terrainPoint-cameraPosition;
    float u=dot(rel,axis)/max(1.,dot(axis,axis));
    if(u>0. && u<1.){
     float distanceToLine=length(rel-axis*u);
     float width=2.5+sightline.w*u;
     float coverage=smoothstep(width*.72,width*1.37,distanceToLine);
     float pattern=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*3.,11.);
     if(pattern>=1.+10.*coverage)discard;
    }
   }`)
 }
 return material
}
