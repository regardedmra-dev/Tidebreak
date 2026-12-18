import {restorePatrols} from './patrol.mjs'
// Time advances only during unpaused open-water travel, not in a local activity.
const routes=[
 [['escort','east'],['east','escort'],['vesper','endless']],
 [['hunt','salvage'],['salvage','hunt'],['endless','race']]
]
// Keep the water clear for the escorts as well as the center of each route.
export function shippingLane(x,z,sites){
 for(const group of routes)for(const [from,to] of group){
  const a=sites[from],b=sites[to],dx=b.x-a.x,dz=b.z-a.z
  const f=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
  if(Math.hypot(x-a.x-f*dx,z-a.z-f*dz)<58)return true
  if(Math.abs(x-b.x)<154&&Math.abs(z-b.z+126)<145)return true
 }
 return false
}
export function restoreFronts(raw){
 const allowed=routes.flat().map(r=>r[1])
 const fallen=[...new Set((Array.isArray(raw?.fallen)?raw.fallen:[]).filter(x=>allowed.includes(x)))]
 const lanes=routes.map((options,i)=>{
  const prior=raw?.lanes?.[i]
  const index=Number.isInteger(prior?.index)&&options[prior.index]?prior.index:0
  const elapsed=Number.isFinite(prior?.elapsed)?Math.max(-45,Math.min(200,prior.elapsed)):0
  return {index,elapsed}
 })
 return {fallen,lanes,...restorePatrols(raw,allowed,fallen)}
}
export function fleetReport(fronts,index,sites){
 const lane=fronts.lanes[index],opts=routes[index]
 const [source,target]=opts[lane.index]
 const duration=index?166:112
 const f=Math.min(1,Math.max(0,lane.elapsed/duration)),a=sites[source],b=sites[target]
 return {index,source,target,f,seconds:Math.ceil(duration-lane.elapsed),
  active:lane.elapsed>=0&&!fronts.fallen.includes(target),
  x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,yaw:Math.atan2(b.x-a.x,b.z-a.z)}
}
export const reports=(fronts,sites)=>fronts.lanes.map((_,i)=>fleetReport(fronts,i,sites))
export function repel(fronts,i){
 const lane=fronts.lanes[i]
 lane.index=(lane.index+1)%routes[i].length
 lane.elapsed=-36
}
export function advanceFronts(fronts,dt,sites){
 const changes=[]
 for(let i=0;i<fronts.lanes.length;i++){
  const lane=fronts.lanes[i]
  lane.elapsed+=dt
  if(lane.elapsed<0)continue
  const fleet=fleetReport(fronts,i,sites)
  if(!fleet.active){repel(fronts,i);continue}
  if(fleet.seconds<=0){
   fronts.fallen.push(fleet.target);repel(fronts,i)
   changes.push(fleet.target)
  }
 }
 return changes
}
export function reclaim(fronts,id){
 fronts.fallen=fronts.fallen.filter(v=>v!==id)
}
