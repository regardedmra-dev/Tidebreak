import assert from 'node:assert/strict'
import * as T from 'three'
import {effects} from './effects'
const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},moveTo(){},lineTo(){},fill(){}}
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const s=new T.Scene(),fx=effects(s),p=new T.Vector3()
const projectile=fx.bolt(p,true,false)
projectile.scale.setScalar(3)
fx.recycleBolt(projectile)
const missile=fx.bolt(p,false,true)
assert.equal(missile,projectile)
assert.equal(missile.children.length,3)
assert.equal(missile.scale.x,1)
fx.recycleBolt(missile)
for(let j=0;j<6;j++)fx.budget(21,0)
for(let j=0;j<8;j++)fx.boom(p)
assert(fx.count()<=116)
fx.update(2,2,p,p,false,10)
assert.equal(fx.count(),0)
fx.boom(p)
assert(fx.count()>30)
