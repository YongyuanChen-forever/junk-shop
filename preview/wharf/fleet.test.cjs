'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const game = require('./guild');
const minute = 60000, start = 1700000000000;
const intro = 'buy wipe sell camera buy raw robot buy raw';
const bun = 'bun makeBun dough steam deliver';
const breakfast = intro + ' buyBun ' + bun;
const first = 'exchange:order:bun:0', go = 'fleet:go:bun:1', claim = 'fleet:claim:1';
const manual = first + ' exchange:mix:0 exchange:pack:0 exchange:send:0';
const legacy = 'freight:order:bun:0 freight:mix:0 freight:pack:0 freight:send:0';

function session(path, data = { v: 78, seed: 0, legacyCount: 0, muted: false, events: [], times: [] }) {
  let s = game.replay(data), now = start;
  function act(ids, delay = 0) {
    now += delay;
    for (const id of ids.split(' ')) {
      const next = game.step(s, id, now);
      assert.notEqual(next, s, 'Rejected ' + id + ' with ' + s.cash + ' in ' + s.stage);
      s = next;
      data.events.push(id);
      data.times.push(now);
    }
  }
  if (path) act(path);
  return {
    act, data, get s() { return s; }, get now() { return now; }, get row() { return s.log.at(-1); },
    get view() { return game.exchange(s, now); },
    reject(...ids) {
      for (const id of ids) assert.equal(game.step(s, id, now), s, 'Accepted ' + id);
    },
    hand(i) {
      const offer = this.view.orders[i];
      const { cash } = s;
      act(offer.action);
      for (let step = 0; step < 3; step++) {
        assert.equal(this.view.pending.step, step);
        act(this.view.pending.action);
      }
      assert.equal(s.cash - cash, offer.profit);
    },
    replay() {
      const restored = game.replay(JSON.parse(JSON.stringify(data)));
      assert.deepEqual(restored, s);
      assert.deepEqual(game.exchange(restored, now), this.view);
      assert.equal(s.cash, 60 + s.log.reduce((sum, row) => sum + row.profit, 0));
      for (const row of s.log) {
        assert.ok(game.catalog[row.id]?.name, row.id);
        assert.equal(row.profit, row.got - row.paid);
      }
      const sent = s.log.filter(row => row.id === 'fleetSell' || row.id === 'freightSell');
      assert.equal(this.view.count, sent.reduce((sum, row) => sum + (row.boxes || 1), 0));
      assert.equal(this.view.earned, sent.reduce((sum, row) => sum + row.orderProfit, 0));
    }
  };
}

// Migrate a legal pre-rank save to test all three sites at the same level.
function stores(withSupplies = false) {
  const events = [intro, ...Array(54).fill('robot makeToyPlane wing propeller deliver'),
    'buyBun', bun, 'buyTea tea makeTea leaves pour deliver buyNoodle noodle makeNoodle pot sticks deliver'];
  if (withSupplies) events.push('buyMilk milk makeMilk grass pail deliver hireMilk',
    'buyWheat wheat makeWheat sickle mill deliver hireWheat buyFruit fruit makeFruit water apple deliver hireFruit');
  return session('', game.fromV76({ v: 76, seed: 0, events: events.join(' ').split(' ') }, start));
}

test('首船净赚 55，亲手发货后才可派商队，未开业和店内不能派船', () => {
  const t = session(breakfast);
  const snapshot = structuredClone(t.s);
  const v = t.view;
  assert.deepEqual([v.grade, v.goal, v.capacity, v.count, v.earned, v.trip], [1, 1, 1, 0, 0, null]);
  assert.deepEqual(v.market, { name: '开市尝鲜', site: 'bun', bonus: 12 });
  assert.equal(v.orders[0].action, first);
  assert.ok(v.plans.every(p => !p.canPay));
  assert.equal(t.s.guild.fleet, undefined);
  t.reject('fleet:go:bun:0', 'fleet:claim:0', go, claim);
  assert.deepEqual(t.s, snapshot);
  t.act(first);
  assert.equal(t.s.cash, 50);
  assert.equal(t.view.pending.price, 95);
  t.reject('fleet:go:bun:0', first);
  t.act('exchange:mix:0 exchange:pack:0 exchange:send:0');
  assert.equal(t.s.cash, 145);
  assert.deepEqual([t.view.count, t.view.earned, t.view.title], [1, 55, v.nextTitle]);
  assert.deepEqual(t.view.market, v.nextMarket);
  assert.deepEqual(t.view.plans.map(p => p.canPay), [true, false, false]);
  const plan = t.view.plans[0];
  assert.deepEqual([plan.action, plan.cost, plan.price, plan.profit, plan.fee, plan.duration], [go, 55, 87, 32, 15, minute]);
  t.reject('fleet:go:tea:1', 'fleet:go:noodle:1', claim, 'freight:order:bun:1');
  t.act('bun');
  assert.equal(t.view.plans[0].canPay, false);
  t.reject(go);
  t.act('back ' + go);
  assert.deepEqual([t.s.cash, t.row.id, t.row.paid, t.row.orderProfit], [90, 'fleetBuy', 55, 32]);
  assert.deepEqual(t.view.trip, { ...plan, action: claim, started: start, ready: false, left: minute });
  assert.ok(t.view.plans.every(p => !p.canPay));
  t.replay();
});

