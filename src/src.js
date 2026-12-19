import {payload} from './payload'
import {heavyBattery} from './heavy'
import {loadArsenal,commands,slots,active,rewards} from './arsenal.mjs'
import {oilAudio,fallAudio} from './oil-audio'
import {offlineDownload} from './offline'
import {damageStage} from './uniform'
import {samples as makeClips} from './samples'
import {soundtrack} from './soundtrack'
import {officer,recruits,dress,coiffure} from './squad'
import {deckFloor} from './tides.mjs'
import {missions,expedition,missionMenu} from './expedition'
import {graze,convert} from './defense.mjs'
import {firingRange} from './range'
import {makeOrdnance} from './ordnance'
import {turretRounds,loadMounts} from './rounds.mjs'
import {tracerField,threatDisplay,pattern,makeFalls,hostileLimit} from './barrage'
import {Gunnery,intercept} from './gunnery.mjs'
import {makeDirector,navalStep} from './naval'
import {Framing,CombatView} from './framing.mjs'
import {Aerial} from './aerial'
import {Style,ranks,honors} from './style.mjs'
import {makeBlade,cutNormal} from './blade'
import {makeWreckage} from './wreckage'
import {awareness,zoneAt} from './awareness.mjs'
import {rules,tuning} from './pressure'
import {approach,isFleet} from './horizon.mjs'
import {Plunge,parryTarget,counter} from './actions.mjs'
import {partner} from './wing'
import {locker} from './locker'
import {weapons} from './oil.mjs'
import {Combo,moves} from './combo.mjs'
import {makeEdge} from './edge'
import {makeVoyage} from './explore'
import {cycle,armorHit,skimFactor} from './voyage.mjs'
import {waveSizes} from './assault.mjs'
import {Ripples,blastRadius,recoil,driftBack,primaryPower} from './impact.mjs'
import {strikes,impactAudio,hitLabels} from './strikes'
import {rounds,links} from './rounds.mjs'
import {absorption} from './absorb'
import {overPool} from './slick.mjs'
import {crimson} from './crimson'
import {turretPair} from './escorts'
import {sites,routes} from './currents.mjs'
import {crownHit,canDispel,perfectDodge} from './torment.mjs'
import {reefs,makeTempest,setSightline} from './tempest'
import {makeEncounter} from './encounter'
import {drift} from './currents.mjs'
import {makeCurrents} from './wind'
import {AirTricks} from './tricks.mjs'
import {Chase} from './chase.mjs'
import {approaching,sea,Surfer,wake,wakes} from './surf.mjs'
import {makeStudio,springs} from './motion'
import {makeSight} from './sight'
import {trails,foamTrails} from './trails'
import * as T from 'three'
import {makeIslands} from './islands'
import {makeOcean} from './ocean'
import {makePilot} from './pilot'
import {makeRin} from './rin'
import {makeRig,makeFoe} from './rig'
import {effects} from './effects'
import {interfaceUI} from './ui'
const V=(...a)=>new T.Vector3(...a),$=id=>document.getElementById(id)
const islands=[[-52,-65,26],[65,-94,42],[-126,60,36],[116,87,24],[12,142,30],[-90,-186,62],[165,-200,58],[-232,-31,49],[230,5,30]]
const drawUI=interfaceUI(islands)
$('wind').innerHTML=Array.from({length:108},(_,i)=>{
 let d=31+Math.random()*29,w=.07+Math.random()*.22
 return '<path fill="white" opacity="'+(.13+Math.random()*.55)+'" d="M'+d+' 0L80 '+w+'V-'+w+'Z" transform="rotate('+(i*3.333)+')"/>'
}).join('')
const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}),s=new T.Scene(),c=new T.PerspectiveCamera(56,1,.08,5500)
document.body.prepend(r.domElement)
const wreckage=makeWreckage(s)
let bladeMode=false,style=new Style(),rightAt=null,guardUntil=-1,guardReady=0
const aerial=new Aerial()
let guard=false,leftAt=null,rushReady=0,counterUntil=-1,meleeUntil=0
const framing=new Framing(),combatView=new CombatView()
const guns=new Gunnery(),director=makeDirector()
function cancelInput(){
 ordering=null;wheel.hidden=true
 guns.cancel()
 guard=false;leftAt=null;counterUntil=-1
 rightAt=null;guardUntil=-1;blade.cancel();combo.flush()
}
function parry(first){
 const flipped=convert(shots,p.clone().add(V(0,2,0)),contacts(),first)
 guardUntil=-1;counterUntil=t+.72
 style.hit(t,'Parry',true);en=Math.min(100,en+15)
 blade.impact(t,65);fx.pulse(p,12,0xffd260,.36);sound(1260,.19)
 message(flipped?'PARRY   /   '+flipped+' RETURNED':'PERFECT PARRY   +15 BOOST',.9)
}
const combo=new Combo(),edge=makeEdge(s)
const up=V(0,1,0),clip=T.MathUtils.clamp
let renderScale=1,samples=0,windowTime=0
document.addEventListener('visibilitychange',()=>{last=performance.now();samples=windowTime=0})
const prefs={monitor:false,wear:true,voice:75,music:38,ocean:34,effects:85,adaptive:true,wideView:true,aerialView:true,numbers:true,blood:2,dynamic:true,sensitivity:2,quality:1,sound:true,shake:true}
try{Object.assign(prefs,JSON.parse(localStorage.tideSettings||'{}'))}catch{}
function resize(){
 let ratio=Math.min([.85,1.3,2][prefs.quality],devicePixelRatio,Math.sqrt([870000,2200000,4400000][prefs.quality]/(innerWidth*innerHeight)))
 r.setPixelRatio(ratio*(prefs.adaptive?renderScale:1));r.setSize(innerWidth,innerHeight)
 c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()
}
onresize=()=>{resize();photoDirty=true};resize()
s.fog=new T.Fog(0xafe2ff,1350,2580)
s.add(new T.HemisphereLight(0xffffff,0xabcfff,2))
const sun=new T.DirectionalLight(0xfff0d9,2.3);sun.position.set(-4.5,7.5,-5);s.add(sun)
const azure=new T.Group()
s.add(azure)
let world=null,worldSetup=false,skimUntil=0,scrollAt=-1
let batteries=null,assault=false
let squall=0,storm=null,rain=null,evaded=false,hurtUntil=0
const blood=crimson(),archipelago=makeIslands(azure,islands),ocean=makeOcean(s,r,c,islands,blood)
const windColumns=makeCurrents(s)
const pilot=new T.Group(),body=new T.Group(),p=pilot.position
// Keep the gameplay origin at water level and rotate the costume and rig
// together around the torso. The camera stays on the unrotated parent.
const tricks=new AirTricks(),pivot=new T.Group(),offset=new T.Group()
pivot.position.y=1.95;offset.position.y=-1.95
pilot.add(pivot);pivot.add(offset);offset.add(body);s.add(pilot)
const loadout=new T.Group()
body.add(loadout)
const foam=foamTrails(s,sea),streaks=trails(s),fx=effects(s)
const ordnance=makeOrdnance(s,fx)
const blade=makeBlade(s,fx,sound)
const drawBullets=tracerField(s),warnings=threatDisplay(),falls=makeFalls(s,fx,wreckage,(q,heavy)=>fallSounds.impact(q,heavy,p))
let volleyIndex=0,teamReady=0,mixedReady=0,lastStrike=-10,lastBlade=false
const teams=new Map()
const suction=absorption(s,fx,sound)
const bursts=strikes(s,c),impacts=impactAudio(),points=hitLabels(c),ripples=new Ripples()
const roster={...recruits,
 rin:{create:makeRin,name:'Rin',number:'12',unit:'Sea Rescue'},
 kai:{create:makePilot,name:'Kai',number:'07',unit:'Pelagic Division'}
}
let selected,pose,rig
function selectPilot(id){
 if(!roster[id])return
 const pilot=roster[id]
 if(!pilot.model){
    const model=new T.Group(),gear=new T.Group()
    body.add(model);loadout.add(gear)
    Object.assign(pilot,{model,gear,animate:pilot.create(model),fly:makeRig(gear,id==='rin')})
 }
 for(const entry of Object.values(roster))if(entry.model)entry.model.visible=entry.gear.visible=entry===pilot
 selected=id;pose=pilot.animate;rig=pilot.fly
 document.body.classList.toggle('rescue',id==='rin')
 $('pilotname').textContent=id.toUpperCase()
 $('serial').textContent='PILOT　 /　 '+pilot.number
 $('division').textContent=pilot.unit.toUpperCase()
 $('fleet').textContent=pilot.unit
 $('hullPilot').textContent=pilot.name+'　/　Hull'
 $('callsign').textContent=id.toUpperCase()
 document.querySelectorAll('[data-pilot]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.pilot===id)))
 if(world)applyStyle(world.extra.profile())
 if(id==='rin'||id==='kai')try{localStorage.tidePilot=id}catch{}
}
function applyStyle(profile){
 const pilot=roster[selected]
 dress(pilot,profile.look)
 if(profile.hair||pilot.styles)coiffure(pilot,profile.hair||0,profile.look[0])
}
let firstPilot='rin'
try{if(localStorage.tidePilot==='kai')firstPilot='kai'}catch{}
selectPilot(firstPilot)
$('sizes').innerHTML=waveSizes.map(n=>'<button data-choice="size" value="'+n+'">'+n+'</button>').join('')
const catalog=key=>key==='automatic'?turretRounds:rounds
const sortie={pilot:firstPilot,size:1024,guns:0,arsenal:loadArsenal(),primary:'pulse',automatic:'pulse'}
try{
 const saved=JSON.parse(localStorage.tideAssault)
 if(waveSizes.includes(saved.size))sortie.size=saved.size
 sortie.arsenal=loadArsenal(saved.arsenal||{})
 for(const key of ['primary','automatic'])if(Object.hasOwn(catalog(key),saved[key]))sortie[key]=saved[key]
 sortie.mounts=loadMounts(saved.mounts,sortie.automatic)
}catch{}
sortie.mounts??=loadMounts(null,sortie.automatic)
try{
 const clears=Number(localStorage.tideClears49)||0
 sortie.arsenal.drops.forEach((_,i)=>{if(clears&(1<<i))sortie.arsenal.drops[i]=true})
}catch{}
const kit=locker(s,sortie,()=>menu('')),oil=kit.oil
let trainingHull=oil.hull,reward='',rewardUntil=0,bonusUntil=0,slowUntil=0
const stat=i=>oil.levels[i]
function settle(){
 const prize=oil.settle()
 if(prize){reward=prize;rewardUntil=t+4}
 kit.save()
}
function harvest(all=false){
 const pools=[]
 const amount=oil.collect(all?null:p,pools)
 if(!amount){if(!all)message(oil.pending?'MOVE WITHIN 70 M OF A SLICK':'NO BLOOD OIL NEARBY');return}
 if(!all){
  suction.begin(pools,t,p,prefs.blood)
  if(prefs.blood)oilSounds.draw(pools)
 }
 blood.refresh();reward='+'+amount+' BLOOD OIL   /   '+(all?'BANKED':'ABSORBED')
 rewardUntil=t+2.3;kit.save();if(all||!prefs.blood)sound(1040,.25)
 if(end)$('receipt').textContent=reward+'   /   '+oil.wallet+' BANKED'
}
window.addEventListener('pagehide',()=>kit.save())
for(const key of ['primary','automatic']){
 const select=$(key)
 for(const [id,round] of Object.entries(catalog(key)))select.add(new Option(round.name,id))
 select.value=sortie[key]
 select.onchange=()=>{sortie[key]=select.value;if(key==='automatic')sortie.mounts.fill(select.value);configure()}
}
function configure(){
 $('automatic').disabled=sortie.guns===0
 $('rigLevel65').textContent='RIGGING '+stat(4)+'   /   '+sortie.guns+' AUTO TURRETS   ·   L TO TRAIN IN GAME'
 for(const key of ['primary','automatic']){
  const item=catalog(key)[sortie[key]]
  $(key).style.borderColor='#'+item.color.toString(16).padStart(6,'0')
  $(key+'Info').textContent=key==='automatic'&&new Set(sortie.mounts.slice(0,sortie.guns)).size>1?'Mixed mounts · Q to edit in battle':item.info
 }
 document.querySelectorAll('[data-choice]').forEach(btn=>{
  btn.setAttribute('aria-pressed',String(sortie[btn.dataset.choice])===btn.value?'true':'false')
 })
 $('brief').textContent=worldSetup?'Explore 16 beacons. M opens the chart. 9 opens the Atlas. I opens Fleet Command. G starts a mission.':'Torment · Fight two overlapping waves. Defeat Vesper to end the assault.'
 $('sizeLabel').textContent=worldSetup?'FLEET SIZE  /  CROWN RIFT & SURVIVAL':'ACTIVE ENEMIES'
 $('deployAssault').textContent=worldSetup?'SET SAIL　❯❯':'DEPLOY　❯❯'
 $('sizeLabel').title='Fleet size controls the number of enemies deployed'
 if(isFleet(sortie.size)){
  $('brief').textContent=worldSetup?'M opens the chart. 9 opens the Atlas. I opens Fleet Command. G starts missions.':'Hunt the gold-ringed Dreadnoughts to draw Vesper into the battle. Defeat Vesper to win.'
  $('sizeLabel').textContent=worldSetup?'OPEN SEA & CROWN RIFT':'ENEMIES IN THE FLEET'
 }
 $('waveHint').innerHTML=isFleet(sortie.size)?'Hold V for melee. 3,072 enemies is the most demanding setting.':worldSetup?'Start at Azure Haven or your last saved beacon.':sortie.size>48?'Hit <b>lime Blooms</b> to detonate nearby enemies.':'Choose 96 or 144 to face explosive Blooms.'
 $('sizeLabel').textContent+=' · '+(sortie.size<=48?'LIGHT':sortie.size<=144?'MEDIUM':sortie.size===1024?'DENSE':'EXTREME')
 $('role').textContent=sortie.pilot==='kai'?'Kai · Automatic fire builds extra stagger.':'Rin · Select Defensive to intercept incoming shots.'
}
document.querySelectorAll('[data-choice]').forEach(btn=>btn.onclick=()=>{
 const key=btn.dataset.choice
 sortie[key]=key==='pilot'?btn.value:Number(btn.value)
 configure();sound(550)
})
document.querySelectorAll('[data-pilot]').forEach(btn=>btn.onclick=()=>{
 selectPilot(btn.dataset.pilot);sound(582,.1)
})
let previewWear=0
$('wear55').onclick=()=>{
 previewWear=(previewWear+1)%4
 $('wear55').textContent='Hull preview · '+[100,75,50,25][previewWear]+'%'
}
$('studioPlay').onclick=()=>{studio.close();launch(true)}
const sight=makeSight(c,r.domElement),ease=springs()
let foes=[],shots=[],fleetNear=null
// Keep all ships in the world. Restrict expensive per-step searches to
// those now in range. Distant player projectiles still test the full field.
const travel=V()
const contacts=()=>fleetNear||foes
const responders=()=>world?contacts().filter(e=>!e.cloaked&&(!world.roaming()||e.angry)):contacts()
for(let [x,z] of [[0,-49],[-106,-98],[108,-33],[63,114],[-90,135],[0,-225]]){
 const boss=z==-225,o=new T.Group(),animate=makeFoe(o,boss)
 o.position.set(x,boss?6:3,z);s.add(o)
 if(boss)o.scale.setScalar(2.6)
 let h=boss?460:120
 foes.push({o,animate,x,z,boss,h,max:h,heat:0,stun:0,cd:2})
}
const studio=makeStudio(c,body,loadout,foes)
$('viewpilot').onclick=()=>{studio.open();last=performance.now();sound(690,.17)}
const gameplayCamera=c.clone()
let focus=false,zoom=0,hover=null,turnSpeed=0,lookX=0,lookY=0,fireQueued=false,salvoQueued=false,landing=0
let keys={},yaw=.027,hp=oil.hull,en=100,rep=3,target,auto=false,started=false,pause=false,end='',dash=0,dir=V(),vel=V(),cool=[0,0,0],flash=0,t=0,audio
let intro=0,photoDirty=true,shotRequested=false,pitch=.027,elapsed=0
let notice='',ttl=0,shake=0,boost=0,side=1,page='',photo=false,hidden=false,spin=0,tilt=.12,radius=6,last=performance.now(),sway=0,fov=56
const baseSpeed=33, cruiseSpeed=56, burstTime=.32
const chase=new Chase()
const surf=new Surfer()
let campaign=null,range=null,grazeUntil=0,grazeCount=0
let practice=false,water=sea(0,0,0),wakeIndex=0,camHeight=0,carving=0,duckMix=0
const plunge=new Plunge()
let wing
let skimTap=false
const diving=()=>plunge.active?!plunge.skim:!surf.grounded&&surf.vy<0&&(!keys.Space||en<1)&&!surf.pullout&&!skimTap
function evade(){
 if(evaded)return
 heavyBank.gain(12);evaded=true;slowUntil=t+.32;world?.extra.gain(16);en=Math.min(100,en+20);sound(930,.14)
 if(!surf.grounded&&tricks.start(keys,selected,false,Math.max(2,p.y-water.h))){
  surf.vy=Math.max(16,surf.vy);bonusUntil=t+3;slowUntil=t+.32
  message('AIR DODGE   /   OVERDRIVE',.78)
 }else message('PERFECT DODGE   /   BOOST',.76)
}
let exhausted=false,boostBlend=0,mouseDX=0,mouseDY=0,turnLean=0
const free=()=>started&&!pause&&!photo&&!end
const captured=()=>document.pointerLockElement===r.domElement
let releasing=false
function release(){
 mouseDX=mouseDY=0
 if(captured()&&!releasing){releasing=true;document.exitPointerLock()}
}
function capture(){
 if(!free()||captured()||!r.domElement.requestPointerLock)return
 try{r.domElement.requestPointerLock()?.catch(()=>{})}catch{}
}
document.addEventListener('pointerlockchange',()=>{
 mouseDX=mouseDY=0
 if(captured()){releasing=false;if(!free())release()}
 else if(releasing){releasing=false;if(free())capture()}
 else if(free())menu('menu')
})
// Pointer lock supports endless turns. Embedded browsers can also send ordinary relative moves.
document.addEventListener('mousemove',e=>{
 if(!free()||intro||(!captured()&&e.target!==r.domElement))return
 if(!Number.isFinite(e.movementX+e.movementY))return
 if(ordering){ordering.x+=e.movementX;ordering.y+=e.movementY;updateWheel();return}
 mouseDX+=e.movementX
 mouseDY+=e.movementY
})
function audioContext(){
 if(!audio){
  audio=new AudioContext()
  audio.fxOutput=audio.createGain()
  audio.fxOutput.connect(audio.destination)
  audio.fxOutput.gain.value=prefs.sound?prefs.effects/100:0
 }
 return audio
}
function saveSettings(){
 clips.mix()
 if(audio)audio.fxOutput.gain.setTargetAtTime(prefs.sound?prefs.effects/100:0,audio.currentTime,.02)
 try{localStorage.tideSettings=JSON.stringify(prefs)}catch{}
}
const score=soundtrack(prefs,audioContext,saveSettings)
const clips=makeClips(prefs,audioContext,score.duck)
const oilSounds=oilAudio(clips.oil)
const fallSounds=fallAudio(clips.hit)
const arsenal=sortie.arsenal,heavyBank=heavyBattery(s,fx,clips,sound,message)
let ordering=null,lastBars=""
const wheel=$('ordersWheel')
wheel.innerHTML=commands.map((name,i)=>'<b style="left:'+(50+40*Math.sin(i*Math.PI/4))+'%;top:'+(50-40*Math.cos(i*Math.PI/4))+'%">'+name+'</b>').join('')+'<span>RELEASE T<br>GROUP ORDER</span>'
function chooseOrder(order){
 arsenal.command=order
 message(commands[order].toUpperCase()+'  /  '+sortie.guns+' MOUNTS',.84)
 kit.save();sound(730,.09)
}
function endOrder(){
 if(!ordering)return
 chooseOrder(wheel.hidden?(arsenal.command+1)%commands.length:ordering.id)
 wheel.hidden=true;ordering=null
}
function updateWheel(){
 if(!ordering||performance.now()-ordering.when<220)return
 wheel.hidden=false
 const {x,y}=ordering
 if(Math.hypot(x,y)>9)ordering.id=(Math.round(Math.atan2(x,-y)*4/Math.PI)+8)%8
 wheel.querySelectorAll('b').forEach((b,i)=>b.classList.toggle('on',i===ordering.id))
}

let nextCue=0
function sound(f,len=.08,vol=.045){
 if(!prefs.sound)return
 try{
 audioContext()
 if(audio.state==='suspended')audio.resume()
 let a=audio.createOscillator(),g=audio.createGain(),n=audio.currentTime
 a.connect(g);g.connect(audio.fxOutput);a.frequency.value=f;a.frequency.exponentialRampToValueAtTime(40,n+len);g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.001,n+len);a.start();a.stop(n+len)
 }catch{}
}
function settings(){
 $('perf52').hidden=!prefs.monitor
 let options=[['monitor','Performance monitor · 0',prefs.monitor?'On':'Off'],['wear','Uniform damage',prefs.wear?'On':'Off'],['quality','Graphics quality',['Performance','High','Ultra'][prefs.quality]],['sensitivity','Mouse sensitivity',['50%','75%','100%','125%','150%'][prefs.sensitivity]],['wideView','Wide shooting camera',prefs.wideView?'On':'Off'],['adaptive','Adaptive resolution',prefs.adaptive?'On':'Off'],['dynamic','Dynamic camera',prefs.dynamic?'On':'Off'],['shake','Camera shake',prefs.shake?'On':'Off'],['numbers','Damage numbers',prefs.numbers?'On':'Off'],['blood','Enemy blood',['Off','Reduced','Full'][prefs.blood]],['sound','Master sound',prefs.sound?'On':'Off']]
 $('prefs').innerHTML=options.map(([k,n,v])=>'<div class="row">'+n+'<button data-opt="'+k+'">‹　'+v+'　›</button></div>').join('')
 $('waves').setAttribute('d',prefs.sound?'M15 8q4 4 0 8m3-11q7 7 0 14':'M15 9l6 6m0-6-6 6')
 saveSettings();score.settings()
}
settings()
function menu(name){
 score.menu(name,started);clips.pause(!!name)
 $('locker').hidden=name!=='locker'&&name!=='levels'
 if(name==='locker'||name==='levels'){
  kit.show(name==='levels',world?.port()==='haven',selected)
  $('sheet').scrollTop=0
 }
 if(page==='levels')hp=Math.min(oil.hull,hp+Math.max(0,oil.hull-trainingHull))
 if(name==='levels')trainingHull=oil.hull
 cancelInput();page=name;pause=!!name;keys={};surf.cancel();fireQueued=salvoQueued=false
 if(!free())release();else capture()
 r.domElement.style.cursor=!started||pause||photo?'':'none';$('panel').hidden=!pause
 for(let k of ['atlas52','command51','missions49','menu','prefs','keys','sortie','chart','reward','passage','pressure'])$(k).hidden=k!==name
 $('back').hidden=name==='reward'||!!end&&name==='menu'
 $('label').textContent=name==='missions49'||campaign?'TIDEBREAK　/　SEVEN TIDES':world||name==='sortie'&&worldSetup?'TIDEBREAK　/　OPEN WORLD':name==='sortie'||storm?'TIDEBREAK　/　TORMENT':'TIDEBREAK　/　AZURE REACH'
 if(name==='sortie'){sortie.pilot=selected;configure()}
 if(name==='missions49')missionMenu($('missions49'),startMission)
 if(name==='chart')world.chart()
 if(name==='command51')world.command.panel()
 if(name==='atlas52')world.extra.panel()
 if(name==='pressure')tuning()
 $('receipt').hidden=!end
 $('receipt').textContent=(end==='Hull lost'?'BLOOD OIL LOST':reward)+'   /   '+oil.wallet+' BANKED'
 $('heading').textContent=name==='atlas52'?'Atlas':name==='command51'?'Fleet Command':name==='missions49'?'Seven Tides':name==='pressure'?'Enemy awareness':name==='levels'?'Pilot training':name==='locker'?'Rig loadout':name==='passage'?'Choose a crossing':name==='reward'?'Wave cleared':name==='chart'?'Sea chart':name==='sortie'?(worldSetup?'Open World':'Fleet Assault'):name==='menu'?end||'Paused':name==='prefs'?'Settings':'Controls'
 $('action').textContent=end&&campaign&&end!=='Hull lost'?(campaign.index===6?'Replay campaign':'Next mission'):end?'Retry':'Resume'
 $('hud').hidden=hidden||!started||photo||pause||intro>0
 $('photo').hidden=!photo||hidden||pause
 last=performance.now()
}
function close(){
 if(page==='reward')return
 if(['atlas52','command51','pressure','passage','chart','locker','levels'].includes(page)){menu('');return}
 if(page&&page!=='menu')menu(started?'menu':'')
 else if(!end)menu('')
}
const wideView=()=>combatView.mix>.5
const startPitch=()=>wideView()?-.10:.085
function readyCamera(){
 c.clearViewOffset()
 placeCamera()
 body.position.y=.17;rig(0)
}
function launch(cinematic=false){
 if(started||pause)return
 if(!practice&&!batteries)equipTeam()
 combatView.reset()
 if(!practice)pitch=startPitch()
 clips.pause(false);clips.ready();p.y=camHeight=water.h;started=true;readyCamera();capture();intro=cinematic?3.18:0;$('splash').hidden=true;$('hud').hidden=intro>0
 last=performance.now();sound(850,.45)
 $('veil').style.transition='none';$('veil').style.opacity=.93
 $('veil').getBoundingClientRect();$('veil').style.transition='opacity .4s';$('veil').style.opacity=0
}
function full(){
 if(document.fullscreenElement)document.exitFullscreen()
 else document.documentElement.requestFullscreen?.().catch(()=>{})
}
$('freeSurf').onclick=()=>{
 practice=true;pitch=.205
 for(const e of foes)e.o.visible=false
 foes=[]
 document.body.classList.add('practice')
 $('mission').innerHTML='<small>Free Surf　/　Azure Reach</small><div>Best chain　<span id="goal"></span></div>'
 $('hint').innerHTML='<kbd>Space</kbd> Charge &amp; release　 Auto glide　 Auto dive　 <kbd>Shift</kbd> Air roll'
 launch(false)
}
$('training48').onclick=()=>{
 for(const e of foes)s.remove(e.o)
 range=firingRange(s,fx);foes=range.targets.slice()
 $('hint').innerHTML='Q  LOADOUT　 /　 R  RESET　 /　 X  LOCK'
 equipTeam();launch(false)
}
function startMission(index,drill=false){
 menu('')
 for(const e of foes)s.remove(e.o)
 foes=[];azure.visible=false
 for(const [i,a] of islands.entries()){a[0]=800+i*90;a[1]=-800}
 rain=makeTempest(s,true)
 campaign=expedition(index,s,p,()=>foes,()=>shots,fx,message,drill,makeRin,makePilot)
 if(drill){range=firingRange(s,fx);for(const e of range.targets)s.remove(e.o);range.targets.length=0}
 equipTeam();launch(false)
}
function equipTeam(){
 const mode=wing?.mode||1
 wing?.show(false);batteries?.hide()
 if(!teams.has(selected)){
  const other=roster[selected==='rin'?'kai':'rin']
  const ally=!assault?null:partner(s,other,fx,damage,message,partnerShot)
  const turrets=turretPair(rig,10,selected==='rin',sound)
  rig.payload=payload(rig,selected==='rin')
  teams.set(selected,{ally,turrets})
 }
 const team=teams.get(selected)
 wing=team.ally;batteries=team.turrets;wing?.show(true);wing?.order(mode,true)
}
function changePilot(){
 const third=world?.command.state.crew??-1
 const next=selected==='kai'?'rin':selected==='rin'&&third>=0?['mira','aya','sol'][third]:'kai'
 selectPilot(next);sortie.pilot=next
 if(!practice)equipTeam()
 fx.pulse(p,6,0x97ffff,.32);sound(860,.14);message(next.toUpperCase()+'   /   IN COMMAND',.86)
}
function jointAttack(){
 if(!wing){message('PARTNER   /   OPEN WORLD OR FLEET ASSAULT');return}
 if(t<teamReady){message('PARTNER   /   '+Math.ceil(teamReady-t)+' S');return}
 const group=responders().filter(e=>e.h>0&&!e.shielded&&dist(e)<165).slice(0,10)
 if(!group.length){message('NO TARGETS IN RANGE');return}
 const rescue=selected==='rin'
 if(rescue){
  for(const b of shots)if(b.enemy&&b.o.position.distanceToSquared(p)<50**2)b.life=0
  fx.pulse(p,50,0x99ffff,.6)
 }
 for(const [i,e] of group.entries()){
  const k=i%2?1:-1
  for(const muzzle of [wing.socket(k),rig.socket(-k)]){
   const tip=intercept(muzzle,e.o.position,e.velocity)
   for(const spread of [-.012,0,.012]){
    const goal=tip.clone().sub(muzzle).applyAxisAngle(up,spread).add(muzzle)
    stream(muzzle,goal,rescue?8:13,rescue?0x44ffea:0xffc859)
   }
  }
 }
 teamReady=t+12;fx.link(wing.socket(1),rig.socket(-1),0xffdf75)
 sound(rescue?870:370,.38);message(rescue?'TWIN TIDE   /   COVER FIRE':'TWIN TIDE   /   CROSSFIRE',1.15)
}
function startTorment(cinematic,large=false,open=false){
 if(started||pause)return
 azure.visible=open
 for(const e of foes)s.remove(e.o)
 foes=[]
 if(!open){
 islands.splice(0,islands.length,...reefs)
 // Keep the route geometry, radar and wind field together across the new reefs.
 for(const point of sites){point[0]+=35;point[1]-=28}
 for(const route of routes){route.x+=35;route.b+=35;route.z-=28;route.c-=28}
 }
 rain=makeTempest(s,open)
 document.body.classList.add('torment')
 $('mission').innerHTML='<small>Torment　/　<span id="leg"></span></small><div><span id="missionTask"></span>　<span id="goal"></span></div>'
 $('label').textContent='TIDEBREAK　/　TORMENT'
 assault=large
 if(assault){
  selectPilot(sortie.pilot)
  equipTeam()
  $('missionTask').parentNode.insertAdjacentHTML('beforeend','<b id="sunk">0 DOWN</b>')
  $('arms').querySelector('.weapon span').textContent=rounds[sortie.primary].name.toUpperCase()
  $('mission').insertAdjacentHTML('beforeend','<span id="aux"></span>')
 }
 storm=makeEncounter(s,islands,fx,sound,message,assault?sortie.size:0,open)
 if(open){
  document.body.classList.add('openSea')
  $('mission').querySelector('small').firstChild.textContent='WORLD　/　'
  $('mission').insertAdjacentHTML('beforeend','<span id="voyageHint"></span><span id="fleet51"></span><span id="drive52"></span>')
  world=makeVoyage(s,c,islands,p,storm,sortie.size,{
   menu,message,hurt:takeHit,fx,settle,bank:()=>harvest(true),slicks:()=>oil.slicks,buoy:()=>oil.buoy,
   assist(e){damage(e,22,0,true,1,{color:0x65ffde,secondary:true})},north(){yaw=0;pitch=startPitch();chase.reset()},foes:()=>foes,heal:n=>hp=Math.min(oil.hull,hp+n),
   openWater:(x,z)=>islands.every(([a,b])=>Math.abs(a-x)>36||Math.abs(b-z)>36||Math.hypot(a-x,b-z)>36),
   id:()=>selected,bolts:()=>shots,charge:()=>!!keys.Digit8,velocity:()=>vel,diving:()=>!!world?.extra.deep,
   dress:applyStyle,
   resetHeight(y){Object.assign(surf,new Surfer());vel.set(0,0,0);p.y=camHeight=y;pitch=.08;target=null;auto=false;combatView.reset()},
   execute(e){
    slowUntil=t+.42;blade.impact(t,95);fx.link(p,e.o.position,0xffde70)
    $('finish52').hidden=false;setTimeout(()=>$('finish52').hidden=true,680)
    damage(e,e.max*5,25,false,4,{melee:true,heavy:true,cross:true,normal:up,color:0xffdd64})
   },
   contacts,heading:()=>yaw,targets:responders,shoot:supportShot,
   screen(radius){for(const b of shots)if(b.enemy&&b.o.position.distanceTo(p)<radius)b.life=0},
   strike(e,n,color){damage(e,n,20,false,1,{color,secondary:true,ordnance:true})},
   rocket(e,k,origin=p){fire(origin.clone().add(V(k-2.5,3,0)),e.o.position,false,true,e);shots.at(-1).payload=85},
   pilot(index,color){
    const root=new T.Group(),girl=new T.Group(),gear=new T.Group()
    s.add(root);root.add(girl,gear)
    const animate=index===3?makePilot(girl):officer(girl,index),fly=makeRig(gear,index!==1&&index!==3)
    const halo=new T.Mesh(new T.TorusGeometry(1.35,.045,4,30),new T.MeshBasicMaterial({color}))
    halo.rotation.x=Math.PI/2;halo.position.y=.25;root.add(halo)
    return {root,animate(t){animate(t,0,0,0,0,0,0,0,{breath:Math.sin(t)});fly(t,0,0,0,0,0)}}
   },
   embark(site){
    this.move(site.x,site.z)
    campaign=expedition(site.tide,s,p,()=>foes,()=>shots,fx,message,false,makeRin,makePilot,site)
    return campaign
   },
   clear(){
    if(campaign){
     const deep=campaign.deep
     campaign.dispose();campaign=null
     if(deep)this.move(p.x,p.z)
    }
    cancelInput();guns.reset();ordnance.clear();falls.clear();heavyBank.reset();lastStrike=-10;volleyIndex=0;aerial.reset();rushReady=meleeUntil=0;framing.reset();combatView.reset();style=new Style();guardReady=0;blade.clear();wreckage.clear();suction.clear();fallSounds.clear();oil.cancel();combo.reset();plunge.reset();wing?.combo.reset();fleetNear=null
    for(const e of foes){e.h=0;s.remove(e.o)}
    for(const b of shots){b.life=0;retire(b)}
    shots=[];foes=[];ripples.pending.length=0;target=hover=null;auto=false
   },
   move(x,z){
    water=sea(x,z,t);p.set(x,water.h,z);camHeight=p.y;vel.set(0,0,0)
    Object.assign(surf,new Surfer());tricks.reset();chase.reset()
    yaw=0;pitch=startPitch();dash=boost=skimUntil=0
    cool=[0,0,0];placeCamera()
   },
   supply(){hp=oil.hull;en=100;rep=3;sound(880,.17);fx.pulse(p,6,0x81ffff)},
   chime(){sound(985,.18);fx.pulse(p,6,0xffcf63)},
   burn(q){fx.flash(q,13,0xff7431,.35);sound(170,.13)}
  })
  applyStyle(world.extra.profile())
 }else storm.spawn(foes,p,yaw,t)
 pitch=startPitch()
 launch(cinematic)
}
$('deployAssault').onclick=()=>{
 try{localStorage.tideAssault=JSON.stringify(sortie)}catch{}
 menu('');startTorment(!worldSetup,true,worldSetup)
}
$('torment').onclick=()=>startTorment(true)
$('play').onclick=()=>launch(true)
$('resume').onclick=()=>{if(end){try{sessionStorage.retryTide=campaign&&!world?'mission'+(end==='Hull lost'?campaign.index:(campaign.index+1)%7):world?'world':assault?'assault':storm?'storm':'1'}catch{}location.reload()}else close()}
$('return').onclick=()=>location.reload()
$('full').onclick=full
$('back').onclick=close
$('audio').onclick=()=>{prefs.sound=!prefs.sound;settings();sound(420)}
offlineDownload($('download'))
document.addEventListener('click',e=>{
 let btn=e.target.closest('button');if(!btn)return
 let {page:next,opt}=btn.dataset
 if(next==='sortie')worldSetup=btn.id==='voyage'
 if(next)menu(next)
 if(opt){prefs[opt]=['quality','blood'].includes(opt)?(prefs[opt]+1)%3:opt==='sensitivity'?(prefs[opt]+1)%5:!prefs[opt];settings();resize()}
 if(next||opt)sound(620,.065)
 btn.blur()
})
function message(str,life=1.2){notice=str;ttl=t+life}
function move(){return V(+!!keys.KeyD-!!keys.KeyA,0,+!!keys.KeyS-!!keys.KeyW).normalize().applyAxisAngle(up,yaw)}
function down(k){
 if(k==='Escape'&&ordering){ordering=null;wheel.hidden=true;return}
 if(page==='prefs'&&['INPUT','SELECT'].includes(document.activeElement?.tagName)&&k!=='Escape')return
 if(studio.active){
    if(k==='Escape')studio.close()
    if(k==='ArrowLeft'||k==='ArrowRight')selectPilot(selected==='rin'?'kai':'rin')
    if(k==='Enter')$('studioPlay').click()
    return
 }
 if(intro>0){intro=0;$('hud').hidden=hidden;readyCamera()}
 if(k==='KeyU'&&page==='pressure'){menu('');return}
 if(k==='KeyL'&&page==='levels'){menu('');return}
 if(k==='KeyQ'&&page==='locker'){$('equip').click();return}
 if(range&&k==='KeyF'&&free()){range.auto=!range.auto;return}
 if(k==='KeyF'&&started&&!photo&&!practice&&end!=='Hull lost'&&(!pause||page==='reward'||end)){
  if(world&&!world.roaming()&&page!=='reward'){message('FINISH THE BATTLE TO COLLECT');return}
  if(!world&&!end){message('FINISH THE BATTLE TO COLLECT');return}
  harvest(!!end||page==='reward');return
 }
 if(page==='passage'&&(k==='Digit1'||k==='Digit2')){
  world.start(false,k==='Digit1'?'squall':'outer');menu('');return
 }
 if(world&&k==='Digit9'&&!end&&!photo&&(!page||page==='atlas52')){menu(page?'':'atlas52');return}
 if(k==='Digit0'){prefs.monitor=!prefs.monitor;$('perf52').hidden=!prefs.monitor;saveSettings();return}
 if(world&&free()&&(['Digit5','Digit6','Digit7'].includes(k)||k==='KeyE'&&(!campaign||!campaign.current))){world.extra.key(k);return}
 if(world&&k==='KeyI'&&!end&&!photo&&(!page||page==='command51')){menu(page?'':'command51');return}
 if(world&&k==='KeyO'&&free()&&!world.extra.deep){world.command.fire(t,campaign?.deep);return}
 if(world&&k==='KeyM'&&!end&&!photo&&(!page||page==='chart')){
  menu(page?'':'chart');return
 }
 if(world&&(k==='KeyG'||k==='BracketRight')&&free()){world.start(k==='BracketRight');return}
 if(k==='Escape'||k==='KeyP'){
  if(photo){photo=false;c.copy(gameplayCamera);resize();menu('')}
  else if(page)close()
  else if(started)menu('menu')
  return
 }
 if(end){if(k==='Enter'&&page==='menu')$('resume').click();return}
 if(pause)return
 if(!started){if(!['Enter','KeyW','Space'].includes(k))return;launch();if(k!=='KeyW')return}
 if(k==='KeyH'){hidden=!hidden;$('hud').hidden=hidden||photo;$('photo').hidden=!photo||hidden;return}
 if(k==='KeyU'&&world&&!photo){menu('pressure');return}
 if(k==='KeyY'){
  if(!photo)gameplayCamera.copy(c);else{c.copy(gameplayCamera);resize()}
  photo=!photo;spin=yaw+2.75;tilt=.093;radius=6.1;photoDirty=true;menu('')
  return
 }
 if(photo){
   if(k==='KeyC'){photoDirty=true;shotRequested=true}
   return
 }
 if(campaign&&k==='KeyE'){
  if(campaign.use(()=>rep++)){Object.assign(surf,new Surfer());vel.set(0,0,0);camHeight=p.y;yaw=0;pitch=.085;combatView.reset()}
  return
 }
 if(range){
  if(k==='KeyI'&&!world){
   range.unlimited=!range.unlimited;heavyBank.ready.fill(0)
   message('FREE RELOAD   /   '+(range.unlimited?'ON':'OFF'));return
  }
  if(k==='KeyN'&&!campaign){range.pattern=(range.pattern+1)%3;message(['PATROL','FORMATION','EVASIVE'][range.pattern]);return}
  if(k==='KeyG'){range.fire=!range.fire;return}
  if(k==='KeyR'){
   for(const b of shots)retire(b)
   shots.length=0;range.reset();kit.stats65.fill(0);heavyBank.reset();campaign?.reset();ordnance.clear();aerial.reset();combo.reset();blade.clear();plunge.reset();cancelInput()
   target=hover=null;auto=false;en=100;hp=oil.hull;dash=0;vel.set(0,0,0);cool=[0,0,0];guns.reset()
   p.set(0,sea(0,0,t).h,0);camHeight=p.y;yaw=0;pitch=.02;keys={};Object.assign(surf,new Surfer())
   message('RANGE RESET',.6);return
  }
 }
 if(k==='Tab'){changePilot();return}
 if(k==='KeyN'&&!practice){jointAttack();return}
 if(wing&&/^Digit[1-4]$/.test(k)){wing.order(+k.slice(-1));sound(555);return}
 if(k==='KeyQ'&&!practice){menu('locker');return}
 if(k==='KeyL'){menu('levels');return}
 if(k==='KeyB'&&!practice){if(range?.unlimited)heavyBank.gain(100);heavyBank.activate(t,stat(4));return}
 if(k==='BracketLeft'&&!practice&&!bladeMode){guns.pending.push({type:'torpedo'});return}
 if(k==='KeyT'&&!practice){
  ordering={x:0,y:0,id:arsenal.command,when:performance.now()}
  return
 }
 if(k==='Space'&&!plunge.active&&surf.canSkim(p.y-water.h)){skimTap=true;return}
 if(k==='Space')surf.press()
 if(practice&&k==='KeyB'){
   tricks.reset();chase.reset();yaw=.027;pitch=.205;vel.set(0,0,0);dash=boost=0;en=100
   Object.assign(surf,new Surfer(),{best:surf.best})
   water=sea(0,0,t);p.set(0,water.h,0);camHeight=p.y
   message('BACK AT AZURE REACH');return
 }
 if(practice&&['KeyX','KeyZ','KeyC','KeyJ','KeyK','m0','m2'].includes(k))return
 if(!practice&&!bladeMode){
  if(k==='m0'||k==='m2'){
   guns.press(k==='m0'?'L':'R',t)
   if(guns.chord){fireQueued=false;return}
  }
 }
 if(k==='m2'&&bladeMode&&(keys.ShiftLeft||keys.ShiftRight)&&dash>0&&!plunge.active){
  dash=0;vel.set(0,0,0);blade.clearAttack();combo.reset();combo.queue(t,'F');return
 }
 if(k==='m2'&&bladeMode){
  if(!plunge.active&&!tricks.active){
   rightAt=t
   if(t>=guardReady){guardUntil=t+.17;guardReady=t+.52}
  }
  return
 }
 const bladeClick=k==='m0'&&bladeMode
 if(bladeClick&&keys.Space&&surf.grounded&&!tricks.active){
  surf.cancel();keys.Space=false;combo.reset();combo.queue(t,'U');return
 }
 if(bladeClick&&t<counterUntil){
  counterUntil=-1;combo.reset();combo.queue(t,'B');return
 }
 if((k==='KeyV'||bladeClick)&&blade.busy(t))return
 if((k==='KeyV'||bladeClick)&&!practice&&!plunge.active){
  if(wing&&t<wing.combo.until){
   const move=wing.follow(t,selected,p,contacts(),shots,world?.ship(),rig.socket(1))
   if(move.rescue){hp=Math.min(oil.hull,hp+14);world?.mend(14)}
   else en=Math.min(100,en+20)
   sound(move.rescue?1050:425,.37);shake=.1
   return
  }
  const execute=!bladeClick&&!surf.grounded&&contacts().find(e=>e.h>0&&e.fly&&e.stun>0&&!e.boss&&!e.titan&&dist(e)<27)
  if(execute){
   fx.link(p,execute.o.position,0xffc653);fx.pulse(execute.o.position,16,0x80fff3)
   damage(execute,execute.h,20,false,2,{heavy:true,melee:true});message('AERIAL FINISH',1);return
  }
  if(!bladeClick&&!surf.grounded&&!tricks.active&&plunge.begin(t,p,water,contacts(),yaw,target)){
   combo.reset();dash=0;surf.vy=Math.min(-28,surf.vy);sound(350,.28)
   fx.pulse(p,9,0xffd572,.35)
  }else combo.queue(t)
 }
 if(bladeClick){keys.blade=true;leftAt=t;return}
 if(k==='KeyX'||k==='m1'){
  auto=!auto
  target=auto?hover:null
  message(auto?'TARGET LOCK':'FREE LOOK',.81)
  return
 }
 keys[k]=true
 if(k==='KeyZ'){focus=!focus;$('zoomed').textContent=focus?'FOCUSED':'FOCUS';sound(focus?660:350)}
 if(k==='m0'||k==='KeyJ')fireQueued=true
 if(k==='KeyK')salvoQueued=true
 if(k==='KeyR'&&rep&&hp<oil.hull){hp=Math.min(oil.hull,hp+45);rep--;sound(900);message('HULL RESTORED');fx.pulse(p.clone().add(V(0,1,0)),4,0x8affff)}
 if(k.startsWith('Shift')&&en>=20&&dash<=0){
  dir=move();if(!dir.length())dir.set(-Math.sin(yaw),0,-Math.cos(yaw))
  dash=burstTime;evaded=false
  if(bladeMode&&!plunge.active&&!tricks.active){
   rightAt=null;combo.reset();blade.dash(t,dir,burstTime);sound(570,.18)
  }
  // A successful sidestep can prevent contact entirely. Test the projected
  // close pass before applying the displacement, once per incoming shot.
  if(!surf.grounded){
   const threat=shots.find(b=>{
    if(!b.enemy||b.life<=0||b.evaded)return false
    const rel=p.clone().add(V(0,2,0)).sub(b.o.position)
    const d=b.v.clone().sub(vel),eta=rel.dot(d)/Math.max(1,d.lengthSq())
    return eta>0&&eta<.18&&rel.addScaledVector(d,-eta).lengthSq()<1.85**2
   })
   if(threat)threat.evaded=true
   if(practice||threat)evade()
  }en-=20;clips.hit('dash',.31,.4)
  fx.pulse(p.clone().add(V(0,.35,0)),6,0xb3ffff,.36)
 }
}
onkeydown=e=>{
 if(e.code==='Tab'&&free())e.preventDefault()
 if(e.target instanceof HTMLButtonElement&&(e.code==='Enter'||e.code==='Space'))return
 if((page==='prefs'||page==='locker')&&['INPUT','SELECT'].includes(e.target.tagName)&&!['Escape','KeyQ'].includes(e.code))return
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
 if(e.code==='KeyT'&&free())e.preventDefault()
 if(e.code==='KeyX'&&e.altKey&&auto&&free()){
  e.preventDefault()
  const next=cycle(contacts(),target,1,p,v=>v.clone().project(c))
  if(next)target=next
  return
 }
 if(!e.repeat)down(e.code)
}
onkeyup=e=>{
 if(e.code==='KeyT')endOrder()
 if(e.code==='Space'&&keys.Space&&free())surf.release()
 keys[e.code]=false
}
onpointerdown=e=>{
 if(e.target!==r.domElement)return
 if(studio.active||photo){r.domElement.setPointerCapture(e.pointerId);return}
 if(!started||pause||end)return
 capture()
 if(e.pointerType!=='mouse'&&e.button!==1)down('m'+e.button)
}
// Mouse down also fires when a second button is pressed during a drag.
r.domElement.addEventListener('mousedown',e=>{
 if(!free()||studio.active||practice)return
 if(e.button===1)e.preventDefault()
 down('m'+e.button)
})
function releaseButton(e){
 if(!bladeMode&&!practice&&free()&&(e.button===0||e.button===2))guns.release(e.button===0?'L':'R',t)
 keys['m'+e.button]=false
 if(!e.button){keys.blade=false;leftAt=null}
 if(guard&&(e.button===0||e.button===2)){
  guard=false;keys.blade=false;leftAt=rightAt=null
  if(t<counterUntil){combo.queue(t,'B');counterUntil=-1}
  return
 }
 if(e.button===2&&free()&&bladeMode){
  if(rightAt!==null&&!surf.grounded&&p.y-water.h>2&&!plunge.active&&!tricks.active&&
    !combo.pending.length&&t>=combo.ready&&!(combo.chain&&t-combo.ready<.65&&moves[combo.chain+'R'])){
   combo.reset();aerial.beginMeteor(t,surf,p,water);sound(166,.27)
  }else if(rightAt!==null)combo.queue(t,'R')
  else blade.release(t,p,yaw,surf.grounded?0:p.y-water.h)
  rightAt=null
 }
}
onmouseup=releaseButton
onpointerup=e=>{if(e.pointerType!=='mouse')releaseButton(e)}
onpointercancel=()=>{cancelInput();keys.blade=keys.m0=keys.m2=false}
onpointermove=e=>{
 if(studio.active){studio.drag(e);return}
 if(!started||pause||intro||end)return
 if(photo){
  if(e.buttons){photoDirty=true;spin-=e.movementX*.008;tilt=clip(tilt+e.movementY*.006,-.65,1.3)}
 }
}
window.addEventListener('wheel',e=>{
 if(studio.active){studio.zoom(e.deltaY);return}
 if(free()&&!practice&&e.deltaY&&!e.ctrlKey){
  e.preventDefault()
  if(ordering){
   ordering.id=(ordering.id+Math.sign(e.deltaY)+8)%8;ordering.x=ordering.y=0;ordering.when=-1000;updateWheel();return
  }
  if(!e.altKey){
   const melee=e.deltaY>0
   if(melee===bladeMode)return
   cancelInput();keys.m2=salvoQueued=false
   bladeMode=melee
   keys.m0=keys.blade=fireQueued=false
   $('melee').classList.toggle('selected',melee)
   $('melee').querySelector('kbd').textContent=melee?'LMB':'V'
   $('arms').querySelectorAll('kbd')[1].textContent=melee?'K':'RMB'
   $('arms').querySelector('kbd').textContent=melee?'J':'LMB'
   sound(melee?845:495,.08)
   message(melee?'MELEE   ·   LEFT LIGHT   /   RIGHT HEAVY':'SHOOTER   /   LEFT CLICK',1)
   return
  }
  if(!e.shiftKey){
   const count=slots(stat(4))
   if(count===1){message('Q   /   WEAPONS    ·    NEXT SLOT AT RIG 10');return}
   guns.cancel();keys.m2=false
   arsenal.slot=(arsenal.slot+Math.sign(e.deltaY)+count)%count
   kit.save();message('HEAVY SLOT '+(arsenal.slot+1),.6);return
  }
  if(!auto)return
  if(t-scrollAt<.095)return
  const next=cycle(contacts(),target,e.deltaY,p,v=>v.clone().project(c))
  if(next){target=next;scrollAt=t;sound(655,.055);message('LOCK   /   '+(next.kind||'SENTINEL').toUpperCase(),.52)}
 }
 if(photo){photoDirty=true;radius=clip(radius*Math.exp(e.deltaY*.001),1.4,18)}
},{passive:false})
oncontextmenu=e=>e.preventDefault()
onblur=()=>{keys={};if(started&&!pause&&!photo&&!end)menu('menu')}
function finish(str){
 if(str==='Hull lost'){oil.die(world?p:{x:0,z:-32});kit.save()}
 else{settle();reward=(rewardUntil>t?reward+'   /   ':'')+'F   COLLECT '+oil.pending+' BLOOD OIL'}
 end=str;release();keys={};r.domElement.style.cursor='';setTimeout(()=>menu('menu'),assault&&str==='Fleet victorious'?1450:670)}
