// Each site repeats across the open ocean. The nearest copy is always
// outside the render fade when it switches to the neighboring tile.
export const sites=[[0,-81],[98,-224],[-160,-100],[-65,146],[187,91]]
export const radius=23, top=80
export const offset=d=>d-600*Math.round(d/600)
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function currentAt(x,y,z){
 if(y>=top)return 0
 for(const [cx,cz] of sites){
  const u=offset(x-cx),v=offset(z-cz),r2=u*u+v*v
  if(r2<radius*radius)
   return smooth((radius-Math.sqrt(r2))/10)*smooth((top-y)/25)
 }
 return 0
}

// Finite airborne streams. The same endpoints drive physics, radar and meshes.
export const colors={Climb:'#66caff',Jet:'#ffc360'}
export const routes=[
 [0,33,-98, 0,64,-181],
 [0,64,-181, 100,64,-224],
 [114,55,-208, 177,55,-75],
 [177,55,-75, 187,96,91],
 [168,36,114, 35,36,213],
 [35,36,213, -65,73,146],
 [-78,34,145, -202,72,68],
 [-202,72,68, -160,72,-100],
 [-146,38,-110, -28,38,-164]
].map(([x,y,z,b,h,c])=>{
 const dx=b-x,dz=c-z,length=Math.hypot(dx,dz)
 const kind=h===y?'Jet':'Climb'
 return {x,y,z,b,h,c,length,kind,ux:dx/length,uz:dz/length,slope:(h-y)/length,
         speed:kind==='Jet'?69:51,r:kind==='Jet'?14:16}
})
export function streamAt(x,y,z){
 let best=null
 for(const lane of routes){
  const {x:a,y:b,z:c,ux,uz,length,slope,r}=lane
  const u=offset(x-a),v=offset(z-c),along=u*ux+v*uz
  if(along< -4||along>=length)continue
  const side=u*uz-v*ux,above=y-b-along*slope
  const distance=Math.hypot(side,above/Math.hypot(1,slope))
  if(distance>=r)continue
  const strength=smooth((r-distance)/6)*smooth((along+4)/6)
  if(strength>0&&(!best||strength>=best.strength))best={lane,strength,side,above}
 }
 return best
}
// Wind contributes a small impulse without centering or setting heading.
export function drift(wanted,stream,moving){
 const {lane:{ux,uz,speed,slope},strength}=stream
 const push=speed*strength*(moving?.09:.2)
 wanted.x+=ux*push;wanted.z+=uz*push
 return slope*speed
}
// A stream takes over from a column where they overlap.
export function windAt(p){
 const {x,y,z}=p
 const stream=streamAt(x,y,z)
 if(stream)return {stream,updraft:0,vertical:0}
 const updraft=currentAt(x,y,z)
 return updraft>0 ? {stream:null,updraft,vertical:0} : null
}
