// Solve |target - muzzle + velocity*t| = projectileSpeed*t.
export function intercept(from,point,v,speed=225){
 const aim=point.clone()
 if(!v)return aim
 const r=point.clone().sub(from)
 const a=speed*speed-v.lengthSq(),b=r.dot(v),d=b*b+a*r.lengthSq()
 if(d<=0)return aim
 const denom=Math.sqrt(d)-b
 if(denom<=0)return aim
 const t=r.lengthSq()/denom
 return t<=3?aim.addScaledVector(v,t):aim
}
export class Gunnery{
 constructor(){this.reset()}
 reset(){
  this.cancel();this.ready={barrage:0,torpedo:0,pierce:0,cluster:0}
 }
 cancel(){
  this.chain='';this.last=-1;this.right=null;this.left=null;this.locks=[]
  this.pending=[];this.chord=false;this.next=0
 }
 tap(key,t){
  const seq=(t-this.last<.62?this.chain:'')+key
  this.chain=seq.slice(-3);this.last=t
  if(this.chain==='LLR'||this.chain==='RLR'){
   const attack=this.chain==='LLR'?'pierce':'cluster'
   this.chain=''
   return attack
  }
  return key==='R'?'salvo':null
 }
 press(key,t){
  if(this.chord)return
  if(key==='L')this.left=t
  else{this.right=t;this.next=t+.23;this.locks=[]}
  if(this.left!==null&&this.right!==null&&Math.abs(this.left-this.right)<=.15&&t>=this.ready.barrage){
   this.chord=true;this.chain='';this.pending.push({type:'barrage'});this.locks=[]
  }else if(key==='L')this.tap('L',t)
 }
 release(key,t){
  if(key==='R'&&this.right!==null&&!this.chord){
   const held=t-this.right>=.23
   const type=held?'multi':this.tap('R',t)
   if(held)this.chain=''
   this.pending.push({type,targets:this.locks,held:t-this.right})
  }
  if(key==='R'){this.right=null;this.locks=[]}else this.left=null
  if(this.left===null&&this.right===null)this.chord=false
 }
 scan(t,foes,p,c,mark){
  if(this.right===null||this.chord||t<this.next)return
  this.next=t+.13
  this.locks=this.locks.filter(e=>e.h>0&&e.o.position.distanceToSquared(p)<220**2)
  if(this.locks.length>=6)return
  let next,score=Infinity
  for(const e of foes){
   if(e.h<=0||this.locks.includes(e)||e.o.position.distanceToSquared(p)>195**2)continue
   const v=e.o.position.clone().project(c)
   if(Math.abs(v.x)>.98||Math.abs(v.y)>.98||Math.abs(v.z)>1)continue
   const priority=e===mark?-1:v.x*v.x+v.y*v.y
   if(priority<score){score=priority;next=e}
  }
  if(next){this.locks.push(next);return true}
 }
}