test('三种行情轮流成为同店级市购的最高净利，手工和商队同享商号头衔', () => {
  const t = stores(), rank = game.rank(t.s);
  const titles = ['河街小号', '渡口商号', '两岸商行', '百舸商盟'];
  const best = new Set();
  for (let n = 0; n < 12; n++) {
    const v = t.view, i = n % 3, g = n < 1 ? 0 : n < 4 ? 1 : n < 10 ? 2 : 3;
    assert.deepEqual([v.count, v.grade, v.title, v.nextTitle, v.goal, v.capacity],
      [n, g + 1, titles[g], titles[g + 1] || '', [1, 4, 10, 0][g], [1, 1, 2, 3][g]]);
    assert.equal(v.market.site, ['bun', 'tea', 'noodle'][i]);
    assert.equal(v.market.bonus, n ? [110, 100, 55][i] : 12);
    assert.equal(v.orders.filter(o => o.hot).length, 1);
    for (const [j, o] of v.orders.entries()) {
      const hot = j === i ? v.market.bonus : 0, p = v.plans[j];
      assert.deepEqual([o.hotBonus, o.gradeBonus, o.price, o.cost],
        [hot, g * 4, [83, 113, 154][j] + hot + g * 4, [40, 48, 18][j]]);
      assert.equal(p.price, o.price * v.capacity);
      assert.equal(p.cost, (o.cost + 15) * v.capacity);
      assert.equal(p.profit, p.price - p.cost);
    }
    if (n) {
      for (const rows of [v.orders, v.plans]) {
        assert.ok(rows.every(o => o.site === v.market.site || o.profit < rows[i].profit));
      }
      best.add(v.market.site);
    }
    t.hand(i);
    assert.deepEqual(t.view.market, v.nextMarket);
  }
  assert.equal(best.size, 3);
  assert.deepEqual(game.rank(t.s), rank);
  t.replay();
});

test('旧版已付茶单用旧事件按旧价发货，商队并行不改变旧单编号及已记账数据', () => {
  const t = stores();
  t.act(legacy + ' freight:order:tea:1 freight:mix:1');
  const old = t.s, receipt = structuredClone(old.log);
  assert.equal(old.guild.fleet, undefined);
  assert.equal(t.view.pending, game.freight(old).pending);
  assert.equal(t.view.pending.price, 125);
  assert.equal(t.view.pending.action, 'freight:pack:1');
  assert.equal(t.view.orders[1].price, 217);
  assert.equal(game.freight(old).orders[1].price, 125);
  t.reject('exchange:pack:1', 'exchange:order:bun:1', 'freight:send:1');
  t.replay();
  t.act(go);
  t.act(claim, minute);
  assert.equal(t.view.count, 2);
  assert.equal(t.view.pending.price, 125);
  t.act('freight:pack:1');
  t.reject('exchange:send:1', 'freight:send:2');
  t.act('freight:send:1');
  assert.deepEqual([t.row.got, t.row.orderProfit, t.view.earned, t.view.count], [125, 77, 55 + 32 + 77, 3]);
  assert.deepEqual(old.log, receipt);
  assert.deepEqual(t.s.log.slice(0, receipt.length), receipt);
  assert.equal(game.freight(t.s).count, 2);
  t.reject('freight:order:bun:2', 'freight:order:bun:3', 'exchange:order:bun:2');
  t.hand(0);
  assert.equal(t.row.got, 197);
  t.replay();
});

