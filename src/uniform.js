// Garment coordinates are in joint rest space. Both ink and colour passes
// use the same seams, even when the hip and elbow bend.
export function damageStage(hull,max){
 const ratio=hull/Math.max(1,max)
 return ratio<=.25?3:ratio<=.5?2:ratio<=.75?1:0
}
export function tailoring(){
 let start=0,ranges=[]
 return {
  panel(end,id){
   if(id)ranges.push([start/3,end/3,id])
   start=end
  },
  finish(n){
   const ids=new Float32Array(n)
   for(const [a,b,id] of ranges)ids.fill(id,a,b)
   start=0;ranges=[]
   return ids
  }
 }
}
// 1 outer shell, 2 tails and webbing, 3 leg panels, 4 sleeve,
// 5 swimsuit, 6 thigh, 7 upper arm, 8 opposite thigh. Zero keeps equipment intact.
export const seams=`
uniform float wear;
varying vec4 garment;
void tailor(inout vec3 tint){
 float part=garment.w;
 if(part<.5||wear<.5)return;
 if(part>8.5){if(wear<2.5)discard;return;}
 vec3 q=garment.xyz;
 float y=q.y,x=q.x,z=q.z;
 float rip=.014*sin(79.*x+55.*z)+.009*sin(137.*z-93.*x);
 float scratch=abs(y-.39*x+.24*z-2.355+rip*.32);
 if(part>4.5){
   bool left=part>7.5;
   if(left)part-=2.;
   bool leg=part>5.5&&part<6.5;
   if(wear<1.5&&(!leg||y>1.533))discard;
   if(leg||part<5.5){
    // Map all three pieces to torso coordinates at rest. One seam wraps
    // continuously around both thighs and rises toward the side panels.
    vec3 h=q;
    if(leg){
     h.x=x*(RESCUE?1.:.955)+(left?-1.:1.)*(RESCUE?.161:.162);
     h.y=y*(RESCUE?1.046:1.077)-(RESCUE?.089:.148);
     h.z=z*(RESCUE?1.:.972)+(RESCUE?.01:.03);
    }
    float u=clamp(abs(h.x)/.333,0.,1.);
    float back=smoothstep(-.11,.132,h.z);
    float hem=1.733+mix(.273*pow(u,1.28),.059+.161*pow(u,2.8),back);
    if(h.y>=hem && h.y<2.076+.19*abs(h.x)){
      float border=h.y-hem;
      tint=vec3(.078,.116,.232)*(.87+.13*smoothstep(.0,.055,border));
      if(border<.012)tint=ACCENT;
      if(border<.004)tint=vec3(.055,.075,.13);
      return;
    }
   }
   if(part<5.5){

    float side=abs(x);
    float band=2.456+.077*side-.017*exp(-pow(abs(side-.114)/.064,2.));
    float edge=2.695-.083*exp(-pow(side/.096,2.))+.022*sin(13.*side);
    float strap=abs(side-(.174+.18*(y-2.73)));
    bool top=y>=band&&(RESCUE?y<2.92:y<edge||strap<.024);
    if(top){
     tint=vec3(.072,.102,.218);
     if(RESCUE){
         float lane=side-.145-.225*(y-2.51);
         if(lane>.021)tint=vec3(.99,.335,.052);
         if(abs(lane)<.01)tint=ACCENT;
         if(abs(lane+.016)<.005)tint=vec3(.77,.88,1.);
         if(side<.007&&z<0.)tint=vec3(.64,.71,.8);
         if(z<0.&&side<.013&&y<2.829&&y>2.768)tint=vec3(1.,.47,.11);
       }else{
         if(z<0.&&side<.211&&y<edge)tint=vec3(.94,.922,.86)*(.88+.12*smoothstep(2.48,2.59,y));
         if(abs(y-edge)<.014||abs(side-.222)<.009||strap<.021&&y>edge)tint=vec3(.196,.183,.291);
         if(abs(y-edge)<.006||abs(y-band)<.006)tint=vec3(1.,.745,.29);
       }
       if(y<band+.026)tint=vec3(.09,.11,.195);
       if(abs(y-band-.02)<.003)tint=RESCUE?ACCENT:vec3(.94,.68,.24);
     return;
    }
   }

   float cut=leg?abs(y-(left?1.525:1.378)+(left?.49:-.23)*x+.17*z+rip*.13):part>6.5?abs(y-2.36+.53*z+.27*x):scratch;
   float mask=leg?abs(x-.028):part>6.5?abs(z):abs(x+.097);
   if(mask<.085&&(!leg||left||z>0.)&&(part<6.5||x<0.)){
    tint=mix(tint,vec3(.83,.39,.35),.47*(1.-smoothstep(.009,.046,cut)));
    if(cut<.008*(1.-mask/.085)||abs(cut-.032)<.003&&mask<.044)tint=vec3(.58,.17,.18);
   }
   return;
 }
 if(wear>2.5||wear>1.5&&(part>1.5&&part<3.5))discard;
 float hem=y-1.64-.21*x+rip*2.;
 if(part<2.5&&hem<0.)discard;
 if(part>2.5&&part<3.5){
   float tear=y-1.373-.43*x+rip;
   if(RESCUE?y<1.397+.35*x+rip:abs(tear)<.014+.023*max(0.,1.-abs(x)*7.))discard;
 }
 if(part<1.5&&wear>1.5){
   float split=abs(y-2.333+.27*x+rip)-.08+.25*x;
   if(split<0.)discard;
   if(split<.018)tint*=.27;
 }
 float scuff=min(abs(y-2.57-.45*x+rip*.6),abs(y-1.67+.36*x+rip));
 tint*=.91-.37*(1.-smoothstep(.008,.052,scuff));
 if(scuff<.008||abs(hem)<.022)tint=mix(tint,vec3(.95,.68,.43),.71);
}
`
