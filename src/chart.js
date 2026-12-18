import {heading,direction} from './bearing.mjs'
import {north,south} from './awareness.mjs'
import {reports} from './fronts.mjs'
import {volcano,places,byId,cell,range} from './voyage.mjs'
const $=id=>document.getElementById(id)
export const meters=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
export function showChart(p,yaw,save,event,act,selected,slicks=[]){
 const site=byId[selected]||byId[save.fronts.follow]||byId[save.pin]
 const flight=save.fronts.patrols.find(a=>a.home===site.id)||save.fronts.patrols[0]
 const known=save.visited.includes(site.id),fallen=save.fronts.fallen
 const fleets=reports(save.fronts,byId).filter(f=>f.active)
 const attack=fleets.find(f=>f.target===site.id),occupied=fallen.includes(site.id)
 const scale=.194
 const screen=Math.max(1,Math.abs(p.x)*scale/315,Math.abs(p.z+380)*scale/225)
 const player={x:p.x/screen,z:(p.z+380)/screen-380}
 const arrows=[]
 const X=x=>+(335+x*scale).toFixed(1),Y=z=>+(248+(z+380)*scale).toFixed(1)
 const coordinates=o=>X(o.x)+' '+Y(o.z)
 const zones=[[-1200,0,'EMBER SEA'],[870,-880,'TORMENT'],[0,600,'AZURE REACH']]
 let map=`<svg viewBox="0 0 670 504" aria-label="Archipelago chart">
 <defs>
 <pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" stroke="#5883aa" opacity=".23"/></pattern>
 <radialGradient id="basin"><stop stop-color="#11647d"/><stop offset="1" stop-color="#0a2545"/></radialGradient>
 <radialGradient id="squall"><stop stop-color="#72468a" stop-opacity=".7"/><stop offset="1" stop-color="#3d346c" stop-opacity="0"/></radialGradient></defs>
 <rect width="670" height="504" fill="url(#basin)"/><ellipse cx="516" cy="101" rx="296" ry="232" fill="url(#squall)"/>
 <rect width="670" height="504" fill="url(#grid)"/>
 <rect width="670" height="${Y(north)}" fill="#ff4763" opacity=".11"/>
 <rect width="670" y="${Y(south)}" height="${504-Y(south)}" fill="#42f9c9" opacity=".075"/>
 <path d="M0 ${Y(north)}H670 M0 ${Y(south)}H670" stroke="#baecff" stroke-dasharray="7 6" opacity=".5"/>
 <g transform="translate(43 56)"><circle r="22" stroke="#82b8de"/><path d="M0 -20L9 14L0 9L-9 14Z" fill="#ffdf8a"/><path d="M0 -20L0 9L-9 14Z" fill="#fff"/><text y="-28" text-anchor="middle">N</text></g>`
 for(let a=-7;a<=6;a++)for(let b=-7;b<4;b++){
  const {x,z,isle,h}=cell(a,b)
  if(!isle)continue
  const r=Math.max(1,h*scale*.58)
  map+=`<g transform="translate(${X(x)} ${Y(z)}) rotate(${h*8})"><ellipse rx="${r*1.68}" ry="${r*1.4}" stroke="#6bdad7" opacity=".19"/><path d="M-6 0l4 -5 6 2 1 6 -6 2Z" transform="scale(${r/5})" fill="#5d9eae" stroke="#a8cece" opacity=".64"/></g>`
 }
 for(const [x,z] of [[-52,-65],[65,-94],[-126,60],[116,87],[12,142],[-90,-186],[165,-200],[-232,-31],[230,5],[volcano.x,volcano.z]])
  map+=`<circle cx="${X(x)}" cy="${Y(z)}" r="4" fill="#8dcdbc"/>`
 for(const [name,y,color] of [['SURVIVAL',Y(north)-9,'#ff9ca9'],['PATROL',Y(south)-10,'#ffda88'],['SHELTER',Y(south)+20,'#80ffda']])
  map+=`<text x="14" y="${y}" style="fill:${color};font-size:12px">${name}</text>`
 if(scale>.12)for(const [x,z,label] of zones)map+=`<text class="zone" text-anchor="middle" x="${X(x)}" y="${Y(z)}">${label}</text>`
 map+=`<path d="M${coordinates(player)}L${coordinates(!selected&&save.fronts.follow&&flight?flight:site)}" stroke="#ffdd82" stroke-width="2" stroke-dasharray="5 6"/>`
 for(const f of fleets){
  const a=byId[f.source],b=byId[f.target]
  map+=`<g pointer-events="none"><path d="M${coordinates(a)}L${coordinates(b)}" stroke="#ff627b" stroke-width="1.9" stroke-dasharray="3 5"/>
  </g>`
  const shift=Math.max(0,20-range(a,f)*scale)-Math.max(0,20-range(b,f)*scale)
  arrows.push(`<path pointer-events="none" d="M0 10L-7 -7 0 -3 7 -7Z" fill="#ff5471" stroke="white" transform="translate(${coordinates(f)}) rotate(${-f.yaw*180/Math.PI}) translate(0 ${shift})"/>`)
 }
 for(const v of places){
  const k=v.id===site.id,done=save.done.includes(v.id),visited=save.visited.includes(v.id)
  const lost=fallen.includes(v.id),raid=fleets.find(f=>f.target===v.id)
  // Keep labels and timers on the side away from the fleet's track.
  const south=fleets.some(f=>(f.source===v.id&&byId[f.target].z>v.z)||(f.target===v.id&&byId[f.source].z>v.z))
  const color=lost?'#ff5679':k?'#ffda78':v.color
  map+=`<g tabindex="0" role="button" aria-label="${v.name}" data-id="${v.id}" transform="translate(${coordinates(v)})">
   ${lost||raid?'<circle r="22" stroke="#ff5368" stroke-width="2" stroke-dasharray="7 3"/><text text-anchor="middle" y="'+(south?-47:52)+'" style="fill:#ff98a6;font-size:12px">'+(lost?'OCCUPIED':'RAID  '+raid.seconds+' s')+'</text>':''}
   <rect x="-49" y="${south?-40:-20}" width="98" height="60" fill="transparent"/>
   <circle r="${k?19:14}" stroke="${color}" stroke-width="${k?2:1}" fill="#061636" opacity=".94" ${visited?'':'stroke-dasharray="4 3"'}/>
   ${v.tide!=null?'<text text-anchor="middle" y="4.5" style="font-size:13px;fill:'+color+'">'+(done?'✓':v.tide+1)+'</text>':`<path d="M0 -10L9 0 0 10-9 0Z" fill="${visited?color:'#132548'}" stroke="${color}" stroke-width="2"/>`}
   ${done&&v.tide==null?'<path d="M-4 0L-1 4 5-4" stroke="#17213a" stroke-width="2.4"/>':''}
   <text text-anchor="middle" y="${south?-29:35}" style="font-size:12px">${v.name}</text></g>`
 }
 if(!event)for(const a of save.fronts.patrols){
  const raid=fleets.find(f=>f.target===a.target)
  if(raid)map+=`<path pointer-events="none" d="M${coordinates(a)}L${coordinates(raid)}" stroke="#60ffce" stroke-width="2" stroke-dasharray="4 6"/>`
  map+=`<g pointer-events="none" transform="translate(${coordinates(a)}) rotate(${-a.yaw*180/Math.PI})"><path d="M0 11L-3 2 -10 -4 -9 -7 -2 -4 0 -10 2 -4 9 -7 10 -4 3 2Z" stroke="#02334a" stroke-width="1.5" fill="#69ffd3"/></g>`
 }
 if(save.tender&&!event)map+='<g pointer-events="none" transform="translate('+coordinates(save.tender)+')"><path d="M-7 0H7M0 -7V7" stroke="#74ffbd" stroke-width="4"/><text x="14" y="4" style="font-size:12px">TENDER</text></g>'
 for(const a of slicks)if(!a.locked)map+='<circle pointer-events="none" cx="'+X(a.x)+'" cy="'+Y(a.z)+'" r="3" fill="#ff80ab"/>'
 if(save.buoy){
  const b=save.buoy
  map+='<g pointer-events="none" transform="translate('+coordinates(b)+')"><circle r="10" fill="#ff4565" stroke="white"/><text y="-15" text-anchor="middle">OIL '+b.amount+'</text></g>'
 }
 for(const m of save.markers||[])map+=`<g pointer-events="none" transform="translate(${coordinates(m)})"><circle r="10" fill="#041c39" stroke="${m.tint}"/><text y="4" text-anchor="middle" style="fill:${m.tint};font-size:12px">${m.glyph}</text></g>`
 map+=arrows.join('')
 map+=`<g pointer-events="none" transform="translate(${coordinates(player)}) rotate(${-yaw*180/Math.PI})">
 <path d="M0 0L-23 -34Q0 -49 23 -34Z" fill="#58ecee" opacity=".42"/><path d="M0 -12L8 9 0 5 -8 9Z" fill="#fff" stroke="#0a355e" stroke-width="2"/></g>
 <path d="M21 470V476H${21+scale*500}V470" stroke="#d9f4ff" stroke-width="1.6"/><text x="21" y="464">500 m</text>
 <text class="zone" x="640" y="479" text-anchor="end">M  /  CLOSE</text></svg>`
 $('seaMap').innerHTML=map
 for(const g of $('seaMap').querySelectorAll('[data-id]')){
  g.onclick=()=>showChart(p,yaw,save,event,act,g.dataset.id,slicks)
  g.onkeydown=e=>{if(['Enter','Space'].includes(e.code)){e.preventDefault();e.stopPropagation();g.onclick()}}
 }
 if(screen>1)$('seaMap').insertAdjacentHTML('beforeend','<div style="padding:.4rem;text-align:center">Beyond the chart · The arrow marks your bearing from the islands.</div>')
 $('survey').textContent=heading(yaw)+'   ·   '+save.visited.length+' / '+places.length+'  DISCOVERED　 ·　 SEVEN TIDES '+save.done.filter(id=>byId[id]?.tide!=null).length+'/7'
 $('siteTitle').textContent=site.name
 $('siteRole').textContent=occupied?'OCCUPIED':attack?'RAID IN '+attack.seconds+' S':site.label.toUpperCase()
 $('siteRole').style.color=occupied||attack?'#ff98a5':site.color
 $('siteNotes').textContent=occupied?'Fast travel suspended. Sail to the beacon and press G to escort a relief convoy.':attack?'Intercept the red fleet at sea or press B here before it arrives to defend the route.':site.tip
 $('siteRange').textContent=(range(p,site)<10?'HERE':direction(site.x-p.x,site.z-p.z,yaw).turn)+'  /  '+meters(range(p,site))+'  /  '+(save.done.includes(site.id)?'CLEARED':known?'VISITED':'UNEXPLORED')
 $('follow').hidden=!!event||!flight
 if(flight){
  $('follow').textContent='Follow patrol'
  const to=byId[flight.target]
  if(!event&&flight.home===site.id&&!occupied&&!attack)$('siteNotes').textContent+=to?' Friendly patrol heading to '+to.name+'.':' Friendly patrol waiting for the next raid.'
 }
 $('pin').hidden=!!event
 $('sail').hidden=occupied||!known||!!event
 $('abandon').hidden=!event
 $('unmap').textContent=event?'Resume activity':'Resume sailing'
 $('records').innerHTML='BEST WAVE  '+save.best+'　 /　 SHARDS  '+save.shards+'<br>'+(event?'Leave the activity to change course.':'RED  /  INVASION     ·     '+fallen.length+' OCCUPIED')
 for(const name of ['pin','sail','unmap','abandon','follow'])$(name).onclick=()=>act(name,site)
}
