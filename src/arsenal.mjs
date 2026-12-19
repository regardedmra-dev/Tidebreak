export const classes=['Skater','Destroyer','Light cruiser','Heavy cruiser','Battleship','Dreadnought']
export const gates=[1,3,5,12,20]
export const capacity=level=>2*gates.filter(g=>level>=g).length
export const slots=level=>1+(level>=10)+(level>=18)
export const commands=['Focus fire','Follow aim','Independent','Defensive','Anti-air','Broadside','Manual','Hold fire']
export const priorities=['Nearest','Boss','Weakest','Flying']
export const weapons65=[
 ['Missiles',3,0xffae57,'Four seekers • hold to paint six targets for a swarm'],
 ['Laser',1.2,0x55fffd,'Short pulse • hold for continuous cutting fire'],
 ['Railgun',3.2,0xffdd7b,'Piercing slug • charge a line through armor'],
 ['Torpedoes',4,0x64eeff,'Two surface torpedoes • hold to fan out five'],
 ['Artillery',3.6,0xff7349,'Twin shells • hold for an eight-gun broadside'],
 ['Plasma',3,0xa48aff,'Explosive orb • charge to widen the blast'],
 ['Tesla',2,0x739aff,'Arc to neighbors • hold to sustain a storm'],
 ['Rockets',1.6,0xff626d,'Rapid quartet • hold to keep firing'],
 ['Orbital',6,0xff68cc,'Mark the impact site • charge a satellite beam'],
 ['Drones',5,0x73ffb1,'Two escorts • hold to launch a squadron']
]
export const mods=['Damage','Fire rate','Reload','Accuracy','Velocity','Blast radius','Efficiency','Critical','Penetration','Special']
export const rewards=['Split warhead','Prism','Sabot','Undertow','Airburst','Nova','Conductor']
const num=(n,max=1000000)=>Number.isInteger(n)&&n>=0?Math.min(n,max):0
export function loadArsenal(raw={}){
 raw??={}
 const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
 return {
  bank:list(3,i=>raw.bank?.[i]==null?i:num(raw.bank[i],9)),slot:num(raw.slot,2),
  command:num(raw.command,7),priority:num(raw.priority,3),orders:list(10,i=>raw.orders?.[i]==null?-1:num(raw.orders[i]+1,8)-1),
  tuning:list(10,i=>num(raw.tuning?.[i],5)),rates:list(10,i=>raw.rates?.[i]==null?1:num(raw.rates[i],2)),
  primaryXP:list(7,i=>num(raw.primaryXP?.[i])),turretXP:list(10,i=>num(raw.turretXP?.[i])),
  companion:num(raw.companion,4),mateRight:num(raw.mateRight??raw.companion,4),
  color:/^#[\da-f]{6}$/i.test(raw.color)?raw.color:null,
  upgrades:list(10,i=>list(mods.length,j=>num(raw.upgrades?.[i]?.[j],5))),
  mastery:list(10,i=>num(raw.mastery?.[i])),branch:list(10,i=>num(raw.branch?.[i],2)),
  drops:list(7,i=>!!raw.drops?.[i]),core:num(raw.core,7)
 }
}
export function active(a,level){return a.bank[Math.min(a.slot,slots(level)-1)]}
export function spec(a,i){
 const m=a.upgrades[i],xp=a.mastery[i],branch=xp>=40?a.branch[i]:0
 const core=a.drops[a.core-1]?a.core:0
 return {power:(1+m[0]*.09+Math.min(5,Math.floor(xp/10))*.04)*(branch===2?1.65:branch===1?.77:1),
 cadence:1+m[1]*.09,reload:weapons65[i][1]*(1-m[2]*.065),
 scatter:1-m[3]*.12,velocity:1+m[4]*.09,radius:1+m[5]*.08+(core===6?.38:0),
 heat:1-m[6]*.09,crit:m[7]*.05+(core===2?.13:0),pierce:m[8]+(core===3?3:0),
 extra:m[9]+(core===1?2:0),branch,core}
}
export function upgrade(oil,levels,i){
 if(levels[i]>=5||oil.wallet<30+levels[i]*25)return false
 oil.wallet-=30+levels[i]*25;levels[i]++;return true
}
export function prefer(foes,p,priority,air=false){
 let best,rank=Infinity
 for(const e of foes){
  if(e.h<=0||e.angry===false||e.shielded||e.titan||air&&!e.fly&&!e.air)continue
  const d=e.o.position.distanceToSquared(p)
  if(d>145**2)continue
  const r=priority===2?e.h+d*.0001:d-((priority===1&&(e.boss||e.guardian||e.command)||priority===3&&e.fly)?30000:0)
  if(r<rank){best=e;rank=r}
 }
 return best
}
