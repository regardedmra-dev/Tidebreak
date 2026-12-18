// The two passages share ports. The outside course bends north around the storm.
export function itinerary(relief,route){
 if(route!=='squall'&&route!=='outer')throw new Error('Unknown crossing')
 const outer=route==='outer'
 return {relief,outer,name:outer?'Outer passage':'Squall run',
  duration:relief?(outer?36:24):(outer?48:32),
  waves:relief?(outer?4:3):(outer?6:5),
  length:relief?175:418,bend:outer?(relief?104:119):0}
}
export function positionAt(plan,site,age){
 const {duration,length,bend,relief}=plan
 const f=Math.max(0,Math.min(1,age/duration))
 const x=site.x+length*(f-(relief?.5:0)),z=site.z-(relief?44:56)-bend*Math.sin(Math.PI*f)
 const vx=length/duration,vz=-Math.PI*bend*Math.cos(Math.PI*f)/duration
 return {x,z,vx,vz,yaw:Math.atan2(-vz,vx)}
}
export function hullContact(ship,q,relief){
 const dx=q.x-ship.position.x,dz=q.z-ship.position.z
 const angle=ship.userData.heading||0,c=Math.cos(angle),s=Math.sin(angle)
 return Math.abs(dx*c-dz*s)<=(relief?16:32)&&Math.abs(dx*s+dz*c)<=(relief?6:9)&&
  Math.abs(q.y-ship.position.y-4)<=5.5
}