function takeHit(amount){
 if(end||t<hurtUntil)return
 if(dash>0){
  if(perfectDodge(burstTime-dash,evaded))evade()
  return
 }
 if(t<guardUntil){
  parry()
  for(const e of contacts())if(e.h>0&&dist(e)<14&&!e.titan)e.stun=Math.max(e.stun,.85)
  return
 }
 if(guard&&en>=7){
  en-=7;counterUntil=t+.7;fx.pulse(p,6,0x81ffff,.21);sound(875,.09)
  message('GUARD   /   RELEASE TO COUNTER',.58);return
 }
 if(range){range.received++;hurtUntil=t+.32;flash=.5;return}
 style.hurt()
 hp=Math.max(0,hp-amount);flash=1;shake=.24;sound(98,.23)
 hurtUntil=t+(storm?.45:.32)
 if(!hp)finish('Hull lost')
}
function roundHit(e,n,altitude,aux,dir,point,ammo,bay=-1){
 const type=ammo||(aux?sortie.automatic:sortie.primary)
 const {scale,color}=rounds[type]
 const hit={dir,point,color,bay,mainId:aux?undefined:kit.main,heavy:type==='breaker'}
 if(type==='pulse'||e.shielded)return damage(e,n,altitude,aux,1,hit)
 const center=e.o.position
 const targets=links(type,e,dir&&dist(e)>160?foes:contacts(),dir)
 if(type==='burst')fx.pulse(center,13,color,.36)
 if(type==='frost'){
  if(e.ice>t){
   e.ice=0;n*=1.92;hit.shatter=true;fx.flash(center,7,color)
   for(let i=0;i<6;i++)fx.streak(center,color,V(Math.sin(i)*13,5,Math.cos(i)*13),2,.2,.27,8)
  }else e.ice=t+2.1
 }
 damage(e,n*scale,altitude,aux,type==='breaker'?2:1,hit)
 for(const link of targets){
  const q=link.to.o.position
  if(type!=='burst')fx.link(link.from,q,color)
  damage(link.to,n*scale*link.scale,altitude,aux,1,{color,secondary:true,link:true,bay,
   dir:q.clone().sub(link.from).normalize()})
 }
}
function damage(e,n,altitude=0,aux=false,stagger=1,hit={}){
 if(e.h<=0||end)return
 if(world?.roaming()&&!aux&&!hit.secondary)e.alertUntil=t+5
 if(!aux&&!hit.secondary)n*=style.bonus
 if(hit.mainId!==undefined){
  const id=hit.mainId
  n*=1+Math.min(5,Math.floor(arsenal.primaryXP[id]/50))*.04
  if(!range&&!e.shielded)arsenal.primaryXP[id]++
 }
 n*=1+(hit.melee?.06*stat(5):aux?.04*stat(4):.04*stat(3))
 if(e.legend&&aux)n*=.23
 if(e.guardian&&aux)n*=.24
 const register=amount=>{
  if(hit.bay>=0){
   kit.stats65[hit.bay]+=amount
   if(!range)arsenal.turretXP[hit.bay]++
  }
  if(!aux)heavyBank.gain(Math.min(5,amount*.038))
 }
 if(range&&(e.guardian||e.dummy))register(n)
 if(e.guardian&&range){range.hit(e,n,t,hit.point||e.o.position);return}
 if(e.dummy){
  range.hit(e,n,t,hit.point||e.o.position)
  if(!aux){sight.hit(t,false);points.post(e,t,n,'')}
  return
 }
 if(e.titan){
  if(aux||hit.secondary)return
  if(!e.core&&altitude<12){points.post(e,t,0,'RIDE WAVE');fx.flash(e.o.position,5,0x81eeee,.14);return}
  if(hit.melee)blade.impact(t,hit.stop||55)
  const dealt=Math.min(e.h,n)
  e.h-=dealt;const killed=e.h<=0
  style.hit(t,hit.move||'Strike',!!hit.melee,killed)
  sight.hit(t,killed);points.post(e,t,dealt,killed?'BREAK':'')
  fx.flash(e.o.position,killed?24:10,0xffdd66,.23);shake=killed?.19:.062
  bursts.emit(e.o.position,hit.dir||V(0,1,0),t,0xffc956,killed?2:1,killed)
  if(killed){
   wreckage.split(e,t,hit)
   if(e.core)blood.spill(e,t,prefs.blood,fx,oil.add(e))
   s.remove(e.o);foes=foes.filter(f=>f!==e)
   fx.boom(e.o.position,2);sound(121,.52)
   world.breakPlate(e)
  }
  return
 }
 const crown=crownHit(e,altitude)
 const {dir,color=0x8affff,secondary,shatter,heavy}=hit
 const manual=!aux&&!secondary
 if(world&&manual)n=world.extra.hit(n,!!hit.melee)
 if(e.legend&&manual)n=e.breakPart(hit,n)
 const point=hit.point||e.o.position.clone().addScaledVector(dir||V(),-(e.reach||2)*.84)
 if(crown==='blocked'){
  if(manual){
   fx.flash(point,6,0x73eaff,.14)
   points.post(e,t,0,'GUARD')
  }
  return
 }
 if(crown==='break'){
  sound(1170,.24);fx.pulse(e.o.position,19,0x63ffff,.52)
  message('CROWN SHATTERED',1.1);e.stun=1.15
 }
 if(world&&(!secondary||hit.link))n*=world.bonus(aux)
 const localX=(point.x-e.o.position.x)*Math.cos(e.o.rotation.y)-(point.z-e.o.position.z)*Math.sin(e.o.rotation.y)
 if(e.deck>0&&manual){
  e.deck=Math.max(0,e.deck-n)
  if(!e.deck){fx.boom(e.o.position.clone().add(V(0,6,0)),1);message('LAUNCH DECK DISABLED')}
 }
 if(manual&&!hit.echo){
  const bladeHit=!!hit.melee
  if(t-lastStrike<1.35&&bladeHit!==lastBlade&&t>=mixedReady){
   if(world){const u=world.extra.profile();u.bond+=.25;if(u.bond>=5){n+=75;fx.link(wing.socket(1),e.o.position,0xff78ef)}}
   mixedReady=t+1.6
   n+=bladeHit?48:34
   fx.pulse(e.o.position,10,bladeHit?0x78ffff:0xffcd53,.34)
   // Slice a path through nearby bullets, or detonate a close-range gun burst.
   if(bladeHit){
    for(const b of shots)if(b.enemy&&b.o.position.distanceToSquared(e.o.position)<14**2)b.life=0
   }else{
    for(const other of contacts())if(other!==e&&other.h>0&&other.o.position.distanceToSquared(e.o.position)<13**2){
     fx.link(e.o.position,other.o.position,0xffdc82)
     damage(other,14,altitude,false,1,{secondary:true,ordnance:true,color:0xffdc82})
    }
   }
   message(bladeHit?'GUN TO BLADE   /   CLEAR':'BLADE TO GUN   /   BURST',.7)
  }
  lastBlade=bladeHit;lastStrike=t
 }
 const armor=armorHit(e,n,localX,t)
 n=hit.move==='SABOT'?Math.max(n,armor.n):armor.n+Math.max(0,n-armor.n)*Math.min(1,(hit.pierce||0)*.16)
 if(armor.broken){
  const side=armor.plate?1:-1
  const chip=e.o.localToWorld(V(side,.2,2.6))
  bursts.emit(chip,V(side,.3,1).applyQuaternion(e.o.quaternion),t,0xffb343,1.52,true)
  fx.flash(chip,14,0xffd165,.22);sound(270,.2)
 }
 const before=e.h,wasStunned=e.stun>0
 e.h-=n*(e.stun>0?2:1)
 register(before-Math.max(0,e.h))
 if(storm&&e.boss&&!e.guardian&&!e.enraged)e.h=Math.max(e.max/2,e.h)
 if((!storm||e.stun<=0)&&(!e.guardian||(!aux&&e.stun<=0)))e.heat+=n*stagger*skimFactor(skimUntil,t,manual)*(aux&&selected==='kai'?2.45:1.45)
 if(e.heat>=(e.limit||90)&&e.stun<=0){e.stun=e.guardian?.8:storm?(e.boss?1.3:1.65):2.2;e.heat=0;fx.flash(e.o.position,15,0xffb920)}
 const killed=e.h<=0,staggered=!wasStunned&&e.stun>0
 if(hit.melee&&(hit.stop||killed||staggered))blade.impact(t,hit.stop||45)
 if(!e.legend&&!e.submerged&&!e.beast&&!e.guardian&&!killed&&(manual||hit.ordnance)&&!hit.echo&&e.h<=e.max*(e.lost?.28:.63)&&n>0){
  wreckage.sever(e,t,dir)
 }
 const big=!!(killed||armor.broken||staggered||shatter||crown==='break'||heavy)
 const force=secondary?.32:aux?.45:big?1.3:1
 if(manual){
  if(n>0)style.hit(t,hit.move||(hit.melee?'Blade':'Gun'),!!hit.melee,killed)
  if(killed&&hit.melee)combo.flashUntil=t+1.3
  sight.hit(t,killed)
  points.post(e,t,before-Math.max(0,e.h),killed?'DOWN':armor.broken?'PLATE':armor.core?'CORE':crown==='break'?'BREAK':shatter?'SHATTER':staggered?'STAGGER':'')
  if(!hit.ordnance)shake=Math.max(shake,big?.101:.043)
 }
 if(!killed)recoil(e,t,dir,force,manual||shatter)
 if(!secondary||killed||heavy){
  bursts.emit(killed?e.o.position:point,dir||V(0,0,-1),t,color,killed?1.36:force,killed)
  fx.flash(point,killed?12:manual?9:4.5,color,manual?.2:.14)
  if(prefs.sound)impacts(audio,t,big&&!secondary,!manual)
 }else fx.flash(point,3.5,color,.15)
 if(killed){
  if(!e.submerged)falls.down(e,t,hit)
  const pool=oil.add(e,!!world?.roaming())
  if(e.kind==='Bloom')ripples.queue(e.o.position,t)
  blood.spill(e,t,prefs.blood,fx,pool)
  if(e.swarm&&!e.large){
   fx.pulse(e.o.position,4.5,0xffab55,.33)
   fx.flash(e.o.position,14,0xff9044,.32)
  }
  else{fx.boom(e.o.position,e.boss?2:1);sound(120,.58,.1)}
  s.remove(e.o);foes=foes.filter(f=>f!==e);if(fleetNear)fleetNear=fleetNear.filter(f=>f!==e);if(!hit.ordnance&&(!e.swarm||e.large))shake=.15
  if(e.submerged){message(e.kind.toUpperCase()+' DOWN',.65);return}
  if(e.guardian){arsenal.drops[campaign.index]=true;kit.save();message(rewards[campaign.index].toUpperCase()+' CORE RECOVERED',2);campaign.win();if(world)world.won();else finish(missions[campaign.index].boss+' defeated');return}
  if(storm){
   if(!e.swarm||e.large)message(e.kind.toUpperCase()+' DOWN')
   if(storm.down(e,t)){if(world)world.won();else finish(assault?'Fleet victorious':'Torment cleared')}
   return
  }
  message(e.boss?'FLAGSHIP SUNK':'SENTINEL DOWN')
  if(!foes.length)finish('Reach secured')
 }
}
const dist=e=>e.o.position.distanceTo(p)
function stream(from,to,power,tint){
 const v=to.clone().sub(from).setLength(225)
 shots.push({batched:true,o:{position:from.clone()},v,life:1.32,tint,assist:power,enemy:false,m:false,altitude:0})
}
function partnerShot(from,e,power,tint,side){
 const selectedGun=side>0?arsenal.mateRight:arsenal.companion
 if(!selectedGun)return supportShot(from,e,power,tint)
 const kind=['pulse','gatling','arc','rockets','laser'][selectedGun]
 ordnance.launch(kind,from,e,power*(kind==='gatling'?2.4:.85),0,null,-1,.92,arsenal.color)
}
function supportShot(from,e,power,tint){
 stream(from,intercept(from,e.o.position,e.velocity),power,tint)
}
const shotPool=[],primaryPool=[]
function retire(b){
 if(!b.batched)fx.recycleBolt(b.o)
 if(b.pooled&&shotPool.length<460)shotPool.push(b)
 if(b.primaryShot&&primaryPool.length<256){b.track=null;primaryPool.push(b)}
}
function volley(from,to,enemy,m,track=null){
 const remaining=hostileLimit-shots.filter(b=>b.enemy).length
 if(remaining<=0)return
 if(track){fire(from,to,enemy,m,track);return}
 const serial=volleyIndex++
 const elite=serial%5===2
 const rays=pattern(from,to,serial,elite)
 for(const ray of rays.slice(0,remaining)){
  const b=shotPool.pop()||{o:{position:V()}}
  b.o.position.copy(from)
  Object.assign(b,{pooled:true,batched:true,enemy:true,life:4.6,m:false,missile:false,track:null,trail:0,grazed:false,converted:false,special:null,assist:0},ray)
  shots.push(b)
 }
 fx.flash(from,6,0xff416d,.14)
}
function fire(from,to,enemy,m,track=null,special=null){
 const tint=special==='flak'?0xffc46b:special==='pierce'?0xff823e:special==='torpedo'?0x7bffff:assault?rounds[sortie.primary].color:null
 const batched=!enemy&&!m&&(!special||special==='barrage')
 const reused=batched?primaryPool.pop():null
 let o=batched?reused?.o||{position:V()}:fx.bolt(from,enemy,m,tint)
 if(batched)o.position.copy(from)
 let v=(reused?.v||V()).subVectors(to,from).normalize().multiplyScalar(enemy?27:m?115:225)
 if(m&&track)v.y+=32
 if(special==='torpedo'){v.y=0;v.setLength(62)}
 if(special==='pierce'){v.setLength(235);o.scale.set(2,2,1.6)}
 shots.push(Object.assign(reused||{},{primaryShot:batched,o,v,enemy,m,batched,tint:tint||0x5bfaff,special,foam:0,passed:special==='pierce'?new Set():null,weapon:kit.main,type:sortie.primary,life:batched?1.35:3,track,trail:0,altitude:Math.max(water.surge*16,surf.grounded?0:p.y-water.h)}))
 if(!batched)fx.flash(from,enemy?5:m?3.3:2.65,enemy?0xff2a45:m?0xffd942:assault?rounds[sortie.primary].color:0x47ffff,.115)
}
function interceptRocket(b){
 b.life=0;fx.flash(b.o.position,7,0xffc854,.16);fx.pulse(b.o.position,4,0xffbb48,.24)
 en=Math.min(100,en+3)
}
function slam(origin,radius,power){
 fx.pulse(origin,radius,0xffb954,.46)
 for(const victim of contacts())if(victim.h>0&&victim.o.position.distanceToSquared(origin)<radius**2){
  damage(victim,power,0,false,1.65,{melee:true,heavy:true,move:'SLAM',stop:55,dir:victim.o.position.clone().sub(origin).normalize()})
 }
}
function step(dt){
 t+=dt;flash=Math.max(0,flash-dt*3);dash=Math.max(0,dash-dt);shake*=Math.exp(-9*dt)
 falls.step(t,dt);style.step(t,dt)
 if(leftAt!==null&&rightAt!==null&&Math.abs(leftAt-rightAt)<.15&&t-Math.max(leftAt,rightAt)>=.055){
  guard=true;combo.reset();blade.cancel();rightAt=leftAt=null
 }
 if(guard){
  en=Math.max(0,en-18*dt)
  if(!en){guard=false;keys.blade=false}
 }
 if(leftAt!==null&&keys.KeyW&&keys.blade&&rightAt===null&&t-leftAt>.32&&t>=rushReady&&!tricks.active&&!plunge.active){
  combo.reset();combo.queue(t,'P');rushReady=t+1.45;leftAt=null
 }
 if(rightAt!==null&&t-rightAt>=.23&&!plunge.active&&!tricks.active){
  if(blade.begin(t,rightAt)){rightAt=null;combo.reset()}
 }
 if(t>ttl)notice=''
 if(!fleetNear)foes.sort((a,b)=>a.o.position.distanceToSquared(p)-b.o.position.distanceToSquared(p))
 if(assault)ripples.update(t,foes,origin=>{
  fx.pulse(origin,blastRadius,0xc3ff58,.42)
  fx.flash(origin,25,0xcdff4c,.36)
  bursts.emit(origin,V(0,1,0),t,0xb9ff50,1.85,true)
  if(prefs.sound)impacts(audio,t,true,false)
 },(e,amount,dir)=>damage(e,amount,0,false,1,{dir,color:0xccff55,secondary:true}))
 if(world){
  world.update(t,yaw)
  if(world.roaming()&&!world.extra.deep&&oil.buoy&&p.y-water.h<14){
   const amount=oil.recover(p)
   if(amount){message('RECOVERED   '+amount+' BLOOD OIL');kit.save()}
  }
  if(pause)return
 }
 if(range&&!campaign)range.step(t,dt,p,volley)
 if(campaign)campaign.step(t,dt,range?.fire??true)
 if(storm)storm.update(foes,p,yaw,t,dt,takeHit)
 if(assault){
  // A new battle can begin inside a substep, after the frame's broad phase.
  if(!world?.roaming()&&!fleetNear&&foes.length>=1024&&foes[0]?.host)fleetNear=approach(foes,p,t,0,world?.safe())
  storm.contacts(contacts(),takeHit,world?.safe())
  if(!world?.safe())for(const e of contacts()){
   if(e.angry===false||!e.deck||e.launchAt>t||dist(e)>135||e.stun>0||e.patrolEnd>t)continue
   e.launchAt=t+8
   if(foes.filter(k=>k.parentShip===e).length>=4)continue
   for(const side of [-6,6]){
    storm.unit(foes,e.o.position,e.o.rotation.y,t,{kind:'Harrier',forward:5,side,height:e.o.position.y+8,entry:.65})
    foes.at(-1).parentShip=e
   }
   fx.flash(e.o.position,13,0xffba49)
  }
 }
 const keyTurn=+!!keys.ArrowLeft-!!keys.ArrowRight
 const keyPitch=+!!keys.ArrowDown-!!keys.ArrowUp
 if(keyTurn||keyPitch)auto=false
 if(!auto)target=null
 else if(!target||target.cloaked||target.h<=0||dist(target)>(target.titan?265:132)){
   const near=contacts().filter(e=>!e.cloaked)
   if(world?.roaming()&&near.some(e=>e.angry))target=near.find(e=>e.angry&&(!kit.sky||e.fly)&&dist(e)<132)||near.find(e=>e.angry&&dist(e)<132)
   else target=(kit.sky&&near.find(e=>e.fly&&dist(e)<132))||(assault&&near.find(e=>e.boss&&dist(e)<132))||(hover?.h>0&&dist(hover)<132?hover:null)||
    near.find(e=>e.titan&&dist(e)<255)||near.find(e=>e.command&&dist(e)<132)||near.find(e=>dist(e)<128)
 }
 turnSpeed=T.MathUtils.damp(turnSpeed,keyTurn*2.65,22,dt)
 yaw+=turnSpeed*dt
 if(keyTurn||keys.KeyC)chase.manualYaw=1.3
 if(keyPitch||target||focus||keys.m0||keys.m2||keys.KeyJ||keys.KeyK||fireQueued||salvoQueued){
   pitch=chase.takeOver(pitch)
 }
 pitch=clip(pitch+keyPitch*1.85*dt,-1.49,1.23)
 const duck=surf.charging
 const pressing=keys.ShiftLeft||keys.ShiftRight
 if(!pressing)exhausted=false
 if(en<.5)exhausted=true
 const cruising=pressing&&!exhausted&&dash<=0

 const stick=move(), moving=stick.lengthSq()>0
 if(!moving&&cruising)stick.set(-Math.sin(yaw),0,-Math.cos(yaw))
 const u=1-dash/burstTime
 const burst=T.MathUtils.smoothstep(u,0,.18)*(1-T.MathUtils.smoothstep(u,.39,1))
 boostBlend=T.MathUtils.damp(boostBlend,pressing&&!exhausted&&u>.33?.51:0,14,dt)
 boost=Math.max(burst,boostBlend)
 // Keep the current heading when coasting out of a dive or a skim.
 const wind=surf.sampleWind(p,plunge.active,dash>0,en,p.y-water.h)
 const coast=!moving&&!cruising&&(surf.skim>0||(!surf.grounded&&(diving()||wind||surf.glideTime>0||surf.momentum>1)))
 if(coast){
  if(vel.lengthSq()>1)stick.copy(vel).normalize().multiplyScalar(wind?.stream?.5:1)
 }
 const rideSpeed=Math.min(103,Math.min(78,(cruising?cruiseSpeed:baseSpeed)+surf.carry)+surf.momentum)
 const wanted=stick.multiplyScalar(rideSpeed*(1+.02*stat(2))*(t<bonusUntil?1.25:1))
 if(wind?.stream)wind.vertical=drift(wanted,wind.stream,moving||cruising)
 if(dash>0){
   // Blend the initial impulse into the current steering direction, even when steering changes mid-burst.
   const recovery=rideSpeed
   if(pressing&&!moving)wanted.copy(dir).multiplyScalar(recovery)
   else if(pressing)wanted.setLength(recovery)
   wanted.lerp(dir.clone().multiplyScalar(115),burst)
 }
 if(combo.move?.[1]==='RUSH'&&t<combo.ready)wanted.set(-Math.sin(combo.yaw)*83,0,-Math.cos(combo.yaw)*83)
 if(guard)wanted.multiplyScalar(.35)
 if(world?.extra.interior)wanted.multiplyScalar(.28)
 if(plunge.active){
  plunge.steer(surf,p,p.y-water.h,wanted,keys.KeyV||keys.blade)
  if(t>=plunge.trail){
   plunge.trail=t+.032
   for(const k of [-1,1]){
    const start=p.clone().add(V(k*1.72,2.4,0).applyAxisAngle(up,yaw))
    fx.streak(start,0xffe06d,V(-.12*wanted.x,24,-.12*wanted.z),4,.21,.23,0)
   }
  }
 }
 const before=vel.clone()
 const steering=plunge.active?24:dash>0?37:!surf.grounded?(moving||cruising||coast?6:.65):moving||cruising?(duck?6:12):duck?1.7:8
 vel.lerp(wanted,1-Math.exp(-dt*steering))
 const lastX=p.x,lastZ=p.z
 if(!practice&&!guard&&!aerial.meteor&&!plunge.active&&!tricks.active&&!blade.busy(t)&&combo.step(t,keys.KeyV||(keys.blade&&rightAt===null),yaw,p,target,contacts())){
  aerial.carry=null
  if(combo.chain==='F'){fx.flash(p,12,0xbe9dff,.24);sound(895,.17)}
  if(combo.chain==='P')fx.pulse(p,8,0x84ffff,.33)
  if(combo.flash){
   fx.flash(p,12,0x89ffff,.14);sound(920,.12);message('FLASH STEP',.52)
   fx.link(p,p.clone().addScaledVector(V(-Math.sin(combo.yaw),0,-Math.cos(combo.yaw)),combo.distance),0xaaffff)
  }
  const attacker=combo.index===0&&parryTarget(contacts(),p,t)
  if(attacker){
   counter(attacker,contacts(),t);combo.distance=0;wing?.combo.arm(t)
   fx.pulse(attacker.o.position,54,0xffdb75,.64);fx.link(p,attacker.o.position,0xffc649)
   clips.hit('parry',.44);message('PARRY   /   ENEMIES SLOWED   2.6 S',1.3)
  }
  if(combo.chain==='U'||combo.chain==='LLRL')blade.splash(p,t,2)
  if(combo.index===2)blade.splash(p,t,2.2)
  clips.hit('swing',.34,.09,[1,1.12,.82][combo.index]||1)
  if(combo.index===2){clips.hit('clang',.24);clips.say('effort')}
 }
 combo.travel(t,dt,p)
 p.addScaledVector(before,.5*dt).addScaledVector(vel,.5*dt)
 if(world)world.avoid(p)
 else if(assault)storm.avoidShips(p)
 if(!world?.extra.deep)for(let [x,z,h] of islands){if(world&&(p.y>h*1.45+12||Math.abs(p.x-x)>26||Math.abs(p.z-z)>26))continue;let d=V(p.x-x,0,p.z-z),length=d.length();if(length<26)p.addScaledVector(d.normalize(),26-length)}
 if(!world&&!practice){p.x=clip(p.x,-315,315);p.z=clip(p.z,-315,315)}
 water=sea(p.x,p.z,t)
 if(campaign)campaign.floor(water)
 else if(world?.roaming()){
  deckFloor(p,water)
  const base=world.command.base
  if(base.visible&&Math.abs(p.x-base.position.x)<15&&Math.abs(p.z-base.position.z)<41){
   water.h=Math.max(water.h,base.position.y+5.5);water.flat=true;water.dx=water.dz=water.crest=0
  }
 }
 world?.extra.floor(water)
 const vx=(p.x-lastX)/dt,vz=(p.z-lastZ)/dt
 travel.set(vx,0,vz)
 if(!world&&!practice&&Math.abs(p.x)>=315)vel.x=0
 if(!world&&!practice&&Math.abs(p.z)>=315)vel.z=0
 aerial.pilot(t,surf)
 const descend=aerial.meteor||!tricks.active&&diving()&&(plunge.active||(!wind&&surf.glideTime<=0))
 const {event,refund}=surf.step(dt,p,water,vx,vz,descend,!plunge.active&&!!keys.Space,en,cruising||dash>0,wind,!plunge.active,skimTap)
 skimTap=false
 en=clip(en+refund+dt*((surf.flight?-22:0)+(cruising?-18:0)+(!surf.flight&&!cruising&&!dash&&!guard?23*(1+stat(1)*.05):0)),0,100)
 const earned=tricks.step(dt,surf.grounded)
 if(earned){
   if(!practice)plunge.arm(t)
   const gained=Math.min(earned,100-en)
   en+=gained
   sound(925,.16)
   message(tricks.name.toUpperCase()+(gained<.5?'   ·   BOOST FULL':'   +'+Math.round(gained)+' BOOST'),.92)
 }
 landing=surf.landing
 if(event){
   if(event==='Perfect crest'||event==='Wave jump'||event==='Giant launch'){
     const perfect=event!=='Wave jump'
     sound(perfect?990:630,.17);message(event.toUpperCase()+(perfect?'  ×'+surf.chain:''),.86)
     fx.pulse(p.clone().add(V(0,.18,0)),perfect?5.4:3.4,0x94fff9,.38)
   }else{
     const heavy=event==='Heavy landing'
     fx.pulse(p.clone().add(V(0,.13,0)),heavy?6:3.8,0xe0ffff,.38)
     if(heavy)vel.multiplyScalar(.66)
     if(event==='Perfect skim'){
       if(!practice)skimUntil=t+3
       if(world?.landing(p)){en=100;skimUntil=t+6;sound(1430,.15)}
       sound(1070,.16);message(skimUntil>t+4?'PATROL SKIM   /   BOOST FULL':'PERFECT SKIM',1.05)
       fx.pulse(p.clone().add(V(0,.1,0)),7,0x84faff,.46)
     }
     if(event==='Clean landing'){sound(720,.1);message('CLEAN LANDING',.66)}
   }
 }
 if(surf.grounded){
  if(aerial.meteor){
   aerial.meteor=false;blade.splash(p,t,3.1);fx.boom(p,1.25)
   slam(p.clone(),26,130+Math.min(70,aerial.height*2))
   shake=.17;clips.hit('heavy',.4);clips.say('strike');message('METEOR STRIKE',.85)
  }
  if(plunge.active){
   let count=0
   for(const e of contacts())if(e.h>0&&dist(e)<31+(e.reach||2)){
    count++
    damage(e,115,plunge.altitude,false,2,{melee:true,heavy:true,stop:75,color:0xffc842,dir:e.o.position.clone().sub(p).normalize()})
   }
   for(const b of shots)if(b.enemy&&b.o.position.distanceToSquared(p)<33**2)b.life=0
   blade.splash(p,t,2.6)
   fx.pulse(p,33,0xffcf59,.49);fx.pulse(p,26,0xa9ffff,.35)
   for(let i=0;i<32;i++)fx.streak(p,0xffdb76,V(Math.cos(i)*56,12,Math.sin(i)*56),6,.26,.45,18)
   sound(157,.45);shake=.14;keys.KeyV=keys.blade=false
   message('TIDAL CRASH'+(count?'   ×'+count:'')+(event==='Perfect skim'?'   /   PERFECT SKIM':''),1.2)
  }
  plunge.reset()
 }
 camHeight=T.MathUtils.damp(camHeight,p.y,surf.grounded?8:22,dt)
 duckMix=T.MathUtils.damp(duckMix,duck&&surf.grounded?.25+.75*surf.charge:0,13,dt)
 carving=T.MathUtils.damp(carving,surf.grounded?clip((water.dx*Math.cos(yaw)-water.dz*Math.sin(yaw))*2.4,-1,1):0,10,dt)
 if(t<combo.ready||blade.busy(t)||plunge.active||aerial.meteor)meleeUntil=t+.4
 const closeCombat=bladeMode||t<meleeUntil
 const shooting=focus||fireQueued||salvoQueued||keys.m0||keys.m2||keys.KeyJ||keys.KeyK||guns.pending.length
 combatView.step(t,dt,shooting,closeCombat||practice||!prefs.wideView||campaign?.deep||world?.extra.deep)
 framing.step(dt,t,bladeMode,false,target,hover,p,sea)
 chase.step(dt,Math.max(0,p.y-water.h),surf,pitch,vel.length(),prefs.dynamic&&!closeCombat&&!wideView(),!!target||focus)
 if(target){
   // Solve the offset orbit so the selected core travels to the centre, not the other way round.
   const v=target.o.position.clone().sub(p)
   v.y-=1.97+clip(camHeight-p.y,-.94,.65)
   const radius=Math.max(2.7,Math.hypot(v.x,v.z))
   const goal=radius<3.2?yaw:Math.atan2(-v.x,-v.z)+Math.asin(sideOffset()/radius)
   const dy=goal-yaw
   const turn=Math.atan2(Math.sin(dy),Math.cos(dy))
   // Let the sword pass through a target without spinning the view around.
   if(closeCombat){
    const speed=T.MathUtils.smoothstep(radius,4,12)*1.7
    yaw+=clip(turn*(1-Math.exp(-5*dt)),-speed*dt,speed*dt)
   }else yaw+=turn*(1-Math.exp(-19*dt))
   const forward=Math.sqrt(radius*radius-sideOffset()**2)
   const elevation=T.MathUtils.lerp(
    Math.asin(Math.min(.95,verticalOffset()/Math.hypot(forward,v.y)))-Math.atan2(v.y,forward),
    Math.atan2(widePosition().y-target.o.position.y,forward+21.5+.22*sortie.guns),combatView.mix)
   if(closeCombat){
    const change=(wideView()?elevation:clip(elevation,-.28,.49))-pitch
    pitch+=clip(change*(1-Math.exp(-4*dt)),-dt*.85,dt*.85)
   }else pitch=T.MathUtils.damp(pitch,clip(elevation,-1.49,1.23),19,dt)
 }
 pitch=combatView.limit(pitch,surf.grounded,!!target,dt)
 placeCamera()
 hover=sight.scan(contacts())
 cool=cool.map(n=>Math.max(0,n-dt))
 const from=p.clone().add(V(0,2,0))
 blade.step(t,p,lastX,lastZ,contacts(),(e,amount,dir,alt,stop)=>{
  damage(e,amount,alt,false,1.85,{dir,melee:true,heavy:true,normal:up,stop,color:0xffce58})
 })
 aerial.tick(t,fx,(e,n,normal,rapid)=>damage(e,n,p.y-water.h,false,1,{melee:true,echo:true,move:rapid?'THOUSAND':'DIMENSION',normal,color:0x95ffff}))
 wreckage.recut(t,p,combo,fx)
 combo.resolve(t,dt,p,contacts(),shots,(e,amount,index)=>{
  const direction=e.o.position.clone().sub(p).normalize()
  damage(e,amount,surf.grounded?0:p.y-water.h,false,1.52,{dir:direction,melee:true,heavy:true,move:combo.move[1],cross:combo.move[1]==='CROSS',normal:cutNormal(combo.yaw,combo.move[5]),stop:index===2||amount>=120?65:0,color:index===2?0xffc348:0x70ffff})
  if(e.h>0&&!e.shielded)aerial.strike(e,combo.move[1],t,surf,p,direction)
  if((combo.chain==='U'||combo.chain==='LLRL')&&surf.grounded)aerial.launch(t,surf)
  if(index===2)en=Math.min(100,en+3)
 },b=>{
  const q=b.o.position
  fx.flash(q,3,0xffee9b,.14)
  for(const k of [-1,1])fx.streak(q,b.tint||0xff3b77,V(k*12,3,1),1.3,.2,.28,9)
  world?.extra.gain(b.missile?9:3)
 })
 const mark=target?.h>0?target:hover?.h>0?hover:null
 updateWheel()
 if([0,7].includes(active(arsenal,stat(4)))&&guns.scan(t,contacts(),p,c,mark))sound(720+guns.locks.length*65,.065)
 const pulse=(fireQueued||keys.m0&&!guns.chord||keys.KeyJ)&&!cool[0]
 if((salvoQueued||keys.KeyK)&&!cool[1])guns.pending.push({type:'salvo'})
 const eligible=practice?[]:responders()
 const aim65=sight.point(mark,!!target)
 rig.payload?.update(active(arsenal,stat(4)),t,dt,keys.m2&&!bladeMode,closeCombat,heavyBank.report().drive>0)
 const drive=!practice&&heavyBank.step(dt,t,{a:arsenal,rank:stat(4),yaw,p,mark,aim:aim65,foes:contacts(),hostiles:eligible,rig,guns,damage,altitude:Math.max(water.surge*16,p.y-water.h),range,wing,deep:world?.extra.deep||campaign?.deep})
 cool[1]=Math.max(0,heavyBank.ready[heavyBank.slot]-t)
 if(pulse||guns.pending.length){
  const aim=sight.point(mark,!!target)
  if(pulse){
   side*=-1
   pilot.rotation.y=yaw
   let muzzle=rig.socket(side)
   const tip=kit.main===2?aim.clone():intercept(muzzle,aim,mark?.velocity)
   const id=kit.main,[,,interval,power,color]=weapons[id]
   rig.kick(side,tip,t)
   muzzle=rig.socket(side)
   fx.flash(muzzle,2.4,color,.06)
   if(id!==2&&side===1){
    fx.streak(muzzle,0xf7bf65,V(4*Math.cos(yaw),3.2,-4*Math.sin(yaw)),.31,.075,.5,18)
    fx.streak(muzzle,0xc2cfea,V(.18,2.3,.21),.85,.11,.27,0)
   }
   if(id===2){
    for(const missile of shots)if(missile.enemy&&missile.missile&&missile.life>0){
     const ray=aim.clone().sub(muzzle).normalize(),delta=missile.o.position.clone().sub(muzzle)
     if(ray.dot(delta)>0&&delta.cross(ray).lengthSq()<5)interceptRocket(missile)
    }
    const point=mark&&dist(mark)<240?aim:tip.clone().sub(muzzle).setLength(240).add(muzzle)
    fx.link(muzzle,point,color)
    if(mark?.h>0&&dist(mark)<240)roundHit(mark,primaryPower(mark)*power,Math.max(water.surge*16,p.y-water.h),false,point.clone().sub(muzzle).normalize(),point)
   }else if(id===1){
    for(let j=-3;j<=3;j++)fire(muzzle,tip.clone().sub(muzzle).applyAxisAngle(up,j*.058).add(muzzle),false,false)
   }else{
    fire(muzzle,tip,false,false,null,id===6?'flak':null)
    const twin=rig.socket(-side)
    rig.kick(-side,tip,t)
    const twinAim=tip.clone().addScaledVector(V(Math.cos(yaw),0,-Math.sin(yaw)),side*(id===6?3:.82))
    fire(twin,twinAim,false,false,null,id===6?'flak':null)
   }
   cool[0]=interval*(world?.extra.speed??1)/(t<bonusUntil?1.30:1);id===0?clips.hit('burst',.17,.15,.97+Math.random()*.06):id===6||id===1?clips.hit('flak',.24,.18):sound(390,.09,.038)
  }
  for(const {type,targets=[],used} of guns.pending){
   if(used)continue
   if(t<guns.ready[type]){message(type.toUpperCase()+'   /   '+(guns.ready[type]-t).toFixed(1)+' S',.6);continue}
   if(type==='torpedo'){
    const q=from.clone();q.y=water.h-.8
    const goal=aim.clone().setY(q.y)
    if(goal.distanceToSquared(q)<.1)goal.add(V(-Math.sin(yaw),0,-Math.cos(yaw)))
    fire(q,goal,false,false,null,'torpedo')
    guns.ready.torpedo=t+4.5;message('TORPEDO AWAY',.7);sound(133,.3);continue
   }
   if(type==='pierce'){
    const muzzle=rig.socket(side)
    fire(muzzle,intercept(muzzle,aim,mark?.velocity,235),false,false,null,'pierce')
    guns.ready.pierce=t+2.5;message('ARMOR PIERCING',.7);clips.hit('shell',.4);clips.say('shot');continue
   }
   const locked=targets.filter(e=>e.h>0&&dist(e)<220)
   const barrage=type==='barrage',cluster=type==='cluster'
   if(barrage||cluster){
    for(const e of contacts()){
     if(e.h<=0||e===mark||dist(e)>155)continue
     const v=e.o.position.clone().project(c)
     if(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1)locked.push(e)
     if(locked.length===5)break
    }
    if(mark)locked.unshift(mark)
   }
   const count=barrage?8:cluster?6:Math.max(3,locked.length)
   for(let i=0;i<count;i++){
    const offset=(i-(count-1)*.5)*1.6
    const muzzle=from.clone().add(V(offset,1.25,-.65).applyAxisAngle(up,yaw))
    const enemy=locked.length?locked[i%locked.length]:mark
    const point=enemy?.o.position||aim
    fire(muzzle,point,false,true,enemy,cluster?'cluster':barrage?'barrageMissile':null)
    if(barrage){
     const cannon=rig.socket(i%2?1:-1)
     const lead=intercept(cannon,point,enemy?.velocity)
     rig.kick(i%2?1:-1,lead,t)
     fire(cannon,lead,false,false,null,'barrage')
    }
   }
   if(barrage){guns.ready.barrage=t+9;message('FULL NAVAL BARRAGE',1)}
   else if(cluster){guns.ready.cluster=t+5;message('CLUSTER MISSILES',.8)}
   clips.hit(barrage?'heavy':'shell',.39,.35);clips.say('fire')
  }
  guns.pending.length=0
 }
 fireQueued=salvoQueued=false
 if(keys.KeyC&&!cool[2]&&en>=15){
  en-=15;cool[2]=1.4;clips.hit('sonar',.28);clips.say('back')
  if(storm){
   const count=shots.length
   shots=shots.filter(b=>{
    if(!canDispel(b,from))return true
    fx.impact(b.o.position,1);retire(b);return false
   })
   if(count>shots.length)message('SHOCKWAVE   /   '+(count-shots.length)+' CLEARED',.74)
  }
  for(let e of contacts())if(dist(e)<17)damage(e,55,0,false,1,{secondary:true,dir:e.o.position.clone().sub(from).normalize()})
  fx.pulse(from,17,0x76ffff,.42);fx.pulse(p.clone().add(V(0,.25,0)),17,0xe8ffff,.53)
  for(let i=0;i<40;i++)fx.streak(from,0x77ffff,V(Math.sin(i*.157)*45,Math.random()*5-2,Math.cos(i*.157)*45),5,.2,.38,0)
 }
 if(batteries){
  pilot.rotation.y=yaw
  batteries.step(dt,t,p,yaw,eligible,shots,mark,surf.grounded?0:p.y-water.h,sortie.mounts,ordnance.launch,{
   a:arsenal,freeReload:range?.unlimited,level:stat(4),trigger:!!(pulse||keys.m0||keys.m2||keys.KeyJ),aim:sight.point(null,false),drive,melee:bladeMode||t<meleeUntil,hp:hp/oil.hull,
   enabled:!world?.extra.deep&&!campaign?.deep&&(!range||range.auto),limit:sortie.guns
  })
  ordnance.step(dt,t,contacts(),roundHit)
 }
 wing?.step(t,dt,p,yaw,campaign?.deep?[]:eligible,shots,target?.angry===false?null:target,world?.ship())
 for(let e of contacts()){
  if(e.h<=0||e.titan||e.dummy)continue
  let q=e.o.position;e.stun-=dt;e.heat=Math.max(0,e.heat-dt*6)
  e.o.rotation.z=e.stun>0?Math.sin(t*21)*.15:Math.sin(t*1.8+e.x)*.065
  e.velocity??=V()
  if(aerial.enemy(e,t,dt,p,combo,blade,slam))continue
  driftBack(e,dt)
  if(world?.roaming()&&!e.angry)continue
  if(e.stun>0||e.flinch>t){e.velocity.set(0,0,0);continue}
  const old=q.clone()
  if(e.legend)e.steer(t,dt,from)
  else if(e.submerged||e.beast){
   const offset=p.clone().sub(q);offset.y=0;const d=offset.length();offset.normalize()
   q.addScaledVector(offset,dt*(d>21?8:-2))
   q.y=e.submerged?-17+1.3*Math.sin(t+e.x):sea(q.x,q.z,t).h+3
   e.o.rotation.y=Math.atan2(offset.x,offset.z)
   if((e.cd-=dt)<0&&d<130){e.cd=e.beast?.65:1.7;volley(q,from,true,false)}
  }
  else if(e.guardian)campaign.steer(e,t,dt*(e.slowUntil>t?.4:1),from)
  else if(storm)storm.steer(e,p,t,(e.slowUntil>t?dt*.2:e.ice>t?dt*.4:dt)*(e.lost?.55:1),e.lost===2?()=>{}:volley,from,squall)
  else{
  q.y=(e.boss?6:3)+sea(q.x,q.z,t).h+Math.sin(t*2+e.x)*.55;e.o.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
  if(dist(e)<117){
   let d=V(p.x-q.x,0,p.z-q.z).normalize()
   q.addScaledVector(d,dt*(dist(e)>32?5:dist(e)<18?-5:0));q.addScaledVector(V(d.z,0,-d.x),dt*4*Math.sin(t*.7))
   if(e.lost!==2&&(e.cd-=dt)<0){e.cd=e.boss?.45:.72;volley(q,from,true,false)}
  }
  }
  if(dist(e)<80 && t>=(e.nextWake??0) && t-wakes[4*wakeIndex+2]>=4*wakes[4*wakeIndex+3]){
    wake(wakeIndex,q.x,q.z,t);wakeIndex=(wakeIndex+1)%4;e.nextWake=t+1.35
  }
  e.velocity.copy(q).sub(old).multiplyScalar(1/dt)
 }
 const rockets=shots.filter(b=>b.enemy&&b.missile&&b.life>0)
 shots=shots.filter(b=>{
  if(b.life<=0){retire(b);return false}
  let q=b.o.position
  if(b.missile&&b.enemy&&b.life>3.7)b.v.lerp(from.clone().sub(q).setLength(34),dt*1.8)
  if(b.m&&b.track?.h>0)b.v.lerp(b.track.o.position.clone().sub(q).setLength(118),dt*7)
  if(!b.batched)b.o.lookAt(q.clone().add(b.v))
  q.addScaledVector(b.v,dt)
  if(!b.enemy&&!b.assist&&b.special!=='torpedo'){
   const rocket=rockets.find(r=>r.enemy&&r.life>0&&q.distanceToSquared(r.o.position)<(b.special==='flak'?36:6.25))
   if(rocket){
    interceptRocket(rocket);b.life=0
    retire(b)
    return false
   }
  }
  if(b.m&&(b.trail-=dt)<0){fx.streak(q,0xffe5b6,b.v.clone().multiplyScalar(-.1),3,.29,.22,0);b.trail=.026}
  if(b.enemy){
   if(t<guardUntil&&!b.track&&q.distanceTo(from)<3.8){
    parry(b)
    fx.flash(q,8,0xffd467,.18)
   }else if(q.distanceToSquared(from)<(b.batched?(b.missile?2.89:1.21):3.42)){
    takeHit(b.batched?(b.missile?9:4):10);b.life=0
   }
   else if(b.track&&world?.strikeShip(q))b.life=0
   else if(graze(b,from)){
    if(t>grazeUntil)grazeCount=0
    heavyBank.gain(1.2);grazeCount++;grazeUntil=t+.68;en=Math.min(100,en+2)
    if(range)range.graze++
    world?.extra.gain(4)
    fx.streak(q,0x70ffef,V(0,5,0),1.5,.14,.18,1)
   }
  }
  else if(b.special&&b.special!=='barrageMissile')navalStep(b,q,t,dt,q.distanceToSquared(p)>190**2?foes:contacts(),fx,damage,falls.swell)
  else for(const e of q.distanceToSquared(p)>190**2?foes:contacts())if(e.h>0&&(q.distanceToSquared(e.o.position)<(e.reach||(e.boss?5:2.6))**2||e.legend&&e.intersects(q))){
   const dir=b.v.clone().normalize()
   if(b.assist){
    damage(e,b.assist,0,true,1,{point:q,dir,color:b.tint,secondary:true})
   }else if(!b.m){
    roundHit(e,primaryPower(e)*weapons[b.weapon][3],b.altitude,false,dir,q,b.type)
    if(b.weapon===3||b.weapon===4||b.weapon===5){
     const wave=b.weapon===5,color=weapons[b.weapon][4]
     if(wave)fx.pulse(q,31,color,.54)
     const nearby=contacts().filter(k=>k!==e&&k.h>0&&!k.titan&&q.distanceToSquared(k.o.position)<(wave?31:48)**2)
     nearby.sort((a,b)=>Number(!!b.fly)-Number(!!a.fly))
     for(const k of nearby.slice(0,wave?40:b.weapon===4?5:2)){
      fx.link(q,k.o.position,color)
      damage(k,wave?22:b.weapon===4?18:10,b.altitude,false,1,{color,secondary:true})
     }
    }
   }
   else damage(e,b.payload??(b.m?16:7),b.altitude,false,1,{point:q,dir,heavy:b.m,ordnance:b.special==='barrageMissile',color:b.m?0xffb64a:0x5bffff})
   b.life=0;break
  }
  if(b.enemy&&!campaign?.deep&&!world?.extra.deep&&q.y<1&&b.v.y<0&&q.y<sea(q.x,q.z,t).h-.15){
   b.life=0;fx.pulse(q,1.25,0x9befff,.24)
  }
  const surfaceY=world?.extra.deep?world.extra.floorY-1:campaign?.deep?-21:!b.enemy&&q.y<4?sea(q.x,q.z,t).h:-Infinity
  if(q.y<surfaceY+.02&&!b.enemy&&b.special!=='torpedo'&&b.life>0){
    q.y=surfaceY+.12;b.life=0;fx.pulse(q,b.m?3.6:2.25,0xc7ffff,.3)
    fx.flash(q,1.35,0x87fdff,.16)
    for(let k=0;k<7;k++)fx.streak(q,0xecffff,V(Math.random()*7-3.5,6+Math.random()*8,Math.random()*7-3.5),1.1,.14,.41,22)
  }
  if((b.life-=dt)<=0){retire(b);return false}return true
 })
}
// V44's raised aim placement, independent of weapon, lock, and aim pitch.

