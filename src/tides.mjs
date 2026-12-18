export const missions=[
 {site:'Kestrel Anchorage',boss:'Iron Manta',task:'Board the wreck and recover the flight recorder',color:0xff9748,feature:'deck',moves:'Twin fans'},
 {site:'Glasswater Grotto',boss:'Pearl Widow',task:'Dive through the reef and loot the pearl vault',color:0x5effdf,feature:'dive',moves:'Spiral webs'},
 {site:'Lantern Shoals',boss:'Red Talon',task:'Rescue two shipgirls from the rafts',color:0xff526d,feature:'rescue',moves:'Diving volleys'},
 {site:'Thunder Spires',boss:'Stormwheel',task:'Restart three lightning conductors in the squall',color:0xffde54,feature:'storm',moves:'Rotating spokes'},
 {site:'Frostwake Sound',boss:'Glacier Ram',task:'Salvage both landing beacons on the icebound carrier',color:0x99dfff,feature:'deck',moves:'Charging broadside'},
 {site:'Violet Trench',boss:'Abyss Choir',task:'Recover the twin relics in the branching cave',color:0xe690ff,feature:'dive',moves:'Crossfire'},
 {site:'Eclipse Atoll',boss:'Crown of Dusk',task:'Evacuate the last patrol before the eclipse',color:0xff7650,feature:'rescue',moves:'Sunburst and seekers'}
]

// Beacon coordinates mark the south approach. The playable route runs north.
const positions=[[-535,-240],[-540,-960],[-1110,0],[520,-314],[1315,115],[-1110,-1260],[-125,535]]
export const tideSites=missions.map((m,index)=>{
 const [x,z]=positions[index]
 return {id:'tide'+(index+1),x,z,name:m.site,tide:index,label:'Seven Tides 0'+(index+1),
  color:'#'+m.color.toString(16).padStart(6,'0'),tip:m.task+'. Press G at the beacon, then E at gold markers. Boss · '+m.boss+' / '+m.moves+'.'}
})

const decks=tideSites.filter(v=>missions[v.tide].feature==='deck')
export function deckFloor(p,w){
 for(const v of decks){
  const x=p.x-v.x,z=p.z-v.z
  if(Math.abs(x)>18||z<-124||z>=-8)continue
  if(z<=-26){
   w.h=Math.max(6,w.h);w.flat=true;w.dx=w.dz=w.surge=0
   if(x>8&&z<-78&&z>-98&&p.y<19)p.x=v.x+8
  }else if(Math.abs(x)<6.6)w.h=Math.max(w.h,(-z-8)/3)
 }
}
