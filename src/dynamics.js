import * as T from 'three'

// The locks, ribbon tails and coat each bend around their own rest curves.
// Only the small set of cross-section frames is uploaded, shared by the
// colour pass and outline. No per-vertex simulation or buffer rebuilds.
export function makeDynamics(uniforms){
 const {sin,cos,exp,abs,max,min}=Math
 const size=256,buffer=new Float32Array(size*48*4)
 const tex=new T.DataTexture(buffer,size,48,T.RGBAFormat,T.FloatType)
 tex.magFilter=tex.minFilter=T.NearestFilter;tex.needsUpdate=true
 uniforms.frames={value:tex}
 const coats=Array.from({length:7},()=>new T.Vector3())
 uniforms.drape={value:coats}
 let count=1,last=-1
 const chains=[]
 function chain(points,phase,gain,ribbon=false){
   if(gain===0)return 0
   let first=count
   const list=[]
   for(let i=0;i<points.length;i++){
     const p=points[i],a=points[Math.max(i-1,0)],k=count++,w=i/(points.length-1)
     if(k*8>=buffer.length)throw Error('Too many hair sections')
     const q={x:p.x,y:p.y,z:p.z,dx:p.x-a.x,dy:p.y-a.y,dz:p.z-a.z,off:8*k,
       ax:0,ay:0,vx:0,vy:0,w,weight:gain*w*(1.75-.75*w),
       freq:(ribbon?20:22.4)-w*(ribbon?10:13.3)+1.28*cos(phase)}
     list.push(q)
     buffer.set([p.x,p.y,p.z,0,p.x,p.y,p.z,0],8*k)
   }
   chains.push({list,phase,ribbon})
   return first
 }
 const coatVel=coats.map(()=>new T.Vector3())
 let prevFlow=0,prevTurn=0,prevDash=0
 function step(time,flow,turn,dash,lift,yaw,brake,display){
   const dt=time-last
   if(dt===0 && last>=0)return
   const init=last<0 || dt<0 || dt>.25
   last=time
   const span=init?0:dt,steps=max(1,Math.ceil(span*120)),h=span/steps
   for(let n=1;n<=steps;n++){
     const u=n/steps, t=time-span+u*span
     const s=init?flow:prevFlow+(flow-prevFlow)*u
     const d=init?turn:prevTurn+(turn-prevTurn)*u
     const burst=init?dash:prevDash+(dash-prevDash)*u
     // Let loose ends overshoot briefly during acceleration and braking.
     const acceleration=init?0:max(-1,min(1,(flow-prevFlow)/max(.001,dt)*.16))
     const thrust=.57*s+.245*burst+.07*lift+.067*acceleration
     const wind=.31*d+.14*yaw
     const gust=(sin(t*2.12)+.36*sin(3.69*t))*(1+.3*abs(d)+.16*s)
     for(const {list,phase:q,ribbon} of chains){
       let x=list[0].x,y=list[0].y,z=list[0].z
       const bias=sin(q*1.24)
       for(let j=1;j<list.length;j++){
         const o=list[j],w=o.w
         const wave=sin(2.94*t-5.32*w+q*.43+.28*gust)
         const flutter=sin(t*4.84-8.1*w+.81*q)
         // Angular springs remain anchored to each preceding ring. Drag acts
         // more strongly at the root. Tips retain momentum after braking.
         const pitch=ribbon ?
           (.225*wave+.08*flutter-.245*s-.16*burst+.39*display+.18*brake)*o.weight :
           (thrust*(1+.081*bias)+.115*wave+.058*flutter+.109*brake+.112*w*sin(3.74*t-9.26*w+q*.96))*o.weight
         const bank=ribbon ?
           (.78*s+.31*burst-.31*wind+.165*wave+.08*gust)*o.weight :
           (wind-.132-.071*gust-.113*wave-.067*flutter+.085*bias+.084*w*cos(3.13*t-8.*w+q*.735))*o.weight
         const f=o.freq,decay=(1.72-.21*w)*f
         if(init){o.ax=pitch;o.ay=bank;o.vx=o.vy=0}
         else{
            o.vx+=(f*f*(pitch-o.ax)-decay*o.vx)*h
            o.vy+=(f*f*(bank-o.ay)-decay*o.vy)*h
            o.ax+=h*o.vx;o.ay+=h*o.vy
         }
         // Rigidly rotate each link, preserving its length through a dash.
         if(n!==steps)continue
         const c=cos(o.ax),b=sin(o.ax),m=cos(o.ay),v=sin(o.ay)
         if(ribbon){
           const X=m*o.dx+v*o.dz
           x+=c*X+b*o.dy; y+=-b*X+c*o.dy; z+=m*o.dz-v*o.dx
         }else{
           const Z=m*o.dz+v*o.dx
           x+=m*o.dx-v*o.dz;y+=c*o.dy+b*Z;z+=c*Z-b*o.dy
         }
         const k=o.off
         buffer[k+3]=o.ax;buffer[k+4]=x;buffer[k+5]=y;buffer[k+6]=z;buffer[k+7]=o.ay
       }
     }
     // Drape along the lining, independently weighted from waist to hem.
     for(let j=1;j<coats.length;j++){
       const w=j/6,p=coats[j],v=coatVel[j],f=24-w*12
       let dx=w*(-.25*d-.17*yaw+.062*sin(t*2.93-w*4)+.04*w*gust)
       let dy=w*(.23*s+.179*burst+.098*brake+.044*sin(t*3.15-4.36*w))
       let dz=w*(.342*s+.064*acceleration+.126*burst+.047*cos(t*3.65-4.8*w))
       if(init){p.set(dx,dy,dz);v.set(0,0,0)}
       else{
         v.x+=h*(f*f*(dx-p.x)-1.63*f*v.x)
         v.y+=h*(f*f*(dy-p.y)-1.63*f*v.y)
         v.z+=h*(f*f*(dz-p.z)-1.63*f*v.z)
         p.addScaledVector(v,h)
       }
     }
   }
   prevTurn=turn;prevFlow=flow;prevDash=dash
   tex.needsUpdate=true
 }
 return {chain,step}
}
export const bendShader=`
 uniform sampler2D frames;
 vec3 rotateJoint(vec3 r,vec2 a,bool scarf){
    float c=cos(a.x),b=sin(a.x),m=cos(a.y),v=sin(a.y);
    if(scarf){
       float x=m*r.x+v*r.z;
       return vec3(c*x+b*r.y,-b*x+c*r.y,m*r.z-v*r.x);
    }
    float z=m*r.z+v*r.x;
    return vec3(m*r.x-v*r.z,c*r.y+b*z,c*z-b*r.y);
 }
 void follow(inout vec3 p,inout vec3 n,float node,bool scarf){
    if(node<.5)return;
    int i=int(node)*2;
    ivec2 texel=ivec2(i%256,i/256);
    vec4 rest=texelFetch(frames,texel,0),joint=texelFetch(frames,texel+ivec2(1,0),0);
    vec2 rot=vec2(rest.w,joint.w);
    p=joint.xyz+rotateJoint(p-rest.xyz,rot,scarf);
    n=rotateJoint(n,rot,scarf);
 }`
