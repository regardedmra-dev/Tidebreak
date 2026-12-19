import * as T from 'three'
import {active,spec,prefer} from './arsenal.mjs'
import {sea} from './surf.mjs'
import {sculpture} from './fleet'
const V=(...v)=>new T.Vector3(...v)
const colors=[0xffae57,0x55fffd,0xffdd7b,0x64eeff,0xff7349,0xa48aff,0x739aff,0xff626d,0xff68cc,0x73ffb1]
const continuous=[1,6,7]
const names=['MISSILES','LASER','RAIL','TORPS','ARTILLERY','PLASMA','TESLA','ROCKETS','ORBITAL','DRONES']
const cues=['shell','sonar','heavy','shell','heavy','burst','parry','flak','alarm','dash']
function model(i){
 return sculpture((box,gem,tower)=>{
  const light=colors[i],steel=0x1a3350
  if(i===9){
   for(const k of [-1,1])gem(steel,k*.79,0,-.29,.82,.2,.47)
   gem(light,0,0,0,.46,.39,.91);box(0xffffff,0,.18,.3,.54,.14,.47)
  }else if(i===5){
   gem(light,0,0,0,1,1,1)
   for(let k=0;k<4;k++)box(0xffffff,0,0,0,2.27,.1,.16,k*.78)
  }else{
   const r=i===3?.51:i===4?.42:.26
   tower(steel,0,0,0,r,1.84,r,0,Math.PI/2)
   gem(light,0,0,.91,r,r,.68)
   for(let k=0;k<4;k++)box(k%2?light:0xffffff,0,0,-.63,r*3,.07,.62,k*.78)
   gem(0xffeb99,0,0,-1.3,r*.77,r*.77,.61)
  }
 })
}
export function heavyBattery(scene,fx,clips,sound,message){
 const ready=Array(10).fill(0),heat=ready.slice(),live=[],free=[],geos=new Map()
 const segment=new T.Line3(),near=V()
 const mat=new T.MeshBasicMaterial({vertexColors:true})
 const tube=new T.CylinderGeometry(1,1,1,10).rotateX(Math.PI/2)
 const beam=new T.Mesh(tube,new T.MeshBasicMaterial({transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending}))
 beam.visible=false;scene.add(beam)
 let beamEnd=0,channel=false,sign=1,nextDrive=0,last=0,charge=0,driveEnd=0
 let energy=100,clock=0,meter=0,level=0
 const api={ready,heat,step,reset,activate,gain,report,slot:0}
 function gain(n){if(clock>=driveEnd)meter=Math.min(100,meter+n)}
 function activate(t,rank){
  if(rank<25||meter<100||t<driveEnd){message(rank<25?'RIGGING 25 REQUIRED':'OVERDRIVE   '+Math.floor(meter)+'%',1);return}
  meter=0;driveEnd=t+8;nextDrive=t
  clips.hit('alarm',.27);message('FULL FLEET OVERDRIVE   /   8 S',1.3)
 }
 function reset(){
  for(const b of live){b.mesh.visible=false;free.push(b.mesh)}
  live.length=0;ready.fill(0);heat.fill(0);beam.visible=false
  energy=100;channel=false;beamEnd=driveEnd=meter=0
 }
 function report(){
  return {name:names[api.slot],energy,charge,heat:heat[api.slot],meter,drive:Math.max(0,driveEnd-clock),cool:Math.max(0,ready[api.slot]-clock)}
 }
 function ray(start,end,color,r,t){
  fx.link(start,end,color)
  beam.position.copy(start).lerp(end,.5);beam.lookAt(end)
  beam.scale.set(r,r,Math.max(.1,start.distanceTo(end)));beam.material.color.setHex(color)
  beam.visible=true;beamEnd=t+.16
 }
 function step(dt,t,ctx){
  clock=t
  energy=Math.min(100,energy+dt*(t-last>.4?21:4))
  const {a,rank,p,mark,aim,foes,rig,guns,damage,altitude,range,wing}=ctx
  level=rank
  if(api.slot!==active(a,rank))channel=false
  const id=api.slot=active(a,level),drive=level>=25&&t<driveEnd
  if(level<25)driveEnd=0
  if(t>=beamEnd)beam.visible=false
  for(let j=0;j<10;j++)heat[j]=Math.max(0,heat[j]-dt*(drive?1:.19))
  function strike(e,n,point,b){
   if(!e||e.h<=0)return
   const dir=point.clone().sub(b.from).normalize()
   if(b.cfg.core===4)e.ice=t+2.5
   damage(e,n*b.power,b.alt,false,1.4,{heavy:true,point,dir,color:b.color,ordnance:true,move:names[b.i],pierce:b.cfg.pierce,heavyId:b.i})
   if(b.cfg.core===5&&!b.airburst){
    b.airburst=true;fx.pulse(point,10,0xff9455,.28)
    for(const other of foes)if(other!==e&&other.h>0&&other.o.position.distanceTo(point)<10)
     damage(other,n*.25,b.alt,false,1,{secondary:true,ordnance:true})
   }
   if(!range&&!b.earned){
    a.mastery[b.i]++;b.earned=true
    if(a.mastery[b.i]===40)message(names[b.i]+'   /   EVOLUTION READY',1.25)
   }
  }
  function blast(b,q,victim){
   const r=b.radius
   fx.pulse(q,r,b.color,.36);fx.flash(q,r*.82,b.color,.19)
   if(b.i===3)fx.boom(q,1)
   for(const e of foes){
    if(e.h<=0||e.cloaked||b.i===3&&e.o.position.y-q.y>10)continue
    const d=e.o.position.distanceTo(q)
    if(e===victim||d<r+(e.reach||2))strike(e,b.dmg*(e===victim?1:Math.max(.25,1-d/r)),q.clone(),b)
   }
  }
  function launch(i,f,locks=[],automatic=false){
   if(!automatic&&t<ready[i])return
   const cfg=spec(a,i),sustain=continuous.includes(i)&&f>0&&!automatic
   const color=a.color?parseInt(a.color.slice(1),16):colors[i]
   const cost=(drive||automatic||range?.unlimited)?0:(sustain?5:i===8?29:10)*cfg.heat
   if(energy<cost){ready[i]=t+.62;message('CAPACITOR RECHARGING',.45);return}
   energy-=cost
   rig.payload.fire(t)
   const from=rig.payload.muzzle(sign*=-1),dir=aim.clone().sub(from).normalize()
   const extra=cfg.extra+(cfg.branch===1?2:0)
   const power=cfg.power*(cfg.branch===1&&[1,2,5,6,8].includes(i)?1.48:1)*(Math.random()<cfg.crit?1.85:1)*(automatic?.65:1)
   const base={i,cfg,from,color,power,alt:altitude,earned:automatic}
   const reload=range?.unlimited?.18:cfg.reload/((drive?2:1)*(continuous.includes(i)?1:Math.sqrt(cfg.cadence)))
   if(!automatic){
    const interval=[0,.085,0,0,0,0,.16,.13][i]
    ready[i]=t+(sustain?interval/cfg.cadence:reload)
    heat[i]=Math.min(1,heat[i]+(sustain?.065:.29+.16*f)*cfg.heat)
    if(range?.unlimited)heat[i]=0
    if(heat[i]>=1){ready[i]=t+Math.max(2,reload);message(names[i]+'   /   VENTING',.7)}
    last=t
   }
   rig.kick(sign,aim,t)
   fx.flash(from,3+f,color,.11)
   clips.hit(cues[i],sustain?.13:.31,.19,.84+i*.044)
   sound(132+53*i,.09,.018)
   if(i===1||i===2||i===6){
    const rail=i===2,tesla=i===6
    const length=(rail?310:215)*cfg.velocity
    const hits=[]
    for(const e of foes){
     if(e.h<=0||e.cloaked)continue
     const d=e.o.position.clone().sub(from),depth=d.dot(dir)
     if(depth>0&&depth<length&&(e===mark||d.addScaledVector(dir,-depth).length()< (e.reach||2.5)+.42+.1*extra+(1-cfg.scatter)*2))hits.push([depth,e])
    }
    hits.sort((a,b)=>a[0]-b[0])
    const tip=rail?from.clone().addScaledVector(dir,length):hits[0]?.[1].o.position.clone()||aim
    ray(from,tip,color,rail?.22+.55*f:.25+.13*f,t)
    if(!ctx.deep){
     const h=sea(tip.x,tip.z,t).h
     if(Math.abs(tip.y-h)<4){
      const echo=tip.clone().setY(h+.15)
      fx.pulse(echo,rail?5:2.8,color,.28);fx.flash(echo,4,color,.11)
      fx.link(echo,echo.clone().addScaledVector(dir,-6).setY(h+.2),color)
     }
    }
    let old=from
    const targets=hits.slice(0,rail?2+cfg.pierce+Math.floor(f*5):tesla?1:1+Math.floor(cfg.pierce/2)).map(pair=>pair[1])
    if(tesla&&targets.length){
     const max=3+extra+(cfg.core===7?4:0)
     while(targets.length<max){
      const next=foes.find(e=>e.h>0&&!e.shielded&&!targets.includes(e)&&e.o.position.distanceTo(targets.at(-1).o.position)<34*cfg.radius)
      if(!next)break
      targets.push(next)
     }
    }
    for(const e of targets){
     const q=e.o.position.clone()
     if(tesla){
      const mid=q.clone().lerp(old,.46);mid.y+=2.4
      fx.link(old,mid,color);fx.link(mid,q,0xeaffff);old=q
      e.stun=Math.max(e.stun||0,.12)
     }
     if(!rail&&!tesla&&old!==from)fx.link(old,q,color)
    old=q
    strike(e,rail?65+160*f:tesla?(sustain?15:42):(sustain?19:58),q,base)
    if(!tesla&&(cfg.radius>1||cfg.branch===1)){
     const r=4+14*(cfg.radius-1)
     fx.pulse(q,r,color,.2)
     for(const nearby of foes)if(nearby!==e&&nearby.h>0&&nearby.o.position.distanceTo(q)<r)
      strike(nearby,rail?18:4,nearby.o.position.clone(),base)
    }
    }
    return
   }
   const count=[f?12+extra*2:4,0,0,f?5:2,f?8:2,1,0,sustain?1:4,1,f?6:2][i]
   const total=cfg.branch===2&&i===0?4:Math.min(24,count+([3,4,7,9].includes(i)?extra:0))
   for(let j=0;j<total&&live.length<84;j++){
    const k=j-(total-1)/2,goal=locks[j%locks.length]||mark
    if(i===0&&f&&cfg.branch===2)base.power=power*1.6
    const origin=j%2?rig.payload.muzzle(-sign):from
    const point=(goal?.o.position||aim).clone()
    const speed=([114,0,0,68,146,93,0,168,1,1][i])*cfg.velocity
    const v=point.clone().sub(origin)
    const fly=Math.max(.06,v.length()/speed)
    const gravity=i===4?Math.max(36,24/(fly*fly)):0
    if(i===4&&goal?.velocity)v.addScaledVector(goal.velocity,fly)
    v.normalize().multiplyScalar(speed)
    if(i===4)v.y+=.5*gravity*fly
    if(i===0&&goal){v.y+=44;v.x+=k*4}
    if(i===3){v.y=0;v.setLength(speed)}
    v.applyAxisAngle(V(0,1,0),k*cfg.scatter*(i===3?.13:i===4?.021:.014))
    if(!geos.has(i))geos.set(i,model(i))
    const mesh=free.pop()||new T.Mesh(geos.get(i),mat)
    if(!mesh.parent)scene.add(mesh)
    mesh.geometry=geos.get(i);mesh.visible=true;mesh.position.copy(origin);mesh.scale.setScalar(i===5?1+1.6*f:1)
    const b={...base,mesh,v,goal,point,speed,gravity,age:0,phase:j*6.28/total,trail:0,
     radius:([6,0,0,22,12,12+18*f,0,7,15+12*f,0][i])*cfg.radius+([5,8].includes(i)?extra:0),
     dmg:[17,0,0,67,39,85+118*f,0,21,115+180*f,0][i]}
    if(i===8){mesh.visible=false;fx.pulse(point,b.radius,color,.65)}
    live.push(b)
   }
  }
  if(drive&&t>=nextDrive){
   nextDrive=t+.72
   launch(0,.8,(ctx.hostiles||foes).filter(e=>e.h>0&&!e.shielded).slice(0,6),true)
   launch(1,.8,[],true)
   launch(4,0,[],true)
   if(wing&&wing.mode!==4&&mark?.h>0){const src=wing.socket(1);fx.link(src,mark.o.position,0xffdb75);damage(mark,42,altitude,true)}
  }
  const holding=guns.right!==null&&!guns.chord
  charge=holding?Math.min(1,(t-guns.right)/1.12):0
  if(holding&&t-guns.right>=.23&&continuous.includes(id)){
   channel=true;launch(id,charge)
  }
  for(const cmd of guns.pending){
   if(cmd.type!=='multi'&&cmd.type!=='salvo')continue
   if(!channel){
    if(t<ready[id])message(names[id]+'   /   '+(ready[id]-t).toFixed(1)+' S',.5)
    else launch(id,cmd.type==='multi'?Math.min(1,cmd.held/1.12||.4):0,cmd.targets?.filter(e=>e.h>0))
   }
   cmd.used=true
  }
  if(!holding&&channel){
   if(!range?.unlimited&&last>t-.45)ready[id]=Math.max(ready[id],t+spec(a,id).reload*.42)
   channel=false
  }
  for(let n=live.length-1;n>=0;n--){
   const b=live[n],{mesh,v,i,color,point}=b,q=mesh.position
   b.age+=dt
   let dead=false
   if(i===9){
    const phase=b.phase+t*2*b.cfg.velocity
    q.set(6*Math.cos(phase),5+1.1*Math.cos(phase*2),-8+3*Math.sin(phase)).applyAxisAngle(V(0,1,0),ctx.yaw).add(p)
    const e=mark||prefer(ctx.hostiles||foes,p,a.priority)
    if(e&&b.age>b.trail){
     b.trail=b.age+.51/b.cfg.cadence;mesh.lookAt(e.o.position)
     fx.link(q,e.o.position,color);strike(e,8,e.o.position.clone(),b)
    }
    dead=b.age>4.4
   }else if(i===8){
    if(b.age>.63/b.cfg.velocity){
     ray(point.clone().add(V(0,160,0)),point,color,2.5,t);blast(b,point);dead=true
    }
   }else{
    if((i===0||i===7)&&b.goal?.h>0)v.lerp(b.goal.o.position.clone().sub(q).setLength(b.speed),1-Math.exp(-dt*8))
    if(i===4)v.y-=b.gravity*dt
    if(i===3)q.y=sea(q.x,q.z,t).h-.32
    segment.start.copy(q);segment.end.copy(q).addScaledVector(v,dt)
    mesh.lookAt(segment.end)
    let victim,first=Infinity
    for(const e of foes){
     if(e.h<=0||e.cloaked)continue
     const pos=e.o.position
     segment.closestPointToPoint(pos,true,near)
     if(near.distanceTo(pos)<(e.reach||2.65)+(i===3?3:i===5?1.7:1)&&near.distanceTo(q)<first){
      first=near.distanceTo(q);victim=e
     }
    }
    if(victim)segment.closestPointToPoint(victim.o.position,true,q)
    else q.copy(segment.end)
    if(b.age>b.trail){
     b.trail=b.age+.065
     fx.streak(q,i===3?0xc3ffff:color,v.clone().multiplyScalar(-.09),2,i===3?.43:.24,.25,0)
    }
    const h=sea(q.x,q.z,t).h
    if(victim||b.age>3.6||i!==3&&!ctx.deep&&q.y<h-.2){
     if(!ctx.deep&&q.y<h){q.y=h;fx.pulse(q,b.radius,0xbfffff,.45)}
     blast(b,q,victim);dead=true
    }
   }
   if(!live.length)return drive
   if(dead){mesh.visible=false;free.push(mesh);live.splice(n,1)}
  }
  return drive
 }
 return api
}
