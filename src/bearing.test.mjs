import assert from 'node:assert/strict'
import {local,heading,direction} from './bearing.mjs'
for(let i=-360;i<=360;i++){
 const a=i*Math.PI/180
 const f=local(-Math.sin(a),-Math.cos(a),a)
 assert(Math.abs(f.x)<1e-10&&Math.abs(f.y+1)<1e-10)
 assert.equal(direction(Math.cos(a),-Math.sin(a),a).motion,'RIGHT')
 assert.equal(direction(-Math.cos(a),Math.sin(a),a).motion,'LEFT')
 assert.equal(direction(Math.sin(a),Math.cos(a),a).turn,'BEHIND')
}
assert.equal(heading(-Math.PI/2),'E 090°')
assert.equal(direction(0,-1,-Math.PI/2).turn,'LEFT 90°')
assert.equal(heading(Math.PI/2),'W 270°')
assert.equal(direction(0,-1,Math.PI/2).turn,'RIGHT 90°')
console.log('Radar axes, movement and steering passed')
