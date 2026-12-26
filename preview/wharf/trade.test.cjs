'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const game = require('./guild');

const start = 1700000000000, minute = 60000;
const intro = 'buy wipe sell camera buy raw robot buy raw';
const bun = 'bun makeBun dough steam deliver', youtiao = 'bun makeYoutiao stretch fry deliver';
const breakfast = intro + ' buyBun ' + bun;
const first = 'freight:order:bun:0', mix = 'freight:mix:0', pack = 'freight:pack:0', send = 'freight:send:0';
const story = [
  intro, 'next task snack buy good0 good1 sell next task job1 buy sell buy good0 good1 sell',
  'next task good0 good2 confirm next task skip next task lens spot2 spot1 spot0 next',
  'task light0 light1 light2 light3 light4 celebrate',
  'next tvBuy signal tvSell next task lift stock0 stock1 next task shift2 wipe next task windWindow',
  'next task base0 pick0 consign wait hammer next task repair hang next task seat2 seat0 seat1 pull',
  'next task bell axle next task gearSmall next task teaSeat next task photoCard',
  'next task mount ring next task routeGuests next task sail',
  'next task basket lid next task bunCart next task rose ribbon next task flowerCase',
  'next task pot sticks next task noodleSign next task bunBox flowerBox noodleBox',
  'next task sickle mill next task grass pail next task water apple',
  'next task milkDeal next task fruitDeal next task wheatDeal next task supply next'
].join(' ');

// Always play from real events. Time advances only when a test asks it to.
function session(path, data = { v: 78, seed: 0, muted: false, legacyCount: 0, events: [], times: [] }) {
  let s = game.replay(data), now = start;
  function act(ids, elapsed = 0) {
    now += elapsed;
    for (const id of ids.split(' ')) {
      const next = game.step(s, id, now);
      assert.notEqual(next, s, 'Rejected ' + id + ' on day ' + s.day + ' in ' + s.stage + ' with ' + s.cash);
      data.events.push(id);
      data.times.push(now);
      s = next;
    }
  }
  if (path) act(path);
  return {
    act, data, get s() { return s; }, get row() { return s.log.at(-1); },
    get view() { return game.freight(s); },
    reject(...ids) {
      for (const id of ids) assert.equal(game.step(s, id, now + minute), s, 'Accepted ' + id);
    },
    ship(index) {
      const offer = this.view.orders[index], cash = s.cash, net = this.view.earned;
      assert.equal(offer.canPay, true);
      act(offer.action);
      for (const step of [0, 1, 2]) {
        assert.equal(this.view.pending.step, step);
        assert.equal(s.cash, cash - offer.cost);
        assert.equal(this.view.earned, net);
        act(this.view.pending.action);
      }
      assert.equal(this.view.pending, null);
      assert.equal(this.view.earned, net + offer.profit);
      assert.equal(s.cash, cash + offer.profit);
      return offer;
    },
    replay() {
      assert.deepEqual(game.replay(JSON.parse(JSON.stringify(data))), s);
      assert.equal(s.cash, 60 + s.log.reduce((sum, row) => sum + row.profit, 0));
      for (const row of s.log) {
        assert.ok(game.catalog[row.id]?.name, row.id);
        assert.equal(row.profit, row.got - row.paid);
      }
      const sent = s.log.filter(row => row.id === 'freightSell');
      assert.equal(this.view.count, sent.length);
      assert.equal(this.view.earned, sent.reduce((sum, row) => sum + row.orderProfit, 0));
    }
  };
}