test('两笔订单可交错收款，先完成的晋级不会重估另一笔或替换其编号', () => {
  for (const manualFirst of [true, false]) {
    const t = session(breakfast + ' ' + manual);
    t.hand(0);
    t.hand(0);
    const before = t.s.cash;
    const book = 'exchange:order:bun:3', sail = 'fleet:go:bun:3', payout = 'fleet:claim:3';
    t.act(manualFirst ? book + ' ' + sail : sail + ' ' + book);
    t.act('exchange:mix:3');
    assert.deepEqual([t.view.trip.price, t.view.pending.price, before - t.s.cash], [197, 197, 95]);
    t.replay();
    t.reject(payout, sail, book, 'freight:pack:3');
    const finish = 'exchange:pack:3 exchange:send:3';
    t.act(manualFirst ? finish : payout, minute);
    assert.deepEqual([t.view.count, t.view.grade, t.view.capacity], [4, 3, 2]);
    assert.equal(t.view.orders[0].price, 91);
    assert.equal(t.view.plans[0].price, 182);
    assert.equal((t.view.pending || t.view.trip).price, 197);
    t.reject('fleet:claim:4', 'exchange:pack:4');
    t.act(manualFirst ? payout : finish);
    assert.equal(t.view.count, 5);
    assert.equal(t.s.cash - before, 197 * 2 - 95);
    t.reject(sail, payout, book);
    t.replay();
  }
});

test('整批 1 至 3 箱各按一分钟和 15 币结算，未领取不进钱、不晋级，领取后只计一次', () => {
  const t = stores();
  t.hand(0);
  for (const [count, boxes] of [[1, 1], [2, 1], [3, 1], [4, 2], [6, 2], [8, 2], [10, 3], [13, 3]]) {
    const v = t.view, p = v.plans[count % 3], wallet = t.s.cash;
    assert.deepEqual([v.count, p.boxes, p.duration, p.fee], [count, boxes, boxes * minute, boxes * 15]);
    assert.equal(p.canPay, true);
    t.act(p.action);
    const id = t.view.trip.action;
    assert.equal(id, 'fleet:claim:' + count);
    assert.equal(t.s.cash, wallet - p.cost);
    assert.equal(t.row.boxes, boxes);
    assert.equal(t.row.fee, p.fee);
    assert.equal(t.view.trip.left, p.duration);
    t.reject(id, ...t.view.plans.map(q => q.action));
    const until = t.now + p.duration, old = structuredClone(t.s);
    assert.equal(game.exchange(t.s, until - 1).trip.left, 1);
    assert.equal(game.step(t.s, id, until - 1), t.s);
    const docked = game.exchange(t.s, until);
    assert.ok(docked.trip.ready && docked.trip.left === 0);
    assert.equal(docked.count, count);
    assert.equal(docked.earned, v.earned);
    assert.deepEqual(docked.market, v.market);
    assert.deepEqual(t.s, old);
    t.replay();
    t.act(id, p.duration);
    assert.equal(t.row.id, 'fleetSell');
    assert.equal(t.row.got, p.price);
    assert.equal(t.s.cash, wallet + p.profit);
    assert.deepEqual([t.view.trip, t.view.count, t.view.earned], [null, count + boxes, v.earned + p.profit]);
    t.reject(id, p.action);
  }
  assert.equal(t.s.guild.fleet.count, 15);
  assert.equal(t.view.count, 16);
  t.replay();
});

test('自动只付市价和船工费，不动自家库存、直供、船单和设备加价，扩建不重估在途合同', () => {
  const t = stores(true);
  t.hand(2);
  t.act('wheat makeWheat sickle mill deliver equip:bun:0:1 upBun place0:bun route0');
  const v = t.view, p = v.plans[0], o = v.orders[0];
  const { stock } = t.s.empire, { supplied } = t.s.guild.freight;
  const order = game.guild(t.s).order, wallet = t.s.cash;
  assert.deepEqual(o.parts.map(x => x.source), ['stock', 'stock']);
  assert.deepEqual([o.cost, o.price, o.gearBonus, o.routeBonus, o.levelBonus, o.gradeBonus], [0, 119, 14, 8, 10, 4]);
  assert.deepEqual([p.cost, p.price, p.profit, p.port], [55, 105, 50, '晨雾埠']);
  t.act(p.action);
  assert.deepEqual(t.s.empire.stock, stock);
  assert.deepEqual(t.s.guild.freight.supplied, supplied);
  assert.equal(t.s.cash, wallet - 55);
  t.hand(0);
  assert.equal(t.row.got, 119);
  assert.deepEqual(t.view.orders[0].parts.map(x => x.source), ['staff', 'staff']);
  assert.equal(t.view.orders[0].cost, 0);
  t.act('upBun route0');
  assert.equal(t.view.plans[0].price, 83 + 20 + 16 + 4);
  t.act(t.view.trip.action, minute);
  assert.deepEqual([t.row.port, t.row.got, t.row.orderProfit], ['晨雾埠', 105, 50]);
  assert.equal(game.guild(t.s).order, order);
  assert.deepEqual(t.s.guild.freight.supplied, supplied);
  const direct = t.view.plans[0];
  assert.equal(direct.price, 83 + 20 + 16 + 4 + 110);
  t.act(direct.action);
  assert.equal(t.row.paid, 55);
  assert.deepEqual(t.view.orders[0].parts.map(x => x.source), ['staff', 'staff']);
  t.hand(0);
  assert.deepEqual(t.s.guild.freight.supplied, { wheat: t.s.day, milk: t.s.day });
  t.act(t.view.trip.action, minute);
  assert.equal(t.row.got, direct.price);
  assert.equal(game.guild(t.s).order, order);
  t.replay();
});

