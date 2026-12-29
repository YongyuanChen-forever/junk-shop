'use strict';
// Run d10-rules.cjs first. All snapshots below are isolated rule replays.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../preview/wharf/guild');
const slots=require('../artifacts/v10/rules/fixtures.json');
const {step,guild,replayD}=game;
const at=slots.tea.times.at(-1)+5000;
const go=(s,path)=>path.reduce((state,id)=>{
  const next=step(state,id,at);
  assert.notEqual(next,state,id);
  return next;
},s);
function record(s){
  const g=guild(s,at);
  return [s.cash,g.amount,g.rate,g.pending];
}
for(const [site,rate,shop,craft,total] of [
  ['bun',60,'tea',['makeTeapot','brush','polish'],85],
  ['tea',52,'bun',['makeYoutiao','stretch','fry'],76]
]){
  test('两店试算和交付重进 · 周师傅到'+site,()=>{
    const events=['place0:'+site,'route0',shop,...craft,'deliver'];
    const initial=replayD(slots.tea);
    assert.equal(initial.guild.gift,'camera');
    assert.deepEqual(record(initial),[97,3,45,0]);
    assert.equal(game.preview(initial,0,site).rate,rate);
    const posted=go(initial,events.slice(0,1));
    assert.deepEqual(record(posted),[97,3,rate,0]);
    const signed=go(posted,['route0']);
    assert.deepEqual(record(signed),[62,3,rate+5,1]);
    const order=guild(signed).order;
    assert.deepEqual([order.site,order.job,order.bonus],[shop,craft[0],25]);
    const sale=go(signed,events.slice(2));
    assert.equal(sale.log.at(-1).got,total);
    assert.deepEqual(record(sale),[62+total,3,rate+5,0]);
    assert.equal(sale.log.at(-1).shipBonus,order.bonus);
    assert.deepEqual(sale.empire.stock,initial.empire.stock);
    assert.equal(step(sale,'deliver',at),sale);
    const seed=structuredClone(slots.tea);
    seed.times.push(...events.map(()=>at));seed.events.push(...events);
    assert.deepEqual(replayD(seed),sale);
    console.log(site,JSON.stringify([initial,posted,signed,sale].map(record)),order.job,total);
  });
}
test('开通费与周转金 · 待收不可先花',()=>{
  const s=go(replayD(slots.tea),['place0:bun']);
  for(const [cash,units,ready] of [[54,0,false],[55,0,true],[54,60000,false]]){
    let q={...s,cash,guild:{...s.guild,units}};
    assert.equal(guild(q,at).offers[0].ready,ready);
    if(!ready)assert.equal(step(q,'route0',at),q);
    if(units){
      q=go(q,['collect']);
      assert.equal(q.cash,55);
      assert.equal(step(q,'collect',at),q);
    }
    if(ready||units)assert.equal(go(q,['route0']).cash,20);
  }
});
test('未解锁、已派驻、先开第三店和非目标配方',()=>{
  const early=replayD(slots['after-hire']);
  assert.equal(step(early,'place2:bun',at),early);
  const third=slots.bread.events.indexOf('buyFlower')+1;
  const s=replayD({...slots.bread,events:slots.bread.events.slice(0,third),times:slots.bread.times.slice(0,third)});
  assert.equal(s.business.owned.length,3);
  assert.equal(s.guild.completed,0);
  const posted=go(replayD(slots.tea),['place0:bun']);
  assert.equal(step(posted,'place0:bun',at),posted);
  const open=go(posted,['route0']);
  const later=go(open,['tea','makeTea','leaves','pour','deliver']);
  assert.deepEqual(guild(open).order,guild(later).order);
  assert.equal(later.log.at(-1).shipBonus||0,0);
});
test('多张船单和在途旧档 · 首单顺序不变',()=>{
  const s=replayD(slots.level7);
  const next=go(s,['route0']);
  assert.equal(guild(next).pending,2);
  assert.deepEqual(guild(next).order,guild(s).order);
  for(const slot of Object.values(slots)){
    const snapshot=structuredClone(slot);
    assert.deepEqual(replayD(snapshot),replayD(slot));
    assert.deepEqual(slot,snapshot);
  }
});
