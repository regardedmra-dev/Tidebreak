import * as T from 'three'
const {sin,cos,exp}=Math
// Closed-form critically damped response gives joints different follow-through times at any refresh rate.
export function springs(){
 const states={}
 return function(k,target,w,dt){
  const s=states[k]??={value:0,v:0}
  let error=s.value-target,c=s.v+w*error,e=exp(-w*dt)
  s.value=target+(error+c*dt)*e
  s.v=(s.v-w*c*dt)*e
  return s.value
 }
}
export function makeStudio(camera,body,frame,foes){
 const $=id=>document.getElementById(id)
 let view=0,active=false,yaw,angle,elev,height,dist,elapsed=0,zoom=1,target=1
 let pick=Array.from(document.querySelectorAll('[data-look]'))
 const ranges=[1.98,6.24,8.2],heights=[3.18,1.88,1.88]
 function set(n){
  view=n;target=1
  if(n)elev=T.MathUtils.clamp(elev,-.26,.42)
  pick.forEach((o,i)=>o.classList.toggle('selected',n===i))
  frame.visible=n===2
 }
 pick.forEach((o,i)=>o.onclick=()=>{set(i);o.blur()})
 function open(){
   active=true;set(0)
   elapsed=0;angle=yaw=Math.PI-.727;zoom=1;elev=.055;dist=ranges[0];height=heights[0]
   $('splash').hidden=true;$('port').hidden=false
   foes.forEach(e=>e.o.visible=false)
 }
 function close(){
   active=false;frame.visible=true
   $('splash').hidden=false;$('port').hidden=true
   foes.forEach(e=>e.o.visible=true)
   camera.clearViewOffset()
   camera.fov=56;camera.updateProjectionMatrix()
 }
 $('leave').onclick=close
 return {get active(){return active},open,close,
  drag(e){
    if(e.buttons===1){angle-=e.movementX*.007;elev=T.MathUtils.clamp(elev+e.movementY*.003,view?-.26:-1,view?.42:1)}
  },
  zoom(dy){target=T.MathUtils.clamp(target*exp(dy*.001),.61,1.58)},
  tick(dt){
    elapsed+=dt
    const a=1-exp(-dt*8)
    const isRin=document.body.classList.contains('rescue')
    ranges[1]=isRin?6.41:6.31
    heights[1]=isRin?1.87:1.84
    heights[0]=isRin?3.177:3.21
    yaw+=(angle-yaw)*(1-exp(-dt*16))
    zoom+=(target-zoom)*a
    height+=(heights[view]-height)*a;dist+=(ranges[view]-dist)*a
    const rad=zoom*dist,rot=yaw+.04*sin(elapsed*.67)
    const lookAt=height+body.position.y+.05*sin(1.21*elapsed)
    camera.fov=37
    const radius=view?rad:rad/Math.hypot(1,elev)
    camera.position.set(radius*sin(rot),Math.max(.36,lookAt+radius*elev),radius*cos(rot))
    camera.lookAt(0,lookAt,0)
    camera.setViewOffset(innerWidth,innerHeight,-innerWidth*(view===2?.071:.127),0,innerWidth,innerHeight)
    camera.updateMatrixWorld()
    return [sin(rot)*.69, .06+elev*(view?.8:.36)]
  }}
}
