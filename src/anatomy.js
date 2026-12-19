// Model coordinates are local to the torso or limb. Profile rows store
// height, half width, front reach, back reach and lateral offset.
// Front is -Z. Separate reaches let the spine move independently of width.
const kai=[
 [1.761,.028,.047,.056],[1.782,.082,.098,.116],
 [1.831,.177,.141,.178],[1.877,.263,.166,.215],[1.918,.306,.176,.233],
 [1.964,.332,.179,.232],[2.016,.331,.181,.222],
 [2.065,.309,.183,.204],[2.114,.281,.18,.174],
 [2.18,.244,.168,.143],[2.247,.22,.154,.123],[2.318,.203,.146,.114],
 [2.373,.205,.148,.116],
 [2.435,.225,.155,.128],[2.478,.239,.163,.14],
 [2.506,.25,.179,.148],[2.544,.266,.213,.155],
 [2.612,.277,.224,.164],[2.668,.28,.216,.162],[2.747,.303,.155,.141],
 [2.781,.296,.137,.133],[2.807,.247,.123,.122],[2.837,.154,.102,.106],
 [2.868,.113,.094,.095],[2.922,.097,.091,.089]
]
const rin=[
 [1.761,.035,.052,.063],[1.79,.091,.112,.128],
 [1.838,.181,.15,.179],[1.887,.271,.171,.213],[1.931,.31,.184,.227],
 [1.978,.333,.19,.225],[2.019,.326,.192,.22],[2.075,.302,.19,.202],[2.148,.266,.18,.166],
 [2.21,.231,.166,.14],[2.264,.214,.157,.126],
 [2.321,.205,.149,.117],[2.381,.213,.15,.122],
 [2.454,.236,.158,.134],[2.49,.244,.17,.142],
 [2.535,.26,.196,.152],[2.582,.273,.214,.163],
 [2.631,.278,.21,.168],[2.692,.282,.193,.167],[2.747,.299,.161,.154],
 [2.78,.296,.138,.135],[2.807,.239,.122,.117],[2.84,.141,.105,.1],
 [2.872,.11,.094,.094],[2.922,.096,.091,.09]
]
// Monotone Hermite interpolation prevents a bulge at narrow joints.
function slope(a,b,c,k){
 const d=(b[k]-a[k])/(b[0]-a[0]),e=(c[k]-b[k])/(c[0]-b[0])
 return d*e>0?2*d*e/(d+e):0
}
export function sections(rows,steps=2){
 const result=[]
 for(let j=0;j<rows.length-1;j++){
  const a=rows[j],b=rows[j+1],dy=b[0]-a[0]
  for(let n=0;n<steps;n++){
   const u=n/steps,h=u*u*(3-2*u)
   result.push(a.map((v,k)=>{
    if(k===0)return v+u*dy
    const m=j?slope(rows[j-1],a,b,k):0
    const p=j+2<rows.length?slope(a,b,rows[j+2],k):0
    return v+(b[k]-v)*h+dy*u*(1-u)*((1-u)*m-u*p)
   }))
  }
 }
 result.push(rows.at(-1))
 return result
}
const bell=(v,center,r)=>Math.exp(-(((v-center)/r)**2))
function shell(loft,rows,skin,sides,sculpt,steps=2){
 const stations=sections(rows,steps).map(([y,w,f,b,x=0])=>[y,w,(f+b)/2,(b-f)/2,x])
 loft(stations,skin,sides,sculpt)
}
export function foundation(loft,skin,rescue){
 shell(loft,rescue?rin:kai,skin,56,([x,y,z],a)=>{
  const lateral=Math.abs(x),front=Math.max(0,-Math.cos(a)),back=Math.max(0,Math.cos(a))
  const shoulder=bell(y,2.765,.068)
  // The fabric spans the sternum and rolls under the rib cage.
  const arc=bell(y,2.605+.065*lateral,rescue?.101:.095)
  z+=front*arc*(.013*bell(x,0,.056)-.022*bell(lateral,.118,.099))
  z+=front*.007*bell(y,2.496+.16*lateral,.027)
  // Soft abdominal planes. The surface itself carries the line and navel.
  const core=bell(y,2.295,.158)
  z+=front*core*(.004*bell(x,0,.015)-.008*bell(lateral,.064,.045)
      +.005*bell(lateral,.121,.026)+.003*bell(y,2.341+.076*lateral,.014))
  z+=front*.009*bell(x,0,.012)*bell(y,2.244,.017)
  z-=front*.008*bell(y,2.163+.23*lateral,.052)*bell(x,0,.147)
  z+=back*(shoulder*(.014*bell(lateral,.123,.069)-.012*bell(x,0,.04)))
  // Ease the collarbone toward the arm socket and follow the lower ribs.
  z-=front*.007*bell(y,2.765+.06*lateral,.017)*bell(lateral,.136,.083)
  z+=front*.008*bell(y,2.24,.107)*bell(lateral,.128,.039)
  z-=back*.006*bell(lateral,0,.043)*bell(y,2.41,.2)
  y-=shoulder*.023*(lateral/.31)**3
  return [x,y,z]
 },3)
}
export function thigh(loft,skin,side,rescue){
 const r=rescue?.99:.982
 shell(loft,[
  [.772,.116,.115,.137,.003],[.841,.107,.114,.128,.002],[.897,.099,.115,.116,0],[.961,.105,.128,.118,0],
  [1.017,.111,.137,.109,0],[1.083,.11,.127,.114,-.004],
  [1.15,.113,.132,.129,-.01],[1.26,.123,.147,.152,-.01],
  [1.41,.142,.17,.168,-.006],[1.55,.156,.188,.185,-.002],
  [1.65,.167,.194,.192,-.002],[1.725,.173,.197,.19,-.004],
  [1.772,.175,.192,.198,-.006],[1.812,.176,.185,.223,-.009],
  [1.865,.178,.171,.245,-.012],[1.91,.166,.156,.224,-.018],
  [1.945,.149,.138,.182,-.021],
  [1.984,.088,.099,.112,-.028],[2.009,.018,.022,.024,-.03]
 ].map(([y,w,f,b,x])=>[y,w,f,b,x*side]),skin,40,([x,y,z],a)=>{
  const inside=.5-.5*side*Math.sin(a)
  const round=bell(y,1.48,.29)
  const outer=1-inside
  // Carry the same arc through the upper thigh instead of a straight tube.
  z+=Math.max(0,Math.cos(a))*(.009*bell(y,1.877,.079)-.009*bell(y,1.735,.052))
  x+=side*(.007*outer*bell(y,1.807,.142)+.009*inside*bell(y,1.61,.116))
  return [x*r+side*(.005+.003*inside)*round,y,z*(rescue?1:.969)]
 })
}
export function sleeve(loft,skin,rescue,side){
 shell(loft,[
  [1.844,.06,.142,-.018],[1.909,.063,.14,-.006],[1.986,.072,.134,.014],[2.068,.08,.127,.043],[2.138,.085,.117,.063],[2.22,.078,.092,.073],
  [2.288,.071,.068,.082],[2.333,.07,.076,.076],[2.418,.082,.099,.087],
  [2.51,.087,.104,.089],[2.596,.092,.102,.098],[2.679,.102,.107,.107],
  [2.722,.101,.103,.102],[2.761,.083,.082,.087],[2.79,.053,.05,.053],
  [2.803,.004,.006,.007]
 ],skin,24,([x,y,z])=>[x*(rescue?1:1.025)-side*.015*bell(y,2.79,.07),y,z])
}
// Apply the same spatial fit to the outer panels, fittings and skin, before
// computing normals. Keep the arm socket, waist seam and soles registered.
export function shapeBody(pos,part,rescue,side=1){
 for(let n=0;n<pos.length;n+=3){
  const x=pos[n],y=pos[n+1],z=pos[n+2]
  if(part==='trunk'){
   if(y<1.7||y>2.9)continue
   const waist=bell(y,2.318,.155),hip=bell(y,1.978,.149)
   const upper=bell(y,2.615,.11)
   pos[n]=x*(1-waist*(rescue?.035:.046)+hip*.028-.016*bell(y,2.145,.075))
   pos[n+2]=z*(1-.032*waist)+hip*.032-waist*.025
     -(rescue?.044:.041)*upper*Math.min(1,Math.max(0,-z/.16))
      *(1+.63*bell(Math.abs(x),.11,.087)-.37*bell(x,0,.048))
   // Let the cross-section broaden at the sides of the pelvis. Apply to
   // the garment panels and the underlying body in the same space.
   const rear=Math.max(0,Math.min(1,z/.17))
   pos[n+2]+=rear*bell(y,1.955,.111)*(
     (rescue?.047:.051)*bell(Math.abs(x),.145,.106)-.021*bell(x,0,.058))
   pos[n+2]-=rear*.009*bell(x,0,.041)*bell(y,2.17,.132)
   // Match the high waist and the slope under the armhole, including
   // trim and buckles. Taper to zero at the shoulder and the leg sockets.
   const armhole=bell(y,2.718,.094)
   pos[n+1]=y-.013*upper+.012*hip+.028*bell(y,2.172,.114)
     -.031*armhole*Math.min(1,(Math.abs(x)/.317)**3)
   // Ease the back into the waist and keep the lumbar curve below the harness.
   if(z>0)pos[n+2]-=.013*bell(y,2.245,.148)*Math.min(1,z/.12)
  }else if(part==='leg'){
   const sole=bell(y,.104,.24),ankle=bell(y,.415,.19)
   const knee=bell(y,1.025,.176),calf=bell(y,.695,.189)
   pos[n]=x*(1-(rescue?.052:.062)*sole-(rescue?.175:.218)*ankle-.139*knee+(rescue?.032:-.128)*calf-.075*bell(y,1.355,.19))
     +side*(.006*calf-.017*knee)
   // Align knee centre with the bend used by both outline and colour passes.
   pos[n+1]=y+(rescue?.11:.086)*bell(y,1,.48)*Math.min(1,y/.29)
   pos[n+2]=z*(1-.197*sole-.175*ankle-.107*knee-(rescue?.046:.106)*calf)+.014*calf-.017*knee-.027*bell(y,1.39,.28)
  }else if(part==='arm'){
   const wrist=bell(y,1.986,.176)
   pos[n]=x*(1-.068*wrist-.067*bell(y,2.29,.144))
   pos[n+2]=z+.026*bell(y,2.295,.16)
   pos[n]-=side*.012*bell(y,2.306,.126)
   pos[n+1]=y-.028*bell(y,1.624,.225)
  }
 }
}

