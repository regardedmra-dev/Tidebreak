import {sheltered,swellGLSL,trench,tideRing,wakes,sea} from './surf.mjs'
import * as T from 'three'
import clouds from './sky.webp'

// A periodic height field for capillary ripples. Derivatives and foam share a single mipmapped lookup.
function surface(){
 const size=512, n=size*size, field=new Float32Array(n), bytes=new Uint8Array(n*4)
 let seed=121, rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let f=4;f<=128;f*=2){
  const g=Float32Array.from({length:f*f},rand), w=Math.pow(4/f,.84)
  for(let i=0;i<size;i++){
   let y=i*f/size, j=Math.floor(y),a=j*f,b=(j+1)%f*f
   y-=j;y*=y*(3-2*y)
   for(let k=0;k<size;k++){
    let x=k*f/size,l=Math.floor(x),m=(l+1)%f;x-=l;x*=x*(3-2*x)
    field[i*size+k]+=w*((g[a+l]*(1-x)+g[a+m]*x)*(1-y)+(g[b+l]*(1-x)+g[b+m]*x)*y-.5)
   }
  }
 }
 const clamp=v=>Math.min(255,Math.max(0,128+v))
 for(let i=0;i<n;i++){
  bytes[i*4]=clamp((field[(i+1)%n]-field[(i+n-1)%n])*1500)
  bytes[i*4+1]=clamp((field[(i+size)%n]-field[(i+n-size)%n])*1500)
  bytes[i*4+2]=clamp(field[i]*156)
  bytes[i*4+3]=rand()*255
 }
 let tex=new T.DataTexture(bytes,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex
}