function sideOffset(){return 1.33+(wideView()?0:.12*sway)+.8*zoom}
function widePosition(){
 const pos=V(sideOffset(),6.6-.55*zoom,21.5+.22*sortie.guns).applyAxisAngle(up,yaw).add(p)
 pos.y+=clip(camHeight-p.y,-.94,.65)
 // On steep swells don't let vertical lag put the free sight inside the rig.
 if(surf.grounded&&!target){
  const clearance=3.84+21.5*Math.tan(pitch)
  pos.y=Math.max(pos.y,p.y+Math.min(clearance,9.5))
 }
 pos.y=Math.max(pos.y,sea(pos.x,pos.z,t).h+1)
 return pos
}
function verticalOffset(){return (practice?1.48:1.95)-.28*zoom+1.3*framing.melee}
function placeCamera(){
 c.rotation.order='YXZ'
 if(combatView.mix===1){
  c.position.copy(widePosition())
  c.rotation.set(-pitch,yaw,0)
  c.fov=63-24*zoom
  c.updateProjectionMatrix();c.updateMatrixWorld()
  return
 }
 const {melee,air}=framing
 const steady=bladeMode||t<meleeUntil
 c.rotation.set(-(pitch+chase.tilt.value),yaw,steady?0:-sway*.018)
 c.position.set(sideOffset(),verticalOffset(),(practice?10.6:9.6)+boost*.58*(1-melee)+chase.boom.value+3.6*melee).applyQuaternion(c.quaternion).add(p)
 c.position.y+=1.97+clip(camHeight-p.y,-.94,.65)
 const floor=world?.extra.deep?world.extra.floorY+1:campaign?.deep?-19:sea(c.position.x,c.position.z,t).h+.86
 if(c.position.y<floor)c.position.y=floor
 if(pitch<-.28&&melee<.999){
  const blend=T.MathUtils.smoothstep(-pitch,.28,.92)*(1-melee)
  const shoulder=p.clone().add(V(2.65,2.65,3.2).applyAxisAngle(up,yaw))
  c.position.lerp(shoulder,blend)
  c.position.y=Math.max(c.position.y,floor)
  if(target?.h>0){
   const q=target.o.position.clone().sub(c.position)
   const turn=Math.atan2(-q.x,-q.z)-yaw
   c.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend
   c.rotation.x+=(Math.atan2(q.y,Math.hypot(q.x,q.z))-c.rotation.x)*blend
  }
 }
 const mix=combatView.mix
 if(prefs.shake&&!steady)c.position.y+=shake*.55*Math.sin(t*79)
 c.fov=fov-zoom*17
 if(mix){
  c.position.lerp(widePosition(),mix)
  c.rotation.set(T.MathUtils.lerp(c.rotation.x,-pitch,mix),T.MathUtils.lerp(c.rotation.y,yaw,mix),c.rotation.z*(1-mix))
  c.fov=T.MathUtils.lerp(c.fov,63-24*zoom,mix)
 }
 c.updateProjectionMatrix();c.updateMatrixWorld()
}
function frame(now){
 requestAnimationFrame(frame)
 const elapsedFrame=(now-last)/1000
 let dt=clip(elapsedFrame,0,.11);last=now
 if(studio.active){
   windColumns(0,null)
   elapsed+=dt
   body.position.y=.19+.037*Math.sin(elapsed*1.82)
   const [x,y]=studio.tick(dt)
   pose(elapsed,0,0,0,0,x,y,{wear:previewWear,breath:Math.sin(elapsed*1.78),present:1,wind:-.165+.087*Math.sin(elapsed*1.59),flow:.178+.057*Math.sin(elapsed*1.5)})
   rig(elapsed)
   archipelago(elapsed)
   fx.update(0,elapsed,p,vel,false)
   ocean(elapsed,p,prefs.quality)
   return
 }
 if(!started||pause||(photo&&!photoDirty))return
 photoDirty=false
 if(intro>0){
  intro=Math.max(0,intro-dt)
  if(!intro){readyCamera();$('hud').hidden=hidden}
 }
 if(!photo&&!end){dt=blade.consume(dt);if(!dt)return}
 if(!photo&&dt>0&&!document.hidden){
  windowTime+=elapsedFrame;samples++
  if(windowTime>=2){
   const fps=samples/windowTime
   fx.budget(fps,prefs.quality)
   const next=clip(renderScale+(fps<38?-.08:fps>57?.04:0),.68,1)
   if(prefs.adaptive&&Math.abs(next-renderScale)>.001){renderScale=next;resize()}
   $('perf52').textContent=(fps<10?fps.toFixed(1):Math.round(fps))+' FPS  ·  '+r.info.render.calls+' DRAWS  ·  '+shots.length+' SHOTS  ·  '+foes.length+' FOES  ·  '+fx.count()+' FX  ·  '+Math.round(100*(prefs.adaptive?renderScale:1))+'%'
   windowTime=samples=0
  }
 }
 if(t<slowUntil)dt*=.48
 if(!photo)elapsed+=dt
 if(end&&storm)t+=dt
 const delta=photo?0:dt
 if(!photo&&!end&&!intro){
   const sensitivity=(.5+prefs.sensitivity*.25)*.0026*(1-.36*zoom)
   if(!target){
    yaw-=mouseDX*sensitivity
    if(mouseDY)pitch=chase.takeOver(pitch)
    if(mouseDX)chase.manualYaw=1.3
    pitch=clip(pitch+mouseDY*sensitivity,-1.49,1.23)
   }
   turnLean=T.MathUtils.damp(turnLean,target?0:clip(-mouseDX*sensitivity/Math.max(.005,dt),-3,3),18,dt)
   mouseDX=mouseDY=0
   if(world?.roaming()){
    const result=awareness(foes,p,t,dt,rules,world.safe())
    const cap=world.safe()?0:rules.zones[result.name].cap
    if(!cap)for(const b of shots)if(b.enemy)b.life=0
    fleetNear=result.close
    fleetNear.sort((a,b)=>a.o.position.distanceToSquared(p)-b.o.position.distanceToSquared(p))
    const badge=$('zone36')
    badge.textContent=result.name.toUpperCase()+'   /   '+result.active+' ACTIVE / '+cap+'   ·   U'
    badge.style.color=result.name==='Shelter'?'#7dffcf':result.name==='Patrol'?'#ffde8a':'#ff8595'
   }else if(assault&&isFleet(sortie.size)&&foes.some(e=>e.host)){
    fleetNear=approach(foes,p,t,dt,world?.safe())
    fleetNear.sort((a,b)=>a.o.position.distanceToSquared(p)-b.o.position.distanceToSquared(p))
   }else fleetNear=null
   while(dt>0&&!end&&!pause){step(Math.min(.012,dt));dt-=.012}
 }
 const clearance=Math.max(0,p.y-water.h)
 let speed=Math.min(1,vel.length()/baseSpeed),lift=Math.min(1,clearance*.36)
 const glide=ease('glide',surf.gliding?1:0,10,delta)
 const dive=ease('dive',surf.diving?1:0,13,delta)
 const surfMix=surf.carry/33,bank=carving*speed
 const pan=ease('pan',clip((turnSpeed+turnLean)*.32,-1,1),14,delta)
 sway=ease('sway',clip((vel.x*Math.cos(yaw)-vel.z*Math.sin(yaw))/Math.max(baseSpeed,vel.length())-.26*pan,-1,1),19,delta)
 const velocity=ease('speed',speed,21,delta),heightMix=ease('rise',lift,14,delta)
 const dashMix=ease('dash',boost,31,delta)
 const flinch=ease('flinch',Math.min(1,cool[0]/weapons[kit.main][2]),34,delta)
 const floating=ease('bob',landing,26,delta)
 const breath=Math.sin(elapsed*1.78-.32)
 const aimX=-pan*.55,aimY=clip(-pitch*1.86,-1,1)
 lookX=ease('x',aimX,19,delta)
 lookY=ease('y',aimY,19,delta)
 zoom=ease('zoom',focus?1:0,16,delta)
 const trickPose=tricks.pose
 pivot.rotation.set(tricks.axis==='x'?tricks.angle:0,0,tricks.axis==='z'?tricks.angle:0)
 const holdPose=guard||aerial.meteor?{index:1,turn:guard?.4:-.85,f:.55,weight:.8,title:guard?'GUARD':'METEOR',yaw,charging:true}:null
 const rainForce=campaign?.weather.rain??(world?squall:storm?1:0)
 const gust=(.12+.47*rainForce)*(.78+.22*Math.sin(elapsed*2.3)+.13*Math.sin(elapsed*5.2))
 const bearing=yaw-.84-.28*Math.sin(elapsed*.41)
 const state={wear:prefs.wear&&(selected==='rin'||selected==='kai')?damageStage(hp,oil.hull):0,cut:holdPose||blade.pose(t,yaw)||combo.pose(t),spin:trickPose,roll:tricks.axis==='z',wind:ease('wind',sway-pan*.18+gust*Math.sin(bearing),11,delta),flow:ease('flow',Math.max(-.12,velocity+.28*surfMix+gust*.54*Math.cos(bearing)),12,delta),
    brake:Math.max(0,velocity-speed),down:floating,crouch:duckMix,bank,glide,dive,breath,shoot:flinch,yawRate:pan}
 pilot.rotation.y=yaw
 body.rotation.z=bank*.19
 body.rotation.x=-.44*dive-.12*glide+ease('trim',surf.grounded?-.39*(water.dx*Math.sin(yaw)+water.dz*Math.cos(yaw)):0,10,delta)
 body.position.y=.19+.054*Math.sin(elapsed*2.24)+heightMix*.08-.062*floating
 pose(elapsed,velocity,sway,heightMix,dashMix,lookX,lookY,state)
 for(const hair of roster[selected].styles||[])if(hair?.visible){
  hair.rotation.y=.06*Math.sin(t*3.4)+state.wind*.16
  hair.rotation.x=-.13*state.flow;hair.position.z=-3.1*hair.rotation.x
 }
 edge(state.cut,roster[selected].model,p,selected==='rin',combo,style.tier===6)
 const meter=$('styleRank')
 meter.hidden=practice||(!bladeMode&&!style.score)
 if(!meter.hidden){
  meter.querySelector('strong').textContent=ranks[style.tier]
  meter.querySelector('small').textContent=honors[style.tier].toUpperCase()+'   +'+style.tier*5+'%'
  meter.querySelector('i').style.width=(style.tier===6?100:style.score%100)+'%'
  meter.querySelector('span').textContent=guard?'GUARD':t<guardUntil?'PARRY':(state.cut?.chain&&/^[LR]+$/.test(state.cut.chain)?state.cut.chain.split('').join(' › '):state.cut?.move?.[1])||
    (t<combo.flashUntil?'L · FLASH STEP':bladeMode?'L L R · CROSS':'FIRE')
 }
 rig.style(kit.main,stat(3),t,weapons[kit.main][4])
 $('arms').querySelector('.weapon span').textContent=weapons[kit.main][0].toUpperCase()
 rig(elapsed,velocity,sway,heightMix,dashMix,flinch,lookX,lookY,side,bank,glide,dive,trickPose,t<skimUntil||heavyBank.report().drive>0)
 wing?.draw(t)
 const cue=$('actionCue'),parry=t>=combo.ready&&(combo.index===2||combo.index<0||t-combo.ready>=.56)&&parryTarget(contacts(),p,t)
 const releaseNow=plunge.active&&plunge.pressed&&surf.canSkim(clearance)
 const follow=wing&&t<wing.combo.until
 cue.classList.toggle('gold',!!(releaseNow||parry||follow))
 cue.textContent=plunge.active?(releaseNow?'RELEASE V   /   SKIM':plunge.pressed?'HOLD V   /   TIDAL CRASH':'TIDAL CRASH'):
   follow?'TAP V   /   '+(selected==='kai'?'CROSSFIRE':'LIFELINE')+'   '+(wing.combo.until-t).toFixed(1):
   parry?'V   /   PARRY':t<plunge.until?'V   /   TIDAL CRASH   '+(plunge.until-t).toFixed(1):''
 cue.hidden=!cue.textContent
 $('skimLight').hidden=t>=skimUntil
 if(t<skimUntil)$('skimLight').textContent='SKIM   /   2× STAGGER   '+(skimUntil-t).toFixed(1)+' S'
 let weather=null
 $('zone36').hidden=!world?.roaming()
 kit.draw(t,p,world,practice,bonusUntil-t,t<rewardUntil?reward:'')
 if(!practice){
  wreckage.draw(t,p,fx)
  fallSounds.step(t)
  suction.draw(t,rig,prefs.blood)
  $('absorbHint').hidden=!world?.roaming()||!!end||!overPool(p,oil.slicks,t,prefs.blood,clearance)
  blood.draw(t,p,surf.grounded,prefs.blood,fx,suction.draining.length?oil.slicks.concat(suction.draining):oil.slicks)
 }
 if(storm){
  if(world){
   weather=world.draw(t,yaw)
   sun.intensity=weather.lightning?7:2.3-1.65*weather.night
   squall=weather.rain
  }
  rain(t,weather?.rain)
 }
 if(campaign){
  if(world){
   weather.deep=campaign.deep
   weather.rain=campaign.weather.rain
   if(weather.deep){s.fog.color.setHex(0x073954);s.fog.near=9;s.fog.far=89}
  }else{weather=campaign.weather;campaign.draw(t,yaw)}
  rain(t,weather.rain)
 }
 if(t>=nextCue||end){
  nextCue=t+.25
  const nearby=contacts(),roaming=!!world?.roaming()
  let threats=0,boss=false
  for(const e of nearby){
   if(e.h<=0||e.dummy||roaming&&!e.angry)continue
   if(e.boss||e.titan||e.beast)boss=true
   if(e.o.position.distanceToSquared(p)<140*140)threats++
  }
  const fleet=!!(assault&&!world||world?.battleMusic())
  const incoming=shots.some(b=>b.enemy&&b.life>0&&b.o.position.distanceToSquared(p)<110**2)
  const interior=!!world?.extra.interior
  const state={locked:!!target,rescue:campaign?.rescue?campaign:null,harbor:practice||!!range,time:t,win:!!end&&end!=='Hull lost',loss:end==='Hull lost',boss,fleet,large:threats>=10,
   threat:!practice&&(incoming||threats>0||!!range?.fire),port:!!world?.port(),interior,
   deep:!interior&&!!(weather?.deep||campaign?.deep),rain:weather?.rain??(storm&&!world?1:0),
   night:weather?.night||0,speed:vel.length(),height:clearance}
  score.step(state);clips.step(state)
 }
 if(!world?.extra.deep&&!campaign?.deep&&(!storm||world))archipelago(elapsed)
 if(batteries){
  ordnance.draw()
  const {volleys,blocks,heat}=batteries.draw()
  const heatBars=heat.map((h,i)=>'<i style="--h:'+Math.round(h*100)+'%;--c:'+(h>.77?'#ff8259':'#6df8e3')+'">'+(i+1)+'</i>').join('')
  const data=heavyBank.report()
  if(heatBars!==lastBars){$('heat65').innerHTML=heatBars;lastBars=heatBars}
  $('arms').querySelectorAll('.weapon span')[1].textContent=data.name
  $('kit').textContent+='\nT '+commands[arsenal.command].toUpperCase()+' · '+sortie.guns+' AUTO   /   '+(data.charge?'CHARGE '+Math.round(100*data.charge):'HEAT '+Math.round(100*data.heat))+'%'+(stat(4)>=25?'  B '+(data.drive?data.drive.toFixed(1)+'s':Math.floor(data.meter)+'%'):'')

  if(range)range.draw(t,ordnance.results)
  else if(assault&&$('aux'))$('aux').textContent=sortie.guns+' AUTO  ·  '+volleys+' '+(new Set(sortie.mounts.slice(0,sortie.guns)).size>1?'MIXED':turretRounds[sortie.mounts[0]].name.toUpperCase())+'  ·  N '+(teamReady>t?Math.ceil(teamReady-t)+' S':'READY')
 }
 for(let e of foes)if(!e.swarm){
  const distance=e.o.position.distanceToSquared(c.position)
  if(e.boss||distance<90**2||photo||elapsed>=(e.nextPose??0)){
   e.animate(elapsed,e.stun,e.shielded)
   e.nextPose=elapsed+(distance>210**2?.125:.05)
  }
  if(e.entry)e.o.scale.setScalar(e.originScale*T.MathUtils.smoothstep(t-e.born,0,e.entry))
 }
 fx.update(delta,elapsed,p,vel,dash>0,clearance,landing,t)
 foam(p,vel,t,surf.grounded&&!water.flat)
 streaks(elapsed,speed,boost,rig.exhaust,trickPose)
 $('wind').style.opacity=photo?0:Math.min(.86,boost*1.5)
 $('wind').style.transform='scale('+(1+(1-boost)*.38)+')'
 c.rotation.order='YXZ'
 if(photo){
  const center=2+1.26*(1-T.MathUtils.smoothstep(radius,1.5,5.6))
  c.position.copy(p).add(V(radius*Math.cos(tilt)*Math.sin(spin),center+radius*Math.sin(tilt),radius*Math.cos(tilt)*Math.cos(spin)))
  c.position.y=Math.max(campaign?.deep?-19.8:sea(c.position.x,c.position.z,t).h+.35,c.position.y);c.lookAt(p.x,p.y+center,p.z)
  c.fov=48
 }else{
  const travelFov=56+velocity*3+dashMix*10+surfMix*6
  fov=T.MathUtils.damp(fov,bladeMode?60:t<meleeUntil?fov:travelFov,6,delta)
  placeCamera()
  if(intro){
    let a=1-intro/3.18,u=T.MathUtils.smootherstep(a,.105,1)
    let theta=(1-u)*(2.78-.23*a)+yaw*u
    if(wideView()){
     const pos=V(1.33*u,3.34+(combatView.height-3.34)*u+2.25*Math.sin(Math.PI*u),2.55+u*(combatView.distance-2.55))
     c.position.copy(pos.applyAxisAngle(up,theta)).add(p)
     c.rotation.set(-.115*(1-u)-pitch*u-.415*Math.sin(u*Math.PI),theta,.055*Math.sin(u*Math.PI))
     c.fov=36+27*u+8*Math.sin(u*Math.PI)
    }else{
    let length=2.55+u*7.05
    c.position.set(Math.sin(theta)*length+u*1.33,p.y+3.34+u*.84+2.25*Math.sin(Math.PI*u),Math.cos(theta)*length)
    c.rotation.set(-.115+.088*u-.415*Math.sin(u*Math.PI),theta,Math.sin(u*Math.PI)*.055)
    c.fov=36+20*u+8*Math.sin(u*Math.PI)
    }
  }
 }
 c.updateProjectionMatrix();c.updateMatrixWorld()
 if(storm)storm.draw(t,clearance,auto,foes,c,p)
 windColumns(t,p)
 bursts.draw(t)
 if(storm)setSightline(photo?null:target)
 batteries?.clearSight(c,!photo&&!intro)
 drawBullets(shots,c)
 warnings(shots,c,p,!photo&&!hidden&&!intro&&!end)
 ocean(t,p,prefs.quality,true,!!storm,weather)
 if(shotRequested){
    shotRequested=false
    r.domElement.toBlob(b=>{
       if(!b)return
       let a=document.createElement('a');a.download='Tidebreak-'+Date.now()+'.png'
       a.href=URL.createObjectURL(b);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)
    })
 }
 const mark=target?.h>0?target:sight.scan(contacts())
 const visible=!photo&&!hidden&&!intro&&!end
 points.draw(t,visible&&prefs.numbers)
 director(guns,t,c,visible&&!bladeMode&&!practice,mark,rig.socket(-side),kit.main===2,cool[1],heavyBank.report())
 sight.draw(mark,auto,t,cool[0]/weapons[kit.main][2],zoom,visible)
 if(visible){
   if(practice&&surf.windName&&!$('hint').dataset.riding){
    $('hint').dataset.riding='1'
    $('hint').innerHTML='Auto glide　 Steer with <kbd>WASD</kbd>　 Auto dive　 <kbd>Shift</kbd> Air roll'
   }
   const giant=surf.giantGrace>0
   const incoming=approaching(water.distance,vel.z)
   const warning=$('swellCue')
   warning.hidden=!surf.grounded||(!giant&&!incoming)
   warning.textContent=warning.hidden?'':giant?'GIANT WAVE  •  NOW':'GIANT WAVE  •  '+Math.ceil(Math.abs(water.distance))+' M'
   const crest=surf.grounded&&(surf.grace>0||surf.crest>.94)
   const cue=surf.canSkim(clearance)&&(!plunge.active||plunge.pressed)
   $('surf').classList.toggle('updraft',!!surf.windName)
   $('surf').dataset.flow=surf.windName
   const airLabel=cue?(plunge.active?'Release V!':'Tap Space!'):tricks.active?tricks.name:surf.diving?'Diving':surf.flight?'Flight':surf.windName|| (surf.gliding?'Gliding':surf.pullout>0?'Pullout':surf.vy>0?'Airborne':'Descent')
   let status=aerial.meteor?'Meteor':t<aerial.liftUntil?'Air combo':airLabel
   if(surf.grounded){
    if(giant)status=surf.charging?'Release!':'Tap Space'
    else if(surf.skim>0&&!surf.charging)status='Skimming'
    else if(incoming)status=vel.length()<=12?'Build speed':surf.charging?(surf.charge>=1?'Hold…':'Charging'):'Hold Space'
    else if(surf.charging)status=crest?'Release!':surf.charge>=1?'Charged':'Charging'
    else status=crest?'Crest · Space':surf.slope<-.065&&speed>.35?'Surfing':surfMix>.2?'Carving':'Skating'
   }
   if(water.flat&&surf.grounded&&!surf.charging)status=world?.extra.interior?'Inside':world?.extra.deep||campaign?.deep?'Submerged':'On deck'
   $('rideState').textContent=status.toUpperCase()
   $('surf').classList.toggle('perfect',giant||(!incoming&&crest)||cue)
   $('rideSpeed').textContent=Math.round(vel.length())
   $('rideFill').style.transform='scaleX('+(surf.grounded?(surf.charging?surf.charge:surf.crest):tricks.active&&!cue?tricks.progress:en/100)+')'
   $('rideStat').textContent=!surf.grounded?clearance.toFixed(1)+' M':surf.charging?Math.floor(surf.charge*100)+'%':surf.chain?'×'+surf.chain+' CHAIN':''
 }
 $('graze48').hidden=t>=grazeUntil
 if(t<grazeUntil)$('graze48').textContent='GRAZE ×'+grazeCount+'  +'+2*grazeCount+' BOOST'
 if(visible)drawUI({p,c,travel,hp,maxHull:oil.hull,en,rep,cool,interval:weapons[kit.main][2],foes:contacts(),yaw,t,target:mark,flash,auto,notice,practice,best:surf.best,storm:!!storm,range,nav:weather?.nav})
}
requestAnimationFrame(frame)
let retry=''
try{retry=sessionStorage.retryTide;delete sessionStorage.retryTide}catch{}
if(retry?.startsWith('mission'))startMission(Number(retry.slice(7)))
else if(retry==='world')startTorment(false,true,true)
else if(retry==='assault')startTorment(false,true)
else if(retry==='storm')startTorment(false)
else if(retry)launch()
