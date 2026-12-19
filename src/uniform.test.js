import assert from 'node:assert/strict'
import {damageStage,tailoring} from './uniform'
assert.deepEqual([100,76,75,50,25,0,45,90].map(n=>damageStage(n,100)),[0,0,1,2,3,3,2,0])
assert.equal(damageStage(50,200),3)
const panels=tailoring()
panels.panel(6,0);panels.panel(12,3)
assert.deepEqual([...panels.finish(5)],[0,0,3,3,0])
assert.deepEqual([...panels.finish(3)],[0,0,0])