test('开业前不能下单，预览不改存档，首单锁价并在两次加工后单独发船收款', () => {
  const t = session(intro);
  t.reject(first);
  t.act('buyBun');
  assert.equal(t.view.orders[0].active, false);
  t.reject(first);
  t.act(bun);
  const old = structuredClone(t.s);
  const { count, pending, earned, orders } = t.view;
  assert.deepEqual([count, pending, earned], [0, null, 0]);
  assert.deepEqual(orders.map(q => [q.site, q.name, q.job, q.hot, q.canPay, q.price, q.cost, q.profit]), [
    ['bun', '奶香包', 'makeBun', true, true, 95, 40, 55],
    ['tea', '鲜果奶茶', 'makeTea', false, false, 113, 48, 65],
    ['noodle', '鲜面礼盒', 'makeNoodle', false, false, 154, 18, 136]
  ]);
  assert.deepEqual(orders[0].parts, [
    { id: 'wheat', name: '面粉', source: 'market', price: 18, cost: 18 },
    { id: 'milk', name: '牛奶', source: 'market', price: 22, cost: 22 }
  ]);
  assert.equal(orders[0].action, first);
  assert.equal(orders[0].port, '邻镇渡口');
  t.reject(mix, pack, send, orders[1].action, orders[2].action);
  assert.deepEqual(t.s, old);
  assert.equal(t.s.guild.freight, undefined);
  t.act(first, 12500);
  assert.equal(t.s.guild.units, 12500 * 12);
  assert.equal(t.s.cash, 50);
  assert.deepEqual([t.row.id, t.row.profit, t.row.site, t.row.name], ['freightBuy', -40, 'bun', '奶香包']);
  assert.deepEqual(t.view.pending, { ...orders[0], step: 0, action: mix });
  assert.ok(t.view.orders.every(q => !q.canPay));
  assert.throws(() => { t.view.pending.price = 500; }, TypeError);
  assert.throws(() => { t.view.pending.parts[0].cost = 0; }, TypeError);
  assert.throws(() => { t.view.pending.parts.pop(); }, TypeError);
  const log = t.s.log;
  for (const [step, id] of [mix, pack, send].entries()) {
    t.replay();
    t.reject(...[first, mix, pack, send].filter(x => x !== id));
    assert.equal(t.view.pending.step, step);
    assert.equal(t.view.pending.action, id);
    assert.equal(t.view.earned, 0);
    assert.equal(t.s.log, log);
    t.act(id, 7500);
    assert.equal(t.s.guild.units, (12500 + (step + 1) * 7500) * 12);
    t.reject(id);
  }
  assert.deepEqual([t.s.cash, t.row.id, t.row.profit, t.row.orderProfit], [145, 'freightSell', 95, 55]);
  assert.deepEqual([t.view.pending, t.view.earned, t.view.count], [null, 55, 1]);
  assert.deepEqual(t.s.business, old.business);
  assert.deepEqual(t.s.milestones, old.milestones);
  assert.equal(game.guild(t.s).rate, game.guild(old).rate);
  t.replay();
});

test('货款逐单保留 20 周转，差 1 币和非地图阶段都拒绝下单或推进', () => {
  const t = session(breakfast + ' upBun');
  t.act('collect', 30000);
  assert.equal(t.s.cash, 59);
  assert.equal(t.view.orders[0].reason, '还差1币');
  t.reject(first);
  t.act('collect', 3334);
  assert.equal(t.s.cash, 60);
  t.act('bun');
  t.reject(first);
  t.act('back ' + first + ' bun');
  assert.equal(t.s.cash, 20);
  t.reject(mix);
  t.act('makeBun dough');
  t.reject(mix);
  t.act('steam');
  t.reject(mix);
  t.act('deliver ' + mix + ' ' + pack + ' ' + send);
  assert.deepEqual([t.row.price, t.row.cost, t.row.orderProfit], [105, 40, 65]);
  t.replay();
});

test('换主打、扩建、开新航线和过夜不改在途价，员工和旧船单各走原账', () => {
  const t = session([breakfast, ...Array(12).fill(bun), youtiao, 'bun makeSoy beans grind deliver bun makeEgg crack pan deliver',
    bun, 'hireBun equip:bun:0:1 place0:bun route0'].join(' '));
  const order = game.guild(t.s).order;
  assert.equal(order.job, 'makeBun');
  assert.equal(game.business(t.s, 'bun').jobs[0].earn, 40 + 14 + 25);
  const offer = t.view.orders[0];
  assert.deepEqual([offer.port, offer.gearBonus, offer.routeBonus, offer.hotBonus, offer.price],
    ['晨雾埠', 14, 8, 12, 117]);
  t.act(first);
  const pending = t.view.pending;
  t.act('feature:bun:makeYoutiao upBun equip:bun:0:2 route0 next');
  assert.equal(t.view.pending, pending);
  assert.equal(t.row.id, 'autoBun');
  assert.equal(t.row.got, 25);
  const live = t.view.orders[0];
  assert.deepEqual([live.port, live.gearBonus, live.levelBonus, live.routeBonus, live.price], ['荷香集', 16, 10, 16, 137]);
  assert.equal(game.guild(t.s).pending, 2);
  assert.equal(game.guild(t.s).order, order);
  t.act([mix, pack, send].join(' '));
  assert.deepEqual([t.row.got, t.row.port, t.view.earned], [117, '晨雾埠', 77]);
  assert.equal(game.guild(t.s).order, order);
  t.act(bun);
  assert.deepEqual([t.row.got, t.row.shipBonus, t.row.gearBonus, t.row.featureBonus], [91, 25, 16, 0]);
  assert.equal(game.guild(t.s).pending, 1);
  assert.equal(t.view.earned, 77);
  t.replay();
});

