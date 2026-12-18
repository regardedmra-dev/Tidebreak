import * as T from 'three'

const plum=0x332450, shell=0x24203e, edge=0xbdb5ef, ivory=0xfff8e3, rose=0xff2964, gold=0xffc050
const jewel=new T.OctahedronGeometry(1), materials=new Map()
function mesh(parent,geo,color){
 if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}))
 const o=new T.Mesh(geo,materials.get(color))
 parent.add(o)
 return o
}
function shard(g,color,x,y,z,a,b,c,angle=0){
 const o=mesh(g,jewel,color)
 o.scale.set(a,b,c);o.position.set(x,y,z);o.rotation.z=angle
 return o
}
function fin(g,xy,z,col){
 const shape=new T.Shape(xy.map(([a,b])=>new T.Vector2(a,b)))
 const o=mesh(g,new T.ShapeGeometry(shape),col)
 o.position.z=z
 return o
}
function arc(g,r,w,c,z,a=0,b=2*Math.PI){
 const o=mesh(g,new T.RingGeometry(r-w,r,48,1,a,b),c)
 o.position.z=z;return o
}
export function creature(kind){
 const boss=kind==='Vesper',bell=kind==='Bellwraith'
 const o=new T.Group(),frame=new T.Group(),halo=new T.Group()
 o.add(frame,halo)
 const accent=boss?gold:bell?0xc576ff:0xff683e
 const parts=[]
 if(bell){
  const cap=mesh(frame,new T.SphereGeometry(2.8,12,6,0,Math.PI*2,0,Math.PI/2),plum)
  cap.scale.y=.82
  for(let j=0;j<9;j++){
   const a=j*Math.PI*2/9,x=Math.cos(a),z=Math.sin(a)
   shard(frame,0xb66aff,x*2.32,.8,z*2.32,.28,1.17,.27,x*.58)
   const tentacle=new T.Group()
   tentacle.position.set(x*2,0,z*2);frame.add(tentacle)
   shard(tentacle,shell,0,-1.4,0,.22,1.74,.22)
   shard(tentacle,accent,0,-3.15,0,.1,1.26,.11)
   parts.push(tentacle)
  }
  arc(frame,3.03,.23,accent,0).rotation.x=Math.PI*.5
  arc(halo,3.35,.08,0xe8bbff,-.6,0,4.4)
 }else{
  for(const sign of [-1,1]){
   const wing=new T.Group()
   wing.scale.x=sign;frame.add(wing);parts.push(wing)
   fin(wing,[[.3,.68],[1.9,.92],[4.25,2],[3.66,.38],[1.58,-.81],[.7,-.49]],.05,shell)
   fin(wing,[[1,.31],[2.61,.91],[4.07,1.84],[3.38,.65],[2,.13]],.09,edge)
   fin(wing,[[.66,.47],[2.22,.61],[3.55,1.28],[2.13,.16],[1.04,-.43]],.12,plum)
   fin(wing,[[1,.15],[3.52,.95],[2.61,.31],[.95,-.23]],.18,accent)
   fin(wing,[[.68,-.27],[2.88,-.15],[1.22,-1.23]],-.1,plum)
   shard(wing,accent,1.54,-.67,0,.09,.84,.19,-.61)
   if(boss){
    for(let j=0;j<4;j++){
     const x=1.6+j*.68,y=.84+.36*j
     shard(wing,plum,x,y,-.4,.48,1.51,.37,-.55)
     shard(wing,gold,x+.21,y+.45,-.02,.11,1.08,.21,-.55)
     shard(wing,rose,x,-.55+.35*j,-.3,.15,.91,.15,.34)
    }
    fin(wing,[[1.1,.05],[3.31,.5],[5.7,2.7],[4.43,.42],[1.42,-.55]],-.52,edge)
    shard(wing,gold,.57,1.25,.46,.14,1.4,.22,-.33)
   }
  }
  if(boss){
   arc(halo,3.44,.12,gold,-1)
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    arc(halo,3.78,.05,ivory,-1,a,.36)
    shard(halo,gold,Math.sin(a)*3.45,Math.cos(a)*3.45,-1,.14,j%3?.41:.84,.1,-a)
   }
   o.scale.setScalar(3.3)
  }else o.scale.setScalar(1.1)
 }
 shard(frame,shell,0,0,.56,1.55,bell?1.2:1.92,1.44)
 shard(frame,edge,0,.86,1.09,.62,1.12,.66)
 shard(frame,plum,0,-.23,1.18,.74,1.49,.72)
 const z=bell?2.84:2.05
 arc(frame,1,.19,shell,z-.05)
 arc(frame,.83,.09,accent,z)
 const eye=shard(frame,rose,0,0,z,.64,.85,.32)
 shard(frame,ivory,0,0,z+.3,.16,.53,.18)
 let shield
 if(boss){
  shield=new T.Group();o.add(shield)
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   arc(shield,2.61,.15,0x66f8ff,2.49,a,.86)
   arc(shield,2.82,.04,ivory,2.5,a,.98)
   shard(shield,0x76f5ff,Math.sin(a)*2.7,Math.cos(a)*2.7,2.51,.11,.41,.17,-a)
  }
  const lens=new T.Mesh(new T.CircleGeometry(2.53,40),new T.MeshBasicMaterial({color:0x209fff,opacity:.36,transparent:true,depthWrite:false,side:T.DoubleSide}))
  lens.position.z=2.46;shield.add(lens)
 }
 const animate=(t,stun,shielded=false)=>{
  if(shield){shield.visible=shielded;shield.rotation.z=-t*1.24}
  halo.rotation.z=t*(boss?.54:1.45)
  eye.scale.y=stun>0?.17:.82+.13*Math.sin(5*t)
  parts.forEach((wing,i)=>{
   wing.rotation.z=bell?.27*Math.sin(3*t+i):(.15*Math.sin((boss?2:5)*t)+.05)*(i?1:-1)
  })
  frame.rotation.x=stun>0?.32:.04*Math.sin(2*t)
 }
 return {o,animate,boss}
}