test('自动派船同样留 20，缺 1 币不扣款，退回的时钟不延长或跳过航程', () => {
  const t = session(breakfast + ' ' + manual + ' upBun place0:bun route0');
  const rate = game.guild(t.s).rate;
  t.act('collect', Math.ceil(4 * minute / rate));
  assert.equal(t.s.cash, 74);
  assert.equal(t.view.plans[0].reason, '还差1币');
  t.reject(go);
  t.act('collect', Math.ceil(minute / rate));
  const last = t.now, fraction = t.s.guild.units;
  assert.equal(t.s.cash, 75);
  t.act(go, -minute);
  assert.equal(t.s.cash, 20);
  assert.equal(t.view.trip.started, last);
  assert.equal(t.view.trip.left, minute);
  assert.equal(t.s.guild.units, fraction);
  t.act('bun', minute * 1.5);
  assert.equal(t.view.trip.left, minute / 2);
  t.act('back', -minute);
  assert.equal(t.view.trip.left, minute / 2);
  t.reject(claim);
  t.act('bun', 2 * minute);
  assert.equal(t.view.trip.ready, true);
  t.reject(claim);
  t.act('back ' + claim, -minute);
  assert.equal(t.row.got, 105);
  assert.equal(t.s.guild.units, fraction + rate * 1.5 * minute);
  t.reject(claim);
  t.replay();
});

test('长离线只收已派的一批，自动收入仍有旧上限，读档预览不会触发收款', () => {
  const t = session(breakfast + ' ' + manual + ' ' + go);
  const long = 365 * 86400000;
  const copy = game.replay(JSON.parse(JSON.stringify(t.data)));
  const v = game.exchange(copy, start + long);
  assert.ok(v.trip.ready);
  assert.equal(v.trip.left, 0);
  assert.equal(copy.cash, 90);
  assert.equal(v.count, 1);
  t.act(claim, long);
  assert.equal(t.s.cash, 177);
  assert.equal(t.view.count, 2);
  const till = game.guild(t.s);
  assert.equal(till.amount, till.cap);
  t.act('collect');
  assert.equal(t.s.cash, 177 + till.cap);
  t.reject(claim, go, 'collect');
  t.replay();
});

test('错版、伪造收支、重复及其他非法事件不能污染原档，时间需为非负安全整数', () => {
  const t = session(breakfast);
  const damaged = (id, at = t.now) => ({ ...t.data, events: t.data.events.concat([id]), times: t.data.times.concat(at) });
  const malformed = (...ids) => {
    for (const id of ids) {
      t.reject(id);
      assert.throws(() => game.replay(damaged(id)));
    }
  };
  malformed('exchange:order:bun:00', 'exchange:order:bun:+0', 'exchange:order:tea:0', 'exchange:order:bun:1',
    'exchange:order:constructor:0', 'exchange:mix:0', 'fleet:go:bun:0', 'fleetBuy', 'fleetSell', claim, [first], null);
  t.act(first);
  malformed('freight:mix:0', 'exchange:mix:1', first, 'freight:order:bun:0', 'exchange:send:0');
  t.act('exchange:mix:0 exchange:pack:0 exchange:send:0');
  malformed('freight:order:bun:1', 'fleet:go:bun:01', 'fleet:go:bun:2', 'fleet:go:__proto__:1', go + ' ', claim);
  for (const bad of [-1, 0.25, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null]) {
    assert.equal(game.step(t.s, go, bad), t.s);
    assert.throws(() => game.replay(damaged(go, bad)));
  }
  t.act(go);
  assert.throws(() => game.replay(damaged(claim, start + minute - 1)));
  t.act('bun back', minute);
  malformed('fleet:claim:0', 'fleet:claim:01', 'fleet:claim:1:1', 'fleet:claim:2', go, 'fleetSell');
  t.act(claim);
  malformed(claim, go, first, 'exchange:order:bun:1');
  t.replay();
});
