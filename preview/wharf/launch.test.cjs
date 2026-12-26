'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./guild');
const start = 1700000000000;
const inspect = 'watchInspect', keep = 'watchKeep', open = 'watchOpen';
const intro = 'buy wipe sell camera buy raw robot buy raw';
const bun = 'bun makeBun dough steam deliver';
const breakfast = intro + ' buyBun ' + bun;
const week = [
  'next', 'task snack buy good0 good1 sell next', 'task job1 buy sell buy good0 good1 sell next',
  'task good0 good2 confirm next', 'task skip next', 'task lens spot2 spot1 spot0 next',
  'task light0 light1 light2 light3 light4 celebrate next tvBuy signal tvSell'
];
const prices = { paid: 12, certain: 18, low: 6, high: 60 };
const freshDeal = { ...prices, available: true, inspected: false, settled: false, hint: '', result: null };
const save = seed => ({ v: 78, seed, legacyCount: 0, muted: false, events: [], times: [] });

function session(path, data = save(0)) {
  let s = game.replay(data), now = start;
  function act(ids, delay = 0) {
    now += delay;
    for (const id of ids.split(' ')) {
      const next = game.step(s, id, now);
      assert.notEqual(next, s, 'Rejected ' + id + ' in ' + s.stage + ' on day ' + s.day);
      data.events.push(id);
      data.times.push(now);
      s = next;
    }
  }
  if (path) act(path);
  return {
    act, data, get s() { return s; }, get view() { return game.watchDeal(s); },
    reject(...ids) {
      for (const id of ids) {
        assert.equal(game.step(s, id, now + 60000), s, 'Accepted ' + id);
        assert.throws(() => game.replay({ ...data, events: data.events.concat([id]), times: data.times.concat(now + 60000) }));
      }
    },
    check() {
      const restored = game.replay(JSON.parse(JSON.stringify(data)));
      assert.deepEqual(restored, s);
      assert.deepEqual(game.watchDeal(restored), this.view);
      assert.equal(s.cash, 60 + s.log.reduce((sum, r) => sum + r.profit, 0));
      for (const row of s.log) {
        assert.ok(game.catalog[row.id]?.name, row.id);
        assert.equal(row.profit, row.got - row.paid);
      }
    }
  };
}

test('首份自营早餐交货后才开放，试走不扣款、不预告结果，不能跳步或重试', () => {
  const t = session(intro);
  for (const path of ['buyBun', 'bun makeBun dough steam', 'deliver']) {
    assert.deepEqual(t.view, { ...freshDeal, available: false });
    t.reject(inspect, keep, open);
    t.act(path);
  }
  assert.deepEqual(t.view, freshDeal);
  assert.equal(t.s.guild.watch, undefined);
  t.reject(keep, open);
  const old = t.s, snapshot = structuredClone(old);
  t.act(inspect, 12500);
  assert.deepEqual(old, snapshot);
  assert.equal(t.s.log, old.log);
  assert.equal(t.s.cash, old.cash);
  assert.deepEqual(t.s.guild.watch, { day: 1 });
  assert.deepEqual(t.view, { ...freshDeal, inspected: true, hint: '走时平稳' });
  assert.equal(t.s.guild.units, 12500 * 12);
  t.reject(inspect);
  t.check();
  t.act('bun');
  assert.equal(t.view.available, false);
  t.reject(keep, open, inspect);
  t.act('back ' + keep, 7500);
  const receipt = t.s.log.at(-1);
  assert.deepEqual(receipt, { id: keep, day: 1, paid: 0, got: 18, profit: 18 });
  assert.equal(t.s.cash, old.cash + 18);
  assert.equal(t.s.guild.units, 20000 * 12);
  assert.deepEqual(t.view, { ...prices, inspected: true, hint: '走时平稳', settled: true, available: false, result: receipt });
  t.act(bun);
  assert.equal(t.view.result, receipt);
  t.reject(inspect, keep, open);
  t.check();
});

test('开盖在一条账内扣 12 收 6 或 60，31 币不足，32 币能做，原样交表无需本金', () => {
  for (const [seed, got] of [[0, 60], [3, 6]]) {
    const t = session([breakfast, bun, 'hireBun', inspect].join(' '), save(seed));
    assert.equal(t.s.cash, 30);
    t.act('collect', 2000);
    assert.equal(t.s.cash, 31);
    t.reject(open);
    t.act('collect', 2000);
    assert.equal(t.s.cash, 32);
    const before = t.s.log.length;
    t.act(open);
    assert.equal(t.s.log.length, before + 1);
    assert.equal(t.s.cash, 32 - 12 + got);
    assert.deepEqual(t.view.result, { id: open, day: 1, paid: 12, got, profit: got - 12 });
    t.reject(inspect, keep, open);
    t.check();
  }
  const poor = session('buy wipe sell robot buy fix sell camera buy sell buyBun ' + bun + ' hireBun ' + inspect);
  assert.equal(poor.s.cash, 20);
  poor.reject(open);
  poor.act(keep);
  assert.equal(poor.s.cash, 38);
  poor.check();
});

