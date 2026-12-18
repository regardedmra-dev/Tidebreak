export const waves=[
 [['Razorfin',-10,53],['Razorfin',35,75]],
 [['Bellwraith',0,60],['Razorfin',-36,64]],
 [['Vesper',0,73]]
]
export const stats={
 Razorfin:{hp:120,reach:3,delay:1.25,heat:105},
 Bellwraith:{hp:270,reach:3.6,delay:.9,heat:150},
 Vesper:{hp:1460,reach:6.8,delay:1.6,heat:280}
}
// Place each arrival relative to the pilot, with open water even near the boundary.
export function arrival(p,yaw,side,forward,reefs,open=false){
 const start=yaw-Math.atan2(side,forward),d=Math.hypot(side,forward)
 for(let i=0;i<48;i++){
  const a=start+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/24
  const x=p.x-Math.sin(a)*d,z=p.z-Math.cos(a)*d
  if((open||Math.max(Math.abs(x),Math.abs(z))<302)&&reefs.every(([u,v])=>Math.hypot(x-u,z-v)>32))return {x,z}
 }
 return open?{x:p.x,z:p.z-d}:{x:0,z:-46}
}
export function hazardHit(type,distance,clearance,previous,radius){
 return type==='Strike'?distance<13:clearance<6&&distance>=previous-1.7&&distance<=radius+1.7
}
export function nextPattern(e){
 if(!e.boss)return 'Strike'
 if(e.enraged)return e.turn++%2?'Strike':'Surge'
 return e.turn++%2?'Surge':'Strike'
}

// Check altitude at emission, so jumping after firing never bypasses the shield.
export const breakHeight=8
export function crownHit(e,altitude){
 if(!e.shielded)return 'normal'
 if(altitude<breakHeight)return 'blocked'
 e.shielded=false
 return 'break'
}
export function perfectDodge(elapsed,rewarded){
 return !rewarded&&elapsed>=0&&elapsed<.18
}
export function canDispel(shot,position){
 return shot.enemy&&shot.o.position.distanceTo(position)<=17
}
