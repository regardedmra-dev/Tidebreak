export const ranks=['D','C','B','A','S','SS','SSS']
export const honors=['Drifter','Hunter','Reaper','Tempest','Leviathan','Cataclysm','Goddess of War']
export class Style {
 score=0;last=-10;move='';mode=''
 get tier(){return Math.min(6,Math.floor(this.score/100))}
 get bonus(){return 1+.05*this.tier}
 hit(t,move,melee,kill=false){
  const fresh=t-this.last>.14
  const mode=melee?'blade':'gun'
  const swap=this.mode&&mode!==this.mode&&t-this.last<4
  const points=(fresh?(move===this.move?9:24):2)+(kill?18:0)+(swap?32:0)
  this.score=Math.min(699,this.score+points)
  this.last=t;this.move=move;this.mode=mode
 }
 hurt(){this.score=Math.max(0,this.score-120)}
 step(t,dt){if(t-this.last>3)this.score=Math.max(0,this.score-35*dt)}
}
