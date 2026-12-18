// Each liberated beacon can send one flight. A patrol stays until a paired
// defense succeeds or its home falls again. All distances are in world meters.
export function restorePatrols(raw,allowed,fallen){
 const home=new Set(),patrols=[]
 for(const a of Array.isArray(raw?.patrols)?raw.patrols:[]){
  if(!allowed.includes(a?.home)||home.has(a.home)||fallen.includes(a.home))continue
  if(![a.x,a.z].every(n=>Number.isFinite(n)&&Math.abs(n)<3000))continue
  home.add(a.home)
  patrols.push({home:a.home,x:a.x,z:a.z,age:Number.isFinite(a.age)?Math.max(0,a.age):0,
   yaw:Number.isFinite(a.yaw)?a.yaw:0,target:allowed.includes(a.target)?a.target:null})
 }
 return {patrols,follow:home.has(raw?.follow)?raw.follow:null}
}
export function dismiss(fronts,id){
 fronts.patrols=fronts.patrols.filter(a=>a.home!==id)
 if(fronts.follow===id)fronts.follow=null
}
export function dispatch(fronts,site){
 dismiss(fronts,site.id)
 const a={home:site.id,x:site.x,z:site.z-24,age:0,yaw:0,target:null}
 fronts.patrols.push(a);fronts.follow=site.id
 return a
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function runPatrols(fronts,raids,sites,dt){
 if(!fronts.patrols.length)return
 for(const id of fronts.fallen)if(fronts.patrols.some(a=>a.home===id))dismiss(fronts,id)
 for(const a of fronts.patrols){
  a.age+=dt
  let raid=raids.find(f=>f.active&&f.target===a.target)
  if(!raid){
   let rank=Infinity
   for(const f of raids){
    if(!f.active)continue
    const d=distance(a,f)
    const score=d+(f.seconds*27<d?3000:0)
    if(score<rank){rank=score;raid=f}
   }
   a.target=raid?.target??null
  }
  const to=raid||sites[a.home]
  const dx=to.x+34*Math.sin(a.age*.47)-a.x,dz=to.z+34*Math.cos(a.age*.47)-a.z
  const scale=Math.min(1,dt*29/Math.max(.001,Math.hypot(dx,dz)))
  a.x+=dx*scale;a.z+=dz*scale
  const turn=Math.atan2(dx,dz)-a.yaw
  a.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*6)
 }
}
export function wingForRaid(fronts,raid,p){
 return fronts.patrols.find(a=>a.target===raid.target&&distance(a,p)<215)
}
export function tracked(fronts){
 return fronts.patrols.find(a=>a.home===fronts.follow)
}
