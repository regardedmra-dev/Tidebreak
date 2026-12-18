import * as T from 'three'

// Each painted curve is the edge of the face shadow for a key angle of light.
// The ordinates are in rest coordinates relative to the eye line, left to
// right in the array is the shadow edge as the key travels behind the head.
const guides=[
  [-165,-195,-142,-106,-74,-21,21,74,113,155,190],
  [-78, -188,-146,-115,-84,-32,22,85,122,154,190],
  [-32, -188,-144,-112,-81,-30,20,85,120,155,190],
  [  0, -188,-143,-116,-87,-28,18,93,126,154,190],
  [ 30, -188,-144,-121,-99,-25,16,96,130,151,190],
  [ 56, -186,-147,-126,-99, -9,11,92,123,145,190],
  [ 81, -184,-145,-119,-88,-16,10,87,115,143,190],
  [108, -182,-135,-111,-78,-29,15,76,105,137,183],
  [138, -164,-119, -94,-66,-29,20,65, 98,116,158],
  [180, -147,-100, -81,-52,-24,19,55, 81,106,146],
  [211, -147,-100, -81,-52,-24,19,55, 81,106,146]
]
const angles=[0,.15,.26,.37,.47,.56,.67,.78,.87,1]
export function paintFaceMap(rin){
  const w=256,h=256,data=new Uint8Array(w*h)
  for(let j=0;j<h;j++){
    const y=j/(h-1)*376-165
    let k=1
    while(k<guides.length-1&&guides[k][0]<y)k++
    const a=guides[k-1],b=guides[k],f=(y-a[0])/(b[0]-a[0])
    const row=a.slice(1).map((v,n)=>v+(b[n+1]-v)*f)
    for(let i=0;i<w;i++){
       let x=(i/(w-1)-.5)*400*(rin?.988:1.018)
       let m=1
       while(m<row.length-1&&row[m]<x)m++
       const t=T.MathUtils.clamp((x-row[m-1])/(row[m]-row[m-1]),0,1)
       data[i+j*w]=Math.round(255*(angles[m-1]+t*(angles[m]-angles[m-1])))
    }
  }
  const tex=new T.DataTexture(data,w,h,T.RedFormat)
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return {value:tex}
}
export const keyDirection=`
 vec2 sunXZ=normalize(vec2(-.45,-.5));
 vec2 faceXZ=normalize(-modelMatrix[2].xz);
 vec2 rightXZ=normalize(modelMatrix[0].xz);
 faceLight=vec2(dot(rightXZ,sunXZ),acos(clamp(dot(faceXZ,sunXZ),-1.,1.))*.31830989);
`
// Broad warm planes. Cheek and jaw shading follows the head independently of
// the per-vertex normals used for the moving eyelids and the ink outline.
export const paintPlanes=rin=>`
 vec3 warm=${rin?'vec3(1.,.858,.776)':'vec3(1.,.883,.818)'};
 float side=abs(x);
 vec2 paintUV=vec2(.5-local.x*2.5*sign(faceLight.x),(y+165.)/376.);
 float threshold=texture2D(faceMap,paintUV).r;
 float sweep=smoothstep(threshold-.037,threshold+.037,faceLight.y);
 float topShade=(1.-smoothstep(-48.,-11.,y))*.79;
 float edgeShade=smoothstep(.132,.165,abs(local.x))*.34;
 float under=1.-smoothstep(-.003,.007,local.y-(2.941+.34*(local.z+.172)+.24*abs(local.x)));
 under*=1.-smoothstep(2.985,3.047,local.y);
 vec3 base=warm;
 base+=vec3(0.,.026,.023)*exp(-pow(abs(x)/104.,2.)-pow(abs(y-82.)/90.,2.));
 base*=mix(vec3(1.),vec3(.984,.908,.923),sweep*smoothstep(0.,.09,faceLight.y));
 base*=mix(vec3(1.),vec3(.978,.859,.851),max(topShade,edgeShade));
 float upper=smoothstep(.19,.71,elevation);
 float fringeShade=1.-smoothstep(-31.,12.,y+8.*cos(.052*x));
 base*=mix(vec3(1.),vec3(.958,.825,.846),upper*fringeShade);
 float below=smoothstep(.10,.41,-elevation);
 float jawline=.201-.756*(sqrt(local.x*local.x+.00028)-.0167);
 float plane=smoothstep(-.002,.004,local.z+jawline-.38*(local.y-2.954))*(1.-smoothstep(2.956,3.036,local.y));
 under=mix(under,plane,below*(1.-smoothstep(.58,.99,facing)));
 base*=mix(vec3(1.),vec3(.923,.757,.745),under);

 float blush=exp(-pow(abs(side-96.)/49.,2.)-pow(abs(y-${rin?"51.":"57."})/29.,2.));
 base=mix(base,vec3(1.,.516,.504),blush*${rin?'.37':'.296'});
 float stroke=cos(.638*x-.29*y);
 base-=vec3(0.,.072,.064)*blush*smoothstep(.89,.99,stroke)*(1.-smoothstep(.71,2.29,fwidth(x)));
 float glimmer=exp(-pow(abs(x+3.-.38*(y-46.))/3.26,2.)-pow(abs(y-46.)/7.7,2.));
 float tip=exp(-pow(abs(x-1.)/8.,2.)-pow(abs(y-54.+.44*x)/3.8,2.));
 base=mix(base,vec3(.958,.465,.413),.425*tip);
 base=mix(base,vec3(1.,.994,.971),glimmer*.94);
`
