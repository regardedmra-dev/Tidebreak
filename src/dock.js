import {payload} from './payload'
import * as T from 'three'
import {makeRig} from './rig'
import {turretPair} from './escorts'
import {capacity,classes,commands,priorities,slots,mods,upgrade,rewards,spec,weapons65,active,gates} from './arsenal.mjs'
import {turretRounds} from './rounds.mjs'
import {missions} from './tides.mjs'
const $=id=>document.getElementById(id)
let studio
function preview(holder,rescue,n,types,id){
 if(!studio){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.setSize(640,286,false)
  const camera=new T.PerspectiveCamera(34,640/286,.1,100)
  const models=new Map()
  studio={renderer,camera,models}
 }
 const {renderer,camera,models}=studio
 if(!models.has(rescue)){
  const scene=new T.Scene(),gear=makeRig(scene,rescue)
  gear(0)
  models.set(rescue,{scene,pack:payload(gear,rescue),battery:turretPair(gear,10,rescue,()=>{})})
 }
 const {scene,battery,pack}=models.get(rescue)
 pack.update(id,0,1,true,false,false)
 holder.append(renderer.domElement)
 let theta=.48
 function draw(){
  battery.display(n,types,theta)
  camera.position.set(9*Math.sin(theta),5.2,-9*Math.cos(theta))
  camera.lookAt(0,1.7,0);renderer.render(scene,camera)
 }
 renderer.domElement.onpointerdown=e=>renderer.domElement.setPointerCapture(e.pointerId)
 renderer.domElement.onpointermove=e=>{
  if(e.buttons){theta+=e.movementX*.014;draw()}
 }
 draw()
 return draw
}
export function dock(node,sortie,oil,save,stats,pilot){
 const a=sortie.arsenal,rank=oil.levels[4],n=capacity(rank)
 const box=document.createElement('section')
 box.className='dock65'
 node.insertBefore(box,node.querySelector('.wheel'))
 const opts=(names,id)=>names.map((k,i)=>'<option value="'+i+'" '+(i===id?'selected':'')+'>'+k+'</option>').join('')
 const select=(label,id,names,value)=>'<label>'+label+'<select id="'+id+'">'+opts(names,value)+'</select></label>'
 const ord=['Group order',...commands]
 const gunNames=Object.values(turretRounds).map(v=>v.name)
 const names=weapons65.map(w=>w[0])
 const mountList=Object.keys(turretRounds)
 const panels=['Main guns','Heavy weapons','Turrets','Workshop']
 let tab=1,chosen=active(a,rank)
 const old=[...node.children].filter(el=>el!==box&&!el.classList.contains('balance')&&el.id!=='equip')
 const nav=document.createElement('nav'),article=document.createElement('article')
 box.append(nav,article)
 nav.innerHTML=panels.map(title=>'<button>'+title+'</button>').join('')
 ;[...nav.children].forEach((b,i)=>b.onclick=()=>{tab=i;render()})
 function bind(id,fn){$(id).onchange=e=>{fn(+e.target.value);save();render()}}
 function render(){
  old.forEach(o=>o.hidden=tab!==0)
  ;[...nav.children].forEach((b,i)=>b.classList.toggle('selected65',i===tab))
  const bank=slots(rank)
  const title='<div class="title65">'+classes[n/2]+'　 /　 RIG '+rank+'　 ·　 '+n+' MOUNTS</div>'
  if(tab===0){article.innerHTML='<small>Pin a complete loadout below. Main guns gain 4% per 50 hits outside training, up to M5. Press Q to equip.</small>';return}
  if(tab===1){
   article.innerHTML=title+'<div class="grid65">'+Array.from({length:3},(_,i)=>i<bank?select('Slot '+(i+1)+(i===a.slot?' · Active':''),'slot65'+i,names,a.bank[i]):'<label>Slot '+(i+1)+'<small>Rigging '+[0,10,18][i]+'</small></label>').join('')+'</div><div class="guns65">'+names.map((name,i)=>{
    const w=weapons65[i],s=spec(a,i)
    return '<button data-heavy="'+i+'" style="--tone:#'+w[2].toString(16)+'" class="'+(active(a,rank)===i?'selected65':'')+'">'+name+' <span>'+s.reload.toFixed(1)+'s</span><small>'+w[3]+'</small></button>'
   }).join('')+'</div><small>Click a weapon to fit the active slot. Alt + wheel cycles unlocked slots. Hold RMB for alternate fire.</small>'
   for(let i=0;i<bank;i++)bind('slot65'+i,v=>{a.bank[i]=chosen=v;a.slot=i})
   article.querySelectorAll('[data-heavy]').forEach(b=>b.onclick=()=>{a.bank[a.slot]=chosen=+b.dataset.heavy;save();render()})
  }
  if(tab===2){
   article.innerHTML=title+'<div class="rig65"><div id="model65"></div><div>'+select('Group order','orders65',commands,a.command)+select('Target priority','priority65',priorities,a.priority)+'<small>Drag the rig to rotate. Individual orders override T. Press Q to return.</small><button id="all65">Unify orders</button></div></div>'+
   (n?'<div class="row65"><b>Bay</b><b>Weapon</b><b>Order</b><b>Rate</b><b>Damage</b><b>Upgrade</b></div>':'<p>Manual guns only. Press L and train Rigging once to install your first two turrets.</p>')+
   Array.from({length:n},(_,i)=>{
    const cost=30+25*a.tuning[i]
    return '<div class="row65"><b>'+(i%2?'R':'L')+(1+(i>>1))+'</b>'+select('','bay'+i,gunNames,mountList.indexOf(sortie.mounts[i]))+select('','rule'+i,ord,a.orders[i]+1)+select('','rpm'+i,['Precise','Normal','Rapid'],a.rates[i])+'<span>'+Math.round(stats[i])+' · M'+Math.min(5,Math.floor(a.turretXP[i]/60))+'</span><button id="tune'+i+'" '+(a.tuning[i]>=5||cost>oil.wallet?'disabled':'')+'>Lv '+a.tuning[i]+' · '+(a.tuning[i]===5?'MAX':cost)+'</button></div>'
   }).join('')+'<small>Each level adds 8% power, 4.5% fire rate and tighter spread. Precise trades speed for accuracy. Damage is per deployment. Earn +3% per 60 turret hits outside training, up to M5.</small>'
   preview($('model65'),pilot==='rin',n,sortie.mounts,active(a,rank))
   bind('orders65',v=>a.command=v);bind('priority65',v=>a.priority=v)
   $('all65').onclick=()=>{a.orders.fill(-1);save();render()}
   for(let i=0;i<n;i++){
    bind('rule'+i,v=>a.orders[i]=v-1)
    bind('rpm'+i,v=>a.rates[i]=v)
    bind('bay'+i,v=>{sortie.mounts[i]=mountList[v];$('mount'+i).value=sortie.mounts[i];$('mount'+i).dispatchEvent(new Event('change',{bubbles:true}))})
    $('tune'+i).onclick=()=>{upgrade(oil,a.tuning,i);save();render()}
   }
  }
  if(tab===3){
   const cfg=spec(a,chosen),m=a.upgrades[chosen]
   article.innerHTML='<div class="grid65">'+select('Weapon','shop65',names,chosen)+select('Partner · L','mate65',['Pulse','Gatling','Arc','Rockets','Laser'],a.companion)+select('Partner · R','mateR65',['Pulse','Gatling','Arc','Rockets','Laser'],a.mateRight)+'<label>Energy tint<input id="tint65" type="color" value="'+(a.color||'#73ffff')+'"><button id="stock65">Default</button></label></div>'+
   '<p>Mastery '+a.mastery[chosen]+' hits　 ·　 Power ×'+cfg.power.toFixed(2)+'　 ·　 Reload '+cfg.reload.toFixed(2)+' s</p>'+
   select('Evolution · 40 hits outside training','branch65',['Standard','Swarm · wider coverage','Siege · heavier damage'],a.branch[chosen])+
   '<div class="guns65">'+mods.map((v,i)=>{
    const price=30+m[i]*25
    const usable=i===3?![5,8,9].includes(chosen):i===5?chosen!==9:true
    return '<button data-mod="'+i+'" '+(!usable||price>oil.wallet||m[i]===5?'disabled':'')+'>'+v+' · '+m[i]+'<span>'+(!usable?'N/A':m[i]===5?'MAX':price+' oil')+'</span><small>'+['+9% power','+9% cadence','−6.5% reload','−12% spread','+9% speed','+8% radius','−9% heat','+5% critical','+1 penetration','+1 payload'][i]+'</small></button>'
   }).join('')+'</div>'+select('Seven Tides · Boss core','core65',['None',...rewards.map((r,i)=>r+' · '+missions[i].boss)],a.core)+
   '<small>'+['Defeat a Seven Tides guardian to unlock its core.','Two extra payloads','13% critical chance','Three more penetration levels','Slows impacted enemies','Secondary airburst','38% wider radius','Four extra Tesla links'][a.core]+'</small>'
   bind('shop65',v=>chosen=v);bind('mate65',v=>a.companion=v);bind('mateR65',v=>a.mateRight=v)
   $('tint65').onchange=e=>{a.color=e.target.value;save()}
   $('stock65').onclick=()=>{a.color=null;save();render()}
   $('branch65').disabled=a.mastery[chosen]<40
   bind('branch65',v=>a.branch[chosen]=v)
   rewards.forEach((_,i)=>$('core65').options[i+1].disabled=!a.drops[i])
   bind('core65',v=>a.core=v)
   article.querySelectorAll('[data-mod]').forEach(b=>b.onclick=()=>{upgrade(oil,m,+b.dataset.mod);save();render()})
  }
  node.querySelector('.balance').textContent='LEVEL '+(oil.rank+1)+'　 /　 '+oil.wallet+' BLOOD OIL'
 }
 render()
}
export function progression(level){
 const n=capacity(level),next=gates.find(v=>v>level)
 return classes[n/2]+' · '+n+' turrets'+(next?' · Next pair at '+next:'')+' · '+slots(level)+' heavy slots'
}
