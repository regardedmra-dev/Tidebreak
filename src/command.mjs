export const officers=[
 ['Mira','Lifeline','Plasma bolts and +6 hull every 12 s in combat',0x56ffba],
 ['Aya','Deadeye','Heavy rail shot every 0.9 s · stuns light targets',0xffc767],
 ['Sol','Sunshield','Twin lances and a bullet screen every 6 s',0xff8ccf]
]
export const relics=[
 ['Manta Array','Paired beams strike up to four targets',8],
 ['Pearl Snare','Slow and damage a 26 m cluster',10],
 ['Talon Battery','Six guided rockets',9],
 ['Stormwheel','Chain lightning through eight targets',11],
 ['Glacier Hammer','Freeze and shatter foes within 42 m',10],
 ['Choir Echo','Three waves of sonic damage',12],
 ['Eclipse Nova','Clear nearby fire and scorch a 65 m radius',14]
]
export const forts=[
 {name:'West Bastion',x:-1300,z:-395,lane:1},
 {name:'Saltwatch',x:1280,z:-740,lane:0},
 {name:'North Battery',x:560,z:-1340,lane:0}
]
export const signals=['Distress call','Treasure convoy','Roaming leviathan']
export const upgrades=['Repair bay','Interceptor hangar','Weapon workshop']
export function restore(raw={},done=[]){
 const has=i=>done.includes('tide'+i)
 const mask=has(7)?7:has(3)?3:0
 const owns=i=>Number.isInteger(i)&&i>=0&&i<7&&has(i+1)
 const crew=Number.isInteger(raw?.crew)&&raw.crew>=0&&raw.crew<3&&(mask>>raw.crew&1)?raw.crew:mask?0:-1
 const weapon=owns(raw?.weapon)?raw.weapon:relics.findIndex((_,i)=>owns(i))
 const anchor=raw?.anchor
 const point=Number.isFinite(anchor?.x)&&Number.isFinite(anchor?.z)?{x:anchor.x,z:anchor.z}:{x:-215,z:165}
 return {anchor:point,mask,crew,weapon,hq:has(1)||has(5),captured:(raw?.captured|0)&7,patrol:(raw?.patrol|0)&(raw?.captured|0)&7,
  upgrades:(raw?.upgrades|0)&7,clock:Number.isFinite(raw?.clock)?Math.max(0,raw.clock)%360:0,
  raids:Math.max(0,raw?.raids|0)}
}
export function light(clock){
 const sun=Math.cos(clock*Math.PI/180)
 return {night:Math.min(1,Math.max(0,(.15-sun)*2.5)),dusk:Math.max(0,1-2.8*Math.abs(sun)),hour:(12+clock/15)%24}
}
export const bit=(n,i)=>!!(n&(1<<i))
