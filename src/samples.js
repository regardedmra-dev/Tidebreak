import {splashNames} from './oil-audio'
// Reuse decoded buffers. A source only lives for one hit or one active loop.
export function samples(prefs,context,duck){
 const buffers=new Map(),next=new Map(),beds=new Map()
 let ctx,voice,weather,paused=false,spokenUntil=0,line,mission,locked=false,boss=false,wet=false
 function load(name){
  if(!buffers.has(name)){
   const el=document.getElementById('fx-'+name)
   const data=el.dataset.track?fetch(el.dataset.track).then(r=>r.arrayBuffer()):
    Promise.resolve(Uint8Array.from(atob(el.textContent),x=>x.charCodeAt(0)).buffer)
   buffers.set(name,data.then(b=>ctx.decodeAudioData(b)).catch(e=>{
    console.warn('Audio clip unavailable',name,e.message)
    buffers.delete(name)
   }))
  }
  return buffers.get(name)
 }
 // Only one oil sound at a time. A new pickup fades the previous one out.
 let currentOil,oilId=0
 function fadeOil(){
  oilId++
  if(!currentOil)return
  const {source,gain}=currentOil,now=ctx.currentTime
  currentOil=null
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(0,now,.015)
  source.stop(now+.08)
 }
 async function oil(name,volume,rate,offset){
  if(!prefs.sound||!prefs.effects||paused||document.hidden)return
  ready()
  fadeOil()
  const id=oilId,now=ctx.currentTime,buffer=await load(name)
  if(!buffer||id!==oilId||ctx.currentTime-now>.6)return
  const item=currentOil=play(buffer,0,ctx.fxOutput,rate,false,offset)
  const start=ctx.currentTime,end=start+(buffer.duration-offset)/rate
  item.gain.linearRampToValueAtTime(volume,start+.045)
  item.gain.setValueAtTime(volume,end-.22)
  item.gain.linearRampToValueAtTime(0,end-.01)
  item.source.onended=()=>{if(currentOil===item)currentOil=null}
 }
 function mix(){
  if(!ctx)return
  const live=prefs.sound&&!paused&&!document.hidden
  if(!live||!prefs.effects)fadeOil()
  voice.gain.setTargetAtTime(live?prefs.voice/100:0,ctx.currentTime,.018)
  weather.gain.setTargetAtTime(live?prefs.ocean/100:0,ctx.currentTime,.06)
  if((!live||!prefs.voice)&&line?.source){
   line.offset+=ctx.currentTime-line.start
   line.source.onended=null
   line.source.stop()
   line.source=null
   duck(false)
  }
  if(live&&prefs.voice&&line&&!line.source)resume(line)
 }
 function ready(){
  if(ctx||!prefs.sound)return
  ctx=context()
  voice=ctx.createGain();weather=ctx.createGain()
  voice.connect(ctx.destination);weather.connect(ctx.destination)
  mix()
  for(const name of ['burst','swing','lock','shell','heavy','dash','parry','clang','fire','flak',...splashNames,'oilDraw','oilSurge'])load(name)
 }
 function play(buffer,gain,output,rate=1,loop=false,offset=0){
  const source=ctx.createBufferSource(),node=ctx.createGain()
  node.gain.value=gain
  source.buffer=buffer;source.playbackRate.value=rate;source.loop=loop
  source.connect(node);node.connect(output);source.start(0,offset)
  return {source,gain:node.gain}
 }
 async function hit(name,gain=.25,gap=.15,rate=1,sea=false){
  if(!prefs.sound||paused||document.hidden)return
  ready()
  const now=ctx.currentTime
  if(now<(next.get(name)||0))return
  next.set(name,now+gap)
  const buffer=await load(name)
  if(buffer&&!paused&&prefs.sound&&!document.hidden&&ctx.currentTime-now<.6)
   play(buffer,gain,sea?weather:ctx.fxOutput,rate)
 }
 function resume(item){
  const {source}=play(item.buffer,.82,voice,1,false,item.offset)
  item.source=source;item.start=ctx.currentTime
  duck(true)
  source.onended=()=>{if(line===item){line=null;duck(false)}}
 }
 async function say(name){
  if(!prefs.sound||!prefs.voice||paused||document.hidden)return
  ready()
  if(line||ctx.currentTime<spokenUntil)return
  spokenUntil=ctx.currentTime+1
  const buffer=await load(name)
  if(!buffer||paused||document.hidden||!prefs.sound||!prefs.voice||line)return
  spokenUntil=ctx.currentTime+buffer.duration+(name==='radio'?2:7)
  line={buffer,offset:0}
  resume(line)
 }
 async function bed(name,amount,rate=1){
  let v=beds.get(name)
  if(!v){
   if(amount<.005)return
   beds.set(name,v={})
   const buffer=await load(name)
   if(!buffer){beds.delete(name);return}
   Object.assign(v,play(buffer,0,weather,rate,true))
  }
  if(!v.source)return
  v.gain.setTargetAtTime(amount,ctx.currentTime,.2)
  v.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.26)
  if(amount===0&&v.gain.value<.0001){v.source.stop();beds.delete(name)}
 }
 function step(s){
  if(!prefs.sound||paused||document.hidden)return
  ready()
  const moving=s.deep||s.interior||s.win||s.loss?0:Math.min(1,s.speed/34)
  bed('engine',moving*.32,.78+moving*.52)
  bed('spray',moving*.46*Math.max(0,1-s.height/5),.9+moving*.2)
  const rain=s.deep||s.interior?0:s.rain
  bed('rain',rain*.54)
  if(rain>.78&&!wet){hit('thunder',.64,22,1,true);wet=true}
  if(rain<.35)wet=false
  if(s.boss&&!boss)hit('alarm',.3,24)
  boss=s.boss
  if(!s.rescue&&s.locked&&!locked)say('lock')
  locked=s.locked
  if(s.rescue&&mission!==s.rescue){
   mission=s.rescue
   spokenUntil=0
   say('radio')
  }
 }
 document.addEventListener('visibilitychange',mix)
 return {step,hit,oil,say,mix,ready,pause(value){paused=value;mix()}}
}
