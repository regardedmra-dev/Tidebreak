import * as T from 'three'
import {makePilot} from './pilot'
import {makeRin} from './rin'
const colors=[null,[1,.36,.28],[.25,.85,1],[.86,.39,1]]
const tones=[[.14,.94,.67],[1,.55,.13],[1,.22,.58]]
const ids=['mira','aya','sol']
export function dress(pilot,look){
 const seen=new Set()
 for(const [idx,root] of [pilot.model,pilot.gear].entries())root.traverse(m=>{
  const g=m.geometry,a=g?.attributes,col=a?.paint||a?.color||a?.lacquer
  if(!col||seen.has(g)||col.itemSize!==3)return
  seen.add(g)
  if(!g.userData.palette52){m.geometry=g.clone();m.geometry.userData.palette52=Array.from(col.array)}
  const geo=m.geometry,paint=geo.attributes.paint||geo.attributes.color||geo.attributes.lacquer
  const base=geo.userData.palette52
  for(let j=0;j<paint.count;j++){
   const hair=a.cloth?.getZ(j)===1,r=base[j*3],green=base[j*3+1],b=base[j*3+2]
   const rgb=colors[look[idx?2:hair?0:1]]
   if(!rgb||!idx&&!hair&&(r>green&&green>b||Math.max(r,green,b)<.19)){paint.setXYZ(j,r,green,b);continue}
   const v=Math.max(r,green,b)
   paint.setXYZ(j,v*rgb[0],v*rgb[1],v*rgb[2])
  }
  paint.needsUpdate=true
 })
}
export function officer(root,i){
 const animate=(i===1?makePilot:makeRin)(root)
 const seen=new Set(),tone=tones[i]
 root.traverse(m=>{
  const a=m.geometry?.attributes,col=a?.paint
  if(!col||!a.cloth||seen.has(col))return
  seen.add(col)
  for(let j=0;j<col.count;j++){
   const r=col.getX(j),g=col.getY(j),b=col.getZ(j)
   if(a.cloth.getZ(j)===1||b>r*1.6&&g>r*1.4){
    const v=Math.min(1,.16+Math.max(r,g,b)*1.15)
    col.setXYZ(j,v*tone[0],v*tone[1],v*tone[2])
   }
  }
 })
 const tint=[0x54ffba,0xffb137,0xff71c4][i]
 const kit=new T.Group();root.add(kit)
 const add=(g,x,y,z,c)=>{const o=new T.Mesh(g,new T.MeshBasicMaterial({color:c}));o.position.set(x,y,z);kit.add(o);return o}
 const fins=[]
 for(const k of [-1,1]){
  if(!i){
   add(new T.BoxGeometry(.34,.67,.27),.42*k,1.53,.17,0xffffff)
   add(new T.BoxGeometry(.24,.08,.03),.42*k,1.53,.32,tint)
   add(new T.BoxGeometry(.08,.24,.03),.42*k,1.53,.32,tint)
   fins.push(add(new T.OctahedronGeometry(1),.42*k,2.85,.18,tint));fins.at(-1).scale.set(.12,.38,.12)
  }else if(i===1){
   add(new T.CylinderGeometry(.075,.12,2,8),.5*k,2,.46,0x263450).rotation.z=-k*.27
   add(new T.BoxGeometry(.09,.85,.1),.35*k,2.6,.55,tint).rotation.z=-k*.27
   add(new T.BoxGeometry(.18,.58,.15),k*.31,3.24,.05,tint).rotation.z=-k*.45
  }else for(let j=0;j<4;j++){
   const feather=add(new T.OctahedronGeometry(),k*(.52+.12*j),2.5-.21*j,.46,j%2?tint:0xffdf88)
   feather.scale.set(.16,.63,.11);feather.rotation.z=-k*(.4+.19*j);fins.push(feather)
  }
 }
 const crown=add(new T.TorusGeometry(i===2?.51:.36,.025,5,30),0,3.5,0,tint);crown.rotation.x=1.4
 return (...args)=>{animate(...args);kit.position.y=.03*Math.sin(args[0]*2);crown.rotation.y=.16*Math.sin(args[0]*2);for(const f of fins)f.position.z=.4+.1*Math.cos(args[0]*3)}
}
export const recruits=Object.fromEntries(ids.map((id,i)=>[id,{name:id[0].toUpperCase()+id.slice(1),unit:['Field medicine','Gunnery','Solar guard'][i],number:'2'+(i+1),create:root=>officer(root,i)}]))

// Additional tied locks share the rider's root and trail behind her in motion.
export function coiffure(pilot,style,palette){
 if(!pilot.styles){
  pilot.styles=[null]
  for(let id=1;id<=3;id++){
   const hair=new T.Group();pilot.model.add(hair);pilot.styles.push(hair)
   for(const k of id===1?[0]:[-1,1]){
    const bun=new T.Mesh(new T.IcosahedronGeometry(.17,1),new T.MeshStandardMaterial())
    bun.position.set(k*.34,3.14,.21);hair.add(bun)
    const band=new T.Mesh(new T.TorusGeometry(.16,.023,5,20),new T.MeshBasicMaterial({color:0xffcf64}))
    band.position.copy(bun.position);band.position.z+=.06;band.userData.gold=true;hair.add(band)
    if(id===3)continue
    for(let j=-2;j<=2;j++){
     const curve=new T.CatmullRomCurve3([bun.position.clone(),new T.Vector3(k*.49+j*.05,2.97,.51),new T.Vector3(k*.56+j*.062,2.28,.59),new T.Vector3(k*.65+j*.057,1.68+Math.abs(j)*.14,.72)])
     const g=new T.TubeGeometry(curve,14,.061,5,false),a=g.attributes.position
     for(let n=0;n<a.count;n++){
      const u=Math.floor(n/6)/14,point=curve.getPointAt(u)
      const v=new T.Vector3().fromBufferAttribute(a,n).lerp(point,u**4)
      a.setXYZ(n,v.x,v.y,v.z)
     }
     hair.add(new T.Mesh(g,new T.MeshStandardMaterial()))
    }
   }
  }
 }
 pilot.styles.forEach((hair,i)=>{
  if(!hair)return
  hair.visible=style===i
  const tone=colors[palette]||({Kai:[.85,.88,1],Rin:[.08,.16,.29]}[pilot.name]||tones[ids.indexOf(pilot.name.toLowerCase())])
  for(const child of hair.children)if(!child.userData.gold)child.material.color.setRGB(...tone,T.SRGBColorSpace)
 })
}
