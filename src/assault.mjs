import {oceanSizes,isFleet,flagCount} from './horizon.mjs'
export const waveSizes=[12,24,48,96,144,...oceanSizes]
// The second wave replaces lost units while the survivors are still fighting.
export class Assault {
 stage=0;serial=0;defeated=0;nextEscort=0
 constructor(size){
  this.size=size
  this.massive=size>48
  this.threshold=Math.ceil((this.massive?.5:.36)*size)
  this.escortCap=this.massive?Math.ceil(size/12):5
 }
 poll(count,time,boss,flags=flagCount(this.size)){
  if(isFleet(this.size)){
   if(!this.stage){this.stage=1;return {add:this.size,host:true}}
   if(this.stage===1&&!flags){this.stage=3;return {boss:true,add:0}}
   return
  }
  if(!this.stage){this.stage=1;return {add:this.size}}
  if(this.stage===1&&count<=this.threshold){
   this.stage=2;return {add:this.size-count}
  }
  if(this.stage===2&&count<=Math.ceil(this.size/8)){
   this.stage=3;this.nextEscort=time+7;return {boss:true,add:this.massive?5:2}
  }
  if(this.stage===3&&boss?.h>0&&time>=this.nextEscort&&count<=this.escortCap&&!boss.shielded){
   this.nextEscort=time+9
   return {add:Math.min(this.escortCap+1-count,Math.ceil(this.size/8)+1),escort:true}
  }
 }
}
export const breeds={
 Reaver:{hp:32,reach:2.7,height:3.4,limit:36,speed:28},
 Mender:{hp:59,reach:3.3,height:13,limit:66,speed:17},
 Ray:{hp:42,reach:3.4,height:24,limit:63,speed:31},
 Dreadnought:{hp:325,reach:9,height:21,limit:190,speed:22},
 Bloom:{hp:22,reach:2.6,height:5.1,limit:34,speed:16},
 Skitter:{hp:27,reach:2.2,height:3.3,limit:38,speed:18},
 Harrier:{hp:33,reach:2.35,height:14,limit:46,speed:21},
 Colossus:{hp:182,reach:5.1,height:9,limit:145,speed:10}
}
// Spread the larger formations in alternating surface and air ranks. A second
// approach from each flank puts the fresh wave beside the survivors.
export function formation(i,n,stage,massive=n>48){
 if(massive&&stage<3){
  const cols=12,row=Math.floor(i/cols),width=Math.min(n-row*cols,cols)
  const pos=i%cols,lane=pos-(width-1)*.5
  const air=row%3===1||row%3===2
  const kind=row%4===3&&pos===5?'Colossus':
   pos===(row*5+4)%cols?'Bloom':air?'Harrier':'Skitter'
  const forward=(stage===1?47:89)+row*10+Math.abs(lane)*1.7
  const side=lane*(7.35+row*.96)+(row%2?2:-1)+(stage===2?Math.sign(lane)*23:0)
  const height=kind==='Harrier'?(row%3===1?14:23)+row*.8+Math.sin(pos*1.3)*3:breeds[kind].height
  return {kind,forward,side,height}
 }
 const cols=Math.ceil(Math.sqrt(n*2)),row=Math.floor(i/cols)
 const width=Math.min(cols,n-row*cols)
 const lane=(i%cols+.5)/width-.5
 const air=row%2===1
 const kind=stage<3&&row>0&&i%cols===Math.floor(width/2)&&row%3===2?'Colossus':air||stage===3&&i%2?'Harrier':'Skitter'
 const forward=(stage===1?46:stage===2?102:64)+row*14
 return {kind,forward,side:lane*forward*1.42,height:breeds[kind].height+(air?(i%3)*3+row*1.9:0)}
}
export function pickContact(foes,locked,p,reserved,side,yaw){
 let best,score=Infinity
 for(const e of foes){
  if(e.h<=0||e.shielded||e.titan)continue
  const a=e.o.position,x=a.x-p.x,z=a.z-p.z
  const d=x*x+z*z+(a.y-p.y)**2
  if(d>108*108)continue
  const rank=d+(e===locked?12000:0)+(reserved.has(e)?15000:0)+
   ((x*Math.cos(yaw)-z*Math.sin(yaw))*side<0?900:0)
  if(rank<score){best=e;score=rank}
 }
 return best
}
