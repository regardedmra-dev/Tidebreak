export function oilAudio(play){
 return {draw(pools){
  if(pools.length>1||pools[0].amount>=14)play('oilSurge',.2,1.16,.73)
  else play('oilDraw',.32,1,.12)
 }}
}

export const splashNames=['Light','Heavy'].flatMap(size=>[1,2,3,4].map(i=>'splash'+size+i))

// Keep one candidate per frame. Prefer the loudest nearby impact in a swarm.
export function fallAudio(play){
 const levels=[.29,.26,.27,.215,.37,.31,.33,.29]
 const next=[0,0]
 let best=0,group=0,until=-Infinity
 function impact(q,heavy,player){
  const distance=Math.hypot(q.x-player.x,q.y-player.y,q.z-player.z)
  const strength=Math.max(0,1-distance/(heavy?170:115))**1.4*(heavy?1.25:1)
  if(strength>best){best=strength;group=heavy?1:0}
 }
 function step(t){
  if(best&&t>=until){
   const i=group*4+next[group]
   next[group]=(next[group]+1)%4
   play(splashNames[i],levels[i]*Math.min(1,best),.4)
   until=t+(group?1.15:.72)
  }
  best=0
 }
 return {impact,step,clear(){best=0;until=-Infinity}}
}
