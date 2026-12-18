import {forts} from './command.mjs'
import {tideSites} from './tides.mjs'
import {shippingLane,restoreFronts} from './fronts.mjs'
// East is +X and north is -Z. Chart, navigation and world events share one catalogue.
export const volcano={x:555,z:-1040}
export const places=[
 {id:'haven',x:0,z:0,name:'Azure Haven',label:'Home port',color:'#60f6e2',tip:'Restore hull, boost and all three repair charges. You can return here from the chart at any time.'},
 {id:'race',x:0,z:-400,name:'Slipstream',label:'Gate run',color:'#ffdc73',tip:'Ride north through six gold gates before time runs out. Use Shift to close the gaps.'},
 {id:'escort',x:890,z:-420,name:'Torment Strait',label:'Carrier defense',color:'#ff986c',tip:'Choose a squall or a longer route past a fleet. Stay near Meridian and press 2 to assign your wingmate to escort.'},
 {id:'endless',x:0,z:-1260,name:'Storm Eye',label:'Endless survival',color:'#dbabff',tip:'Choose a rig upgrade or repairs after each wave. An elite formation arrives every fifth wave.'},
 {id:'vesper',x:1140,z:-1240,name:'Crown Rift',label:'Fleet Assault',color:'#ff7298',tip:'Fight two waves and defeat Vesper. Fire from at least 8 m above the waves to break the crown shield.'},
 {id:'hunt',x:-1070,z:-700,name:'Ember Shoals',label:'Colossus hunt',color:'#ffc277',tip:'Break through three armored Colossi and their escorts. A perfect skim doubles your stagger for three seconds.'},
 {id:'salvage',x:-860,z:480,name:'Sunset Keys',label:'Salvage run',color:'#ffdc73',tip:'Find five floating cargo pods in any order. Follow the gold compass and watch for ambushes.'},
 {id:'caldera',x:555,z:-850,name:'Hollow Caldera',label:'Leviathan',color:'#59efff',tip:'Hunt Nerissa around the volcanic island. Ride a ring wave and fire at the bright plates on her back. Then strike the heart.'},
 {id:'east',x:835,z:550,name:'Pearl Anchorage',label:'Supply port',color:'#60f6e2',tip:'Refill your repairs, hull and boost at the eastern lighthouse.'},
 ...tideSites
]
export const byId=Object.fromEntries(places.map(v=>[v.id,v]))
export const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const isPort=id=>id==='haven'||id==='east'
export function progress(data={}){
 const clean=a=>Array.isArray(a)?[...new Set(a.filter(i=>Object.hasOwn(byId,i)))]:[]
 const visited=clean(['haven',...clean(data?.visited)])
 const anchor=visited.includes(data?.anchor)?data.anchor:'haven'
 return {visited,anchor,command:data?.command,atlas:data?.atlas,fronts:restoreFronts(data?.fronts),done:clean(data?.done).filter(i=>visited.includes(i)),
  best:Math.max(0,Math.trunc(+data?.best||0)),shards:Math.max(0,Math.trunc(+data?.shards||0)),
  pin:Object.hasOwn(byId,data?.pin)?data.pin:'race',collected:Array.isArray(data?.collected)?data.collected.filter(i=>typeof i==='string').slice(-300):[]}
}
const smooth=f=>(f=Math.min(1,Math.max(0,f)),f*f*(3-2*f))
export function climate(p){
 const rain=Math.max(smooth((p.x-310)/480)*smooth((230-p.z)/490),smooth((-p.z-820)/380)*smooth((p.x+860)/670))
 const dusk=smooth((-p.x-230)/590)*(1-rain)
 return {rain,dusk,name:rain>.55?'Torment':dusk>.55?'Ember Sea':range(p,byId.haven)>1700?'Outer Sea':'Azure Reach'}
}
export const gates=Array.from({length:6},(_,i)=>({x:[0,-12,12,0,-15,0][i],z:-465-91*i}))
export const cargo=[[0,-50],[-105,-96],[115,-68],[65,106],[-96,83]].map(([x,z])=>({x:x+byId.salvage.x,z:z+byId.salvage.z}))
export function openLane(x,z){
 if([[-350,320],[965,-160],[380,345],[-940,-345],[345,-640],[1220,390],[-745,175]].some(([a,b])=>Math.hypot(a-x,b-z)<72))return false
 if(forts.some(v=>Math.hypot(x-v.x,z-v.z)<120))return false
 if(tideSites.some(v=>Math.hypot(x-v.x,z-v.z+85)<215))return false
 if(Math.hypot(x-volcano.x,z-volcano.z)<255||shippingLane(x,z,byId))return false
 if(Math.hypot(x,z)<302||places.some(v=>Math.hypot(x-v.x,z-v.z)<115))return false
 if(Math.abs(x)<90&&z<0&&z>-1460)return false
 if(x>745&&x<1460&&Math.abs(z+533)<142)return false
 if(range({x,z},byId.salvage)<220)return false
 return true
}
// A stable seed for each 240 m cell keeps islands and salvage in place
// when the player returns from the other side of the chart.
export function cell(a,b){
 let n=(Math.imul(a,73856093)^Math.imul(b,19349663)^915973)>>>0
 const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
 const x=Math.round((a+.2+random()*.6)*240),z=Math.round((b+.2+random()*.6)*240)
 const kind=random(),h=24+random()*46
 return {x,z,h,id:a+','+b,isle:openLane(x,z),kind,shard:kind<.6}
}
export function region(cx,cz){
 const list=[]
 for(let i=cx-3;i<=cx+3;i++)for(let j=cz-3;j<=cz+3;j++){
  const v=cell(i,j)
  if(v.isle)list.push(v)
 }
 return list
}
export function wavePlan(wave,cap){
 const elite=wave%5===0,variant=Math.floor(wave/5)%3
 const count=Math.min(cap,7+wave*3)
 return Array.from({length:count},(_,i)=>{
  if(elite&&i<Math.min(2+Math.floor(wave/5),Math.ceil(count/3)))return 'Colossus'
  if(i%10===4)return 'Bloom'
  if(i%13===3)return 'Reaver'
  if(i%15===6)return 'Ray'
  if(i%17===8)return 'Mender'
  if(elite)return variant===1?'Harrier':variant===2?'Skitter':i%2?'Harrier':'Skitter'
  return (i+wave)%3?'Skitter':'Harrier'
 })
}
export function cycle(foes,locked,delta,origin,project){
 const sorted=[]
 for(const e of foes){
  if(e.h<=0||e.o.position.distanceToSquared(origin)>(e.titan?255:132)**2)continue
  const {x,y,z}=project(e.o.position)
  sorted.push({e,x,y,visible:z>=-1&&z<=1&&Math.abs(x)<1&&Math.abs(y)<1})
 }
 const visible=sorted.filter(v=>v.visible)
 const pool=visible.some(v=>v.e!==locked)?visible:sorted
 if(!pool.length)return null
 pool.sort((a,b)=>a.x-b.x||a.y-b.y)
 const index=pool.findIndex(v=>v.e===locked)
 if(index<0)return pool.reduce((a,b)=>a.x*a.x+a.y*a.y<b.x*b.x+b.y*b.y?a:b).e
 return pool[(index+Math.sign(delta)+pool.length)%pool.length].e
}
export const skimFactor=(until,t,manual)=>manual&&until>t?2:1
export function armorHit(e,n,side,t){
 if(!e.plates)return {n}
 const [a,b]=e.plates
 if(!a&&!b)return {n:n*1.6,core:true}
 let i=side<0?0:1
 if(!e.plates[i])i=1-i
 const old=e.plates[i]
 e.plates[i]=Math.max(0,old-n)
 const broken=e.plates[i]===0
 if(broken){
  e.cd=Math.max(t,e.cd)+2.6
  e.flinch=t+.38
 }
 // Some damage reaches the hull, excess carries past the broken plate.
 return {n:n-.55*Math.min(n,old),broken,plate:i}
}
