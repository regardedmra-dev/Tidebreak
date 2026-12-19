import {director,titles,trim,music} from './score.mjs'
const $=id=>document.getElementById(id)
export function soundtrack(prefs,context,save){
 const decide=director(),voices=[],labels={music:'Music',ocean:'Ocean',effects:'Effects',voice:'Voice'}
 let ctx,bus,filter,override=-1,scene=decide({title:true}),quiet=false,last=-1,unlocked=false
 function create(i){
  // Only materialize the compressed bytes of recordings we actually play.
  const el=$('mp3-'+i)
  const media=new Audio()
  media.preload="metadata";media.loop=true
  if(el.dataset.track)media.src=el.dataset.track
  else{
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(el.textContent):Uint8Array.from(atob(el.textContent),c=>c.charCodeAt(0))
  media.src=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}))
  }
  const gain=ctx.createGain()
  gain.gain.value=0
  ctx.createMediaElementSource(media).connect(gain)
  gain.connect(music(i)?bus:filter)
  return {media,gain,goal:0}
 }
 function set(param,value,tau){
  param.setTargetAtTime(value,ctx.currentTime,tau)
 }
 function update(){
  if(!unlocked)return
  const preview=override>=0,chosen=preview?override:scene.cue
  const live=prefs.sound&&!document.hidden
  set(filter.frequency,!preview&&scene.deep?470:19500,.24)
  for(let i=0;i<titles.length;i++){
   const level=(music(i)?prefs.music:prefs.ocean)/100
   const mix=preview||music(i)?Number(i===chosen):i===6?scene.shore:scene.sea
   const factor=preview?1:quiet?.40:music(i)?scene.deep?.68:scene.combat?.84:1:scene.combat?.55:1
   const goal=live?mix*level*trim[i]*factor:0
   if(!voices[i]&&goal<.0001)continue
   const v=voices[i]??=create(i)
   if(goal>0&&v.media.paused&&!v.pending){
    v.pending=true
    v.media.play().catch(err=>{if(err.name!=='AbortError')console.warn('Playback',titles[i],err.name)}).finally(()=>v.pending=false)
   }
   if(Math.abs(goal-v.goal)>.001||!goal&&v.goal){
    v.goal=goal
    set(v.gain.gain,goal,!live?.015:preview?.13:scene.combat?.39:.85)
   }
   if(!goal&&!v.media.paused&&(v.gain.gain.value<.00045||!live))v.media.pause()
  }
  if(last!==chosen){
   last=chosen
   const output=$('playing53')
   if(output)output.textContent=titles[last]
  }
 }
 function unlock(){
  if(!prefs.sound)return
  try{
   if(!ctx){
    ctx=context();bus=ctx.createGain();bus.connect(ctx.destination)
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=-3;filter.connect(bus)
    unlocked=true
   }
   if(ctx.state==='suspended')ctx.resume()
   update()
  }catch(err){console.warn('Soundtrack unavailable',err.message)}
 }
 for(const type of ['pointerdown','keydown','click'])document.addEventListener(type,unlock,{capture:true})
 document.addEventListener('visibilitychange',update)
 setInterval(update,250)
 function settings(){
  $('prefs').insertAdjacentHTML('afterbegin','<section id="mixer53"><small>NOW PLAYING　 /　 <span id="playing53"></span></small>'+
   Object.entries(labels).map(([key,label])=>'<label>'+label+'<input type="range" min="0" max="100" id="mix-'+key+'" value="'+prefs[key]+'"><output>'+prefs[key]+'%</output></label>').join('')+
   '<label>Preview<select id="preview53"><option value="-1">Automatic soundtrack</option>'+titles.map((title,i)=>'<option value="'+i+'">'+title+'</option>').join('')+'</select></label></section>')
  $('playing53').textContent=titles[override>=0?override:scene.cue]
  for(const key in labels){
   const slider=$('mix-'+key)
   slider.oninput=()=>{prefs[key]=Number(slider.value);slider.nextElementSibling.textContent=slider.value+'%';save();update()}
  }
  const list=$('preview53')
  list.value=String(override)
  list.onchange=()=>{override=Number(list.value);unlock();update()}
  update()
 }
 return {settings,duck(active){if(bus)set(bus.gain,active?.36:1,active?.055:.35)},menu(page,started){
  quiet=!!page&&started
  if(page!=='prefs')override=-1
  update()
 },step(state){scene=decide(state)}}
}
