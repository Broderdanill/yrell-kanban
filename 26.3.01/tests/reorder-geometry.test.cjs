const assert=require('node:assert/strict'),path=require('node:path');
const {insertionSlot,dragScrollDelta}=require(path.join(process.argv[2],'reorder-geometry.js'));
const mid=[20,95,160,400],slot=(y,p)=>insertionSlot(mid.length,i=>mid[i],y,p);
assert.equal(slot(-100),0);assert.equal(slot(20),0);assert.equal(slot(21),1);assert.equal(slot(94),1);assert.equal(slot(96),2);assert.equal(slot(999),4);
assert.equal(slot(25,0),0);assert.equal(slot(27,0),1);assert.equal(slot(15,1),1);assert.equal(slot(13,1),0);assert.equal(slot(999,0),4);
assert.equal(insertionSlot(0,()=>{throw Error('empty')},10),0);
let reads=0;assert.equal(insertionSlot(5000,i=>{reads++;return i*50},200001),4001);assert(reads<=14);
assert.equal(dragScrollDelta(200,100,500),0);assert(dragScrollDelta(101,100,500)<0);assert(dragScrollDelta(499,100,500)>0);assert.equal(dragScrollDelta(99,100,500),0);assert(dragScrollDelta(499,100,500)>dragScrollDelta(460,100,500));
console.log('PASS reorder geometry: canonical slots, variable heights, hysteresis, extremes, bounded binary reads, edge scrolling');