test('热卖随发船轮转，连发非热卖单也只前进一次，两位数编号拒绝旧确认', () => {
  const t = session(breakfast);
  for (let i = 0; i < 12; i++) {
    assert.equal(t.view.orders.findIndex(o => o.hot), i % 3);
    assert.equal(t.view.orders.filter(o => o.hot).length, 1);
    t.reject('freight:order:bun:' + (i + 1));
    const offer = t.ship(0);
    assert.equal(offer.action, 'freight:order:bun:' + i);
    assert.equal(offer.profit, i % 3 ? 43 : 55);
    t.reject(offer.action, 'freight:send:' + i, send);
  }
  assert.equal(t.view.earned, 4 * 55 + 8 * 43);
  t.replay();
});

function supplyChain() {
  const t = session([story, 'buyBun', bun, youtiao, 'hireBun next buyTea tea makeTea leaves pour deliver',
    'buyWheat wheat makeWheat sickle mill deliver hireWheat buyMilk milk makeMilk grass pail deliver hireMilk'].join(' '));
  t.act('collect buyFruit fruit makeFruit water apple deliver hireFruit buyNoodle noodle makeNoodle pot sticks deliver',
    10 * minute);
  t.act('wheat makeWheat sickle mill deliver');
  return t;
}

test('三条外销链优先库存，再用员工直供，最后补差价，跨店共享每日额度', () => {
  const t = supplyChain();
  const before = t.s, originalStaff = game.eastIncome(before);
  assert.equal(before.day, 37);
  assert.deepEqual(before.empire.stock, { wheat: 1, fruit: 1, milk: 1 });
  assert.deepEqual(t.view.orders.map(q => q.cost), [0, 0, 0]);
  const variants = [
    [0, ['stock', 'stock'], 95, 0],
    [1, ['stock', 'staff'], 125, 0],
    [2, ['staff'], 166, 0],
    [1, ['staff', 'market'], 113, 22],
    [0, ['market', 'market'], 83, 40],
    [2, ['market'], 166, 18],
    [1, ['market', 'market'], 113, 48]
  ];
  for (const [index, sources, price, cost] of variants) {
    const log = t.s.log.length;
    const order = t.ship(index);
    assert.deepEqual(order.parts.map(part => part.source), sources);
    assert.deepEqual([order.price, order.cost], [price, cost]);
    assert.equal(t.s.log.length - log, cost ? 2 : 1);
    assert.equal(t.row.orderProfit, price - cost);
  }
  assert.deepEqual(before.empire.stock, { wheat: 1, fruit: 1, milk: 1 });
  assert.deepEqual(t.s.empire.stock, { wheat: 0, fruit: 0, milk: 0 });
  assert.deepEqual(t.s.guild.freight.supplied, { wheat: 37, milk: 37, fruit: 37 });
  assert.equal(t.s.cash - before.cash, t.view.earned);
  assert.equal(game.eastIncome(t.s), originalStaff);
  assert.equal(game.guild(t.s).rate, game.guild(before).rate);
  assert.deepEqual(t.s.milestones, before.milestones);
  assert.deepEqual(t.s.empire.balance, before.empire.balance);
  const cash = t.s.cash;
  t.act('next');
  assert.equal(t.s.cash - cash, originalStaff);
  assert.equal(t.s.day, 38);
  assert.equal(t.s.empire.day, 36);
  assert.ok(t.view.orders.every(order => order.parts.every(part => part.source === 'staff')));
  t.replay();
});