export function makeOcean(s,r,c,islands,blood){
 const tex=new T.TextureLoader().load(clouds)
 tex.wrapS=T.MirroredRepeatWrapping
 let reflection=new T.WebGLRenderTarget(640,360,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace})
 let cam=c.clone(), matrix=new T.Matrix4()
 const uni={night:{value:0},sheltered,trench:{value:trench},stainMap:{value:blood.texture},stainStrength:blood.uniform,stainCenter:blood.center,storm:{value:0},dusk:{value:0},ride:{value:0},tideRing:{value:tideRing},wakeData:{value:wakes},t:{value:0},eye:{value:c.position},clouds:{value:tex},waves:{value:surface()},reflectTex:{value:reflection.texture},mirror:{value:matrix},body:{value:new T.Vector3()},coast:{value:islands.map(([x,z])=>new T.Vector2(x,z))},reflectOn:{value:false}}
 const common=`
 varying vec3 v;
 uniform vec3 eye,body;
 uniform float t;
 uniform float storm,dusk,night;
 uniform sampler2D clouds;
 const vec3 horizon=vec3(.71,.905,1.);
 const vec3 sun=normalize(vec3(-.56,.365,-1.));
 vec3 atmosphere(vec3 d){
  float a=atan(d.x,-d.z)/3.14159265;
  float h=max(d.y,0.);
  vec2 uv=vec2(.5+a+.006*sin(t*.09),.018+h*1.33);
  vec3 sky=texture2D(clouds,uv).rgb;
  vec3 tempest=vec3(.0);
  if(storm>0.){
    vec2 sc=d.xz/(h+.16)*.085+vec2(-.018,.006)*t;
    float n=texture2D(clouds,sc).r*.58+texture2D(clouds,sc*1.86+vec2(.006*t,.14)).g*.42;
    float layer=smoothstep(.15,.93,n);
    vec3 cloud=mix(vec3(.055,.082,.20),vec3(.39,.43,.59),layer);
    float light=pow(max(0.,dot(d,normalize(vec3(-.45,.13,-1.)))),5.);
    cloud+=vec3(.44,.22,.26)*light*(.15+.75*layer);
    tempest=mix(vec3(.45,.52,.66),cloud,smoothstep(0.,.21,h));
  }
  sky=mix(sky,vec3(.05,.31,.78),smoothstep(.47,.71,h));
  sky=mix(horizon,sky,smoothstep(0.,.105,h));
  float s=distance(d,sun);
  sky+=vec3(.55,.38,.19)*pow(max(0.,1.-s),5.)+vec3(.95,.88,.57)*(.004/(.004+s*s));
  vec3 evening=mix(vec3(1.,.64,.47),vec3(.25,.19,.54),smoothstep(0.,.82,h));
  sky=mix(sky,evening+.33*sky,dusk*.86);
  vec3 dark=mix(vec3(.12,.21,.36),vec3(.014,.025,.105),smoothstep(.0,.65,h));
  vec2 st=floor(vec2(a,h)*520.);
  float star=fract(sin(dot(st,vec2(31.73,47.2)))*39252.);
  dark+=step(.9985,star)*smoothstep(.08,.45,h)*.64;
  dark+=vec3(.86,.94,1.)*(1.-smoothstep(.024,.027,s))+.082*exp(-8.*s);
  return mix(mix(sky,tempest,storm),dark*(1.-.48*storm),night);
 }`
 let sky=new T.Mesh(new T.SphereGeometry(4650,40,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:uni,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
  fragmentShader:common+`
  void main(){vec3 d=normalize(v);vec3 col=atmosphere(d);
    float u=dot(d,sun);
    col+=(1.-storm)*vec3(.24,.20,.09)*smoothstep(.9988,.99915,u);
    gl_FragColor=vec4(col,1.);}`
 }))
 sky.frustumCulled=false;sky.renderOrder=2;s.add(sky)
 const mesh=new T.PlaneGeometry(2,2,174,174).rotateX(-Math.PI/2),verts=mesh.attributes.position
 for(let i=0;i<verts.count;i++){
   let x=verts.getX(i),z=verts.getZ(i)
   const stretch=v=>v*(17+v*v*90+v**8*720+v**22*3280)
   verts.setXYZ(i,stretch(x),0,stretch(z))
 }
 let water=new T.Mesh(mesh,new T.ShaderMaterial({uniforms:uni,
  vertexShader:`
   ${swellGLSL}
   varying vec4 surf;varying vec3 v;varying vec4 rv; uniform mat4 mirror;uniform float t;uniform vec3 eye;
   void main(){
    v=position+vec3(eye.x,0.,eye.z);
    surf=swells(v.xz,t)*(1.-smoothstep(120.,350.,length(position)));
    giant*=1.-smoothstep(120.,350.,length(position));
    v.y=surf.x;
    rv=mirror*vec4(v.x,0.,v.z,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
   }`,
  fragmentShader:common+`
   uniform sampler2D waves,reflectTex,stainMap; uniform float stainStrength; uniform vec2 stainCenter;
   uniform bool reflectOn; varying vec4 surf; varying float giant;
   uniform vec2 coast[${islands.length}];varying vec4 rv;
   void main(){
    vec3 d=normalize(v-eye);
    float dist=distance(v,eye);
    vec2 p=v.xz;
    float k=t*.034;
    vec3 n1=texture2D(waves,p*vec2(.036,.066)+vec2(k*.27,k)).rgb-.5;
    vec3 n2=texture2D(waves,p*vec2(.058,.116)+vec2(k*.75,-k*1.6)+n1.xy*.025).rgb-.5;
    vec3 n3=texture2D(waves,p*vec2(.194,.405)+vec2(-k,k*2.4)).rgb-.5;
    vec2 norm=n1.xy*.16+n2.xy*.12+n3.xy*.065;
    vec3 swell=texture2D(waves,p*vec2(.008,.017)+vec2(-k*.27,k*.44)).rgb-.5;
    vec2 bend=p+swell.xy*1.06+swell.zz*2.9+n1.xy*.52;
    norm.y+=(.09*cos(dot(bend,vec2(.34,.94))+t*1.62)-.068*cos(dot(bend,vec2(.72,-1.7))+t*2.15))*(1.-smoothstep(34.,154.,dist));
    norm+=swell.xy*vec2(.095,.16);
    norm-=surf.yz;
    vec3 N=normalize(vec3(norm.x,1.,norm.y));
    vec3 R=reflect(d,N);
    float shore=100.;
    for(int i=0;i<${islands.length};i++)shore=min(shore,distance(coast[i],p));
    float shallow=1.-smoothstep(17.,36.,shore+n1.z*4.);
    float crest=n1.z+n2.z*.65+n3.z*.42+v.y*.12;
    float fres=pow(clamp(1.+dot(d,N),0.,1.),3.);
    vec3 base=mix(vec3(.018,.244,.606),vec3(.01,.82,.88),smoothstep(-.67,1.17,crest+.27*d.y));
    base+=vec3(.01,.12,.13)*smoothstep(.1,.5,-d.y);
    base=mix(base,vec3(.09,.9,.86),shallow*.79);
    vec3 refl=mix(vec3(.55,.85,1.),vec3(.19,.58,.98),smoothstep(.05,.65,R.y));
    if(reflectOn){
      vec2 uv=rv.xy/rv.w*.5+.5+norm*vec2(.26,.63);
      vec4 rec=texture2D(reflectTex,clamp(uv,.001,.999));
      refl=mix(refl,pow(max(vec3(.0),rec.rgb),vec3(.4545)),rec.a);
    }
    vec3 col=mix(base,refl,.17+fres*.60);
    float foam=1.-smoothstep(.02,.057,abs(crest-.23));
    col+=vec3(.21,.38,.41)*foam*shallow;
    float line=abs(shore-19.+2.4*sin(p.x*.51+t*.65)+crest*2.);
    col=mix(col,vec3(.87,1.,1.),.9*(1.-smoothstep(.14,1.5,line)));
    float cap=smoothstep(.72,.81,crest)+smoothstep(.55,.59,crest)*(1.-smoothstep(.59,.61,crest));
    col=mix(col,vec3(.79,.99,1.),cap*.73);
    // Wind combs the brighter swells into broken silver lines.
    vec3 chop=texture2D(waves,vec2(.077,.62)*p+vec2(k,n1.z*.15-k*3.)).rgb-.5;
    float stroke=chop.z*.64+n1.z*.24+n2.z*.38+v.y*.067+.25*norm.y;
    float streak=smoothstep(.32,.35,stroke)*(1.-smoothstep(.37,.386,stroke));
    col+=vec3(.31,.52,.59)*streak*.86;
    col+=vec3(.09,.24,.30)*smoothstep(.23,.39,stroke);
    col+=vec3(.64,.87,1.)*smoothstep(.45,.49,stroke);
    col+=vec3(.06,.19,.24)*smoothstep(.14,.18,norm.y);
    col-=vec3(.02,.05,.055)*smoothstep(.09,.16,-norm.y);
    col*=1.-.23*smoothstep(.01,.21,surf.z);
    float ridge=smoothstep(.80,.99,surf.w);
    float froth=smoothstep(.87,1.01,surf.w+.28*n1.z+.16*n2.z+.20*chop.z);
    col=mix(col,vec3(.07,.93,.94),.40*ridge);
    col=mix(col,vec3(.87,1.,1.),.95*froth);
    // A deep blue face, a turquoise lip and a broken white foam edge.
    float lip=giant+.14*chop.z+.09*n2.z+.08*n1.z;
    col=mix(col,vec3(.015,.26,.61)+.16*n1.z,.62*smoothstep(.22,.76,giant));
    col=mix(col,vec3(.06,.91,.92),.83*smoothstep(.68,.86,lip));
    col=mix(col,vec3(.95,1.,1.),smoothstep(.80,.91,lip));
    float spec=max(0.,dot(R,sun));
    col+=vec3(1.,.92,.65)*(pow(spec,62.)*.46+pow(spec,820.)*1.65);
    col+=vec3(.96,1.,1.)*smoothstep(.34,.39,norm.y+n3.x*.34);
    vec2 delta=p-body.xz;
    col*=1.-.44*exp(-dot(delta,delta)*.52-body.y*.16);
    float ring=abs(length(delta)+n2.z*.4-1.05-.23*sin(t*4.5));
    col+=vec3(.40,.74,.8)*(1.-smoothstep(.015,.10,ring))*exp(-body.y*1.2)*(.5+.45*sin(4.*p.x+t));
    // Calm subpixel ripples before the far sea meets the sky.
    col=mix(col,vec3(.11,.55,.79)+.16*fres,smoothstep(185.,1150.,dist)*.86);
    vec3 clear=mix(col,horizon,smoothstep(1250.,3600.,dist));
    clear=mix(clear,clear*vec3(1.08,.68,.84)+vec3(.21,.025,.075)+fres*vec3(.31,.14,.06),dusk);
    if(storm>0.){
      float white=smoothstep(.72,1.14,dot(col,vec3(.42,.36,.22)));
      vec3 deep=vec3(.025,.045,.12)+col*vec3(.21,.31,.43);
      deep+=vec3(.115,.09,.13)*fres;
      col=mix(deep,vec3(.62,.78,.92),white*.84);
      col=mix(col,vec3(.45,.52,.66),smoothstep(1080.,3150.,dist));
    }
    col=mix(clear,col,storm);
    col=mix(col,col*vec3(.13,.23,.4)+vec3(.015,.036,.084),night);
    if(stainStrength>0.){
     vec2 drift=n1.xy*2.8+swell.xy*7.+norm*1.6;
     float mask=texture2D(stainMap,(p-stainCenter+drift)/768.+.5).a;
     float ink=smoothstep(.04,.85,mask+mask*(.7*n1.z+.24*chop.z));
     vec3 pool=vec3(.32,.009,.06)+col*vec3(.48,.09,.16)+.10*chop.z;
     col=mix(col,pool,ink*stainStrength*(1.-smoothstep(60.,170.,dist)));
    }
    gl_FragColor=vec4(col,1.);
   }`
 }))
 water.frustumCulled=false;s.add(water)
 let last=-1
 return function render(t,p,quality,riding=false,storm=false,weather=null){
  if(weather?.deep){
   water.visible=sky.visible=false
   r.setClearColor(0x073954,1);r.render(s,c)
   water.visible=sky.visible=true
   return
  }
  uni.storm.value=weather?.rain??Number(storm)
  uni.night.value=weather?.night??0
  uni.dusk.value=weather?.dusk??0
  const shores=weather?islands.slice().sort((a,b)=>((a[0]-p.x)**2+(a[1]-p.z)**2)-((b[0]-p.x)**2+(b[1]-p.z)**2)):islands
  uni.coast.value.forEach((v,i)=>v.set(shores[i][0],shores[i][1]))
  uni.ride.value=riding?1:0
  uni.t.value=t;uni.body.value.copy(p)
  if(riding)uni.body.value.y=Math.max(0,p.y-sea(p.x,p.z,t).h)
  uni.reflectOn.value=quality>0
  if(quality>0&&(quality==2||Math.abs(t-last)>=.033||t===last)){
   last=t;cam.copy(c);cam.position.y*=-1;cam.rotation.x*=-1;cam.rotation.z*=-1;cam.updateMatrixWorld()
   matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   water.visible=false;sky.visible=false
   r.setClearColor(0x000000,0); r.setRenderTarget(reflection);r.render(s,cam);r.setRenderTarget(null)
   water.visible=sky.visible=true
  }
  r.render(s,c)
 }
}
