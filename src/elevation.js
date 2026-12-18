// Angle-dependent costume corrections. Both passes use the same vertex
// transforms, keeping the outline on the hairline and cap's silhouette.
export function fitHeadgear(group,kind){
  const cap=kind==='cap'
  const transform=`
    vec3 vx=-normalize((modelViewMatrix*vec4(0.,${cap?'-0.268':'3.108'},-.18,1.)).xyz);
    float heightFromFace=dot(vx,normalize(normalMatrix[1]));
    float overhead=smoothstep(.24,.753,heightFromFace);
    float sideView=abs(dot(vx,normalize(normalMatrix[0])));
    float sideWeight=smoothstep(.38,.93,sideView);
    ${cap?`
      float angle=overhead*(.215-.068*sideWeight);
      float depth=smoothstep(-.115,.20,-p.z);
      p.yz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.yz;
      p.y+=overhead*(.009+.023*sideWeight)*depth;
      p.z+=overhead*depth*.030;
    `:kind==='goggles'?`
      float strap=smoothstep(3.105,3.206,p.y)*smoothstep(.03,.24,-p.z);
      p.y+=overhead*(.052+.03*sideWeight)*strap;
      p.z+=overhead*.013*strap;
    `:`
      float bangs=smoothstep(.115,.215,-p.z)*smoothstep(3.046,3.165,p.y)*(1.-smoothstep(3.21,3.405,p.y));
      float outer=smoothstep(.102,.18,abs(p.x))*smoothstep(3.024,3.14,p.y)*(1.-smoothstep(3.17,3.32,p.y))*smoothstep(-.12,.082,-p.z);
      p.y+=overhead*(${kind==='rin'?'.039':'.021'}*bangs+.045*sideWeight*outer);
      ${kind==='kai'?`
      float temple=smoothstep(.115,.18,abs(p.x))*smoothstep(.092,.169,-p.z)*smoothstep(3.09,3.16,p.y);
      p.y+=.041*temple*sideWeight*overhead;
      float fringeTip=1.-smoothstep(3.148,3.244,p.y);
      float middleLock=bangs*fringeTip*(1.-smoothstep(.02,.091,abs(p.x)));
      p.y+=(.012-overhead*.046*(1.-.61*sideWeight))*middleLock;
      p.x-=.012*middleLock*(1.-overhead);
      float turn=dot(vx,normalize(normalMatrix[0]));
      float across=smoothstep(.15,.58,sideView)*(1.-smoothstep(.65,.91,sideView));
      float parting=bangs*(1.-smoothstep(3.17,3.275,p.y))*(1.-smoothstep(.047,.117,abs(p.x)));
      float farSweep=smoothstep(.002,.030,-p.x*turn);
      p.x+=(.106+.073*farSweep)*turn*overhead*across*parting;
      p.x*=1.+overhead*sideWeight*.12*outer;
      `:''}
      p.z+=overhead*(.021*bangs+.016*sideWeight*outer);
    `}
  `
  const variants=new Map()
  for(const mesh of group.children){
    if(!mesh.isMesh)continue
    const original=mesh.material
    if(!cap&&kind!=='goggles'&&!original.vertexShader.includes('strandNormal'))continue
    if(kind==='goggles'&&mesh!==group.children.at(-1))continue
    if(!variants.has(original)){
      const m=original.clone()
      m.uniforms=original.uniforms
      m.vertexShader=m.vertexShader.replace('vec4 mv=modelViewMatrix*vec4(p,1.);',transform+'\n vec4 mv=modelViewMatrix*vec4(p,1.);')
      variants.set(original,m)
    }
    mesh.material=variants.get(original)
  }
}