test('直供要求指派对应工作，调岗不能重复供货，跨夜在途只占下单当日额度', () => {
  const t = supplyChain();
  t.act('wheat makeBread dough bake deliver useBread');
  assert.equal(t.ship(2).parts[0].source, 'stock');
  assert.equal(t.view.orders[2].parts[0].source, 'market');
  t.act('useWheat');
  assert.equal(t.ship(2).parts[0].source, 'staff');
  t.act('useBread useWheat');
  assert.equal(t.view.orders[2].parts[0].source, 'market');
  t.act('collect', 24 * 60 * minute);
  assert.equal(t.view.orders[2].parts[0].source, 'market');
  t.act('next');
  const order = t.view.orders[2];
  assert.equal(order.parts[0].source, 'staff');
  t.act(order.action);
  assert.equal(t.s.guild.freight.supplied.wheat, 38);
  assert.equal(t.view.orders[2].parts[0].source, 'market');
  t.act('delegate');
  assert.equal(t.s.day, 39);
  assert.equal(t.view.orders[2].parts[0].source, 'staff');
  t.act('freight:mix:2 freight:pack:2 freight:send:2');
  assert.equal(t.row.got, order.price);
  assert.equal(t.ship(2).parts[0].source, 'staff');
  assert.equal(t.s.guild.freight.supplied.wheat, 39);
  t.replay();
});

test('下单立即扣库存，普通交货不重复领取材料奖励，补货不改变在途单', () => {
  const t = session([story, 'buyBun', bun, 'milk makeMilk grass pail deliver'].join(' '));
  const stocked = game.business(t.s, 'bun').jobs[0].earn;
  assert.deepEqual(t.view.orders[0].parts.map(x => x.source), ['stock', 'stock']);
  const { cash, log } = t.s;
  t.act(first);
  assert.equal(t.s.cash, cash);
  assert.equal(t.s.log, log);
  assert.equal(t.s.empire.stock.fruit, 1);
  assert.deepEqual([t.s.empire.stock.milk, t.s.empire.stock.wheat], [0, 0]);
  t.reject(first);
  t.replay();
  t.act(bun);
  assert.equal(t.row.got, stocked - 25);
  assert.equal(t.row.resource, null);
  t.act('milk makeMilk grass pail deliver');
  t.act([mix, pack, send].join(' '));
  assert.equal(t.s.empire.stock.milk, 1);
  assert.equal(t.row.got, 95);
  t.act(bun);
  assert.equal(t.row.got, stocked);
  assert.equal(t.row.resource, 'milk');
  assert.equal(t.s.empire.stock.milk, 0);
  t.replay();
});

test('旧档已雇员工的门店可外销，代工本身不激活店铺，旧版前缀拒绝新事件', () => {
  const path = [intro, ...Array(8).fill('tea makeTeapot brush polish deliver'), 'buyTea'].join(' ');
  const legacy = { v: 76, seed: 1, muted: true, events: path.split(' ') };
  const t = session('', game.fromV76(legacy, start));
  assert.equal(t.s.guild.freight, undefined);
  t.reject('freight:order:tea:0');
  t.act('hireTea');
  assert.deepEqual(t.s.milestones.ownSites, []);
  assert.equal(t.view.orders[1].active, true);
  t.ship(1);
  assert.equal(t.s.milestones.ownSites.length, 0);
  assert.equal(t.s.business.learned.includes('makeTea'), false);
  assert.throws(() => game.fromV76({ ...legacy, events: legacy.events.concat('hireTea', 'freight:order:tea:0') }, start));
  assert.throws(() => game.replay({ ...t.data, legacyCount: t.data.events.length }));
  t.replay();
});

test('伪造入账、越步、错序、非法编号或时间均拒绝，退档时钟不重复计息', () => {
  const t = session(breakfast);
  const corrupt = (id, at = start) => ({ ...t.data, events: t.data.events.concat([id]), times: t.data.times.concat(at) });
  for (const id of [mix, pack, send, 'freightBuy', 'freightSell', 'freight:order:bun:-1', 'freight:order:bun:00',
    'freight:order:bun:0:0', 'freight:order:constructor:0', 'freight:order:__proto__:0', first + ' ', [first], null]) {
    t.reject(id);
    assert.throws(() => game.replay(corrupt(id)));
  }
  for (const at of [-1, 0.2, '0', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(game.step(t.s, first, at), t.s);
    assert.throws(() => game.replay(corrupt(first, at)));
  }
  t.act(first, minute);
  for (const id of [first, pack, send, 'freight:mix:1', 'freight:mix:0:0', 'freight:send:00']) {
    t.reject(id);
    assert.throws(() => game.replay(corrupt(id)));
  }
  t.act(mix, -minute);
  t.act(pack, minute);
  assert.equal(t.s.guild.last, start + minute);
  assert.equal(game.guild(t.s).amount, 12);
  t.act(send, minute);
  assert.equal(game.guild(t.s).amount, 24);
  assert.throws(() => game.replay(corrupt(send)));
  t.replay();
});
