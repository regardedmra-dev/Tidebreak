// Tracks 0–5 are the score. The last two recordings form the surface ambience.
export const titles=['Beyond the Morning Tide','A Waltz for the Tide','Salt and Steel','Iron Wake, Blue Waters','Steel Beneath the Tide','Iron Hull at Midnight','Gentle waves & distant gulls','Open sea waves']
// Measured integrated loudness in LUFS. Keep the two environmental beds matched.
export const trim=[-11.1,-11.8,-11.4,-11.1,-12,-12.4,-24.6,-17.6].map((v,i)=>10**(((i<6?-13:-25)-v)/20))
export function director(){
 let lastThreat=-100,storm=false,dark=false,lastBoss=-100,heavy=false
 return (s={})=>{
  const {time=0,rain=0,night=0,speed=0,height=0}=s
  if(s.threat)lastThreat=time
  if(s.boss)lastBoss=time
  storm=rain>(storm?.38:.65)
  dark=night>(dark?.32:.62)
  const fighting=time-lastThreat<7
  if(!fighting)heavy=false
  else if(s.large||s.fleet)heavy=true
  const boss=s.boss||time-lastBoss<2
  const cue=s.loss?5:s.win?0:s.interior?1:s.deep?5:boss?4:s.fleet||heavy?3:fighting?2:s.port?1:storm||dark?5:0
  const shore=s.interior||s.deep?0:s.port||s.title?1:Math.max(0,1-speed/18)*.35*(1-rain)
  const sea=s.interior?.05:s.deep?.45:Math.min(1,.52+.31*Math.min(1,speed/39)+rain*.38)*(1-.72*shore)*Math.max(.12,1-height/48)
  return {cue,shore,sea,deep:!!s.deep,combat:fighting||boss||s.fleet}
 }
}
