import * as T from 'three'
import {bearing,reach,titles} from './combo.mjs'

// A hand socket driven by the character pose anchors the bright edge.
// Sample the same angular sweep as the hit test for the trailing ribbon.
export function makeEdge(scene){
 const root=new T.Group()
 scene.add(root);root.visible=false
 const sword=new T.Group()
 root.add(sword)
 const tip=new T.Vector3(),wrist=new T.Vector3()
 const color=new T.Color()
 const material=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide})
 const shell=material(0x79ffff)
 const core=new T.Mesh(new T.OctahedronGeometry(1),material(0xffffff))
 const edge=new T.Mesh(core.geometry,shell)
 sword.add(core,edge)
 const guard=new T.Mesh(new T.TorusGeometry(.31,.066,6,18),material(0xffdb70))
 guard.position.z=.6;sword.add(guard)
 const hilt=new T.Mesh(new T.BoxGeometry(.14,.14,1.18),material(0x203655))
 hilt.position.z=.16;sword.add(hilt)
 const strips=[]
 for(const [start,end,opacity] of [[.23,.985,.83],[.94,1,1],[.69,.714,.95],[1.03,1.065,.97]]){
  const geo=new T.PlaneGeometry(1,1,40,1)
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
   uniforms:{tint:{value:color},weight:{value:1},power:{value:opacity}},
   vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 st; uniform vec3 tint; uniform float weight,power; void main(){float k=pow(1.-st.x,.79);gl_FragColor=vec4(mix(tint,vec3(1.),st.y*.45),power*weight*k*(1.-.64*st.y));}'})
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false;mesh.renderOrder=5;root.add(mesh)
  strips.push({mesh,start,end})
 }
 const shield=new T.Group()
 root.add(shield);shield.position.set(0,0,-2.9)
 for(const [r,width] of [[2.65,.07],[2.35,.045],[1.32,.055]]){
  const ring=new T.Mesh(new T.RingGeometry(r-width,r,12),material(0x78ffff))
  shield.add(ring)
 }
 const panel=new T.Mesh(new T.CircleGeometry(2.65,12),new T.MeshBasicMaterial({color:0x47dfff,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}))
 shield.add(panel)
 const cross=new T.Group()
 root.add(cross)
 for(const sign of [-1,1]){
  const ray=new T.Mesh(core.geometry,material(sign>0?0xffd65c:0x8bffff))
  ray.rotation.z=sign*.58;cross.add(ray)
 }
 let slope=0
 const hud=document.getElementById('melee')
 const angle=(a,r,i)=>tip.set(Math.sin(a)*r,
   (i===2?.1:.09+Math.sin(a)*slope)*r,-Math.cos(a)*r)
 return (pose,model,p,rin,combo,golden)=>{
  root.visible=!!pose
  hud.classList.toggle('swinging',!!pose)
  hud.querySelector('span').textContent=pose?pose.title||pose.move?.[1]||titles[pose.index]:'MELEE'
  hud.querySelector('i').style.width=(pose?pose.f:1)*100+'%'
  const line=hud.querySelector('b')
  line.hidden=!pose||!!pose.title||!combo.total
  if(!line.hidden)line.textContent=combo.total+(combo.total===1?' HIT':' HITS')
  if(!pose)return
  const {index:i,weight,turn,f,yaw}=pose
  slope=pose.move?.[5]??0
  const max=pose.title==="DASH"?8:pose.move?.[4]??reach[i]
  shield.visible=pose.title==='GUARD'
  cross.visible=pose.move?.[1]==='CROSS'
  if(cross.visible){
   cross.position.z=-max*Math.min(1,f*1.65)
   for(const ray of cross.children)ray.scale.set(14*weight,.32*weight,.2)
  }
  root.position.copy(p);root.position.y+=2
  root.rotation.y=yaw
  model.userData.grip.getWorldPosition(wrist)
  sword.position.copy(root.worldToLocal(wrist))
  const vec=angle(turn,max,pose.flat?2:i).sub(sword.position)
  const length=vec.length()*weight
  sword.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),vec.normalize())
  const hex=golden||i===2||pose.title?0xffbd42:rin?0x2fffd9:0x4ed3ff
  color.setHex(hex).convertLinearToSRGB();shell.color.setHex(hex)
  core.scale.set(.19,.19,length*.51)
  edge.scale.set(.25,.15,length*.47)
  core.position.z=edge.position.z=length*.5
  for(const {mesh,start,end} of strips){
   const pos=mesh.geometry.attributes.position
   mesh.material.uniforms.weight.value=weight
   for(let j=0;j<=40;j++){
    const u=j/40,a=pose.move?.[1]==='RUSH'?0:pose.charging?turn-.08*u:pose.title==="DASH"?turn+.48*u:bearing(i,Math.max(.16,f-u*(i===2?.47:.4)))
    const r=max*(1-.4*u*u)*weight
    for(let k=0;k<2;k++){
     angle(a,r*(k?end:start),pose.flat?2:i)
     pos.setXYZ(j+k*41,tip.x,tip.y,tip.z)
    }
   }
   pos.needsUpdate=true
  }
 }
}
