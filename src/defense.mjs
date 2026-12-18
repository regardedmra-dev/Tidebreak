// Give credit at the closest pass, never for a bullet still approaching.
export function graze(b,center){
 if(b.grazed||b.life<=0||!b.enemy)return false
 const q=b.o.position
 const x=q.x-center.x,y=q.y-center.y,z=q.z-center.z
 const d=x*x+y*y+z*z
 if(d>3.6**2||d<=(b.missile?1.7:b.batched?1.1:1.85)**2)return false
 if(x*b.v.x+y*b.v.y+z*b.v.z<=0)return false
 b.grazed=true
 return true
}
export function convert(shots,center,foes,first){
 const marks=foes.filter(e=>e.h>0&&!e.shielded&&e.o.position.distanceToSquared(center)<130**2).slice(0,8)
 let count=0
 function turn(b){
  if(!b.enemy||b.life<=0||b.track||b.o.position.distanceToSquared(center)>14**2)return
  const mark=marks[count%marks.length]
  b.enemy=false;b.m=false;b.missile=false;b.tint=0x78ffec;b.weapon=0;b.type='pulse'
  b.altitude=0;b.life=1.5;b.special=null;b.converted=true
  if(mark){
   b.v.copy(mark.o.position).sub(b.o.position).setLength(185)
   if(!mark.titan)mark.stun=Math.max(mark.stun,.85)
  }else b.v.multiplyScalar(-4)
  count++
 }
 if(first)turn(first)
 for(const b of shots){
  if(count>=16)break
  turn(b)
 }
 return count
}
