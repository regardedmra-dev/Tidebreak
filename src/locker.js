import {dock,progression} from './dock'
import {capacity,slots as slotCount,loadArsenal} from './arsenal.mjs'
import {turretPreview} from './turret-preview'
import {Oil,weapons,stats} from './oil.mjs'
import {rounds,turretRounds,loadMounts} from './rounds.mjs'
import * as T from 'three'
import {sea} from './surf.mjs'
const $=id=>document.getElementById(id)
export function locker(scene,sortie,close){
 let raw={}
 try{raw=JSON.parse(localStorage.tideOil||'{}')||{}}catch{}
 const oil=new Oil(raw),allowed=i=>Number.isInteger(i)&&i>=0&&(i<4||i===6||oil.drops.includes(i))
 let main=allowed(raw.main)?raw.main:0,slots=Array.isArray(raw.slots)?raw.slots.slice(0,2):[],sky=!!raw.sky
 const stats65=Array(10).fill(0)
 function syncRank(){
  sortie.guns=capacity(oil.levels[4])
  sortie.arsenal.slot=Math.min(sortie.arsenal.slot,slotCount(oil.levels[4])-1)
 }
 syncRank()
 const save=()=>{
  syncRank()
  const {wallet,levels,drops,buoy}=oil
  try{localStorage.tideOil=JSON.stringify({slicks:oil.slicks.filter(a=>!a.locked),wallet,levels,drops,buoy,main,slots,sky})
   localStorage.tideAssault=JSON.stringify(sortie)
  }catch{$('oil').textContent='UNSAVED'}
 }
 const light=new T.Mesh(new T.OctahedronGeometry(3),new T.MeshBasicMaterial({color:0xff3762}))
 const pole=new T.Mesh(new T.CylinderGeometry(.22,.8,55),new T.MeshBasicMaterial({color:0xff4a68,transparent:true,opacity:.68}))
 scene.add(light,pole);light.visible=pole.visible=false
 const lines=['Hull points','Boost recovery','Travel speed','Main damage','Turret damage','Melee damage']
 const value=(i,n)=>i===4?capacity(n)+' guns · +'+4*n+'%':i===0?100+n*6:'+'+n*[0,5,2,4,4,6][i]+'%'
 function show(level,home=false,pilot){
  const node=$('locker')
  node.innerHTML='<div class="balance">LEVEL '+(oil.rank+1)+'　 /　 '+oil.wallet+' BLOOD OIL</div>'
  if(level){
   node.innerHTML+='<p>'+progression(oil.levels[4])+'</p><small>Pairs 1 / 3 / 5 / 12 / 20 · Heavy mounts 8 · Slots 10 / 18 · Tracking 15 · Overdrive 25 · Damage bonus 30</small><p>Next level　 '+oil.price+' Blood Oil</p>'+stats.map((s,i)=>{
    const n=oil.levels[i]
    return '<button class="training" data-stat="'+i+'" '+(oil.price>oil.wallet||n>=30?'disabled':'')+'><b>'+s+'　'+n+'</b><span>'+lines[i]+'　'+value(i,n)+(n<30?' → '+value(i,n+1):' MAX')+'</span></button>'
   }).join('')+'<button id="respec" '+(!home||!oil.rank?'disabled':'')+'>Refund all levels at Azure Haven</button>'
   node.querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{oil.buy(+b.dataset.stat);save();show(true,home,pilot)})
   $('respec').onclick=()=>{if(home){oil.reset();save();show(true,home,pilot)}}
   return
  }
  const options=list=>Object.entries(list).map(([id,v])=>'<option value="'+id+'">'+v.name+'</option>').join('')
  node.innerHTML+='<div class="wheel">'+weapons.map(([name,desc,,,color],i)=>'<button data-main="'+i+'" style="--tone:#'+color.toString(16).padStart(6,'0')+'" '+(allowed(i)?'':'disabled')+'><b>'+name+'</b><small>'+(allowed(i)?desc+' · M'+Math.min(5,Math.floor(sortie.arsenal.primaryXP[i]/50)):'Defeat '+desc.split(' ')[0])+'</small></button>').join('')+'<div id="ammoPreview"></div></div><div class="ammo35"><label>Main rounds<select id="shell">'+options(rounds)+'</select></label><label>All turrets<select id="auto35">'+options(turretRounds)+'</select></label></div><div id="mounts48"></div><small id="turretInfo47"></small><label><input type="checkbox" id="sky"> Prefer airborne targets on lock</label><div id="pins"></div><button id="equip">Equip　 /　 Q</button>'
  let draft=main
  const pick=i=>{draft=i;node.querySelectorAll('[data-main]').forEach(b=>b.classList.toggle('chosen',+b.dataset.main===i))}
  node.querySelectorAll('[data-main]').forEach(b=>b.onclick=()=>pick(+b.dataset.main))
  pick(main);$('sky').checked=sky;$('shell').value=sortie.primary;$('auto35').value=sortie.automatic
  const mountBox=$('mounts48')
  mountBox.innerHTML=Array.from({length:10},(_,i)=>(i%2?'Right ':'Left ')+(1+(i>>1))).map((label,i)=>
    '<label>'+label+'<select id="mount'+i+'">'+options(turretRounds)+'</select></label>').join('')
  const selectors=[...mountBox.querySelectorAll('select')]
  const preview=(field=$('auto35'))=>{
   const item=turretRounds[field.value]
   $('ammoPreview').innerHTML=turretPreview(field.value,item)
   $('ammoPreview').style.color='#'+item.color.toString(16).padStart(6,'0')
   $('turretInfo47').textContent=item.info
   $('turretInfo47').style.color=field.style.borderColor='#'+item.color.toString(16).padStart(6,'0')
  }
  const setMounts=types=>{
   selectors.forEach((el,i)=>{
    el.disabled=i>=sortie.guns;el.parentElement.hidden=el.disabled
    el.value=types[i]
    el.style.borderColor='#'+turretRounds[el.value].color.toString(16).padStart(6,'0')
    el.onchange=()=>{preview(el);$('auto35').selectedIndex=selectors.every(v=>v.value===el.value)?el.selectedIndex:-1}
    el.onfocus=()=>preview(el)
   })
   $('auto35').selectedIndex=selectors.every(el=>el.value===types[0])?selectors[0].selectedIndex:-1
   preview(selectors[0])
  }
  $('auto35').onchange=()=>setMounts(Array(10).fill($('auto35').value))
  setMounts(sortie.mounts)
  const mounted=()=>selectors.map(el=>el.value)
  const mixedLabel=document.createElement('option')
  mixedLabel.disabled=true;mixedLabel.textContent='Mixed'
  // A placeholder keeps mixed sets visibly distinct from a uniform loadout.
  $('auto35').append(mixedLabel)
  const sync=()=>{$('auto35').selectedIndex=selectors.every(v=>v.value===selectors[0].value)?selectors[0].selectedIndex:$('auto35').options.length-1}
  mountBox.onchange=sync;sync()
  for(let i=0;i<2;i++){
   const load=document.createElement('button'),pin=document.createElement('button')
   function refresh(){const a=slots[i];load.disabled=!allowed(a?.main);load.textContent=load.disabled?'Empty':weapons[a.main][0]+' / '+rounds[a.type]?.name+' / '+(new Set(a.mounts).size>1?'Mixed':turretRounds[a.auto]?.name)}
   pin.textContent='Pin '+(i+1)
   pin.onclick=()=>{slots[i]={main:draft,type:$('shell').value,auto:selectors[0].value,mounts:mounted(),profile:Object.fromEntries(['bank','slot','command','priority','orders','rates','color','companion','mateRight'].map(k=>[k,structuredClone(sortie.arsenal[k])]))};refresh();save()}
   load.onclick=()=>{const a=slots[i];pick(a.main);$('shell').value=a.type;setMounts(loadMounts(a.mounts,a.auto));sync()
    if(a.profile){
     const profile=loadArsenal(a.profile)
     for(const k of ['bank','slot','command','priority','orders','rates','color','companion','mateRight'])sortie.arsenal[k]=profile[k]
     syncRank()
    }}
   refresh();$('pins').append(pin,load)
  }
  dock(node,sortie,oil,save,stats65,pilot)
  $('equip').onclick=()=>{
   main=draft;sky=$('sky').checked;sortie.primary=$('shell').value;sortie.mounts=mounted();sortie.automatic=sortie.mounts[0];save();close()
  }
 }
 function draw(t,p,world,practice,bonus,result){
  const b=world&&oil.buoy
  light.visible=pole.visible=!!b
  let extra=''
  if(b){
   const h=sea(b.x,b.z,t).h
   light.position.set(b.x,h+6,b.z);pole.position.set(b.x,h+27,b.z)
   extra=' · BUOY '+Math.round(Math.hypot(p.x-b.x,p.z-b.z))+' m'
  }
  $('oil').hidden=practice
  const {amount,nearest,point}=oil.available(p)
  const hint=world&&!world.roaming()?'AWAIT VICTORY':amount?'F   ABSORB '+amount:point?'SLICK   '+Math.round(nearest)+' m':'AWAIT VICTORY'
  $('oil').textContent='BLOOD OIL  '+oil.wallet+extra+(oil.pending?'\n'+oil.pending+' AT SEA   /   '+hint:'')+(result?'\n'+result:'')
  $('kit').hidden=practice
  $('kit').textContent=bonus>0?'DODGE  +25% SPEED  +30% FIRE  '+bonus.toFixed(1):'Q   '+weapons[main][0].toUpperCase()+'   /   '+rounds[sortie.primary].name.toUpperCase()+'    L  LEVEL UP'
 }
 return {stats65,oil,show,draw,save,get main(){return main},get sky(){return sky}}
}
