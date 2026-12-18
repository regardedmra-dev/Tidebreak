import * as T from 'three'

// One strip per tapered stroke. The two sides use the same rest coordinates
// as the underlying eyelids, including the outer corner's change of depth.
export function lashes(face,detail=false){
 const pos=[],part=[],idx=[]
 for(const sign of [-1,1]){
   function stroke(layer,pts){
     let a=part.length
     for(let [x,y,z,t] of pts){
       let i=part.length
       for(let h of [-1,1]){
         pos.push(sign*x/1000,3+(y+h*t*.5)/1000,-z/1000)
         part.push(layer)
       }
       if(i>a)idx.push(i-2,i-1,i,i,i-1,i+1)
     }
   }
   if(detail){
     // Separate tapered strokes along the upper wing and lower rim.
     stroke(25,[[86,150,190,4],[94,156,186,3],[100,165,183,.1]])
     stroke(25,[[103,148,177,5],[114,154,169,3.4],[122,165,164,.1]])
     stroke(25,[[118,144,164,6],[132,151,153,3.5],[142,161,148,.1]])
     stroke(25,[[128,139,151,5],[142,145,145,3],[155,151,140,.1]])
     stroke(26,[[72,82,190,2.8],[71,77,191,2],[69,74,192,.1]])
     stroke(26,[[85,81,182,3],[86,75,183,1.8],[89,72,184,.1]])
     stroke(26,[[98,83,170,3],[102,78,169,1.8],[105,76,169,.1]])
     stroke(26,[[110,89,161,3],[116,84,156,2],[120,82,155,.1]])
   }
   stroke(21,[[59,85,190,.1],[68,82,189,1],[78,80,184,1.45],[88,80,178,1.65],[99,82.6,168,2.1],[108,87,160,2.25],[116,93,155,1.9],[123,100,149,.4]])
   stroke(21,[[103,84.8,165,2.3],[108,81,162,.05]])
   stroke(21,[[111,89.7,159,3.1],[118,85,154,.05]])
   stroke(21,[[116,94,155,3.2],[124,90,150,.05]])
   stroke(22,[[80,149,190,4],[88,154,189,3.4],[93,160,189,.1]])
   stroke(22,[[96,149,183,6],[105,154,177,4.6],[109,161,176,.05]])
   stroke(22,[[112,146,170,6.8],[122,152,164,4.5],[129,161,163,.08]])
   stroke(22,[[125,140,157,7],[138,145,152,5],[148,154,150,.04]])
   stroke(22,[[132,129,149,6],[146,130,144,4],[157,135,140,.1]])
 }
 // Join the paired edge loops in face10. This follows both animated rims
 // down to a blink, sealing the sightline through to the opposite iris.
 const loops=[
 [[607,1599],[606,1611],[605,1613],[604,1614],[707,1616],[708,1618],[714,1625],[715,1624],[721,1623],[720,1621],[21,1622],[20,1626],[18,1628],[16,1629],[884,1632],[896,1607],[901,1606],[673,1610],[586,1609],[585,1608],[608,1600]],
 [[543,1796],[550,1797],[548,1821],[549,1820],[345,1822],[346,1823],[362,1824],[363,1818],[377,1816],[378,1814],[461,1813],[459,1811],[457,1809],[455,1808],[672,1810],[671,1805],[670,1803],[554,1801],[553,1791],[564,1792],[542,1794]]
 ]
 const vertex=new T.Vector3()
 for(const loop of loops){
   const start=part.length
   for(let j=0;j<loop.length;j++){
     const i=part.length,k=start+2*((j+1)%loop.length)
     for(let q of loop[j])pos.push(...vertex.fromBufferAttribute(face.attributes.position,q).toArray())
     part.push(23,24)
     idx.push(i,i+1,k,k,k+1,i+1)
   }
 }
 const g=new T.BufferGeometry()
 for(const [id,buf,n] of [['position',pos,3],['part',part,1],['cheek',new Float32Array(pos.length),3],['smile',new Float32Array(pos.length),3],['uv',new Float32Array(part.length*2),2]])
  g.setAttribute(id,new T.Float32BufferAttribute(buf,n))
 g.setIndex(idx)
 return g
}
