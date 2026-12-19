import {Matrix3,Matrix4,Quaternion,Vector3} from 'three'
import {sections} from './anatomy'

// Transform a vertex in the leg's rest coordinates to the position it
// would occupy if bound to the torso. Both pivots share the pilot parent.
export function pelvisBinding(body,hips,uniforms,restHeight){
 const transforms=[new Matrix4(),new Matrix4()]
 uniforms.pelvis={value:transforms}
 const pivot=new Matrix4().makeTranslation(0,1.93,0)
 const bind=hips.map(hip=>{
  hip.updateMatrix()
  return hip.matrix.clone().multiply(new Matrix4().makeTranslation(0,-1.93,0))
 })
 const shirt=new Matrix4(),origin=new Matrix4().makeTranslation(0,-restHeight,0)
 const sockets=hips.map(hip=>hip.position.clone())
 const relative=new Quaternion(),inverse=new Quaternion(),axis=new Vector3(0,1,0)
 const identity=new Quaternion()
 // The heading of the leg frame follows the pelvis through a large turn.
 // Leave some counter-rotation during a normal cut or a skating stride.
 return ()=>{
  body.updateMatrix()
  shirt.multiplyMatrices(body.matrix,origin)
  const yaw=body.rotation.y
  const follow=yaw-.34*Math.sin(yaw)*Math.exp(-.55*yaw*yaw)
  inverse.copy(body.quaternion).invert()
  for(let i=0;i<2;i++){
   const hip=hips[i]
   hip.position.copy(sockets[i]).applyMatrix4(shirt)
   relative.setFromAxisAngle(axis,follow).multiply(hip.quaternion).premultiply(inverse)
   // Limit the local angle at full tuck, where roll and pitch add up.
   const theta=relative.angleTo(identity)
   if(theta>1.18)relative.slerp(identity,1-1.18/theta)
   hip.quaternion.multiplyQuaternions(body.quaternion,relative)
   hip.updateMatrix()
   transforms[i].copy(hip.matrix).invert().premultiply(pivot).multiply(shirt).multiply(bind[i])
  }
 }
}

// The throat insert lives in the torso mesh. Only its upper rings turn with
// the skull. Keep the collar fixed, even with chin lift and a sideways look.
export function neckBinding(neck,uniforms){
 neck.updateMatrix()
 const restInverse=neck.matrix.clone().invert()
 const turn=new Matrix4()
 uniforms.throat={value:turn}
 return ()=>{
  neck.updateMatrix()
  turn.multiplyMatrices(neck.matrix,restInverse)
 }
}

// Arm meshes live under the torso. A weighted strip on the inner
// deltoid stays with the rib cage while the outer sleeve follows the arm.
export function shoulderBinding(arms,uniforms){
 const pivots=arms.map(()=>new Matrix4())
 const rest=arms.map(arm=>{
  arm.updateMatrix()
  return arm.matrix.clone().multiply(new Matrix4().makeTranslation(0,-2.703,0))
 })
 const origin=new Matrix4().makeTranslation(0,2.703,0)
 const boards=arms.map(()=>new Matrix4()),base=origin.clone().invert()
 const q=new Quaternion(),joint=new Matrix4(),offset=new Vector3(),down=new Vector3()
 const normals=arms.map(()=>new Matrix3())
 uniforms.boardNormal={value:normals}
 uniforms.board={value:boards}
 uniforms.shoulder={value:pivots}
 return ()=>{
  for(let i=0;i<arms.length;i++){
   arms[i].updateMatrix()
   pivots[i].copy(arms[i].matrix).invert().premultiply(origin).multiply(rest[i])
   // A rigid shoulder guard can lift, but cannot follow the arm into the neck.
   const arm=arms[i]
   down.set(0,-1,0).applyQuaternion(arm.quaternion)
   const raise=Math.min(1,Math.max(0,1+down.y))
   const lift=raise*raise*(3-2*raise)
   q.identity().slerp(arm.quaternion,.82-.29*lift)
   offset.copy(arm.position)
   offset.y+=.012+.087*lift
   offset.x+=down.x*.027*lift
   offset.z+=down.z*.023*lift
   joint.compose(offset,q,arm.scale)
   boards[i].copy(arm.matrix).invert().premultiply(origin).multiply(joint).multiply(base)
   normals[i].getNormalMatrix(boards[i])
  }
 }
}
export const hipShader=`
 uniform mat3 boardNormal[2];
 uniform mat4 pelvis[2],shoulder[2],board[2],throat;
 // Normalize the blended rotation columns, preserving the cross section at
 // the joint instead of shrinking the middle of a bent segment.
 mat3 jointFrame(mat4 target,float w){
  vec3 a=normalize(mix(vec3(1.,0.,0.),target[0].xyz,w));
  vec3 b=mix(vec3(0.,1.,0.),target[1].xyz,w);
  vec3 c=normalize(cross(a,b));
  return mat3(a,cross(c,a),c);
 }
 void joinNeck(inout vec3 p,inout vec3 n){
  float w=smoothstep(2.911,3.024,p.y-.05*p.z);
  vec3 center=vec3(0.,p.y,-.006);
  mat3 R=jointFrame(throat,w);
  p=mix(center,(throat*vec4(center,1.)).xyz,w)+R*(p-center);
  n=R*n;
 }
 void guardPlate(inout vec3 p,inout vec3 n,float side){
  mat4 m=board[side<0.?0:1];
  p=(m*vec4(p,1.)).xyz;
  n=normalize(boardNormal[side<0.?0:1]*n);
 }
 void joinArm(inout vec3 p,inout vec3 n,float side){
  if(p.y<2.518)return;
  mat4 m=shoulder[side<0.?0:1];
  float inner=1.-smoothstep(-.088,.061,p.x*side);
  float u=smoothstep(2.518,2.746,p.y)*(.17+.51*inner);
  vec3 pivot=vec3(0.,2.703,0.);
  mat3 R=jointFrame(m,u);
  p=pivot+R*(p-pivot);
  n=R*n;
 }
 // A moving pivot through the joint leaves the rigid boot and wrist cuff
 // unchanged. Spread flexion over the rings between them.
 void hinge(inout vec3 p,inout vec3 n,vec2 center,float span,float angle){
  vec2 offset=p.yz-center;
  float u=clamp(.5-offset.x/span,0.,1.);
  float turn=angle*u*u*(3.-2.*u);
  mat2 R=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
  float derivative=-6.*angle*u*(1.-u)/span;
  vec2 corrected=vec2(n.y-derivative*offset.x*n.z,n.z*(1.-derivative*offset.y));
  n=normalize(vec3(n.x,R*corrected));
  p.yz=center+R*offset;
 }
 void joinHip(inout vec3 p,inout vec3 n,float side){
  if(p.y<1.385)return;
  mat4 fit=pelvis[side<0.?0:1];
  float w=smoothstep(1.385,1.925,p.y);
  vec3 center=vec3(0.,p.y,0.);
  mat3 R=jointFrame(fit,w);
  vec3 shaped=mix(center,(fit*vec4(center,1.)).xyz,w*w)+R*(p-center);
  // Restore the exact affine transform at the waist seam (nonuniform scale).
  float edge=smoothstep(1.825,1.925,p.y);
  p=mix(shaped,(fit*vec4(p,1.)).xyz,edge);
  n=normalize(mix(R*n,mat3(fit)*n,edge));
 }
`

// Generate one shared set of stations for curved shell panels, piping and
// fasteners. Samples at integer indices coincide with the tailoring marks.
export function fittedRows(rows){
 const samples=sections(rows,3)
 return index=>samples[Math.round(index*3)]
}
