import * as T from 'three'
import {assistTarget,orders,FollowUp} from './actions.mjs'
import {makeRig} from './rig'
import {sea} from './surf.mjs'

export function partner(scene,other,fx,damage,message,shoot){
 const root=new T.Group(),body=new T.Group(),rig=new T.Group()
 root.add(body,rig);scene.add(root)
 const pose=other.create(body),gear=makeRig(rig,other.name==='Rin'),pos=root.position
 const combo=new FollowUp()
 const panel=document.getElementById('partner'),call=panel.querySelector('strong'),stats=panel.querySelector('small')
 const colors=[0x77fff2,0x9cdfff,0xffd576,0xeeeeff]
 let mode=1,blocked=0,fireAt=0,shots=0,aim=null,speed=0,ready=false
 function order(index,quiet=false){
  mode=index
  call.textContent=other.name.toUpperCase()+'   /   '+orders[mode-1].toUpperCase()
  panel.querySelectorAll('i').forEach((v,i)=>v.classList.toggle('active',i===mode-1))
  if(!quiet)message(call.textContent,.8)
 }
 panel.hidden=false;order(1,true)
 function step(t,dt,p,yaw,foes,bolts,lock,ship){
  const escort=mode===2&&ship
  const anchor=escort?ship.position:p
  const span=mode===4?3.8:6,ahead=mode===4?1.8:6.5
  const x=anchor.x+(escort?11:-span*Math.cos(yaw)-ahead*Math.sin(yaw))
  const z=anchor.z+(escort?16:span*Math.sin(yaw)-ahead*Math.cos(yaw))
  const y=Math.max(sea(x,z,t).h,anchor.y)+.25+.09*Math.sin(3*t)
  const gap=Math.hypot(x-pos.x,z-pos.z,y-pos.y)
  speed=Math.min(1,gap*.23)
  if(!ready||gap>425){pos.set(x,y,z);ready=true}
  else{
   const f=Math.min(1-Math.exp(-7*dt),dt*87/Math.max(.01,gap))
   pos.x+=(x-pos.x)*f;pos.y+=(y-pos.y)*f;pos.z+=(z-pos.z)*f
  }
  if(t>=fireAt){
   aim=null;let intercepted=false
   if(mode<=2){
    const radius=escort?40:20
    const shot=bolts.find(b=>b.life>0&&b.enemy&&b.o.position.distanceToSquared(anchor)<radius**2)
    if(shot){
     intercepted=true;aim=shot.o.position;shot.life=0;blocked++;fireAt=t+.29
     fx.flash(aim,5,0x82ffdf,.15)
    }
   }
   if(!aim){
    const e=assistTarget(mode,foes,p,lock,ship)
    if(e&&pos.distanceToSquared(e.o.position)<260**2){
     aim=e.o.position;shots++;fireAt=t+(mode===3?.17:mode===2?.23:.31)
     for(const side of [-1,1])shoot(gear.socket(side),e,mode===3?4:3,colors[mode-1],side)
    }else fireAt=t+.09
   }
   if(aim){
    root.rotation.y=Math.atan2(pos.x-aim.x,pos.z-aim.z)
    const muzzle=gear.socket((blocked+shots)%2?1:-1)
    if(intercepted)fx.link(muzzle,aim,colors[mode-1]);fx.flash(muzzle,2.5,colors[mode-1],.1)
   }
  }
  pos.y=Math.max(pos.y,sea(pos.x,pos.z,t).h+.16)
  if(!aim)root.rotation.y=escort?-Math.PI/2:yaw
 }
 function follow(t,pilot,p,foes,bolts,ship,origin){
  const move=combo.take(t,pilot,p,foes,bolts,ship)
  if(!move)return null
  const {rescue,targets,power,clear,name}=move
  const tint=rescue?0x64ffdb:0xffbd3e
  const focus=targets[0]?.o.position||p
  aim=focus;fireAt=t+.37
  root.rotation.y=Math.atan2(pos.x-focus.x,pos.z-focus.z)
  const other=gear.socket(-1)
  fx.link(origin,other,0xffffff)
  fx.flash(other,10,tint,.27);fx.flash(origin,10,tint,.27)
  for(const e of targets){
   const q=e.o.position
   fx.link(origin,q,tint);fx.link(other,q,0x65dfff)
   fx.pulse(q,6,tint,.36)
   damage(e,power,0,false,1.55,{color:tint,heavy:true,dir:q.clone().sub(p).normalize()})
  }
  if(rescue){
   for(const bolt of clear){bolt.life=0;fx.flash(bolt.o.position,4,tint,.18)}
   fx.pulse(p,52,tint,.72)
   if(ship){fx.link(origin,ship.position,tint);fx.pulse(ship.position,52,tint,.7)}
  }else{
   for(let i=0;i<12;i++)fx.streak(origin,tint,new T.Vector3(Math.cos(i)*31,11,Math.sin(i)*31),6,.21,.37,10)
  }
  message(name+'   /   '+targets.length+' HIT'+(rescue?'   ·   '+clear.length+' CLEARED':'   ·   +20 BOOST'),1.35)
  return move
 }
 function draw(t){
  const lift=Math.min(1,Math.max(0,(pos.y-sea(pos.x,pos.z,t).h)*.25))
  pose(t,speed,0,lift,0,0,0,{flow:speed,breath:Math.sin(t*2)})
  gear(t,speed,0,lift,0,aim?.6:0)
  stats.textContent=mode===4?'HOLD FIRE':shots+' SHOTS   ·   '+blocked+' BLOCKS'
 }
 return {order,step,draw,combo,follow,get mode(){return mode},socket:side=>gear.socket(side),
  show(active){root.visible=active;ready=false;aim=null;combo.reset()}}
}
