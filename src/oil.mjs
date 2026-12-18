export const stats=['Hull','Endurance','Mobility','Gunnery','Rigging','Melee']
export const weapons=[
 ['Pulse','Steady fire',.068,1,0x62efff],
 ['Scatter','Seven shots in a fan',.23,.8,0xffad45],
 ['Beam','Continuous energy beam',.055,.8,0xb5ff91],
 ['Chain','Jumps to two flyers',.15,1.3,0xbdaaff],
 ['Storm Arc','Vesper • five links',.16,1.7,0xff79ea],
 ['Tide Surge','Nerissa • area pulse',.22,2.5,0x36ffcf],
 ['Flak','Airburst against flyers',.275,1,0xffc46b]
]
export const pickupRange=70
export const cost=n=>25+n*12+Math.floor(n*n*.8)
const natural=n=>Number.isSafeInteger(n)&&n>=0?n:0
export class Oil{
 constructor(raw={}){
  this.wallet=natural(raw?.wallet)
  this.levels=stats.map((_,i)=>Math.min(30,natural(raw?.levels?.[i])))
  this.drops=[4,5].filter(i=>Array.isArray(raw?.drops)&&raw.drops.includes(i))
  const b=raw?.buoy
  this.buoy=natural(b?.amount)&&Number.isFinite(b.x)&&Number.isFinite(b.z)?b:null
  this.slicks=[]
  for(const v of Array.isArray(raw?.slicks)?raw.slicks:[]){
   if(Number.isFinite(v?.x)&&Number.isFinite(v?.z)&&natural(v?.amount))this.slicks.push({x:v.x,z:v.z,amount:v.amount,locked:false})
  }
  this.prize=0
 }
 get rank(){return this.levels.reduce((a,b)=>a+b,0)}
 get price(){return cost(this.rank)}
 get hull(){return 100+this.levels[0]*6}
 get pending(){return this.slicks.reduce((sum,a)=>sum+a.amount,0)}
 add(e,roaming=false){
  const {x,z}=e.o?.position||{x:0,z:0}
  const locked=!roaming
  const amount=e.boss||e.core?180:e.command?32:e.large?14:e.swarm?1:6
  let pool=this.slicks.find(v=>v.locked===locked&&Math.hypot(x-v.x,z-v.z)<13)
  if(!pool){pool={x,z,amount:0,locked};this.slicks.push(pool)}
  pool.amount+=amount
  if(e.core||e.kind==='Vesper'){
   this.prize=e.core?5:4
   if(this.drops.includes(this.prize))pool.amount+=90
  }
  return pool
 }
 settle(){
  let label=''
  if(this.prize&&!this.drops.includes(this.prize)){
   this.drops.push(this.prize);label=weapons[this.prize][0].toUpperCase()+' UNLOCKED'
  }
  this.prize=0
  for(const a of this.slicks)a.locked=false
  return label
 }
 available(p){
  let amount=0,nearest=Infinity,point
  for(const a of this.slicks){
   if(a.locked)continue
   const d=Math.hypot(p.x-a.x,p.z-a.z)
   if(d<=pickupRange)amount+=a.amount
   if(d<nearest){nearest=d;point=a}
  }
  return {amount,nearest,point}
 }
 collect(p,removed){
  let paid=0
  this.slicks=this.slicks.filter(a=>{
   if(a.locked||p&&Math.hypot(p.x-a.x,p.z-a.z)>pickupRange)return true
   removed?.push(a);paid+=a.amount;return false
  })
  this.wallet+=paid
  return paid
 }
 cancel(){this.slicks=this.slicks.filter(a=>!a.locked);this.prize=0}
 buy(i){
  if(this.levels[i]>=30||this.wallet<this.price)return false
  this.wallet-=this.price;this.levels[i]++;return true
 }
 reset(){
  while(this.rank){this.wallet+=cost(this.rank-1);this.levels[this.levels.findIndex(n=>n>0)]--}
 }
 die(p){
  this.cancel()
  this.buoy=this.wallet?{amount:this.wallet,x:p.x,z:p.z}:null
  this.wallet=0
 }
 recover(p){
  const b=this.buoy
  if(!b||Math.hypot(p.x-b.x,p.z-b.z)>17)return 0
  this.wallet+=b.amount;this.buoy=null;return b.amount
 }
}