test('试走提示和检修结果由种子与日期确定，不随其他经营、读档和计时时刻改变', () => {
  for (const [seed, hint, profit] of [[0, '走时平稳', 48], [4, '走时平稳', -6], [1, '走时断续', 48], [3, '走时断续', -6]]) {
    const t = session(breakfast, save(seed));
    const { log, cash, done, milestones } = t.s;
    t.act(inspect);
    assert.deepEqual(t.view, { ...freshDeal, inspected: true, hint });
    assert.equal(t.s.cash, cash);
    assert.equal(t.s.log, log);
    const replayed = game.replay(t.data), direct = game.step(replayed, open, start - 1);
    t.act('upBun ' + bun, 86400000);
    t.act(open);
    assert.equal(t.view.hint, hint);
    assert.equal(t.view.result.profit, profit);
    assert.deepEqual(game.watchDeal(direct), t.view);
    assert.deepEqual(t.s.milestones, milestones);
    assert.equal(t.s.done, done);
    t.check();
  }
});

test('未成交的试走不能带到次日，七日每天一次，第八天不再开放', () => {
  const t = session(breakfast + ' ' + inspect + ' next');
  assert.deepEqual(t.view, freshDeal);
  t.reject(open, keep);
  t.check();
  const full = session(breakfast);
  for (const [i, path] of week.entries()) {
    assert.equal(full.s.day, i + 1);
    assert.deepEqual(full.view, freshDeal);
    full.reject(open, keep);
    full.act(inspect);
    full.act(i % 2 ? open : keep);
    assert.equal(full.view.result.day, i + 1);
    full.reject(inspect, open, keep);
    full.act(path);
    full.check();
  }
  assert.equal(full.s.day, 8);
  assert.equal(full.s.stage, 'map');
  assert.equal(full.s.log.filter(row => [open, keep].includes(row.id)).length, 7);
  assert.deepEqual(full.view, { ...freshDeal, available: false });
  full.reject(inspect, open, keep);
});

test('每个拍卖种子类别在全周每日均有两种信号，平稳和断续各有好坏表', () => {
  const buckets = Array.from({ length: 7 }, () => Array.from({ length: 12 }, () => [0, 0, 0, 0]));
  for (let seed = 0; seed < 96; seed++) {
    const t = session(breakfast, save(seed));
    const auction = game.lot(t.s);
    for (const [i, path] of week.entries()) {
      t.act(inspect);
      const j = t.view.hint === '走时平稳' ? 0 : 2;
      t.act(open);
      buckets[i][seed % 12][j + Number(t.view.result.got === 6)]++;
      assert.deepEqual(game.lot(t.s), auction);
      t.act(path);
    }
  }
  for (const day of buckets) for (const cases of day) assert.deepEqual(cases, [3, 1, 1, 3]);
});

test('迁移历史不创建手表记录，不允许借旧版前缀成交，损坏事件、非法日期和时间均拒绝', () => {
  for (const v of [76, 77]) {
    const old = { v, seed: 0xffffffff, legacyCount: 0, muted: true, events: breakfast.split(' ') };
    const convert = v === 76 ? game.fromV76 : game.fromV77;
    assert.throws(() => convert({ ...old, events: old.events.concat(inspect) }, start));
    const t = session('', convert(old, start));
    const snapshot = structuredClone(t.s);
    assert.deepEqual(t.view, freshDeal);
    assert.equal(t.s.guild.watch, undefined);
    t.reject('watch', 'watchInspect1', 'watchOpen:60', 'watchKeep ', 'watchinspect', [inspect], null, {});
    for (const at of [-1, 0.1, '1', Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(game.step(t.s, inspect, at), t.s);
      assert.throws(() => game.replay({ ...t.data, events: t.data.events.concat(inspect), times: t.data.times.concat(at) }));
    }
    for (const day of [0, -1, 1.5, 8, NaN, '1']) {
      const invalid = { ...t.s, day };
      assert.equal(game.watchDeal(invalid).available, false);
      assert.equal(game.step(invalid, inspect, start), invalid);
    }
    assert.deepEqual(t.s, snapshot);
    t.act(inspect + ' ' + open);
    assert.deepEqual(t.s.log.slice(0, -1), snapshot.log);
    assert.equal(t.data.muted, true);
    t.check();
  }
});
