import {heading,direction,local} from './bearing.mjs'
const pi=Math.PI,tau=pi*2
export function makeRadar(){
 const g=document.getElementById('map').getContext('2d')
 const courseColor='#ffda65',aqua='#6dfff1',navy='#041630'
 function circle(x,y,r,color,stroke=0){
  g.beginPath();g.arc(x,y,r,0,tau)
  if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.stroke()}
  else{g.fillStyle=color;g.fill()}
 }
 function line(x,y,u,v,color,w=2){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=w;g.stroke()
 }
 function text(s,x,y,size,color){
  g.font='bold '+size+'px Arial';g.fillStyle=color;g.fillText(s,x,y)
 }
 function diamond(x,y,r,color){
  g.save();g.translate(x,y);g.rotate(pi/4)
  g.fillStyle=color;g.fillRect(-r,-r,r*2,r*2)
  g.lineWidth=2;g.strokeStyle=navy;g.strokeRect(-r,-r,r*2,r*2);g.restore()
 }
 return (foes,p,yaw,nav,travel,islands,target)=>{
  g.setTransform(2,0,0,2,190,178);g.clearRect(-95,-89,190,206)
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  circle(0,0,81,navy+'ef');circle(0,0,80,'#a3d7ef',1.1)
  circle(0,0,65,'#5a849d',.8);circle(0,0,33,'#44637b',.7)
  line(-65,0,65,0,'#557490',.65);line(0,-65,0,65,'#557490',.65)
  g.beginPath();g.moveTo(0,0);g.arc(0,0,65,-2.26,-.88);g.fillStyle='#52deed39';g.fill()
  for(let i=0;i<48;i++){
   const a=i*pi/24+yaw,x=Math.sin(a),y=-Math.cos(a)
   if(i%12===0)text('NESW'[i/12],x*72,y*72,10,i?'#d7ecff':aqua)
   else line(x*76,y*76,x*(i%3?78:80),y*(i%3?78:80), '#7da9be',1)
  }
  // All world contacts use the same frame as steering and the course indicator.
  const point=(v,offset=0)=>local((v.x+offset-p.x)*.31,(v.z-p.z)*.31,yaw)
  for(const [x,z] of islands){
   const q=point({x,z})
   if(Math.hypot(q.x,q.y)<59)circle(q.x,q.y,6,'#668b90')
  }
  if(nav){
   function mark(v,color,r,offset){
    const {x,y}=point(v,offset)
    if(Math.hypot(x,y)<60)diamond(x,y,r,color)
   }
   for(const v of nav.command||[])mark(v,v.tint,4)
   for(const v of nav.places)mark(v,'#edfaff',3)
   if(nav.tender)mark(nav.tender,'#65ffbc',4)
   for(const a of nav.slicks)if(!a.locked)mark(a,'#ff80ab',2)
   for(const a of nav.planes)mark(a,'#65ffbd',4)
   for(const f of nav.raids)if(f.active)mark(f,'#ff506d',5)
   for(const a of nav.shards)mark(a,'#ffd684',2,39)
  }
  const cells=new Set()
  for(const e of foes){
   if(e.cloaked||e.h<=0||e===target)continue
   let {x,y}=point(e.o.position)
   const d=Math.hypot(x,y),major=e.boss||e.command||e.titan
   if(d>62){if(!major)continue;x*=61/d;y*=61/d}
   if(e.angry===false){circle(x,y,1.3,'#7590aa88');continue}
   const key=Math.round(x/5)*32+Math.round(y/5)
   if(!major&&cells.has(key))continue
   cells.add(key)
   if(major)diamond(x,y,4,'#ff8952')
   else circle(x,y,e.large?3.2:2,e.fly?'#ff98d9':'#ff5268')
  }
  if(target?.h>0){
   const q=point(target.o.position),k=Math.min(1,61/Math.hypot(q.x,q.y))
   circle(q.x*k,q.y*k,5,'white',1.5);circle(q.x*k,q.y*k,2.8,'#ff5268')
  }
  if(nav?.point&&!document.getElementById('course').hidden){
   const q=point(nav.point),d=Math.hypot(q.x,q.y),k=55/Math.max(.001,d)
   const x=q.x*k,y=q.y*k
   line(0,0,x,y,navy,4);g.setLineDash([4,3]);line(0,0,x,y,courseColor,2);g.setLineDash([])
   diamond(x,y,5,courseColor);circle(x,y,9,courseColor,1.4)
  }
  const speed=Math.hypot(travel.x,travel.z),moving=speed>1
  const dir=direction(travel.x,travel.z,yaw)
  if(moving){
   g.save();g.rotate(dir.angle)
   line(0,-7,0,-28,navy,5);line(0,-7,0,-28,aqua,2.6)
   for(const sign of [-1,1])line(0,-30,sign*5,-24,aqua,2.8)
   g.restore()
  }
  circle(0,0,10,navy)
  g.beginPath();g.moveTo(0,-9);g.lineTo(-6,6);g.lineTo(0,3);g.lineTo(6,6);g.closePath();g.fillStyle='white';g.fill()
  for(const sign of [-1,1]){
   const x=sign*86,active=moving&&sign*Math.sin(dir.angle)>.38
   circle(x,0,8,active?aqua:navy)
   text(sign<0?'A':'D',x,0,12,active?navy:'white')
  }
  g.fillStyle=navy+'f0';g.fillRect(-82,85,164,23)
  text(heading(yaw),-52,97,11,'#fff')
  line(-19,89,-19,104,'#587189',1)
  text(moving?dir.motion:'STOPPED',31,97,11,aqua)
 }
}
