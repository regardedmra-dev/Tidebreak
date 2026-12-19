export const rounds={
 pulse:{name:'Pulse',color:0x5bffff,scale:1,info:'Steady single-target damage'},
 pierce:{name:'Piercing',color:0x9dffa0,scale:.94,info:'Punches through a line of foes'},
 burst:{name:'Burst',color:0xff8930,scale:.78,info:'Splashes nearby groups'},
 arc:{name:'Arc',color:0xe684ff,scale:.75,info:'Chains to two more foes'},
 frost:{name:'Frost',color:0x80afff,scale:.82,info:'Slows, then shatters on a second hit'},
 breaker:{name:'Breaker',color:0xffd141,scale:.76,info:'Builds stagger twice as fast'}
}
// Apply at most one secondary hit per enemy, without recursively chaining.
export function links(type,primary,foes,dir){
 const out=[],used=new Set([primary])
 let origin=primary.o.position
 const max=type==='pierce'?3:type==='arc'?2:type==='burst'?6:0
 for(let i=0;i<max;i++){
  let pick,near=Infinity
  for(const e of foes){
   if(used.has(e)||e.h<=0||e.shielded)continue
   const q=e.o.position,x=q.x-origin.x,y=q.y-origin.y,z=q.z-origin.z
   const d=x*x+y*y+z*z
   if(type==='pierce'){
    const along=x*dir.x+y*dir.y+z*dir.z
    if(along<0||along>49||d-along*along>(e.reach+1.15)**2)continue
   }else if(d>(type==='burst'?13:22)**2)continue
   if(d<near){pick=e;near=d}
  }
  if(!pick)break
  out.push({from:origin,to:pick,scale:type==='arc'?.68-i*.21:type==='burst'?.56:.85})
  used.add(pick)
  if(type==='arc')origin=pick.o.position
 }
 return out
}

// Turret-only ammunition is kept separate from the manual cannon loadout.
export const turretRounds={
 laser:{name:'Lance laser',color:0x52ffe5,speed:970,delay:2.2,info:'Concentrated laser · long precision bursts'},
 gatling:{name:'Gatling',color:0xffe875,speed:232,delay:.28,info:'Rotary cannon · fast yellow tracers with wider spread'},
 pulse:{...rounds.pulse,speed:184,delay:1,info:'Twin cyan pulses · rapid paired hits'},
 pierce:{...rounds.pierce,speed:250,delay:1.15,info:'Green flechette · passes through up to four enemies'},
 burst:{...rounds.burst,speed:126,delay:1.35,info:'Orange shell · detonates in a 13 m radius'},
 arc:{...rounds.arc,speed:158,delay:1.25,info:'Violet orb · chains lightning to two more targets'},
 frost:{...rounds.frost,speed:145,delay:1.1,info:'Ice shard · slows, then shatters on a second hit'},
 breaker:{...rounds.breaker,speed:136,delay:1.18,info:'Gold slug · doubles stagger buildup'},
 scatter:{name:'Scatter',color:0x92ffb0,speed:178,delay:1.65,info:'Five mint pellets · wide spread for close swarms'},
 rockets:{name:'Micro rockets',color:0xff6892,speed:91,delay:2.4,info:'Twin guided rockets · chase moving targets and explode'}
}

export function loadMounts(types,base){
 return Array.from({length:10},(_,i)=>Object.hasOwn(turretRounds,types?.[i])?types[i]:base)
}
