import * as T from 'three'
const clamp=T.MathUtils.clamp
export function makeSight(camera,canvas){
 const node=document.querySelector('#sight')
 const ray=new T.Ray(),tmp=new T.Vector3()
 let hitTime=-1,killTime=-1,contact=null
 function scan(foes){
  // Cast from the actual rendered camera, including the shoulder offset, roll and zoom.
  ray.origin.copy(camera.position)
  camera.getWorldDirection(ray.direction)
  let near=Infinity
  contact=null
  for(let e of foes){
   if(e.h<=0||e.cloaked)continue
   let to=tmp.copy(e.o.position).sub(ray.origin),along=to.dot(ray.direction)
   let r=e.reach||(e.boss?5.7:2.65)
   if(along<=0||along>230)continue
   let radial=to.lengthSq()-along*along
   if(radial>r*r)continue
   let entry=along-Math.sqrt(Math.max(0,r*r-radial))
   if(entry<near){near=entry;contact=e}
  }
  return contact
 }
 function point(target,locked){
   if(target){
    const center=target.o.position.clone()
    if(!locked){
     const surface=ray.closestPointToPoint(center,new T.Vector3())
     // Retain the selected spot on the hull, with a little allowance for its curved edge.
     center.lerp(surface,.83)
    }
    return center
   }
   // Converge on the sea surface where possible, and beyond the play area for open sky.
   const length=ray.direction.y<-.001?clamp(-ray.origin.y/ray.direction.y,12.6,330):330
   return ray.at(length,new T.Vector3())
 }
 function draw(target,auto,t,recoil,zoom,visible){
  canvas.style.cursor=visible?'none':''
  if(!visible)return
  node.classList.toggle('engaged',!!target)
  node.classList.toggle('zoomed',zoom>.4)
  node.classList.toggle('impact',hitTime>t)
  node.classList.toggle('kill',killTime>t)
  node.style.setProperty('--bloom',1+recoil*.21)
 }
 return {scan,point,draw,hit(t,killed){if(killed)killTime=t+.2;hitTime=Math.max(t+.12,killTime)}}
}
