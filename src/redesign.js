// Head sculpt in bind coordinates. Warp the face, lids and irises together,
// including their animated blink positions. Keep the paint in rest space.
export const sculpt=rin=>`
vec3 profile(vec3 p){
  float x=abs(p.x),y=p.y,z=-p.z;
  float face=smoothstep(.056,.148,z);
  float eyes=smoothstep(.006,.047,x)*(1.-smoothstep(.138,.195,x))*smoothstep(3.01,3.08,y)*(1.-smoothstep(3.151,3.219,y))*face;
  float jaw=1.-smoothstep(2.947,3.112,y);
  float center=1.-smoothstep(.0,.065,x);
  p.x*=1.-${rin?'.032':'.062'}*jaw-.033*eyes;
  p.y+=eyes*(${rin?'.124':'.267'}*(3.112-y)+${rin?'.004':'.009'}+ (x-.087)*${rin?'.055':'.084'});
  p.y+=${rin?'.008':'.002'}*jaw*face;
  float lid=smoothstep(.018,.048,x)*(1.-smoothstep(.151,.181,x))*smoothstep(3.041,3.081,y)*(1.-smoothstep(3.155,3.181,y))*face;
  p.y+=lid*((3.112-y)*${rin?".126":".225"}+(x-.087)*${rin?".019":"-.014"});
  float bridge=exp(-pow(abs(y-3.063)/.031,2.));
  p.z+=center*face*(${rin?'.008':'.004'}*bridge);
  p.z-=.014*eyes;
  float cheek=exp(-pow(abs(y-3.076)/.032,2.))*exp(-pow(abs(x-.056)/.066,2.))*face;
  p.z+=${rin?".005":".008"}*cheek;
  p.z+=${rin?".006":".0105"}*face*exp(-pow(abs(x-.043)/.033,2.)-pow(abs(y-3.070)/.021,2.));
  p.y-=${rin?".003":".005"}*cheek;
  p.z+=.003*jaw*face;
  // At a high three-quarter view the far cheek can occlude the tip.
  // Keep its arc legible in projection, fading out for a true side view.
  vec3 ray=-normalize((modelViewMatrix*vec4(0.,3.10,-.18,1.)).xyz);
  float toward=dot(ray,normalize(normalMatrix[0]));
  float up=dot(ray,normalize(normalMatrix[1]));
  float forward=-dot(ray,normalize(normalMatrix[2]));
  float sideEye=1.-smoothstep(.04,.71,abs(forward));
  float sweep=exp(-pow(abs(x-.088)/.036,2.))*smoothstep(3.102,3.135,y);
  p.y+=lid*(.004*sweep+sideEye*((x-.084)*.145+(3.116-y)*${rin?'.259':'.195'}));
  // Open up a clear strip of skin between the bridge and the near eye,
  // with an uninterrupted transition into the brow and cheek.
  float socket=smoothstep(.008,.047,x)*(1.-smoothstep(.123,.185,x))*face;
  socket*=smoothstep(3.045,3.086,y)*(1.-smoothstep(3.163,3.209,y));
  p.z+=sideEye*socket*${rin?'.014':'.021'};
  float oblique=smoothstep(.10,.42,forward)*(1.-smoothstep(.56,.83,forward));
  float gain=oblique*(.42+.58*smoothstep(.04,.38,up))*${rin?".84":"1."};
  float nose=face*exp(-pow(x/.041,2.)-pow(abs(y-3.061)/.023,2.));
  p.z-=.0105*gain*nose;
  p.x-=.0075*toward*gain*nose;
  float low=smoothstep(.16,.76,-up), high=smoothstep(.21,.72,up);
  float middle=1.-smoothstep(.20,.89,abs(toward));
  float eyeLift=smoothstep(.034,.067,x)*(1.-smoothstep(.124,.175,x));
  p.y+=lid*eyeLift*(low*(.003+ .12*(3.12-y)) - high*.006);
  p.z-=lid*eyeLift*(low*.006+high*.003);
  // Control the apparent distance between the nose tip and upper lip.
  p.y+=high*nose*.01;
  p.y+=low*nose*.004;
  float centerView=1.-smoothstep(.21,.82,abs(toward));
  float corner=smoothstep(.043,.143,x)-.42;
  p.y+=lid*corner*(.020*low-.023*high)*centerView;
  p.y+=lid*eyeLift*high*(.107-${rin?'.052':'.179'}*centerView)*(y-3.126);
  p.y+=lid*sideEye*low*.16*(y-3.116);
  float chin=face*exp(-pow(abs(y-2.956)/.037,2.));
  // Shared head and eyelid warp, anchored at the temple and ear.
  float taper=jaw*smoothstep(.035,.127,x)*face;
  p.x*=1.-taper*${rin?'.021':'.046'}-.047*chin*low;
  p.z-=chin*center*${rin?'.002':'.005'};
  p.y+=eyes*(x-.086)*${rin?'.026':'.049'};
  p.y+=low*chin*.01*middle;
  p.z-=.007*chin*middle*low;
  ${rin?'':`
  // V17: soften the hollow below the lip and round off the chin tip.
  float mandible=smoothstep(.26,.89,abs(toward))*smoothstep(.121,.19,z);
  p.z-=mandible*(.012*exp(-pow(abs(y-2.969)/.024,2.))+.003*chin);
  p.y+=mandible*.005*(1.-smoothstep(2.931,2.962,y));
  // V18: ease the cheek into the jaw, keeping the jaw angle higher
  // than the tip in profile. All displacement fades before eye level.
  float down=smoothstep(.10,.55,up);
  float turnHigh=smoothstep(.12,.84,abs(toward));
  float profileTurn=smoothstep(.58,.86,abs(toward));
  float lower=1.-smoothstep(2.962,3.060,y);
  float point=1.-smoothstep(2.935,2.996,y);
  float jawBand=exp(-pow(abs(x-.054)/.046,2.))*lower;
  p.x*=1.+down*(.145*jawBand*(1.-turnHigh)-.078*point*turnHigh);
  p.y+=down*(.015*turnHigh*lower*(1.-smoothstep(.04,.165,z))
       -.006*jawBand*(1.-turnHigh)-.005*point*face);
  p.z+=down*profileTurn*face*(.019*point+.003*lower);
  // Lift the lids together and soften the outer slope from above.
  p.y+=down*lid*(.012+.011*turnHigh-(.047+.038*turnHigh)*(y-3.12)+(-.096+.197*turnHigh)*(x-.088));
  p.z+=down*lid*.003;
  p.z-=down*oblique*nose*.013;
  p.y+=down*turnHigh*lower*(.007*smoothstep(.018,.081,x)-.004*(1.-smoothstep(.004,.038,x)));
  p.y+=down*turnHigh*point*(.009*(1.-smoothstep(.125,.20,z))+.005);
  p.y+=down*turnHigh*face*.012*exp(-pow(abs(y-3.005)/.023,2.));
  // A fuller angle below the ear flows into a narrower chin.
  float gonion=exp(-pow(abs(x-.117)/.047,2.))*lower;
  p.y-=down*gonion*(.013-.005*profileTurn);
  p.x*=1.+.041*gonion*down*(1.-profileTurn);
  p.y-=.005*down*turnHigh*point*smoothstep(.155,.19,z)*(1.-smoothstep(.008,.036,x));
  p.z+=.004*down*profileTurn*point*face;
  p.y+=down*nose*.012;
  // Blend the angle of the mandible into the chin on the descending orbit.
  float arc=down*turnHigh*(1.-profileTurn);
  p.y+=arc*lower*(.007*exp(-pow(x/.037,2.))-.012*exp(-pow(abs(x-.057)/.054,2.)));
  // Raise the lower rim more than the upper one, keeping the outer canthus lifted.
  p.x-=arc*lid*.091*(p.x-sign(p.x)*.081);
  p.y+=arc*lid*(.007-.136*(y-3.12)+.11*(x-.085));
  `}
  return p;
}`

