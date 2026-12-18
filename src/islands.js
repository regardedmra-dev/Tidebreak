import * as T from 'three'

// Azure Reach. All of the scenery is built in small local frames and batched by island.
// Bake the cel bands here so even the distant architecture only needs a basic shader.
export function makeIslands(scene,islands){
  const {cos:C,sin:S,PI}=Math,TAU=PI*2
  let seed=34563
  const rand=(l=0,h=1)=>l+(h-l)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(rand(0,a.length))]
  const colors=new Map(),rotors=[],mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const white=0xf8fffc, ash=0xcedfe9,stone=0xa6b9cb,red=0xfa4142,navy=0x20345c,teal=0x2d829a,ice=0x79fbff,sun=0xffca54
  const blades=[0x407359,0x5da844,0x8bc944,0xc8e659]
  const leaves=[0x166271,0x168775,0x56bf69,0xbceb54]
  const sakura=[0xa9548c,0xe87fae,0xffb9c3,0xfff7f2]
  const woods=[0x184965,0x187170,0x3ba663,0xa1da57]
  const rocks=[0x426180,0x5f7a91,0x7f9499,0xafb3a4,0xdecfba]
  function paint(col,level=4){
    let key=col*16+level
    if(!colors.has(key)){
      let tint=[0x7276aa,0x8d9ae0,0xb2bfec,0xe4e7ff,0xffffff,0xfff7dd][level]
      colors.set(key,new T.Color(col).multiply(new T.Color(tint)).toArray().map(v=>Math.round(255*v)))
    }
    return colors.get(key)
  }
  let positions=[],tints=[],org=[0,0,0],angle=0
  function flush(x=0,y=0,z=0,yaw=0){
    let geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Uint8BufferAttribute(tints,3,true))
    let o=new T.Mesh(geo,mat)
    scene.add(o)
    o.position.set(x,y,z);o.rotation.y=yaw
    positions=[];tints=[]
    return o
  }
  function tri(a,b,c,color,level=4){
    let s=paint(color,level)
    for(let p of [a,b,c]){positions.push(...p);tints.push(...s)}
  }
  function quad(a,b,c,d,col,l=4){tri(a,b,c,col,l);tri(c,d,a,col,l)}
  function shade(deg){
    let v=-C(deg-angle-.42)
    return v<-.9?1:v<-.59?2:v<-.14?3:5
  }
  function circle(x,y,z,r,n,offset=0,rz=r){
    let a=[]
    for(let j=0;j<n;j++){let f=j*TAU/n+offset;a.push([x+r*C(f),y,z+rz*S(f)])}
    return a
  }
  function sides(a,b,col,offset,level){
    for(let j=0;j<a.length;j++){
      let k=(j+1)%a.length
      quad(a[j],a[k],b[k],b[j],col,level??shade(offset+(j+.5)*TAU/a.length))
    }
  }
  function cap(b,col,level=4){for(let j=1;j<b.length-1;j++)tri(b[0],b[j],b[j+1],col,level)}
  function cyl(x,y,z,r,h,co,r2=r,n=10,level){
    let a=circle(x,y,z,r,n),b=circle(x,y+h,z,r2,n)
    sides(a,b,co,0,level);cap(b,co)
    if(r2>r)cap(a,co,1)
  }
  function box(x,y,z,w,h,d,co,level){
    let a=circle(x,y,z,w*.7071,4,PI/4,d*.7071),b=a.map(([i,j,k])=>[i,j+h,k])
    sides(a,b,co,PI/4,level);cap(b,co);cap(a,co,0)
  }
  function beam(a,b,r,col){
    let A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A).normalize()
    let right=D.clone().cross(Math.abs(D.y)>.98?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).setLength(r)
    let back=D.clone().cross(right)
    let points=P=>[right,back,right.clone().negate(),back.clone().negate()].map(v=>P.clone().add(v).toArray())
    sides(points(A),points(B),col,0)
  }
  function shrub(x,y,z,r,h,palette,n=6){
    let phase=rand(0,6)
    let bottom=[x,y-h*.54,z],top=[x,y+h*.55,z],a=circle(x,y-h*.1,z,r,n,phase),b=circle(x,y+h*.22,z,r*.81,n,phase+.5)
    for(let j=0;j<n;j++){
      let k=(j+1)%n,l=shade(phase+j*TAU/n),q=l>=4?2:1
      tri(bottom,a[j],a[k],palette[q-1])
      tri(a[j],a[k],b[j],palette[q])
      tri(a[k],b[k],b[j],palette[q+(rand()>.68?1:0)])
      tri(b[j],b[k],top,palette[l>=3?3:2])
    }
  }
  function tree(x,y,z,h,pink=false){
    let f=rand(0,TAU),k=rand(.02,.15)*h,p= pink?sakura:pick([leaves,woods])
    let t=[x+C(f)*k,y+.63*h,z+S(f)*k]
    beam([x,y-.36,z],t,h*.056,0x5e4452)
    shrub(t[0],y+.84*h,t[2],h*.35,h*.51,p)
    for(let j=0;j<4;j++){
      let dx=C(f+1.54*j)*h*rand(.2,.35),dz=S(f+1.54*j)*h*.24,dy=h*rand(.48,.8)
      let u=[t[0]+dx,y+dy,t[2]+dz]
      beam([x,y+.28*h,z],u,.032*h,0x60465a)
      shrub(...u,h*rand(.19,.31),h*.37,p,5)
    }
  }
  function cliff(x,y,z,r,h,n=16,grass=true,sky=false){
    let f=rand(0,TAU),a=circle(x,y,z,r,n,f)
    let rings=[[],[],[],[],[]]
    for(let i=0;i<n;i++){
      let j=a[i],s=rand(.87,1.07),u=(j[0]-x)*s,v=(j[2]-z)*s
      function p(level,k,dy){rings[level].push([x+u*k,y+dy,z+v*k])}
      p(0,sky?.17:1.14,0);p(1,sky?.52:1.07,h*rand(.22,.55))
      p(2,1,h*rand(.72,.93));p(3,1.016,h-.32);p(4,.95,h)
    }
    for(let i=0;i<n;i++){
      const k=(i+1)%n,b=shade(f+TAU*(i+.5)/n),q=(j,l)=>rings[j][l]
      for(let j=0;j<3;j++){
        let l=(b>=4?2:b>1?1:0)+(j===2?1:0)
        tri(q(j,i),q(j,k),q(j+1,i),rocks[l])
        tri(q(j,k),q(j+1,k),q(j+1,i),rocks[l+(rand()>.62?1:0)])
      }
      quad(q(3,i),q(3,k),q(4,k),q(4,i),grass?blades[b>2?2:1]:rocks[4])
      tri([x,y+h,z],q(4,i),q(4,k),grass?blades[2]:rocks[4])
      if(grass){
        let [xx,yy,zz]=q(3,i),w=rand(.6,1.7)
        const ports=grass&&!sky&&r>15&&zz>11&&Math.abs(xx)<11
        if(ports)continue
        shrub(xx,yy,zz,w,rand(1,2.2),pick([leaves,blades,woods]),5)
        if(rand()>.52)shrub(xx,yy-.71,zz,w*.57,2.5,woods,4)
      }
    }
  }
  function port(x,y,z,w,h,d){
    box(x,y,z,w,h*.9,d,ash)
    box(x,y+.68*h,z,w+.02,h*.2,d+.025,navy)
    box(x,y+.85*h,z,w+.22,.19*h,d+.25,white)
    for(let u=-w/2+.53;u<w*.49;u+=.82)box(x+u,y+h*.7,z+d/2+.04,.56,.073*h,.06,ice)
    box(x+w*.24,y+h*1.04,z,.24*w,.2*h,d*.46,pick([red,ash]))
  }
  function tower(x,y,z,h,kind){
    let light=kind==0
    let u=Math.min(1.2,h/19)
    let r=(light?1.7:2.5)*u
    const layer=(lo,hi,a,b,col,level)=>cyl(x,y+lo*h,z,r*a,h*(hi-lo),col,r*b,12,level)
    layer(.0,.13,1.74,1.18,white)
    layer(.13,.69,1.18,.68,white)
    if(light){
      layer(.25,.34,1.1,1.02,red);layer(.5,.59,.871,.79,red)
      for(let j=0;j<12;j++){
        let a=TAU*j/12
        const p=k=>[x+C(k)*r,y+h*.786,z+S(k)*r]
        beam(p(a),p(a+TAU/12),.036,navy)
        beam(p(a),[x+C(a)*r,y+h*.73,z+S(a)*r],.028,navy)
      }
      layer(.69,.735,.76,1.14,navy);layer(.735,.75,1.14,1.12,white)
      layer(.75,.848,.67,.67,sun,4);layer(.77,.817,.69,.69,0xfff8b8,4)
      layer(.848,.86,.94,.94,navy);layer(.86,.91,.94,.16,red)
      for(let j=0;j<8;j++)cyl(x+.68*r*C(j*PI/4),y+h*.75,z+.68*r*S(j*PI/4),.064,h*.099,navy,.064,4)
    }else{
      layer(.19,.52,1.136,.855,ash)
      layer(.46,.5,.92,.89,red)
      layer(.59,.67,.79,1.55,navy);layer(.67,.682,1.56,1.58,ice)
      layer(.682,.768,1.54,2.01,white);layer(.768,.775,2.02,2.02,navy)
      layer(.775,.79,2.04,1.44,white)
      layer(.79,.824,1.44,1.55,teal)
      layer(.824,.834,1.72,1.72,white)
      layer(.834,.85,1.7,.9,red)
      for(let j=0;j<12;j++){
        let a=TAU*j/12
        const p=(k,v)=>[x+C(a)*r*k,y+h*v,z+S(a)*r*k]
        beam(p(1.46,.79),p(1.54,.826),.068,navy)
        beam(p(1.56,.682),p(2.01,.769),.096,ash)
        if(j%2===0)beam(p(1.58,.682),p(1.75,.716),.146,red)
      }
      layer(.85,.88,.58,.58,ash)
      layer(.88,.918,.58,.18,white)
      for(let i of [-1,1]){
        box(x+i*r*.98,y+.11*h,z,.71,.55*h,1.1,white)
        box(x+i*r*.98,y+.47*h,z,.738,.065*h,1.125,red)
        cyl(x+i*r,y+.83*h,z,.08,h*(i<0?.114:.07),navy,.046,5)
      }
    }
    layer(.91,.96,.11,.072,navy);layer(.96,1,.072,.02,red)
    for(let i=0;i<4;i++){
      let coord=z+r*(1.076-.094*i),base=y+h*(.185+.106*i)
      box(x,base,coord,.42*u,.96*u,.32,navy)
      box(x,base+.21*u,coord+.12,.27*u,.72*u,.11,teal)
      box(x,base-.04,coord,.61*u,.12*u,.56,white)
    }
  }
  function turbine(x,y,z,h){
    cyl(x,y,z,.48,h,white,.24,7)
    cyl(x,y+h*.22,z,.445,h*.072,red,.43,7)
    box(x,y+h-.42,z,.86,.84,1.9,white)
    // Build one three-leaf rotor as a separate batch.
    let p=positions,c=tints;positions=[];tints=[]
    for(let a=0;a<TAU-.01;a+=TAU/3){
      function at(l,w,d){return [h*(l*C(a)-w*S(a)),h*(l*S(a)+w*C(a)),d]}
      function band(l,w,j,v,col){
        quad(at(l,-w*1.4,0),at(l,w,.11),at(j,v,.11),at(j,-v*1.4,0),col)
        quad(at(l,-w*1.4,0),at(l,-w,-.12),at(j,-v,-.12),at(j,-v*1.4,0),col,1)
      }
      band(0,.008,.132,.036,ash);band(.132,.036,.42,.016,white);band(.42,.016,.45,.015,red)
      band(.45,.015,.515,.012,white);band(.515,.012,.548,.004,red)
    }
    shrub(0,0,.12,.5,1,[navy,navy,red,white])
    let rotor=flush(),root=new T.Group()
    root.position.set(org[0],org[1],org[2]);root.rotation.y=angle;scene.add(root);root.add(rotor)
    rotor.position.set(x,y+h,z+1.08)
    rotors.push([rotor,rand(.28,.64),rand(0,TAU)])
    positions=p;tints=c
  }
  function torii(x,y,z,s){
    let lacquer=0xfb412f,black=0x2e2943
    for(let sign of [-1,1]){
      let xp=x+s*sign*.32
      cyl(xp,y,z,s*.05,.9*s,lacquer,.039*s,9,4)
      cyl(xp,y,z,s*.065,.15*s,black,.059*s,9)
      cyl(xp,y+.15*s,z,s*.06,.02*s,sun)
      let a=[x,y+s*.87,z],b=[x+.39*s*sign,y+.9*s,z],c=[x+.62*s*sign,y+.984*s,z]
      beam(a,b,.066*s,black);beam(b,c,.066*s,black)
      for(let p of [a,b,c])p[1]-=.046*s
      beam(a,b,.057*s,lacquer);beam(b,c,.057*s,lacquer)
    }
    box(x,y+s*.625,z,s*.92,s*.065,s*.065,lacquer,4)
    box(x,y+s*.685,z,s*.12,s*.18,s*.09,sun)
    box(x,y+s*.69,z+.032*s,s*.1,s*.166,s*.04,black)
    for(let i=-4;i<4;i++){
      let p=j=>[x+j*s*.077,y+s*(.46+j*j*.0055),z]
      beam(p(i),p(i+1),.009*s,sun)
      if(i%2===0)box(...p(i).map((v,j)=>j===1?v-s*.06:v),.014*s,.08*s,.012*s,white)
    }
  }
  function inn(x,y,z,w,h,d,i){
    box(x,y,z,w,h,d,white,3)
    box(x,y+.2*h,z,w+.12,.55*h,d+.15,navy)
    for(let k=-2;k<=2;k++){
      box(x+k*w*.193,y+.27*h,z+d*.5+.064,w*.16,.4*h,.09,i%2?0xffc386:0x78ccd4)
      box(x+k*w*.193,y+.27*h,z+d*.5+.112,.046,.4*h,.08,navy)
    }
    box(x,y+.53*h,z+d*.5+.19,w,.055,.08,navy)
    for(let k of [-1,1]){
      box(x+w*.46*k,y,z+d*.5+.17,.127,h*.98,.17,0x612345)
      cyl(x+w*.41*k,y+h*.59,z+d*.5+.42,.147,h*.24,red,.147,6,4)
    }
    let r=w*.56
    box(x,y+.89*h,z,w+.25,.08*h,d+.24,red,3)
    for(let sign of [-1,1]){
      let u=d*sign*.66,k=sign*r
      const tile=i%3?0x425783:0xeb5442
      let a=[x-r,y+h,z+u],b=[x-r*.7,y+h*1.45,z],c=[x+r*.7,y+h*1.45,z],e=[x+r,y+h,z+u]
      quad(a,b,c,e,tile,sign>0?3:5)
      beam(a,e,.14,navy)
      tri([x+k,y+h,z+u],[x+k,y+h,z-u],[x+k*.7,y+h*1.45,z],tile)
      for(let v of [-1,1])beam([x+k,y+h,z+v*u],[x+k*.7,y+h*1.45,z],.097,navy)
      beam([x,y+h*1.45,z],[x+k*.82,y+h*1.45,z],.15,navy)
    }
  }
  function skyline(x,y,z,h){
    // White fin towers, mechanical floors and illuminated navigation bands
    for(let j=-2;j<=2;j++){
      let w=rand(2,3.3),l=h*rand(.42,.96)
      let u=x+j*2.9,v=z+rand(-2,2)
      box(u,y,v,w,l,w,white)
      box(u,y+l*.85,v,w+.06,l*.095,w+.08,navy)
      box(u,y+l*.865,v,w+.08,.25,w+.12,ice)
      box(u,y+l,v,w*.64,1,w*.62,stone)
      box(u+w*.32,y+.26*l,v+w*.5,.34,l*.58,.21,teal)
      for(let f=2;f<8;f++)box(u-w*.14,y+l*f*.1,v+w*.5,w*.54,.19,.125,navy)
      if(j%2==0)cyl(u,y+l,v,.09,3,red,.055,5)
    }
  }
  function garden(x,y,z,h,pink){
    let f=rand(0,TAU),k=rand(.08,.24)*h,p=pink?sakura:pick([leaves,woods])
    let t=[x+C(f)*k,y+.56*h,z+S(f)*k]
    beam([x,y-.27,z],t,h*.045,0x55435b)
    for(let i=0;i<5;i++){
      let a=f+i*2.28,r=i===4?0:h*rand(.22,.47),dy=i===4?.94:rand(.57,.91)
      let u=t[0]+r*C(a),v=t[2]+r*S(a),w=y+dy*h
      let stem=[u,w,v]
      beam([x+C(f)*k*.68,y+.36*h,z+S(f)*k*.68],stem,.023*h,0x60465a)
      shrub(u,w,v,h*.34,h*.36,p,6)
      for(let j=0;j<3;j++){
        let d=a+j*2.1
        shrub(u+h*.231*C(d),w+h*rand(-.07,.09),v+h*.231*S(d),h*rand(.12,.24),h*.22,p,5)
      }
    }
  }
  function settlement(x,z,h,i){
    seed=45127+i*45
    angle=Math.atan2(-x,-z);org=[x,0,z]
    let variant=[0,1,2,3,0,4,2,1,3][i]??3,side=i===0?1:i%2?1:-1,low=rand(2.2,3.8),high=h*([.29,.396,.5,.32,.19][variant])
    cliff(0,-2.3,0,19.8,2.85,25,false)
    cliff(0,0,-1,17.8,low,23)
    cliff(side*4,.55,-4,10.5,high-.55,17)
    for(let j=0;j<9;j++){
      if(j===2||j===3)continue
      let a=TAU*j/9
      cliff(13.7*C(a),.41,13.7*S(a),rand(2.8,5.7),rand(low-.5,high*.68),7)
    }
    for(let j=0;j<24;j++){
      let a=rand(0,TAU),r=rand(17,22.8),h=rand(.4,1.92)
      if(S(a)>.88)continue
      shrub(C(a)*r,.05,S(a)*r,h,h*1.43,rocks,6)
    }
    if(variant===0){
      tower(i===4?-4:side*2,high,i===4?-7:-3,h-high,0)
      torii(11,low,5,6.7)
      garden(-7,low,1,8,true)
      inn(-7,low+.8,1,6,4,6,2)
    }else if(variant===1){
      tower(side*4,high,i===7?-6:-3,h-high,1)
      turbine(-side*10,low,-5.6,h*.5)
      skyline(-3,low,6,high*.9)
    }else if(variant===2){
      turbine(side*1,high,-7,h*.46)
      turbine(-side*10,low,6.4,h*.36)
      torii(side*7,high,-.8,9)
    }else if(variant===3){
      turbine(-side*11,low,-4,h*.49)
      skyline(0,high,-2,h*.65)
    }
    let old=variant===0||variant===2
    for(let j=0;j<5;j++){
      let u=rand(.83,1.22),a=[(j-2)*4,low,8-j%2*2.8,3.79,(old?2.6:4.2)*u,3.8,j]
      if(old)inn(...a)
      else if(variant!==4)port(...a)
    }
    if(variant!==4&&variant!==0)port(side*4,high,1,3.6,2.8,3)
    for(let j=0;j<9;j++){
      let a=.12+j*.716
      let t=side*4+C(a)*7
      let size=rand(2.9,5.8)
      if(j%3===0||j===1)garden(t,high,-4+S(a)*7,size,j%2)
      else tree(t,high,-4+S(a)*7,size,j%3===2)
    }
    if(variant===2){
      // Crags and cascading greenery on the windward face of the taller mesas
      for(let j=0;j<5;j++){
        let a=1.09+j*.31,u=side*4+C(a)*9.2,v=-4+S(a)*10.7
        let r=rand(1.88,2.39),level=rand(.34,.79)*high
        cliff(u,low-.7,v,r,level-low+.6,6)
        tree(u,level,v,rand(2.45,4),j%3===0)
        for(let b=0;b<4;b++){
          let k=rand(-1.4,1.4),l=rand(.4,1.38)
          shrub(u+k,high-l*.33,v-1.48,l,l*1.73,blades)
          shrub(u+k,high-l*1.23,v-1.36,l*.7,l*1.66,woods)
        }
      }
    }
    if(variant===1||variant===3){
      for(let k=0;k<19;k++){
        let a=rand(.5,2.64),u=side*4+C(a)*9.8,v=-4+10*S(a),h=rand(1.2,3.2)
        shrub(u,high-.26,v,h,h*1.36,pick([leaves,leaves,blades]))
        shrub(u,high-h*.87,v,h*.78,h*1.5,woods)
      }
      for(let k=0;k<6;k++)tree(5+rand(-4,5),low,11+rand(0,1.2),rand(3.8,5.8),k%4===0)
    }
    for(let j=0;j<42;j++){
      let a=rand(0,TAU),r=rand(11,16),u=rand(.66,1.83)
      if(S(a)>.65)continue
      shrub(C(a)*r,low+rand(.08,.78),S(a)*r,u,u*1.3,pick([leaves,woods,leaves,blades]))
    }
    // A white retaining wall, promenades and stairs leading to the water
    box(0,-.19,14.6,18,low+.13,7.5,stone)
    box(0,low-.14,14.6,18.28,.27,7.67,white)
    box(0,low-.53,14.6,18.16,.24,7.6,navy)
    for(let k=-4;k<=4;k++){
      box(k*2.16,.34,18.41,.43,low-.57,.36,ash)
      if(k!==0)box(k*2.16,low,18,.13,.91,.14,old?red:navy,4)
      if(k!==4&&Math.abs(k+.5)>1.5){
        box((k+.5)*2.16,.3,18.377,1.28,low-.93,.09,0x3c4969)
        box((k+.5)*2.16,low-.9,18.42,.79,.124,.069,old?sun:ice,4)
      }
    }
    for(let l=0;l<2;l++){
      for(let k of [-1,1])box(k*5.51,low+.43+l*.33,18,6.97,.076,.083,old?red:white,4)
    }
    if(old){
      for(let k=0;k<9;k++)box(0,.32,18.74+.383*k,4,(low-.25)*(1-k/10),.43,ash,1)
    }else{
      // Ferry apron, hazard markers and paired terminal doors
      box(0,.14,19.24,6.53,.52,3.22,navy)
      box(0,.66,19.24,6.66,.16,3.3,white)
      for(let sign of [-1,1]){
        let xp=sign*2.32
        box(xp,.34,20.87,1.27,.22,.16,sun)
        box(xp,.81,20,.41,.55,.45,navy)
        box(xp,1.32,20,.55,.15,.55,red)
        box(sign*.94,.78,18.39,1.74,low-.94,.32,teal,1)
        box(sign*.93,low-.51,18.621,1.74,.092,.21,ice)
      }
    }
    // Four lamp standards and flowering planters on each waterfront
    for(let sign of [-1,1]){
      for(let k of [2.48,7.95]){
        let u=k*sign
        cyl(u,low+.1,16,.163,.37,navy,.123,6)
        cyl(u,low+.47,16,.061,2.22,navy,.055,6)
        box(u,low+2.65,16,.48,.12,.48,old?red:navy)
        box(u,low+2.77,16,.37,.62,.37,old?0xffe8a3:ice,4)
        box(u,low+3.39,16,.61,.13,.61,navy)
      }
      box(5*sign,low+.12,15,4.65,.64,1.16,navy)
      for(let k=0;k<6;k++)shrub(sign*(3.1+k*.78),low+.88,15,.61,.89,k%3?leaves:sakura,5)
      for(let k of [-1,1]){
        let a=sign*(k*1.7+5.1)
        box(a,.21,18.53,.17,low+.07,.216,old?red:white)
        box(a,.23,18.59,.186,.85,.153,0x293b64)
      }
    }
    if(variant===4){
      // Gate on the northern strait
      let u=high+19
      for(let sign of [-1,1]){
        tower(sign*13,low,-5,h*.74,1)
        beam([sign*12,low,-5],[sign*9,u,-5],1.6,white)
      }
      for(let j=0;j<40;j++){
        let a=j*TAU/40,b=(j+1)*TAU/40
        const p=(t,r,d)=>[r*C(t),u+r*S(t),d]
        beam(p(a,17,-5),p(b,17,-5),1.14,j%10<2?red:white)
        beam(p(a,15,-4.65),p(b,15,-4.65),.31,ice)
        if(j%4===0)beam(p(a,16,-4.9),p(a,20,-4.9),.68,navy)
      }
    }
    flush(x,0,z,angle)
  }
  islands.forEach(([x,z,h],i)=>settlement(x,z,h,i))
  function bridge(i,j,a,b){
    let [x,z]=islands[i],[u,v]=islands[j],len=Math.hypot(u-x,v-z)
    angle=Math.atan2(z-v,u-x)
    let h=t=>a+(b-a)*t
    for(let e of [0,1]){
      let xt=e?len-12:12,l=h(xt/len)
      // End stations cantilever back over the transfer pylons
      let u=xt+(e?8:-8)
      box(u,l-1.52,0,8.96,1.85,6.72,ash,2)
      box(u,l+.32,0,8.25,1.61,6.23,teal,2)
      box(u,l+1.91,0,9.25,.51,6.87,white)
      box(u,l+2.42,0,4.82,.33,4.6,red)
      box(xt,1,0,4,l,4.8,white)
      box(xt,l-5,0,5.7,3.25,6.3,navy)
      box(xt,l-3,0,5.9,.39,6.56,ice)
      box(xt,l+16,0,1,1.2,5.2,red)
      beam([xt,l-12,0],[xt-10,l-.45,0],1.02,ash)
      beam([xt,l-12,0],[xt+10,l-.45,0],1.02,ash)
    }
    for(let side of [-1,1]){
      let d=side*1.8
      beam([0,a,d],[len,b,d],1.02,white)
      beam([0,a+.93,d],[len,b+.93,d],.19,navy)
      for(let i=0;i<20;i++){
        let t=i/20,q=t+.05,c=f=>{
          let v=(f*(len-24)+12)/len
          return [len*v,h(v)+1.92+Math.abs(.5-f)**2*56,d]
        }
        beam(c(t),c(q),.17,red)
        beam([c(t)[0],h(t),d],c(t),.078,navy)
      }
      for(let e of [0,1]){
        let x=e?len-12:12,l=h(x/len)
        beam([x,1,d],[x,l+17,d],1.4,white)
        beam([x-7,l+1,d],[x,l+16,d],.54,red)
        beam([x+7,l+1,d],[x,l+16,d],.54,red)
      }
    }
    quad([0,a,-1.8],[0,a,1.8],[len,b,1.8],[len,b,-1.8],navy)
    flush(x,0,z,angle)
  }
  bridge(5,7,23.4,24.6)
  bridge(2,7,24,24.6)
  bridge(4,3,24,24)
  const skyIsles=[]
  for(let [x,z,y,r] of [[66,-224,46,11],[84,-231,41,3],[-213,90,57,12],[177,190,43,9],[-24,245,59,17]]){
    angle=0
    cliff(0,0,0,r,r*1.53,13,true,true)
    if(r>5){
      torii(0,r*1.53,0,r*.77)
      tree(r*.52,r*1.53,-2,r*.54,true)
      tree(-r*.51,r*1.53,-1,r*.42,false)
      for(let j=0;j<11;j++){
        let a=TAU*j/11
        shrub(r*C(a)*.65,r*.54+rand(-1,1),r*S(a)*.65,rand(.51,1.63),rand(2.1,6),rocks,5)
      }
    }
    let o=flush(x,y,z)
    skyIsles.push([o,y,rand(0,TAU)])
  }
  // Gulls bank around the outer wind farms.
  let birds=[]
  for(let [x,y,z] of [[-10,19,-78],[51,27,-145],[113,12,113],[-130,16,42]]){
    for(let i=0;i<7;i++){
      let u=rand(-8,8),v=rand(-4,4),w=rand(-6,6)
      for(let side of [-1,1]){
        let base=[u,v,w],a=[u+side*.53,v+.27,w],b=[u+side*.44,v+.17,w+.35],tip=[u+side*1.24,v+.16,w+.31]
        tri(a,b,base,0x374870)
        tri(a,b,tip,0x223557)
        tri([u,v,w-.22],[u+side*.16,v,w],[u,v,w+.49],0x365279)
      }
    }
    birds.push([flush(x,y,z),x,y,z])
  }
  return t=>{
    for(let [o,s,f] of rotors)o.rotation.z=f-t*s
    for(let [o,y,f] of skyIsles)o.position.y=y+.9*S(.52*t+f)
    for(let [o,x,y,z] of birds){
      let a=t*.14+y
      o.position.set(x+17*C(a),y+1.6*S(a*1.8),z+17*S(a))
      o.rotation.order='YXZ'
      o.rotation.set(.05*C(a),PI-a,.14*S(a*1.2))
    }
  }
}
