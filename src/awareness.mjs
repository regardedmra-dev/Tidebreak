// Only free-sailing contacts use these rules. Authored missions own their AI.
export const kinds={Reaver:93,Skitter:64,Ray:102,Harrier:115,Mender:46,Bloom:36,Colossus:72,Dreadnought:145}
export const south=-460,north=-960
export const zoneAt=p=>p.z>=south?'Shelter':p.z>=north?'Patrol':'Survival'
export const defaults={
 Shelter:{sense:0,pack:1,cap:0,leash:100},
 Patrol:{sense:100,pack:4,cap:12,leash:195},
 Survival:{sense:350,pack:8,cap:112,leash:740}
}
export function tune(raw){
 const settings={kinds:{...kinds},zones:{}}
 const clamp=(x,d,max)=>Number.isFinite(x)?Math.min(max,Math.max(0,Math.round(x))):d
 for(const k in kinds)settings.kinds[k]=clamp(raw?.kinds?.[k],kinds[k],300)
 for(const name in defaults){
  const d=defaults[name],v=raw?.zones?.[name]
  settings.zones[name]={sense:clamp(v?.sense,d.sense,500),pack:Math.max(1,clamp(v?.pack,d.pack,8)),cap:clamp(v?.cap,d.cap,160),leash:Math.max(60,clamp(v?.leash,d.leash,1200))}
 }
 return settings
}
export function station(e){
 // Persistent world anchors instead of a formation centered on the pilot.
 const group=e.id>>3,k=e.id%8
 const a=group*2.39996
 const x=group<6?Math.sin(a)*84:Math.sin(a)*1420
 const z=group<6?-550-group*127:-290-((group*317)%1430)
 e.x=x+(k%4-1.5)*12;e.z=z+(k>>2)*13
 e.o.position.set(e.x,Math.min(38,e.height),e.z)
 e.advance=false;e.angry=false
}
export function awareness(foes,p,t,dt,s,port=false){
 const name=zoneAt(p),zone=s.zones[name],limit=port?0:zone.cap
 const candidates=[],close=[],counts=new Map()
 for(const e of foes){
  if(e.h<=0)continue
  const q=e.o.position,dist=q.distanceTo(p),home=Math.hypot(e.x-p.x,e.z-p.z)
  const radius=(s.kinds[e.kind]??70)*zone.sense/100
  const provoked=e.alertUntil>t
  const keep=e.angry&&dist<Math.max(110,radius*1.6)
  e.angry=false
  if(limit&&home<=zone.leash&&(provoked||keep||dist<radius)){
   candidates.push({e,d:dist,score:dist-(provoked?600:keep?150:0)})
  }
 }
 candidates.sort((a,b)=>a.score-b.score)
 let active=0
 function invite(e){
  const group=e.id>>3,n=counts.get(group)||0
  if(e.angry||e.h<=0||n>=zone.pack||active>=limit)return
  if(Math.hypot(e.x-p.x,e.z-p.z)>zone.leash)return
  e.angry=true;counts.set(group,n+1);active++
 }
 const lookup=new Map()
 if(candidates.length)for(const e of foes)lookup.set(e.id,e)
 for(const {e} of candidates){
  if(active>=limit)break
  invite(e)
  if(!e.angry)continue
  const start=e.id&~7
  for(let j=0;j<8;j++){
   const friend=lookup.get(start+j)
   if(friend&&friend.o.position.distanceToSquared(e.o.position)<85**2)invite(friend)
  }
 }
 for(const e of foes){
  if(e.h<=0)continue
  const q=e.o.position,d=q.distanceTo(p)
  if(d<260||e.angry)close.push(e)
  if(e.angry)continue
  e.until=0;e.warn=0;e.connected=true
  if(!limit)e.alertUntil=0
  const angle=t*.17+(e.id>>3)*2.4
  const dx=e.x+Math.sin(angle)*19-q.x,dz=e.z+Math.cos(angle)*19-q.z
  const rate=Math.min(2,Math.max(15,e.speed)/Math.max(1,Math.hypot(dx,dz)))
  e.velocity.set(dx*rate,0,dz*rate)
  q.addScaledVector(e.velocity,dt)
  q.y+=(Math.min(38,e.height)+Math.sin(t*1.3+e.id)-q.y)*Math.min(1,dt*3)
  e.o.rotation.y=Math.atan2(dx,dz)
 }
 return {close,active,name}
}
