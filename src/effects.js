import {sea} from './surf.mjs'
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),rnd=Math.random
function sprite(flare){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const g=canvas.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64)
 for(let [x,v] of [[0,1],[.1,.77],[.22,.36],[.4,.13],[1,0]])r.addColorStop(x,'rgba(255,255,255,'+v+')')
 g.fillStyle=r;g.fillRect(0,0,128,128)
 if(flare){
  g.fillStyle='#fff'
  g.beginPath();g.moveTo(64,0);g.lineTo(68,60);g.lineTo(128,64);g.lineTo(68,68);g.lineTo(64,128);g.lineTo(60,68);g.lineTo(0,64);g.lineTo(60,60);g.fill()
 }
 return new T.CanvasTexture(canvas)
}
export function effects(s){
 let particles=[],glow=sprite(false),star=sprite(true),mats={},water=[]
 const geo=new T.OctahedronGeometry(.5),ring=new T.RingGeometry(.96,1,80).rotateX(-Math.PI/2)
 const white=0xffffff,cyan=0x36ffff,gold=0xffc043,red=0xff1f53
 const pool=[],sprites=[],records=[],bolts=[]
 let limit=420
 function budget(fps,quality){
   const max=[230,420,650][quality]
   limit=Math.min(max,Math.max(100,limit+(fps<39?-85:fps>54?42:0)))
 }
 function release(o){
   o.removeFromParent()
   const list=o.isSprite?sprites:pool
   if(list.length<650)list.push(o)
 }
 function recycleBolt(o){
   if(!o.userData?.bolt){s.remove(o);return}
   for(let i=o.children.length-1;i>=0;i--)release(o.children[i])
   o.removeFromParent()
   if(bolts.length<96)bolts.push(o)
 }
 function mesh(parent,g,col){
   const material=mats[col]??=new T.MeshBasicMaterial({color:col,side:T.DoubleSide})
   let o=pool.pop()||new T.Mesh(g,material)
   o.geometry=g;o.material=material;o.quaternion.identity();o.position.set(0,0,0);o.scale.setScalar(1)
   parent.add(o);return o
 }
 function shine(parent,col,sz,fl=false){
   let id=col+'-'+fl
   let o=sprites.pop()||new T.Sprite()
   o.material=mats[id]??=new T.SpriteMaterial({map:fl?star:glow,color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
   o.position.setScalar(0);o.scale.setScalar(sz);parent.add(o);return o
 }
 function spawn(o,pos,v,life,gravity=0,style=0){
   o.position.copy(pos)
   if(particles.length>=limit&&style===0){release(o);return}
   const item=records.pop()||{start:V()}
   item.start.copy(o.scale)
   item.o=o;item.v=v;item.life=item.duration=life;item.gravity=gravity;item.style=style
   particles.push(item)
 }
 function pulse(pos,size,color,life=.5){
   let o=mesh(s,ring,color);o.scale.setScalar(size)
   spawn(o,pos,V(),life,0,1)
 }
 function streak(pos,col,v,len,width,life,gravity){
   if(particles.length>=limit)return
   const o=mesh(s,geo,col);o.scale.set(width,width,len)
   spawn(o,pos,v,life,gravity)
   o.lookAt(pos.clone().add(v))
 }
 function flash(pos,size,col,life=.24){
   let o=shine(s,col,size,true);o.scale.y*=.72
   spawn(o,pos,V(),life)
 }
 function boom(pos,size=1){
   flash(pos,24*size,gold,.66);flash(pos,15*size,white,.4)
   pulse(pos,12*size,0xffdb84)
   pulse(pos.clone().setY(.23),10*size,white,.68)
   const sparks=Math.min(50,Math.floor((limit-particles.length)*.55))
   for(let i=0;i<sparks;i++){
    let v=V(rnd()-.5,rnd()-.32,rnd()-.5).normalize().multiplyScalar(size*(7+rnd()*21))
    streak(pos,[red,white,gold,gold][i%4],v,(1+rnd()*4)*size,.29*size,.32+rnd()*.65,19)
    if(i%4===0)spawn(shine(s,red,size*(4+rnd()*5)),pos,v.clone().multiplyScalar(.43),.65)
   }
 }
 function impact(pos,sz=1){
   flash(pos,5*sz,0xffd699)
   for(let j=0;j<6;j++)streak(pos,j%2?white:gold,V(rnd()-.5,rnd()-.4,rnd()-.5).multiplyScalar(26),1.3*sz,.115*sz,.27,12)
 }
 function link(a,b,col){
   const o=mesh(s,geo,col)
   o.scale.set(.145,.145,a.distanceTo(b))
   const center=a.clone().lerp(b,.5)
   o.position.copy(center);o.lookAt(b)
   spawn(o,center,V(),.14)
 }
 function bolt(pos,enemy,missile,tint){
   let o=bolts.pop()||new T.Group();o.userData.bolt=true;o.scale.setScalar(1);o.quaternion.identity();s.add(o);o.position.copy(pos)
   let col=enemy?red:missile?gold:tint||cyan,w=enemy?.47:missile?.43:.34,len=missile?2.2:enemy?2.3:5.4
   let core=mesh(o,geo,col);core.scale.set(w,w,len)
   let tr=mesh(o,geo,white);tr.scale.set(w*.48,w*.48,len*1.5);tr.position.z=-len*.47
   shine(o,col,enemy?4.4:3.7)
   return o
 }
 // Wake, motes and sea glints
 let motes=[]
 for(let i=0;i<86;i++){
  let o=shine(s,0xdaffff,1,true)
  motes.push({o,x:rnd()*80,z:rnd()*80,f:rnd()*6,i})
 }
 let timer=0
 function update(dt,t,p,vel,dash,clearance=0,landing=0,seaTime=null){
   for(let m of motes){
    let x=((m.x-p.x)%80+80)%80-40, z=((m.z-p.z)%80+80)%80-40
    m.o.position.set(p.x+x,.17+(seaTime===null?0:sea(p.x+x,p.z+z,seaTime).h),p.z+z)
    m.o.scale.setScalar((m.i%3===0?.84:.46)*Math.pow(Math.max(0,Math.cos(m.f+t*(1.3+m.f*.27))),7))
   }
   let speed=Math.min(1.24,vel.length()/33)
   if(clearance<.62&&(timer-=dt)<=0&&dt>0){
    timer=.023
    for(let k=0;k<(landing>.5?15:dash?12:speed>.15?7:2);k++){
     let a=rnd()*6.28
     let v=V(Math.cos(a),0,Math.sin(a)).multiplyScalar(2+speed*3)
     let o=mesh(s,geo,rnd()>.3?white:0x94ffff)
     let start=p.clone().addScaledVector(v,.16);start.y=p.y+.16
     v.y=1+rnd()*(2+speed*4+landing*6+(dash?4:0))
     if(k<2&&speed>.24){
      const right=vel.clone().normalize().cross(V(0,1,0)).multiplyScalar(k?1:-1)
      const wake=p.clone().addScaledVector(right,.44)
      wake.y=p.y+.15+rnd()*.18
      const spray=right.multiplyScalar(4+2*rnd()).addScaledVector(vel,-.19)
      spray.y=1+3*rnd()
      streak(wake,0xddffff,spray,.75+rnd()*.8,.12,.43,15)
      spawn(shine(s,0x84eaff,1.22),wake,spray.clone(),.34,10)
     }
     o.scale.set(.025+speed*.065,.04+rnd()*.12,.047+speed*.045)
     spawn(o,start,v,.28+speed*.25,19)
    }
    if(speed>.3||dash){
      let start=p.clone().setY(p.y+.11)
      for(let i of [-1,1]){
       let v=vel.clone().normalize(),out=V(-v.z*i,0,v.x*i)
       streak(start.clone().addScaledVector(out,.41),white,out.multiplyScalar(5).addScaledVector(v,-6),1.1+rnd()*.96,.09+rnd()*.16,.46,0)
      }
    }
   }
   particles=particles.filter(a=>{
    if((a.life-=dt)<=0){release(a.o);a.o=a.v=null;if(records.length<650)records.push(a);return false}
    a.v.y-=dt*a.gravity;a.o.position.addScaledVector(a.v,dt)
    let f=a.life/a.duration
    a.o.scale.copy(a.start).multiplyScalar(a.style===1?1-f*f:f)
    if(a.style===1)a.o.position.y+=dt*.68
    return true
   })
 }
 return {count:()=>particles.length,budget,recycleBolt,link,boom,flash,pulse,impact,bolt,streak,update}
}