// Bind each closed ring across the duplicate UV seam after normal generation.
export function sealRings(normals,pairs){
 for(const [a,b] of pairs){
  const x=normals.getX(a)+normals.getX(b)
  const y=normals.getY(a)+normals.getY(b)
  const z=normals.getZ(a)+normals.getZ(b)
  const length=Math.hypot(x,y,z)
  if(length>1e-6){
   normals.setXYZ(a,x/length,y/length,z/length)
   normals.setXYZ(b,x/length,y/length,z/length)
  }
 }
 pairs.length=0
}

// Keep the original hand, foot and throat inserts. Mirror triangle winding
// together with the hand, so back-face culling works for either pilot.
let inserts
function readInserts(){
 const bytes=require('./body7.bin'),throat=require('./rev11/throat.bin')
 const blocks={}
 let offset=bytes.byteOffset
 for(let part=0;part<10;part++){
  const [nv,ni]=new Uint32Array(bytes.buffer,offset,2)
  if(part===3||part===8||part===9)blocks[part]={
   xyz:new Float32Array(bytes.buffer,offset+8,3*nv),
   faces:new Uint16Array(bytes.buffer,offset+8+12*nv,ni)
  }
  offset+=8+12*nv+2*(ni+ni%2)
 }
 const [nv,nt]=new Uint32Array(throat.buffer,throat.byteOffset,2)
 blocks[0]={xyz:new Float32Array(throat.buffer,throat.byteOffset+8,3*nv),
  faces:new Uint16Array(throat.buffer,throat.byteOffset+8+12*nv,nt*3)}
 return blocks
}
export function insert(part,side,pos,indices,colors,cloths,paint,skin){
 inserts??=readInserts()
 const {xyz,faces}=inserts[part],base=pos.length/3
 for(let j=0;j<xyz.length;j+=3){
  const x=xyz[j]*side,y=xyz[j+1],z=xyz[j+2]
  if(part===0){
   const u=Math.min(1,Math.max(0,(y+.09*z-2.93)/.054)),shade=u*u*(3-2*u)
   // Fill the open collar, then ease inward under the jaw. The upper
   // edge stays at its original width where it meets the chin.
   const flare=bell(y,2.918,.052),jaw=bell(y,3.027,.023)
   pos.push(x*(1+.177*flare+.043*jaw),y,z*(1+.108*flare+.052*jaw))
   colors.push(...paint(skin).map((c,k)=>c*(1-shade*[.055,.174,.173][k])))
  }else if(part===3){
   const u=Math.min(1,Math.max(0,(1.83-y)/.18)),t=u*u*(3-2*u)
   pos.push(x*(1-.095*t),y+.007*t,-.088+(z+.088)*(1-.274*t))
   colors.push(...paint(y<1.716?0x151c38:0x212d53))
  }else{
   pos.push(x*.61,y,z*.84)
   colors.push(...paint(0x18213e))
  }
  cloths.push(0,0,part===0?6:0)
 }
 for(let i=0;i<faces.length;i+=3)
  indices.push(base+faces[i],base+faces[i+(side<0?2:1)],base+faces[i+(side<0?1:2)])
}

// A strap follows the very same interpolated torso rings as the suit. The
// surface is built once, before shapeBody applies the final shared fit.
export function strapPoint(rescue){
 const rings=sections(rescue?rin:kai,3)
 return (angle,v,offset=0)=>{
  const side=Math.sin(angle),depth=Math.cos(angle)
  const y=rescue?2.029+.107*v-.012*side:
   2.016+.094*v+.034*side-.028*Math.cos(3.17*side)
  let j=1
  while(j<rings.length-1&&rings[j][0]<y)j++
  const a=rings[j-1],b=rings[j],t=(y-a[0])/(b[0]-a[0])
  const at=k=>a[k]+t*(b[k]-a[k])
  const radius=at(1),front=at(2),back=at(3)
  const margin=(rescue?.021:.014)+offset
  return [(radius+margin)*side,y,(back-front)/2+((back+front)/2+margin)*depth]
 }
}
