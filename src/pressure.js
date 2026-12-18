import {tune,kinds,defaults} from './awareness.mjs'
let raw
try{raw=JSON.parse(localStorage.tideAggro)}catch{}
export const rules=tune(raw)
export function tuning(){
 const panel=document.getElementById('pressure')
 panel.innerHTML='<p>Free sailing only　 /　 Safe ports stay peaceful</p><div class="tuneRow"><b>ZONE</b><b>SENSE %</b><b>GROUP</b><b>ACTIVE</b><b>CHASE m</b></div>'
 function input(obj,key,max,min=0){
  const n=document.createElement('input')
  n.type='number';n.min=min;n.max=max;n.value=obj[key];n.setAttribute('aria-label',key)
  n.oninput=()=>{if(n.value!==''){obj[key]=Math.min(max,Math.max(min,Math.round(Number(n.value))));save()}}
  n.onchange=()=>{obj[key]=Math.min(max,Math.max(min,Math.round(Number(n.value))));n.value=obj[key];save()}
  return n
 }
 function save(){try{localStorage.tideAggro=JSON.stringify(rules)}catch{panel.querySelector('p').textContent='Changes apply to this session only.'}}
 for(const zone in defaults){
  const row=document.createElement('div'),z=rules.zones[zone]
  row.className='tuneRow';row.textContent=zone
  row.append(input(z,'sense',500),input(z,'pack',8,1),input(z,'cap',160),input(z,'leash',1200,60))
  panel.append(row)
 }
 panel.insertAdjacentHTML('beforeend','<p>Sense scales detection distance. Group limits responders per squad of eight. Active caps all pursuers. Set Active to 0 for peace. Chase limits distance from home.</p><b>DETECTION DISTANCE　 /　 METERS</b>')
 const grid=document.createElement('div');grid.className='creatures'
 for(const k in kinds){
  const label=document.createElement('label')
  label.textContent=k;label.append(input(rules.kinds,k,300));grid.append(label)
 }
 panel.append(grid)
 const reset=document.createElement('button');reset.textContent='Restore defaults'
 reset.onclick=()=>{Object.assign(rules,tune());save();tuning()}
 panel.append(reset)
}
