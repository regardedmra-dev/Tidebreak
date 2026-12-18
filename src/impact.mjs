// Damage to small units is intentionally higher for aimed shots. Keep the
// campaign and boss health pacing independent of the chosen assault size.
export function primaryPower(e){
 return e.swarm&&!e.large?12:7
}

export const blastRadius=20
export function bloomDamage(distance){
 if(distance>=blastRadius)return 0
 return distance<12?35:Math.round(35-(distance-12)*2.5)
}

// Delay each link for one visible beat. A dead Bloom is removed from the
// active list immediately. Further links go onto the queue for the next beat.
export class Ripples {
 pending=[]
 queue(position,t){
  this.pending.push({at:t+.19,origin:position.clone()})
 }
 update(t,foes,explode,hit){
  while(this.pending.length&&this.pending[0].at<=t){
   const {origin}=this.pending.shift()
   explode(origin)
   for(const e of foes){
    if(!e.swarm||e.h<=0)continue
    const dir=e.o.position.clone().sub(origin)
    const amount=bloomDamage(dir.length())
    if(amount)hit(e,amount,dir.normalize())
   }
  }
 }
}

// Apply a short horizontal shove. It must not feed back into the target's
// predicted flight path, or the next shot leads a temporary impulse.
export function recoil(e,t,dir,power,heavy){
 e.struck=t
 e.strength=power
 if(e.boss||!dir)return
 const push=e.kick??=dir.clone().setScalar(0)
 push.addScaledVector(dir,(e.large?5:17)*power)
 push.y=0
 push.clampLength(0,e.large?7:23)
 if(e.swarm&&!e.large&&heavy)e.flinch=t+.072
}
export function driftBack(e,dt){
 const kick=e.kick
 if(!kick)return
 const decay=Math.exp(-10*dt)
 e.o.position.addScaledVector(kick,(1-decay)/10)
 kick.multiplyScalar(decay)
 if(kick.lengthSq()<.005)e.kick=null
}
