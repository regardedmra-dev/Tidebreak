// Canvas +y is down. Game forward is (-sin(yaw), -cos(yaw)).
export function local(x,z,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 return {x:x*c-z*s,y:x*s+z*c}
}
export function heading(yaw){
 const deg=(Math.round(-yaw*180/Math.PI)%360+360)%360
 return ['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]+' '+String(deg).padStart(3,'0')+'°'
}
export function direction(dx,dz,yaw){
 const {x,y}=local(dx,dz,yaw)
 const angle=Math.atan2(x,-y)
 const degrees=Math.round(Math.abs(angle)*180/Math.PI)
 const turn=degrees<=6?'AHEAD':degrees>=175?'BEHIND':(angle<0?'LEFT ':'RIGHT ')+degrees+'°'
 const motion=['FORWARD','FORWARD R','RIGHT','BACK R','BACK','BACK L','LEFT','FORWARD L'][(Math.round(angle*4/Math.PI)+8)%8]
 return {angle,turn,motion}
}
