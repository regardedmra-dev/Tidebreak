import assert from 'node:assert/strict'
import {restore,light} from './command.mjs'
assert.deepEqual(restore({crew:2,weapon:4,patrol:7}),restore())
const a=restore({crew:2,weapon:4,captured:5,patrol:7},['tide3','tide5'])
assert.equal(a.mask,3);assert.equal(a.crew,0);assert.equal(a.weapon,4);assert.equal(a.patrol,5);assert(a.hq)
assert.equal(restore({crew:2},['tide7']).crew,2)
assert.equal(light(0).night,0);assert.equal(light(180).night,1);assert.equal(light(90).hour,18)
