import * as T from 'three'
import {routes,sites,offset,radius,top} from './currents.mjs'
export function makeCurrents(scene){
 const cloud=new T.Group();scene.add(cloud)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#ffffffbc');g.addColorStop(1,'#ffffff00')
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 const mat=new T.PointsMaterial({map:new T.CanvasTexture(canvas),size:3.4,color:0xe3faff,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending})
 const markers=[...sites.map(([x,z])=>({x,y:0,z,b:x,h:top,c:z,r:radius})),...routes]
 const n=180,a=new T.BufferAttribute(new Float32Array(n*markers.length*3),3)
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',a)
 const mist=new T.Points(geometry,mat);mist.frustumCulled=false;cloud.add(mist)
 return (t,p)=>{
  cloud.visible=!!p
  if(!p)return
  let j=0
  for(const {x,y,z,b,h,c,r} of markers){
   const u=offset((x+b)/2-p.x),v=offset((z+c)/2-p.z)
   if(u*u+v*v>260**2)continue
   for(let i=0;i<n;i++){
    const f=(i*.618034+t*(.17+.055*Math.sin(i*123)))%1
    const d=(r||14)*(.52+.42*Math.sin(77*i+t*.39))
    const angle=i*7.53+t*.63
    a.setXYZ(j++,p.x+u+(b-x)*(f-.5)+d*Math.cos(angle),y+(h-y)*f+Math.sin(i*11+t)*3,p.z+v+(c-z)*(f-.5)+d*Math.sin(angle))
   }
  }
  geometry.setDrawRange(0,j);a.needsUpdate=true
 }
}