export const cornea=rin=>`
  // Paint the entire eye on the curved sclera. Gaze and highlights share
  // one surface, so the iris cannot sink behind the whites in profile.
  // At a grazing angle a single iris can cross multiple folds of the
  // original eye mesh. Measure its width along the visible eye instead.
  float sideEye=1.-smoothstep(.02,.725,abs(faceDir.y));
  float nearEye=step(0.,local.x*faceDir.x);
  float edge=nearEye*sideEye;
  float sg=sign(local.x);
  float irisWidth=${rin?'.027':'.026'};
  float u=(local.x-look.x-sg*.084)/irisWidth;
  float forward=faceDir.y, lateral=abs(faceDir.x);
  vec2 offset=vec2(abs(projected.x)-.081,projected.z+.186-${rin?".014":".021"}*sideEye);
  float across=dot(offset,vec2(forward,lateral));
  float radius=mix(.0095,.026,smoothstep(-.06,.66,forward));
  float sideU=(across-sg*look.x*.33-.0009)*sg/radius;
  u=mix(u,sideU,edge);
  float eyeV=(local.y-look.y-3.116)/.0375;
  float sideV=(projected.y-${rin?'3.120':'3.123'}-.40*look.y)/${rin?'.020':'.0146'};
  vec2 p=vec2(u,mix(eyeV,sideV,edge));
  float lowView=smoothstep(.09,.68,-elevation);
  float upperView=smoothstep(.14,.72,elevation);
  p.y-=lowView*(.164-.081*edge);
  p.y+=upperView*(${rin?'.082':'.184'}*(1.-edge)-.042*edge);
  ${rin?'':`
  float overheadIris=smoothstep(.10,.55,elevation);
  p.x*=1.-upperView*(.045+.29*edge);
  p.x-=sg*.26*edge*overheadIris;
  p.y=mix(p.y,(projected.y-3.150-.4*look.y)/.0165,edge*overheadIris);
  p.y+=.105*overheadIris;
  p.y-=.32*overheadIris*smoothstep(.18,.67,lateral)*(1.-edge);
  p.x*=1.+.11*overheadIris*smoothstep(.18,.67,lateral)*(1.-edge);
  `}
  float r=length(p);
  float aa=clamp(.64*fwidth(r),.018,.15);
  float theta=atan(p.y,p.x);
  float fiber=.56*sin(36.*theta+.5*sin(r*10.))+.44*sin(67.*theta);
  float light=smoothstep(.055,.97,-p.y+.046*fiber+.164*upperView+.07*lowView);
  vec3 dark=${rin?'vec3(.17,.045,.079)':'vec3(.045,.06,.149)'};
  vec3 middle=${rin?'vec3(.9,.293,.066)':'vec3(.022,.48,.535)'};
  vec3 glow=${rin?'vec3(1.,.874,.32)':'vec3(.322,.946,.763)'};
  vec3 color=mix(dark,middle,smoothstep(.48,.93,r)*.51+.10);
  color=mix(color,middle,smoothstep(-.1,.58,-p.y)*.72);
  color=mix(color,glow,light);
  color+=vec3(.12,.078,.04)*fiber*smoothstep(.29,.62,r)*smoothstep(-.12,.36,-p.y);
  color+=glow*.48*exp(-pow(abs(r-.555)/.067,2.))*smoothstep(-.10,.39,-p.y);
  color=mix(color,dark,.92*smoothstep(.804,1.,r));
  float pupil=length((p-vec2(.0,.07))*vec2(1.,.72));
  color=mix(color,dark*.46,1.-smoothstep(.28-aa,.32+aa,pupil));
  color=mix(color,dark,.73*smoothstep(.13,.77,p.y));
  float shine=length((p-vec2(.44-edge*.09,.193-edge*.052-.23*upperView+.07*lowView))*vec2(.76,1.13));
  color=mix(color,vec3(1.,.996,.977),1.-smoothstep(.136-aa,.196+aa,shine));
  color+=vec3(.96,.86,.73)*(1.-smoothstep(.033,.11+aa,length(p-vec2(.135,.077-.235*upperView))));
  color+=glow*1.36*(1.-smoothstep(.083,.178+aa,length(p-vec2(-.454,-.179))));
  color+=vec3(.84,.926,1.)*(1.-smoothstep(.04,.125+aa,length(p-vec2(.634,-.435))));
  vec3 white=mix(vec3(1.,.981,.977),vec3(.742,.655,.724),smoothstep(3.114,3.135,local.y));
  c=mix(color,white,smoothstep(1.-aa,1.+aa,r));
`
export const makeup=rin=>`
  // Independent upper and lower lip arcs. The corners wrap further
  // around the near cheek as the face turns away from the camera.
  float lowView=smoothstep(.08,.72,-elevation);
  float upperView=smoothstep(.12,.67,elevation);
  float turn=smoothstep(.48,.99,facing);
  float sideOn=1.-smoothstep(-.045,.40,faceDir.y);
  float emote=gesture.z*expression;
  float grin=${rin?'emote*(1.-smoothstep(.72,.967,facing))':'0.'};
  float halfWidth=lowView*4.+upperView*2.1+${rin?'28.+10.*grin':'27.2'}+8.*turn+30.*sideOn;
  // Follow the foreshortened lip, so its corner tapers evenly as
  // the seam approaches the outline. Keep the far corner hidden.
  float cameraSide=sign(faceDir.x);
  float lipSide=1.-smoothstep(.035,.60,faceDir.y);
  float projectedLip=1000.*(cameraSide*projected.x*faceDir.y+(projected.z+.214)*facing);
  float lipLength=mix(${rin?'22.':'27.5'},28.,smoothstep(.02,.58,faceDir.y));
  float u=mix(abs(x)/halfWidth,abs(projectedLip)/lipLength,lipSide);

  u=max(u,(abs(x)-65.)/14.);
  float arch=${rin?'1.8+grin*1.5':'-1.4+4.35*emote'}+turn*(3.52-2.08*emote);
  float cupid=(1.-.88*grin)*.90*exp(-pow(abs(u-.27)/.16,2.));
  arch+=(upperView*2.47-lowView*2.28)*(1.-turn);
  float arc=111.25-arch*smoothstep(.21,1.,u)-cupid*(1.-.72*lipSide)+.22*sin(.146*x);
  arc+=lipSide*(.6-.94*u);
  float rise=(y-arc)*(1.-.14*upperView);
  // Small warm plane on the nose and a crisp glint, left open at the sides.
  float bridgeLight=exp(-abs(x+3.-.33*(y-46.))/3.4-abs(y-46.)/6.7);
  base=mix(base,vec3(1.,.995,.96),.66*bridgeLight);
  float frontNose=1.-smoothstep(.4,.92,facing);
  float nY=y-61.0;
  float nX=abs(x)-6.7-.4*nY;
  float slit=length(vec2(nX,nY*.43));
  float warmNose=exp(-pow(abs(x)/15.,2.)-pow(abs(nY)/8.5,2.));
  base=mix(base,vec3(.925,.464,.356),warmNose*lowView*.48);
  float nostril=1.-smoothstep(.40,1.65+lowView*.57,slit);
  base=mix(base,vec3(.567,.186,.130),(.10+lowView*.68+upperView*.18)*frontNose*nostril);
  float edgeMark=exp(-pow(abs(x+.85)/1.0,2.)-pow(abs(y-59.)/3.3,2.));
  base=mix(base,vec3(.618,.235,.14),.48*(1.-lowView)*frontNose*edgeMark);
  float noseDash=exp(-pow(abs(nX)/1.72,2.)-pow(abs(nY)/2.42,2.));
  base=mix(base,vec3(.68,.33,.26),noseDash*upperView*.37*frontNose);
  float peak=1.-smoothstep(.13,.87,abs(x+1.)/(6.+upperView*2.)+abs(y-47.)/11.);
  base=mix(base,vec3(1.,.996,.973),peak*frontNose*.84);
  ${rin?'':`
  // Tapered ink on the far bridge and under the tip.
  float inkSide=smoothstep(.22,.60,facing)*(1.-smoothstep(.81,.995,facing));
  float height=clamp((y-12.)/43.,0.,1.);
  float path=x*cameraSide-(32.-31.*height);
  float ridge=(1.-smoothstep(.15,1.08+fwidth(path)*.28,abs(path)))*smoothstep(5.,23.,y)*(1.-smoothstep(52.,57.,y));
  float tipArc=abs(y-56.+.013*x*x);
  float line=(1.-smoothstep(.18,1.65,tipArc))*(1.-smoothstep(1.,17.,abs(x*cameraSide-10.)));
  base=mix(base,vec3(.51,.24,.25),upperView*inkSide*max(.87*ridge,.64*line));
  `}
  ${rin?'':`
  base=mix(base,vec3(.55,.20,.17),upperView*.50*frontNose*nostril);
  `}
  float bounce=exp(-pow(abs(x)/18.,2.)-pow(abs(y-147.)/9.,2.));
  base=mix(base,vec3(1.,.962,.915),lowView*bounce*.83);
  float contour=1.-smoothstep(.89,1.095,u);
  float foot=clamp(fwidth(rise),.6,6.);
  float wing=smoothstep(.48,1.,u);
  float rouge=exp(-pow(abs(rise+.7)/4.35,2.))*exp(-pow(u/.73,2.));
  base=mix(base,vec3(.986,.365,.394),.405*rouge);
  float lower=exp(-pow(abs(rise-4.1)/3.82,2.)-pow(u/.596,2.));
  base=mix(base,vec3(1.,.47,.48),lower*(.49+.12*lipSide+.115*lowView));
  float ink=1.-smoothstep(.27,max(1.47+.12*turn,foot*.76),abs(rise));
  vec3 outline=mix(vec3(.685,.197,.207),vec3(.323,.084,.117),wing);
  base=mix(base,outline,ink*contour*(.74+.26*wing-.24*lipSide*(1.-wing)));
  float point=length(vec2((u-.92)*28.,rise*.84));
  base=mix(base,vec3(.31,.082,.118),.68*(1.-smoothstep(.67,1.85,point)));
  float glint=mix(abs(x-3.)/5.1,abs(u-.26)/.14,lipSide);
  float shine=exp(-glint*glint-pow(abs(rise-4.1)/1.33,2.));
  shine+=exp(-pow(abs(x+4.)/2.42,2.)-pow(abs(rise-4.4)/1.6,2.))*(.26+.74*lowView);
  base=mix(base,vec3(1.,.998,.983),shine);
  base-=vec3(.023,.055,.061)*exp(-pow(abs(x-1.)/5.,2.)-pow(abs(y-122.)/1.5,2.));
  ${rin?`
  float open=grin*15.7*pow(max(0.,1.-u*u),.73);
  float seam=rise+grin*(2.+.021*x);
  float sd=max(-seam,seam-open);
  float fill=1.-smoothstep(-.36,1.22,sd);
  vec3 teeth=mix(vec3(1.,.997,.986),vec3(.91,.758,.769),smoothstep(.70,.97,u));
  teeth=mix(teeth,vec3(.852,.478,.452),smoothstep(.76,1.,seam/max(.1,open)));
  float enamel=smoothstep(.02,.27,seam/max(.1,open));
  teeth*=mix(vec3(.86,.69,.68),vec3(1.),enamel);
  float lowerGlow=exp(-pow(abs(seam-open-1.9)/3.5,2.)-pow(u/.74,2.));
  base=mix(base,vec3(.991,.452,.462),.43*lowerGlow*grin);
  vec3 smile=mix(vec3(.383,.095,.117),teeth,smoothstep(.08,1.92,-sd));
  base=mix(base,smile,fill*smoothstep(.0,.32,grin)*contour);
  float Y=y+.248*(x-108.);
  float strip=min(abs(Y-47.),abs(Y-59.));
  float len=abs(x-116.-.28*(Y-47.));
  float stripe=(1.-smoothstep(1.65,4.57,strip))*(1.-smoothstep(11.,22.,len));
  base=mix(base,vec3(1.,.318,.075),stripe);`:''}
`
