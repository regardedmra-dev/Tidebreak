import assert from 'node:assert/strict'
import {Oil} from './oil.mjs'
import {overPool,poolRadius} from './slick.mjs'
const nearby={x:2,z:-3,amount:15},far={x:100,z:0,amount:40}
const pilot={x:0,z:0}
const oil=new Oil({slicks:[nearby,far]})
assert(overPool(pilot,oil.slicks,4,2,0))
assert(!overPool(pilot,oil.slicks,4,2,8))
assert(!overPool(pilot,[{...nearby,locked:true}],4,2,0))
assert(!overPool({x:48,z:0},oil.slicks,4,2,0))
assert(poolRadius(nearby,4,1)<poolRadius(nearby,4,2))
const effects=[]
assert.equal(oil.collect(pilot,effects),15)
assert.equal(effects.length,1)
assert.equal(effects[0].x,nearby.x)
assert.equal(oil.collect(pilot,effects),0)
assert(!overPool(pilot,oil.slicks,4,2,0))
assert.equal(oil.pending,40)
assert.equal(oil.collect(),40)
assert.equal(oil.wallet,55)
console.log('Prompt area, flight height, locked drops, extraction snapshot, repeat input and banking passed')
