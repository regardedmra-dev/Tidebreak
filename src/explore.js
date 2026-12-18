import {atlas} from './atlas'
import {fleetCommand} from './command'
import {direction} from './bearing.mjs'
import {zoneAt} from './awareness.mjs'
import {dispatch,dismiss,runPatrols,wingForRaid,tracked} from './patrol.mjs'
import {flights} from './flight'
import {itinerary,hullContact} from './crossings.mjs'
import {reports,advanceFronts,reclaim,repel} from './fronts.mjs'
import {seaRoutes} from './routes'
import {leviathan} from './leviathan'
import {isFleet} from './horizon.mjs'
import {places,byId,progress,isPort,range,gates,cargo,wavePlan} from './voyage.mjs'
import {makeWaters} from './waters'
import {meters,showChart} from './chart'
const $=id=>document.getElementById(id)

export function makeVoyage(scene,camera,islands,p,storm,size,api){
 const sea=makeWaters(scene,islands,p,camera)
 let save=progress(),persistent=true
 // Some file URL reloads lose access to the previous local storage area.
 // Keep a same-entry fallback without importing another build's history.
 const slot='tideVoyage:'+location.pathname
 const read=fn=>{try{return fn()}catch{return null}}
 const copies=[read(()=>localStorage.tideVoyage),read(()=>sessionStorage[slot]),read(()=>history.state?.[slot])]
 for(const copy of copies){
  if(!copy)continue
  try{save=progress(JSON.parse(copy));break}catch{}
 }
 let lastBackup=-Infinity
 function store(){
  const text=JSON.stringify(save)
  try{localStorage.tideVoyage=text}catch{persistent=false}
  try{sessionStorage[slot]=text}catch{}
  if(performance.now()-lastBackup>1000){
   try{history.replaceState({...history.state,[slot]:text},'');lastBackup=performance.now()}catch{}
  }
 }
 const command=fleetCommand(scene,p,save,api,store,storm)
 const extra=atlas(scene,p,save,api,store,storm,command,()=>{if(event)return false;reset();return true})
 api.clearRoute=()=>extra.cancel()
 api.freeWorld=()=>!event
 api.hunt=index=>{
  const e=extra.launch(index)
  if(e){event={id:'haven',operation:'legend',legend:index,center:p.clone(),begin:clock};notify(e.kind.toUpperCase()+'   /   HOLD 8 AGAINST BEAMS')}
 }
 api.defend=()=>{
  if(event||!command.state.hq)return
  reset();const site=command.hq
  api.move(site.x+34,site.z)
  event={id:'haven',operation:'carrier',site,center:p.clone(),begin:clock,health:100,deadline:clock+80,next:clock+5}
  for(let j=0;j<9;j++)storm.unit(api.foes(),p,j*.69,clock,{kind:j%3?'Harrier':'Reaver',forward:84,side:4,entry:.5})
  notify('CARRIER RAID   /   DEFEND KESTREL')
 }
 api.minions=()=>{for(const side of [-13,13])storm.unit(api.foes(),p,heading,clock,{kind:'Ray',side,forward:64})}
 const patrol=flights(scene,islands,api)
 const lanes=seaRoutes(scene),giant=leviathan(scene,p,api)
 let fleetList=reports(save.fronts,byId),nextSave=3
 const lost=id=>save.fronts.fallen.includes(id)
 const threat=()=>fleetList.find(f=>f.active&&(near?f.target===near.id:range(p,f)<89))
 window.addEventListener('pagehide',()=>{lastBackup=-Infinity;store()})
 let nextFleet=0,event=null,near=null,nextPatrol=15,objective=null,clock=0,heading=0
 const notify=(label)=>api.message(label,1.7)
 const nearest=()=>places.find(v=>range(p,v)<77||v.tide!=null&&Math.hypot(p.x-v.x,p.z-v.z+85)<61)
 function reset(){
  extra.reset();command.reset();storm.reset();api.clear();giant.reset()
  lanes.supply.visible=false
  $('bossName').textContent='VESPER'
  sea.carrier.visible=false;objective=null
 }
 function warp(v){
  if(!event&&clock>0)api.bank()
  reset()
  save.anchor=v.id
  api.move(v.x,v.z)
  sea.stream()
  near=v;heading=0
  if(isFleet(size))storm.deploy(api.foes(),p,0,clock,true)
  nextPatrol=clock+3
  store()
 }
 function finish(success,reason){
  const {id,operation}=event
  if(success&&operation==='defend'){
   repel(save.fronts,event.lane)
   if(event.support)dismiss(save.fronts,event.support.home)
   reason='ROUTE DEFENDED   /   '+byId[id].name.toUpperCase()
  }
  if(success&&operation==='rescue'){
   reclaim(save.fronts,id);save.anchor=id
   dispatch(save.fronts,byId[id])
   reason='ROUTE OPEN   /   PATROL LAUNCHED'
  }
  if(success&&!operation&&id==='caldera'){giant.sink(clock);reason='NERISSA DEFEATED   /   HOLLOW CALDERA'}
  if(operation==='sortie')reason=command.settle(event,success)
  if(success&&operation==='legend'){extra.reward(event.legend);reason='HUNT COMPLETE   /   SALVAGE BANKED'}
  if(operation==='carrier'){
   if(success){save.shards+=3;reason='KESTREL SECURED   /   +3 SHARDS'}
   else reason='RAID LOST   /   CARRIER WITHDREW'
  }
  if(success)api.settle()
  if(success&&!operation&&!save.done.includes(id)){
   save.done.push(id)
   if(event.tide){save.shards+=2;command.refresh();reason='BOSS WEAPON UNLOCKED   /   I   FLEET   ·   +2 SHARDS'}
  }
  reset()
  fleetList=reports(save.fronts,byId)
  runPatrols(save.fronts,fleetList,byId,0)
  event=null;nextPatrol=clock+8;nextFleet=clock+3
  if(success&&!operation&&id==='race')save.pin='endless'
  if(success)api.supply()
  notify(reason||(success?'CLEARED   /   '+byId[id].name.toUpperCase():'ACTIVITY ENDED'))
  store()
 }
 function spawn(kinds,origin,angle,t,mult=1,guard=false){
  const foes=api.foes()
  const n=kinds.length
  for(let i=0;i<n;i++){
   const kind=kinds[i],row=Math.floor(i/10),width=Math.min(n-row*10,10)
   const lane=i%10-(width-1)/2
   const forward=guard?155+row*12:156+row*14+Math.abs(lane)*2
   const height=kind==='Harrier'?14+(i%4)*3.5:undefined
   storm.unit(foes,origin,angle,t,{kind,side:lane*10,forward,height,mult,entry:1.25,carrier:guard&&kind==='Harrier'?ship():null})
  }
 }
 function roamingFleet(site){
  // The formation is already sailing across the far edge on departure.
  // Its members can be targeted and defeated before they turn to engage.
  const group=['Ray','Skitter','Reaver','Mender','Harrier','Dreadnought','Reaver','Bloom','Ray','Harrier','Mender','Skitter','Harrier','Ray','Skitter','Reaver']
  const foes=api.foes(),end=clock+event.plan.duration*.22
  const origin={x:site.x+(event.plan.relief?94:290),z:site.z-170}
  for(let i=0;i<group.length;i++){
   storm.unit(foes,origin,0,clock,{kind:group[i],side:(i%8-3.5)*13,forward:Math.floor(i/8)*23+Math.abs(i%8-4)*3})
   const e=foes.at(-1)
   e.patrolEnd=end;e.o.rotation.y=-Math.PI/2
  }
 }
 function wave(){
  const w=++event.wave
  const kinds=wavePlan(w,size)
  spawn(kinds,p,heading,clock,1+.07*(w-1))
  notify((w%5===0?'ELITE FORMATION  /  ':'WAVE  ')+w)
 }
 const routeButtons=document.querySelectorAll('[data-route]')
 for(const btn of routeButtons)btn.onclick=()=>{start(false,btn.dataset.route);api.menu('')}
 function start(defend=false,route){
  if(event||extra.deep)return
  const special=command.available()
  if(!defend&&special&&(!near||command.tracking===special)){
   if(special===command.hq){command.engage(special);return}
   reset();event=command.engage(special);notify(special.name.toUpperCase()+'   /   CLEAR THE HOSTILES');return
  }
  const raid=threat()
  if(!near&&!raid&&!defend&&range(p,lanes.tender.position)<42){
   if(clock<(lanes.next||0)){notify('TENDER RELOADING');return}
   lanes.next=clock+45;api.supply();notify('TENDER   /   RESUPPLIED');api.menu('locker');return
  }
  if(defend&&!raid||!raid&&!near)return
  const operation=near&&lost(near.id)?'rescue':raid&&(defend||!near)?'defend':''
  const id=near?.id||raid.target
  if(!operation&&isPort(id)){api.bank();save.anchor=id;store();api.supply();notify('RESUPPLIED   /   HULL AND BOOST FULL');return}
  const sailing=operation==='rescue'||(!operation&&id==='escort')
  if(sailing&&!route){
   $('crossingTitle').textContent=(operation?'Relief convoy':'Carrier Meridian')+'   /   '+byId[id].name
   for(const btn of routeButtons){
    const plan=itinerary(!!operation,btn.dataset.route)
    btn.querySelector('em').textContent=plan.duration+' SEC   /   '+plan.waves+' RAIDS'
   }
   api.menu('passage')
   return
  }
  reset()
  if(near&&!lost(id))save.anchor=id
  save.pin=id
  if(operation!=='defend')save.fronts.follow=null
  store()
  event={id,begin:clock,index:0,found:new Set(),wave:0,manual:0,auto:0,health:100,next:0}
  event.operation=operation
  if(!operation&&byId[id].tide!=null){
   event.tide=api.embark(byId[id])
   notify('SEVEN TIDES   /   '+byId[id].name.toUpperCase())
   return
  }
  if(sailing){
   event.plan=itinerary(!!operation,route)
   event.hazard=2.6
   event.reinforced=false
   if(event.plan.outer)roamingFleet(byId[id])
  }
  if(operation==='defend'){
   event.lane=raid.index;event.center=p.clone()
   event.support=wingForRaid(save.fronts,raid,p)
   event.volleys=0;event.backupAt=clock+.55
   spawn(['Ray','Skitter','Reaver','Harrier','Colossus','Mender','Reaver','Bloom','Ray','Skitter','Reaver','Harrier'],p,heading,clock)
   notify(event.support?'PATROL JOINED   /   AIR COVER':'INTERCEPT   /   BREAK THE RAID')
   return
  }
  if(operation==='rescue'){
   lanes.sail(byId[id],0,clock,event.plan)
   notify('RELIEF CONVOY   /   2 TO ASSIGN ESCORT')
   return
  }
  if(id==='caldera'){giant.start(clock);api.north();return}
  if(id==='race')api.north()
  if(id==='vesper')storm.reset(true)
  if(id==='hunt')spawn(['Harrier','Colossus','Skitter','Bloom','Colossus','Bloom','Skitter','Colossus','Harrier'],p,heading,clock)
  if(id==='escort'){
   sea.sail(0,clock,event.plan);sea.carrier.visible=true
  }
  if(id==='endless')wave()
  else notify(byId[id].label.toUpperCase())
 }
 function choose(choice){
  if(!event?.choosing)return
  if(choice==='leave'){finish(false,'RUN ENDED   /   WAVE '+event.wave)}
  else{
   if(choice==='repair')api.supply()
   else event[choice]++
   event.choosing=false
   wave()
  }
  api.menu('')
 }
 for(const button of document.querySelectorAll('[data-take]'))button.onclick=()=>choose(button.dataset.take)
 function roam(t){
  if(extra.deep){near=null;return}
  const was=near
  near=nearest()
  if(near&&isPort(near.id)&&!lost(near.id)&&near!==was)api.bank()
  if(near&&!save.visited.includes(near.id)){
   save.visited.push(near.id);if(!lost(near.id))save.anchor=near.id;store()
   notify('DISCOVERED   /   '+near.name.toUpperCase())
  }
  for(const v of sea.tiles){
   if(!v.shard||Math.abs(p.x-v.x-39)>11||Math.hypot(p.x-v.x-39,p.z-v.z)>11||p.y>18||save.collected.includes(v.id))continue
   save.shards++;save.collected.push(v.id)
   if(save.collected.length>300)save.collected.shift()
   api.heal(18);notify('SHARD  +1   /   HULL  +18');store()
  }
  const foes=api.foes()
  const region=zoneAt(p)
  if(region==='Survival'&&t>nextPatrol&&foes.filter(e=>range(e.o.position,p)<340).length<(isFleet(size)?80:8)){
   const number=isFleet(size)?24:8
   if(foes.length<size+96){
    for(let i=0;i<number;i++)storm.unit(foes,p,heading,t,{kind:['Ray','Skitter','Reaver','Harrier'][i%4],forward:110,side:(i%8-4)*11,entry:1.1})
   }
   nextPatrol=t+6
  }
  if(isFleet(size)){
   if(!foes.length&&t>=nextFleet){storm.deploy(foes,p,heading,t,true);nextFleet=t+10}
   return
  }
  if(foes.length&&foes.every(e=>range(p,e.o.position)>2540)){reset()}
  if(region==='Patrol'&&t>nextPatrol&&!foes.length&&places.every(v=>range(p,v)>135)){
   for(const [i,kind] of ['Skitter','Harrier','Bloom','Reaver','Harrier','Mender','Ray','Reaver'].entries())
    storm.unit(foes,p,heading,t,{kind,forward:117,side:10*(i-4),entry:1.3})
   nextPatrol=t+24
   notify('PATROL DETECTED')
  }
 }
 function convoy(t,age){
  const ship=sea.carrier
  sea.sail(age,t,event.plan)
  objective=ship.position
  if(event.health<=0){finish(false,'MERIDIAN LOST   /   RETRY AT THE STRAIT');return}
  if(age>=event.plan.duration){finish(true,'MERIDIAN SAFE   /   CROSSING COMPLETE');return}
  if(age>=event.next){
   const round=++event.index
   const count=Math.min(Math.ceil(size*.65),6+round*2)
   const kinds=Array.from({length:count},(_,i)=>i%6===4?'Bloom':i%5===3?'Skitter':'Harrier')
   spawn(kinds,ship.position,-Math.PI/2+(round%2?-.58:.58),t,1,true)
   event.next+=event.plan.duration/event.plan.waves
   notify('MERIDIAN   /   RAID '+round+' OF '+event.plan.waves)
  }
 }
 function ship(){
  return lanes.supply.visible?lanes.supply:sea.carrier.visible?sea.carrier:null
 }
 function relief(t,age){
  lanes.sail(byId[event.id],age,t,event.plan)
  objective=lanes.supply.position
  if(event.health<=0){finish(false,'SUPPLY SHIP LOST   /   RETRY AT THE BEACON');return}
  if(age>=event.plan.duration){finish(true);return}
  if(age>=event.next){
   event.index++;event.next+=event.plan.duration/event.plan.waves
   spawn(['Harrier','Harrier','Reaver','Harrier','Harrier','Skitter','Harrier','Harrier','Ray'],objective,event.index%2?-1.3:-2.1,t,1,true)
   if(event.index>1)notify('RAID   '+event.index+' / '+event.plan.waves)
  }
 }
 function strikeShip(point){
  const hull=ship()
  if(!hull||!event)return false
  const supply=hull===lanes.supply
  if(!hullContact(hull,point,supply))return false
  event.health=Math.max(0,event.health-(supply?5:3))
  api.burn(point)
  return true
 }
 function update(t,yaw){
  const dt=t-clock
  clock=t;heading=yaw;sea.stream()
  extra.step(t,dt,event)
  command.step(t,dt,event,fleetList)
  if(!event){
   const fallen=advanceFronts(save.fronts,dt,byId)
   if(fallen.length)notify('OCCUPIED   /   '+byId[fallen[0]].name.toUpperCase()+'   ·   M FOR CHART')
   fleetList=reports(save.fronts,byId)
   runPatrols(save.fronts,fleetList,byId,dt)
   if(fallen.length||t>=nextSave){nextSave=t+3;store()}
   roam(t);return
  }
  near=null
  const {id,begin}=event,age=t-begin
  if(event.won){finish(true);return}
  if(event.operation==='legend'){
   if(range(p,event.center)>500)finish(false,'LEFT HUNT')
   return
  }
  if(event.operation==='carrier'){
   if(!api.foes().length){finish(true);return}
   if(t>event.next){event.next+=4;event.health-=Math.min(20,api.foes().length*2);api.fx.boom(command.base.position,1.1)}
   if(event.health<=0||t>event.deadline||range(p,event.center)>360)finish(false)
   return
  }
  if(event.tide){
   if(range(p,byId[id])>480)finish(false,'LEFT ACTIVITY AREA')
   return
  }
  if(event.plan){
   if(!event.plan.outer&&age>=event.hazard){
    storm.lightning(p,t);event.hazard+=5.6
   }
   if(event.plan.outer&&!event.reinforced&&age>event.plan.duration*.22){
    event.reinforced=true
    if(api.foes().some(e=>e.patrolEnd&&e.command))notify('ROAMING FLEET   /   DREADNOUGHT AHEAD')
    else if(api.foes().some(e=>e.patrolEnd))notify('ROAMING FLEET   /   ENGAGING')
   }
  }
  if(event.operation==='sortie'){
   if(age>0&&!api.foes().length){
    if(event.fort>=0||event.site.kind===2||range(p,event.center)<22)finish(true)
   }
   if(event&&(t>event.deadline||range(p,event.center)>480))finish(false)
   return
  }
  if(event.operation){
   if(event.support)patrol.cover(event,t,p)
   if(event.operation==='rescue')relief(t,age)
   else if(!api.foes().length){finish(true);return}
   if(event&&range(p,objective||event.center)>480)finish(false,'LEFT ACTIVITY AREA')
   return
  }
  if(id==='caldera'){
   if(range(p,byId.caldera)>430){finish(false,'LEFT HOLLOW CALDERA');return}
   giant.step(t,dt)
   return
  }
  if(id==='escort')convoy(t,age)
  if(!event)return
  if(id==='race'){
   objective=gates[event.index]
   if(range(p,objective)<16&&p.y<25){
    event.index++
    if(event.index===gates.length){finish(true,'GATE RUN   /   '+age.toFixed(1)+' S');return}
    objective=gates[event.index]
    api.chime()
   }
   if(age>20){finish(false,'TIME UP   /   RETRY AT SLIPSTREAM');return}
  }
  if(id==='salvage'){
   let best=Infinity
   cargo.forEach((q,i)=>{
    if(event.found.has(i))return
    const d=range(p,q)
    if(d<11&&p.y<16){event.found.add(i);api.chime()}
    else if(d<best){best=d;objective=q}
   })
   if(event.found.size===cargo.length){finish(true);return}
   if(event.found.size>event.index){
    event.index=event.found.size
    spawn(['Harrier','Skitter','Bloom','Harrier'],p,yaw,t)
   }
  }
  if(id==='endless'&&!api.foes().length&&!event.choosing){
   api.settle()
   event.choosing=true
   save.best=Math.max(save.best,event.wave)
   if(!save.done.includes(id))save.done.push(id)
   store()
   $('waveClear').textContent='Cleared wave '+event.wave+'   /   Best '+save.best+'   ·   Choose a bonus for this run.'
   api.menu('reward')
   return
  }
  if(id==='hunt'&&!api.foes().length){finish(true);return}
  if(range(p,objective||byId[id])>480)finish(false,'LEFT ACTIVITY AREA')
 }
 function draw(t,yaw){
  const weather=sea.draw(t,event,save)
  lanes.draw(event?[]:fleetList,t)
  giant.draw(t)
  const op=event?.operation
  const site=event?byId[event.id]:byId[save.pin]
  const flight=!event&&tracked(save.fronts)
  const raidPoint=flight&&fleetList.find(f=>f.active&&f.target===flight.target)
  const guide=raidPoint&&range(p,flight)<65?raidPoint:flight
  const route=event?.site||(!event&&(extra.point||command.tracking))
  const tide=event?.tide,point=route||tide?.waypoint||objective||guide||site
  const planes=event?(event.support?[event.support]:[]):save.fronts.patrols
  patrol.draw(planes,t,event?.support&&event.center)
  lanes.service(t,!event,planes[0])
  const course=$('course'),prompt=$('activity')
  const n=api.foes().length,id=event?.id
  const age=t-(event?.begin||0)
  const boss=!$('bossPanel').hidden
  const goal=$('goal'),leg=$('leg'),task=$('missionTask')
  let info=''
  course.hidden=boss||range(p,point)<10||!!event&&!objective
  weather.nav={slicks:api.slicks(),point,tender:!event&&lanes.tender.position,planes:patrol.positions(),tracking:!!guide,raids:event?[]:fleetList,carrier:!!ship(),places:event?[]:places,shards:event?[]:sea.tiles.filter(v=>v.shard&&!save.collected.includes(v.id))}
  const bearing=direction(point.x-p.x,point.z-p.z,yaw)
  course.querySelector('i').style.transform='rotate('+(bearing.angle-Math.PI/2)+'rad)'
  course.querySelector('b').textContent=bearing.turn
  course.querySelector('span').textContent=(guide?(guide===raidPoint?'INTERCEPT':'PATROL'):op==='defend'?site.name.toUpperCase():op==='rescue'?'SUPPLY SHIP':id==='escort'?'MERIDIAN':id==='race'?'GATE '+(event.index+1):id==='salvage'?'CARGO':site.name.toUpperCase())+'   /   '+meters(range(p,point))
  if(id!=='vesper'){
   leg.textContent=event?.plan?event.plan.name:id==='caldera'||near?.id==='caldera'?'Hollow Caldera':weather.name
   task.textContent=op==='rescue'?'Relief convoy':op==='defend'?'Repel raid':event?site.label:near?.name||(n>200?'Enemy fleet':n?'Patrol':'Exploring')
   goal.textContent=n?'× '+n:''
  }
  if(!event){
   if(!near&&range(p,lanes.tender.position)<42)info='G   /   SUPPLY TENDER'
   if(near)info='G   /   '+(isPort(near.id)?'RESUPPLY':'START '+near.label.toUpperCase())
   const raid=threat()
   if(near?.id==='haven')info+='      ·      M   /   SEA CHART'
   if(near&&lost(near.id))info='G   /   RESCUE SUPPLY CONVOY'
   else if(raid){
    if(near)info+='    ·    B  DEFEND  '+raid.seconds+' S'
    else info='G   /   INTERCEPT RAID   ·   '+byId[raid.target].name.toUpperCase()+'   '+raid.seconds+' S'
    if(wingForRaid(save.fronts,raid,p))info+='   + AIR COVER'
   }
  }else if(op==='rescue')info='SUPPLY SHIP   '+event.health+'%    /    RAID  '+event.index+' OF '+event.plan.waves+'    /    '+Math.ceil(event.plan.duration-age)+' S'
  else if(op==='defend')info='DEFEND   '+site.name.toUpperCase()+'    /    '+n+' LEFT'+(event.support?'    /    AIR COVER  '+event.volleys:'')
  else if(id==='race')info=event.index+' / 6 GATES     '+Math.max(0,20-age).toFixed(1)+' S'
  else if(id==='salvage')info=event.found.size+' / 5 PODS    ·    SKIM CLOSE TO COLLECT'
  else if(id==='escort')info='MERIDIAN  '+event.health+'%    /    RAID '+event.index+'    /    '+Math.ceil(event.plan.duration-age)+' S'
  else if(id==='endless')info='WAVE '+event.wave+'   /   MANUAL +'+event.manual*15+'%    AUTO +'+event.auto*12+'%'
  else if(id==='hunt'){
   const count=api.foes().filter(e=>e.large).length
   info=count+' '+(count===1?'COLOSSUS':'COLOSSI')+'    /    CLEAR ALL HOSTILES'
  }
  if(tide){
   const action=tide.current
   leg.textContent=site.label
   task.textContent=action?.label||tide.bossName
   goal.textContent=action?'':tide.percent+'%'
   course.hidden=false
   course.querySelector('span').textContent=site.name.toUpperCase()+'  /  '+meters(range(p,point))
   info=action?(p.distanceTo(point)<=8?'E   /   '+action.label.toUpperCase():'GOLD MARKER   ·   E WITHIN 8 M'):tide.pattern.toUpperCase()
   if(tide.deep)info+='   /   SUBMERGED'
   else if(tide.weather.rain>.56)info+='   /   SQUALL'
  }
  if(route){
   course.hidden=range(p,point)<10
   course.querySelector('span').textContent=route.name.toUpperCase()+'  /  '+meters(range(p,point))
   if(event){
    task.textContent=route.name
    const sec=Math.max(0,Math.ceil(event.deadline-t))
    info=(n?'CLEAR HOSTILES   /   '+n+' LEFT':event.site.kind===0?'REACH SURVIVORS   /   22 M':'REACH TREASURE   /   22 M')+'   ·   '+sec+' S'
   }
  }
  const special=!event&&command.available()
  if(special&&(!near||special===route))info='G   /   '+(special===command.hq?'RESUPPLY':special.name.toUpperCase())
  command.draw(weather)
  weather.nav.command=command.markers()
  prompt.hidden=!info;prompt.textContent=info
  $('voyageHint').textContent='M   CHART    ·    '+save.visited.length+' / '+places.length+'    ·    '+save.shards+' SHARDS'+(persistent?'':'   /   UNSAVED')
  extra.draw(weather)
  if(op==='carrier')prompt.textContent='KESTREL  '+event.health+'%   /   '+n+' ATTACKERS'
  return weather
 }
 function chart(){
  save.buoy=api.buoy();save.tender={x:lanes.tender.position.x,z:-275}
  save.markers=command.markers()
  showChart(p,heading,save,event,(action,v)=>{
   if(['pin','sail','follow'].includes(action)){command.cancel();extra.cancel()}
   if(action==='abandon')finish(false)
   if(action==='follow'){
    const a=save.fronts.patrols.find(k=>k.home===v.id)||save.fronts.patrols[0]
    if(a){save.fronts.follow=a.home;store()}
   }
   if(action==='pin'||action==='sail'){save.fronts.follow=null;save.pin=v.id;store()}
   if(action==='sail'&&!event&&!lost(v.id)&&save.visited.includes(v.id))warp(v)
   api.menu('')
  },event?.id,api.slicks())
 }
 function avoid(q){
  if(!sea.carrier.visible||q.y>sea.carrier.position.y+7)return
  const c=sea.carrier.position
  const a=sea.carrier.userData.heading||0,u=Math.cos(a),v=Math.sin(a)
  const x=q.x-c.x,z=q.z-c.z,side=x*v+z*u
  if(Math.abs(x*u-z*v)<35&&Math.abs(side)<11){
   const shift=(side>=0?11:-11)-side
   q.x+=v*shift;q.z+=u*shift
  }
 }
 warp(byId[lost(save.anchor)?'haven':save.anchor])
 return {extra,command,update,draw,start,chart,avoid,strikeShip,ship,mend(n){if(event?.plan)event.health=Math.min(100,event.health+n)},breakPlate(e){if(giant.breakPlate(e,clock))event.won=true},won(){if(event)event.won=true},
  landing:q=>lanes.pad.visible&&range(q,lanes.pad.position)<13,
  battleMusic:()=>!!event&&(['carrier','defend','rescue'].includes(event.operation)||['escort','endless','vesper'].includes(event.id)),
  roaming:()=>!event,port:()=>!event&&near&&isPort(near.id)&&!lost(near.id)?near.id:null,
  safe(){return extra.deep||!event&&!!near&&isPort(near.id)&&!lost(near.id)},
  bonus(aux){return !event?.operation&&event?.id==='endless'?1+(aux?event.auto*.12:event.manual*.15):1}}
}
