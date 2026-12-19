import * as T from 'three'
import {sculpture} from './fleet'
import {weapons65} from './arsenal.mjs'

const geometry=new Map()
function moduleShape(i,rescue){
 const key=i+10*Number(rescue)
 if(geometry.has(key))return geometry.get(key)
 const shape=sculpture((box,gem,tower)=>{
  const navy=0x122140,white=0xe8f4ff,paint=rescue?0xf56028:0xbb2249,light=weapons65[i][2]
  box(navy,0,0,0,.72,.34,1.52)
  for(const k of [-1,1]){
   box(white,k*.36,.06,.06,.09,.42,1.37)
   box(paint,k*.36,.14,.22,.12,.36,.24)
   box(light,k*.24,.09,.78,.09,.09,.04)
  }
  if(i===0||i===7){
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const x=.217*a,z=.412*b
    tower(navy,x,.2,z,.11,.14,.11)
    gem(i===0?light:white,x,.32,z,.096,.2,.096)
   }
  }else if(i===1||i===6||i===8){
   const n=i===1?4:i===6?6:3
   for(let j=0;j<n;j++){
    const z=.53-j*.32
    tower(white,0,.32,z,.335,.15,.335,0,Math.PI/2)
    tower(light,0,.32,z-.1,.292,.12,.292,0,Math.PI/2)
   }
   if(i===6)for(let k of [-1,1])gem(light,k*.29,.42,-1,.075,.08,.95)
   if(i===8)gem(light,0,.83,-.29,.28,.6,.28)
  }else if(i===5){
   gem(light,0,.47,-.41,.43,.43,.71)
   for(const k of [-1,1])gem(white,k*.36,.39,-.1,.137,.32,.94)
  }else if(i===9){
   for(let j=0;j<3;j++){
    gem(white,0,.24+j*.135,0,.66,.076,.46)
    box(light,0,.23+j*.135,.21,.38,.05,.31)
   }
  }else{
   for(const k of [-1,1]){
    const r=i===3?.19:.137
    if(i===2){
     box(white,k*.22,.31,-.72,.12,.28,2.56)
     box(light,k*.125,.31,-.72,.055,.15,2.6)
    }else{
     tower(navy,k*.19,.31,-.5,r,2.02,r,0,Math.PI/2)
     tower(white,k*.19,.31,-1.31,r+.03,.34,r+.03,0,Math.PI/2)
     tower(light,k*.19,.31,-1.51,r,.07,r,0,Math.PI/2)
    }
   }
  }
 })
 geometry.set(key,shape)
 return shape
}
const cover=new T.BoxGeometry(.36,.08,1.43)
export function payload(rig,rescue){
 const mat=new T.MeshBasicMaterial({vertexColors:true}),shell=new T.MeshBasicMaterial({color:rescue?0x1f5078:0x243052})
 const pair=[-1,1].map(sign=>{
  const rail=new T.Group()
  rail.position.set(.64,.68,-.42);rig.mount(sign).add(rail)
  const main=new T.Mesh(moduleShape(0,rescue),mat)
  rail.add(main)
  const doors=[-1,1].map(side=>{
   const o=new T.Mesh(cover,shell);rail.add(o)
   return {o,side}
  })
  const port=new T.Object3D();main.add(port)
  return {rail,main,doors,port}
 })
 let open=0,until=-1,last=-1
 function update(id,t,dt,charging,fold,drive){
  open=T.MathUtils.damp(open,charging||drive||t<until?1:0,14,dt)
  for(const {rail,main,doors,port} of pair){
   rail.scale.setScalar(fold?.36:1)
   rail.position.z=fold?.62:-.42
   main.geometry=moduleShape(id,rescue)
   main.position.z=Math.max(0,1-(t-last)/.32)*.29
   main.rotation.x=(id===0||id===7||id===9)?.31*open:0
   port.position.set(0,.38,[2,4,6].includes(id)?-1.99:-.94)
   for(const {o,side} of doors){
    o.visible=id===0||id===7||id===9
    o.position.set(side*(.18+open*.27),.57-open*.15,0)
    o.rotation.z=-side*open*1.52
   }
  }
 }
 return {update,fire(t){last=t;until=t+.65},muzzle:side=>pair[side>0?1:0].port.getWorldPosition(new T.Vector3())}
}
