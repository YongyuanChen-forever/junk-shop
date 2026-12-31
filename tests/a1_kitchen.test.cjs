'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const hearth = require('../preview/wharf/a1/kitchen');
const game = require('../preview/wharf/guild');
const seed = () => {
  const actions = ['buy','wipe','sell','camera','buy','fix','sell','robot','buy','sell',
    'bun','buyBun','makeBun','dough','steam','deliver','hangGift','bun'];
  return {v:100,legacyCount:0,seed:12,muted:true,events:actions,times:actions.map(()=>1797926400000)};
};
test('four stoves, 160 sales with alternating order, save and replay after each flight',()=>{
  const history=seed();
  let s=game.replayD(history), k=hearth.blank(), ms=history.times.at(-1);
  hearth.align(k,s);
  assert.equal(s.cash,110);
  const counts=[0,0,0,0];
  for(let n=0;n<80;n++){
    for(let i=0;i<4;i++){
      if(!k.pots[i])assert.ok(hearth.start(k,i,ms));
      assert.equal(hearth.start(k,i,ms+5),false);
    }
    ms+=2000;
    hearth.tick(k,ms);
    assert.equal(new Set(k.seats.map(a=>a.job)).size,2);
    const indices=k.seats.map(a=>hearth.jobs.indexOf(a.job));
    if(n%2)indices.reverse();
    for(const i of indices) {
      assert.ok(hearth.pass(k,i,ms,false));
      assert.equal(hearth.pass(k,i,ms,false),false);
    }
    for(const i of indices){
      k=hearth.load(JSON.parse(JSON.stringify(k)),s);
      const at=k.pots[i].end;
      assert.equal(hearth.transaction(game,s,k,i,at-1),undefined);
      const tx=hearth.transaction(game,s,k,i,at);
      assert.equal(tx.row.got,[48,51,58,55][i]);
      counts[i]++;
      history.events.push(...tx.chain);
      history.times.push(...tx.chain.map(()=>at));
      k=tx.k;s=tx.next;
      assert.equal(hearth.transaction(game,s,k,i,at),undefined);
      assert.equal(game.replayD(history).cash,s.cash);
    }
    ms+=1300;
  }
  assert.deepEqual(counts,[40,40,40,40]);
  assert.equal(s.cash,110+40*212);
});
test('new ship request waits for a seat, displaces no in-flight order and preserves queued customer',()=>{
  const s=game.replayD(seed()), k=hearth.blank();
  hearth.align(k,s);
  for(let i=0;i<2;i++)hearth.start(k,i,0);
  hearth.tick(k,1800);
  hearth.pass(k,0,1800,false);
  const old=structuredClone(k.seats);
  // Isolate the seating policy. Real paid route fixtures run in a1_safety.
  const requested={...s,guild:{...s.guild,orders:[{site:'bun',job:'makeSoy'}]}};
  const busy=hearth.clone(k);
  hearth.pass(busy,1,1800,false);
  hearth.align(busy,requested);
  assert.deepEqual(busy.seats,old);
  hearth.align(k,requested);
  assert.deepEqual(k.seats[0],old[0]);
  assert.deepEqual(k.queue,[old[1]]);
  assert.equal(k.seats[1].job,'makeSoy');
  assert.equal(hearth.pass(k,1,1800,false),false);
  k.seats[0]=null;k.pots[0]=null;
  hearth.align(k,requested);
  assert.equal(k.seats[0].id,old[1].id);
  assert.ok(hearth.pass(k,1,2300,false));
});
test('legacy state has no pots, corrupt or mismatched flights are rejected',()=>{
  const s=game.replayD(seed());
  const k=hearth.load(undefined,s);
  assert.deepEqual(k,hearth.blank());
  hearth.align(k,s);
  for(const patch of [{version:0},{seats:[null,null]},{seats:[k.seats[0],k.seats[0]]},{pots:[]}])
    assert.throws(()=>hearth.load({...k,...patch},s));
  hearth.start(k,0,0);hearth.tick(k,2000);hearth.pass(k,0,2000,false);
  k.pots[0].customer=999;
  assert.throws(()=>hearth.load(k,s));
  assert.equal(hearth.transaction(game,s,k,0,4000),undefined);
});
