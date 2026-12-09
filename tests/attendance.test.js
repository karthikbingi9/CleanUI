import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, simulate, aggregate } from '../src/attendance.js';
const run = (attended, conducted, target) => calculate({ attended, conducted, target });
test('boundaries and exact percentage point balance', () => {
  assert.equal(run(0,0).percent,null);
  assert.equal(run(3,4).eligible,true);
  assert.equal(run(3,4).safeMisses,0);
  assert.equal(run(3,3).safeMisses,1);
  assert.equal(run(2,4).needed,4);
  assert.equal(run(2,4).margin,-25);
  assert.equal(run(2,4,100).needed,null);
  assert.equal(run(4,4,100).needed,0);
  assert.equal(run(74999,100000).eligible,false);
  assert.equal(run(3,10,30.01).needed,1);
});
test('future classes and weighted subject totals', () => {
  const a = {attended:2,conducted:4};
  assert.equal(simulate({...a,futureAttended:4,futureMissed:0}).percent,75);
  assert.equal(aggregate([a,{attended:6,conducted:6}],75).percent,80);
  assert.deepEqual(a,{attended:2,conducted:4});
});
test('reject invalid counts, targets and simulations', () => {
  for (const n of [-1,0.1,'',null,NaN,Infinity,1e10]) assert.throws(()=>run(n,4));
  assert.throws(()=>run(5,4));
  for (const n of [0,-1,101,'75',80.001,null]) assert.throws(()=>run(2,4,n));
  assert.throws(()=>simulate({attended:1,conducted:1,futureAttended:0,futureMissed:-1}));
});
