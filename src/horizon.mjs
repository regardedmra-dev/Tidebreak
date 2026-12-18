import {cell} from './voyage.mjs'

export const oceanSizes=[1024,3072]
export const isFleet=n=>n>=1024
export const flagCount=n=>n>1024?5:3
export const newKinds=['Reaver','Mender','Ray','Dreadnought']
export function horizonTiles(cx,cz){
 const out=[]
 for(let i=cx-11;i<=cx+11;i++)for(let j=cz-11;j<=cz+11;j++){
  if(Math.abs(i-cx)<=3&&Math.abs(j-cz)<=3)continue
  const v=cell(i,j)
  if(v.isle)out.push(v)
 }
 return out
}

// Thirty-two creatures per wing. The first flights occupy the near lanes,
// followed by banking ribbons of aircraft and surface columns to the horizon.
export function order(i,n,cruise=false){
 const command=flagCount(n)
 if(i<command){
  return {kind:'Dreadnought',height:21+i*5,side:[-42,125,-175,300,-370][i],forward:[205,342,478,620,752][i]+(cruise?185:0),advance:true}
 }
 const index=i-command,wing=index>>5,j=index%32
 const row=j>>3,col=(j%8)-3.5
 const fraction=wing/Math.ceil(n/32)
 const d=148+fraction*1675+row*16+Math.abs(col)*3+(cruise?190:0)
 const spread=wing===0?0:Math.sin(wing*2.4)*(.57+.5*fraction)
 const a=spread+col*12/d
 const side=Math.sin(a)*d,forward=Math.cos(a)*d
 const air=wing%3!==0
 const kind=wing===0&&j===3?'Reaver':j===10?'Mender':j===18&&wing%3===0?'Colossus':
   !air&&j%8===6?'Bloom':air?(j%4===0?'Ray':'Harrier'):j%3?'Skitter':'Reaver'
 const lift=air?14+(wing%5)*4+Math.abs(col)*1.4+3*row+d*(.04+.24*(.5+.5*Math.sin(wing*1.73))):0
 const height=kind==='Mender'?12+lift*.48:kind==='Colossus'?9:air?lift:kind==='Bloom'?5:3.9
 return {kind,side,forward,height,advance:wing<3}
}

// Distant units keep position, velocity, health and identity. A moving pilot
// can approach any formation. Near units switch to full steering and collision.
export function approach(foes,p,t,dt,quiet){
 const close=[]
 let attacking=0
 for(const e of foes){
  if(e.h<=0)continue
  if(!e.host){close.push(e);continue}
  const q=e.o.position,x=p.x-q.x,z=p.z-q.z,r2=x*x+z*z
  if(e.advance)attacking++
  if(r2<250**2&&!quiet){
   e.advance=true;close.push(e);continue
  }
  const r=Math.sqrt(r2)||1
  const fast=e.advance&&!quiet
  // Fall back to a holding pattern around safe ports. Approach in echelons.
  const distance=quiet?Math.max(260,e.station):e.station
  const radial=fast?e.speed*1.85:Math.max(-23,Math.min(17,(r-distance)*.24))
  const lateral=fast?0:Math.cos(t*.13+e.wing)*7
  const dx=(x*radial+z*lateral)/r,dz=(z*radial-x*lateral)/r
  q.x+=dt*dx;q.z+=dt*dz
  e.velocity.set(dx,0,dz)
  const h=Math.max(0,Math.min(1,(r-250)/430))
  const height=Math.min(e.height,38)+(e.height-Math.min(e.height,38))*h+Math.sin(t*1.45+e.id)*1.3
  q.y+=(height-q.y)*Math.min(1,dt*2)
  e.o.rotation.y=Math.atan2(x,z)
  if(quiet&&r<250)close.push(e)
 }
 if(!quiet&&attacking<96&&foes.length>close.length){
  for(const e of foes)if(e.host&&!e.advance){
   e.advance=true
   if(++attacking>=128)break
  }
 }
 return close
}
