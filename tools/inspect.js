import * as T from 'three'
import {makePilot} from './pilot'
import {makeRin} from './rin'
import {bearing} from './combo.mjs'
export function mount(canvas){
 const s=new T.Scene(),r=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:false}),c=new T.OrthographicCamera(-1,1,1, -1,.01,30)
 r.setSize(448,616,false);r.setClearColor(0x7999aa)
 const gl=r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const software=debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const units=[makePilot,makeRin].map(create=>{
  const g=new T.Group(),pose=create(g)
  s.add(g)
  const hide=[]
  g.traverse(o=>{
   const a=o.geometry?.attributes.cloth
   if(!a)return
   if(a.getZ(a.count-1)===2 && o.geometry.attributes.sectionId)hide.push(o)
   if(!o.material.fragmentShader?.includes('thread'))return
   o.material.vertexShader='varying float strandDepth;\n'+o.material.vertexShader.replace('tint=paint;', 'strandDepth=position.z; tint=paint;')
   o.material.fragmentShader='uniform bool inspect; varying float strandDepth;\n'+o.material.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/,'$& if(inspect && (thread.y<2.89 || strandDepth>.35))discard;')
   o.material.uniforms.inspect={value:false}
  })
  return {g,pose,hide}
 })
 return ({playing=false,pilot=0,wear=3,angle=0,elevation=0,zoom=0,inspect=true,pose=0,u=.74})=>{
  const width=playing && software?224:448
  if(canvas.width!==width)r.setSize(width,width*11/8,false)
  const f=Math.sin(u*Math.PI),k=Math.sin(u*Math.PI*2)
  const params=[
   [0,0,0,0,0,0,{}],
   [.82,.3,0,0,0,.28,{cut:{index:2,weight:Math.min(1,u*8,(1-u)*5),turn:bearing(2,u),f:u}}],
   [1,.6,.75,f,.38,.86,{bank:.72,glide:.23,wind:.4,flow:1}],
   [.89,-.72,1,0,-.5,.6,{bank:-.82,glide:f,roll:true,spin:.5*f}],
   [.78,.45,.8,0,-.5,-.84,{dive:.84,spin:f,roll:false}],
   [.19,-.56,0,0,.42,-.81,{down:f,brake:.78,crouch:f}],
   [.22,.38,0,0,.55*k,Math.cos(2*Math.PI*u),{yawRate:k,shoot:.67}],
   [.8,-.6,.1,0,-.51,.62,{cut:{index:0,turn:bearing(0,u),weight:Math.min(1,u*8,(1-u)*5),f:u}}]
  ][pose]
  const [speed,side,lift,dash,x,y,motion]=params
  units.forEach((v,j)=>v.g.visible=pilot===j)
  const {g,pose:apply,hide}=units[pilot]
  hide.forEach(o=>o.visible=!inspect)
  g.traverse(o=>{if(o.material?.uniforms?.inspect)o.material.uniforms.inspect.value=inspect})
  g.rotation.y=angle*Math.PI/180
  apply(2+u*2,speed,side,lift,dash,x,y,{...motion,wear})
  const [height,span]=[[1.91,4.31],[3.07,1.62],[2.66,1.98],[1.96,1.85]][zoom]
  const a=elevation*Math.PI/180
  c.top=span/2;c.bottom=-c.top;c.right=span*448/1232;c.left=-c.right
  c.position.set(0,height+8*Math.sin(a),-8*Math.cos(a));c.lookAt(0,height,0);c.updateProjectionMatrix()
  r.render(s,c)
 }
}
