'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./guild');
const ranks = require('./ranks');
const start = 1700000000000, minute = 60000;
const intro = 'buy wipe sell camera buy raw robot buy raw';
const bun = 'bun makeBun dough steam deliver';
const youtiao = 'bun makeYoutiao stretch fry deliver';
const breakfast = intro + ' buyBun ' + bun;
const oven = 'equip:bun:0:1', cart = 'equip:bun:1:1';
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

// Exercise legal actions and a simulated clock, including all late-game purchases.
function session(path = '', data = { v: 78, seed: 0, legacyCount: 0, muted: false, events: [], times: [] }) {
  let s = game.replay(data), now = start;
  function act(path, elapsed = 0) {
    now += elapsed;
    for (const id of path.split(' ')) {
      const next = game.step(s, id, now);
      assert.notEqual(next, s, 'Rejected ' + id + ' in ' + s.stage + ' with ' + s.cash);
      data.events.push(id);
      data.times.push(now);
      s = next;
    }
  }
  if (path) act(path);
  return {
    act, data, get s() { return s; }, get row() { return s.log.at(-1); }, get guild() { return game.guild(s); },
    view: (site = 'bun') => game.fitout(s, site),
    reject(...ids) {
      for (const id of ids) assert.equal(game.step(s, id, now + minute), s, 'Accepted ' + id);
    },
    fund(cost) {
      while (s.cash < cost + 20) act('collect', 10 * minute);
    },
    replay() {
      assert.deepEqual(game.replay(JSON.parse(JSON.stringify(data))), s);
      assert.equal(s.cash, 60 + s.log.reduce((sum, row) => sum + row.profit, 0));
      for (const row of s.log) {
        assert.ok(game.catalog[row.id]?.name, row.id);
        assert.equal(row.profit, row.got - row.paid);
      }
    }
  };
}

test('先开业，地图或本店菜单可装，一楼二选一，制作和交货中途不可改装', () => {
  const t = session(intro);
  assert.equal(t.view('missing'), null);
  t.reject(oven, cart);
  t.act('buyBun');
  assert.equal(t.view().active, false);
  t.reject(oven, cart);
  t.act(bun);
  const before = structuredClone(t.s);
  const v = t.view();
  assert.deepEqual([t.s.cash, v.slots, v.used, v.featured, v.hand, v.extra, v.rate], [90, 1, 0, 'makeBun', 0, 0, 12]);
  assert.deepEqual(v.items.map(x => [x.action, x.cost, x.hand, x.extra, x.rate, x.canPay]),
    [[oven, 45, 8, 6, 12, true], [cart, 55, 0, 0, 21, true]]);
  assert.equal(t.s.guild.gear, undefined);
  assert.deepEqual(t.s, before);
  t.act('tea');
  t.reject(oven, cart);
  t.act('back bun makeBun dough');
  t.reject(oven, cart);
  t.act('steam');
  t.reject(oven, cart);
  t.act('deliver bun ' + cart);
  assert.equal(t.s.stage, 'crafts');
  assert.equal(t.view().used, 1);
  assert.ok(t.view().items.every(x => !x.canPay && x.reason === '先扩到2楼'));
  t.reject(oven, cart, 'equip:bun:1:2', 'feature:bun:makeBun');
  t.act('upBun');
  assert.equal(t.view().slots, 2);
  t.reject(cart);
  t.act('back ' + bun + ' bun ' + oven);
  assert.equal(t.view().used, 2);
  assert.equal(t.guild.rate, 27);
  t.replay();
});

test('两侧安装与升级都留 20 周转，差 1 币不扣款，目标等级相同的重复确认无效', () => {
  for (const side of [0, 1]) {
    const t = session(breakfast + ' upBun');
    for (const level of [1, 2]) {
      const { action, cost } = t.view().items[side];
      assert.equal(cost, [45, 55][side] * level);
      const rate = t.guild.rate, short = cost + 19 - t.s.cash;
      const time = Math.ceil(short * minute / rate);
      t.act('collect', time);
      assert.equal(t.s.cash, cost + 19);
      assert.equal(t.view().items[side].reason, '还差1币');
      t.reject(action);
      t.act('collect', Math.ceil(minute / rate));
      assert.equal(t.view().items[side].canPay, true);
      t.act(action);
      assert.deepEqual([t.s.cash, t.row.id, t.row.level, t.row.paid], [20, action, level, cost]);
      t.reject(action);
    }
    t.replay();
  }
});

test('工艺加价与主打另计，切换只限本店学过的配方，免费且不改旧账', () => {
  const t = session(breakfast + ' ' + oven);
  const feature = 'feature:bun:makeYoutiao';
  t.reject(feature, 'feature:bun:makeBun', 'feature:bun:makeTea');
  t.act('bun makeYoutiao stretch back');
  t.reject(feature);
  t.act('makeYoutiao stretch fry deliver');
  assert.deepEqual([t.row.got, t.row.gearBonus, t.row.featureBonus], [51, 8, 0]);
  const { cash, log } = t.s;
  assert.deepEqual(t.view().choices.map(x => x.learned), [true, true, false, false]);
  t.act('tea');
  t.reject(feature);
  t.act('back bun ' + feature);
  assert.equal(t.s.cash, cash);
  assert.equal(t.s.log, log);
  t.reject(feature, 'feature:bun:makeEgg');
  const shop = game.business(t.s, 'bun');
  assert.deepEqual(shop.jobs.map(x => x.earn), [48, 57, 55, 58]);
  assert.deepEqual(shop.nextJobs.map(x => x.earn), [58, 67, 65, 68]);
  assert.deepEqual([shop.earn, shop.maxEarn, shop.nextEarn], [48, 58, 58]);
  assert.deepEqual(game.eastShop(t.s, 'bun'), shop);
  t.act('makeYoutiao stretch');
  assert.equal(game.craft(t.s).earn, 57);
  t.reject('feature:bun:makeBun');
  t.act('fry');
  t.reject('feature:bun:makeBun');
  t.replay();
  t.act('deliver');
  assert.deepEqual([t.row.got, t.row.gearBonus, t.row.featureBonus], [57, 8, 6]);
  t.act('feature:bun:makeBun upBun');
  assert.deepEqual(game.business(t.s, 'bun').jobs.map(x => x.earn), [64, 61, 65, 68]);
  t.replay();
});

test('代工没有设备收益，旧档已雇员工的店可直接安装，历史和旧存档前缀不变', () => {
  const commission = 'tea makeTeapot brush polish deliver';
  const legacy = { v: 76, seed: 0, events: [intro, ...Array(8).fill(commission), 'buyTea hireTea'].join(' ').split(' ') };
  const install = 'equip:tea:0:1', feature = 'feature:tea:makeTeapot';
  const before = session(intro + ' ' + commission);
  before.reject(install, feature);
  assert.equal(before.row.got, 35);
  assert.equal(before.row.gearBonus, undefined);
  const t = session('', game.fromV76(legacy, start));
  const original = structuredClone(t.s);
  assert.equal(t.view('tea').active, true);
  assert.deepEqual(t.s.milestones.ownSites, []);
  t.reject(feature);
  assert.equal(t.view('tea').featured, 'makeTeapot');
  t.act(install);
  t.reject(feature);
  assert.throws(() => game.replay({ ...t.data, legacyCount: t.data.events.length }));
  t.act(commission);
  assert.deepEqual([t.row.got, t.row.gearBonus, t.row.featureBonus], [77, 10, 7]);
  assert.deepEqual(t.s.log.slice(0, original.log.length), original.log);
  assert.equal(t.s.business.staff.tea, 'makeTeapot');
  t.replay();
});

test('揽客先按旧速率结算，驻店与商路按原顺序叠加，满仓和时钟倒退不补发', () => {
  const t = session([breakfast, ...Array(12).fill(bun), 'place0:bun route0'].join(' '));
  assert.equal(t.guild.rate, 19);
  const old = t.s;
  assert.equal(t.view().items[1].rate, 34);
  t.act(cart, 12345);
  assert.equal(t.guild.rate, 34);
  assert.equal(t.s.guild.units, 12345 * 19);
  assert.equal(old.guild.gear, undefined);
  t.act('upBun', 45678);
  const saved = 12345 * 19 + 45678 * 34;
  assert.equal(t.s.guild.units, saved);
  assert.equal(t.guild.rate, 44);
  assert.equal(t.view().items[1].rate, 59);
  t.act('equip:bun:1:2', minute);
  assert.equal(t.guild.rate, 59);
  assert.equal(t.s.guild.units, saved + minute * 44);
  const snapshot = t.s.guild;
  t.act(oven, -minute);
  assert.equal(t.s.guild.last, snapshot.last);
  assert.equal(t.s.guild.units, snapshot.units);
  const cap = t.guild.cap;
  t.act('upBun', 60 * minute);
  assert.equal(t.guild.amount, cap);
  assert.ok(t.guild.cap > cap);
  t.act('collect');
  assert.equal(t.row.got, cap);
  assert.equal(t.guild.amount, 0);
  const plan = game.preview(t.s, 0, '');
  t.act('place0:');
  assert.equal(t.guild.rate, plan.rate);
  assert.equal(t.guild.rate, Math.floor((24 + 18) * 1.1));
  t.replay();
});

test('同单材料、主打、工艺及船奖各算一次，夜单不领加价、不耗原料与船单', () => {
  const t = session([story, 'buyBun', bun, youtiao, 'bun makeSoy beans grind deliver bun makeEgg crack pan deliver',
    bun, 'hireBun', oven, 'place0:bun route0 milk makeMilk grass pail deliver'].join(' '));
  assert.equal(t.guild.order.job, 'makeBun');
  const auto = ranks.business(t.s, 'bun').auto;
  t.act('next');
  assert.deepEqual([t.row.auto, t.row.got, t.row.gearBonus, t.row.shipBonus], [true, auto, undefined, undefined]);
  assert.equal(t.s.empire.stock.milk, 1);
  assert.equal(t.guild.pending, 1);
  const base = ranks.business(t.s, 'bun'), shop = game.business(t.s, 'bun');
  const price = base.jobs[0].earn + 8 + 6 + 25;
  assert.equal(shop.jobs[0].earn, price);
  assert.equal(shop.nextJobs[0].earn, base.nextJobs[0].earn + 14);
  assert.equal(shop.nextAuto, base.nextAuto);
  assert.equal(shop.nextEarn, Math.min(...shop.nextJobs.map(x => x.earn)));
  const cash = t.s.cash;
  t.act('bun makeBun dough back makeBun dough steam');
  assert.equal(game.craft(t.s).earn, price);
  t.replay();
  t.act('deliver');
  assert.deepEqual([t.row.resource, t.row.gearBonus, t.row.featureBonus, t.row.shipBonus], ['milk', 8, 6, 25]);
  assert.equal(t.s.cash, cash + price);
  assert.equal(t.s.empire.stock.milk, 0);
  assert.equal(t.guild.pending, 0);
  t.reject('deliver');
  t.act(bun);
  assert.equal(t.row.got, price - 25 - 25);
  assert.equal(t.row.resource, null);
  assert.equal(t.row.shipBonus, undefined);
  t.replay();
});

test('拒绝伪造、重复、越级、错店和非法时间的设备事件', () => {
  const t = session([breakfast, youtiao, ...Array(6).fill(bun), 'upBun', oven].join(' '));
  assert.equal(t.view().items[0].canPay, true);
  for (const id of [oven, 'equip:bun:0', 'equip:bun:0:3', 'equip:bun:1:2', 'equip:bun:1:01',
    'equip:bun:2:1', 'equip:bun:1:1:1', 'equip:bun:1:1 ', 'equip:__proto__:0:1', 'equip:constructor:0:1',
    'equip:tea:1:1', 'feature:bun:makeBun', 'feature:bun:makeSoy', 'feature:bun:makeTea',
    'feature:bun:makeYoutiao:', 'feature:tea:makeYoutiao', 'feature:bun:constructor', null, {}]) {
    t.reject(id);
    assert.throws(() => game.replay({ ...t.data, times: t.data.times.concat(start), events: t.data.events.concat(id) }));
  }
  for (const time of [-1, 1.2, '0', NaN, Infinity]) {
    assert.equal(game.step(t.s, cart, time), t.s);
    assert.throws(() => game.replay({ ...t.data, events: t.data.events.concat(cart), times: t.data.times.concat(time) }));
  }
  t.replay();
});

test('十店从零接手，二十台设备逐级装满，全部 31 道手艺按主打成交且整档可回放', () => {
  const t = session(story);
  const { finalOwned, finalStaff, balance } = t.s.empire;
  t.act(['buyBun', bun, youtiao, 'hireBun next'].join(' '));
  const names = new Set(), delivered = new Set();
  for (const [n, site] of game.businessSites.entries()) {
    const listing = game.business(t.s, site);
    if (!listing.owned) {
      t.fund(listing.price);
      t.act(listing.action);
      const work = listing.jobs[0];
      t.act([site, work.id, ...work.items.map(x => x.id), 'deliver'].join(' '));
    }
    const first = n % 2, second = 1 - first;
    const spec = t.view(site);
    assert.ok(spec.active);
    assert.equal(spec.featured, listing.jobs[0].id);
    assert.deepEqual(spec.items.map(x => x.cost), [45 + n * 20, 55 + n * 25]);
    const initialRate = spec.rate;
    const install = side => {
      const offer = t.view(site).items[side], target = offer.level + 1;
      const cost = spec.items[side].cost * target;
      assert.equal(offer.cost, cost);
      t.fund(cost);
      const before = t.s;
      const plan = t.view(site).items[side];
      assert.ok(plan.canPay && !plan.reason);
      t.act(plan.action);
      const result = t.view(site);
      assert.deepEqual([t.row.paid, t.row.site, t.row.level, before.cash - t.s.cash], [cost, site, target, cost]);
      assert.deepEqual([result.hand, result.extra, result.rate], [plan.hand, plan.extra, plan.rate]);
      assert.equal(result.items[side].level, target);
      assert.equal(game.fitout(before, site).items[side].level, target - 1);
      t.reject(plan.action);
      names.add(offer.name);
    };
    install(first);
    assert.ok(t.view(site).items.every(x => x.reason === '先扩到2楼'));
    for (const level of [2, 3]) {
      const shop = game.business(t.s, site);
      t.fund(shop.cost);
      t.act(shop.action);
      assert.deepEqual(game.business(t.s, site).jobs, shop.nextJobs);
      if (level === 2) install(second);
      install(first);
      install(second);
      if (level === 2) assert.ok(t.view(site).items.every(x => x.reason === '先扩到3楼'));
    }
    const full = t.view(site);
    assert.deepEqual([full.slots, full.used, full.hand, full.extra, full.rate],
      [2, 2, 3 * (8 + 2 * n), 3 * (6 + n), initialRate + 12 + 3 * (9 + 2 * n)]);
    assert.ok(full.items.every(x => x.level === 3 && !x.canPay && !x.cost && x.action === null && x.reason === '已满级'));
    for (const work of listing.jobs) {
      const path = [site, work.id, ...work.items.map(x => x.id)].join(' ');
      if (work.id !== t.view(site).featured) {
        t.act(path + ' deliver');
        assert.deepEqual([t.row.gearBonus, t.row.featureBonus], [full.hand, 0]);
        t.act('feature:' + site + ':' + work.id);
      }
      const baseline = ranks.business(t.s, site).jobs.find(x => x.id === work.id);
      const expected = baseline.earn + full.hand + full.extra;
      const quote = game.business(t.s, site).jobs.find(x => x.id === work.id);
      assert.equal(quote.earn, expected);
      assert.equal(quote.auto, baseline.auto);
      t.act(path);
      assert.equal(game.craft(t.s).earn, expected);
      t.act('deliver');
      assert.deepEqual([t.row.got, t.row.gearBonus, t.row.featureBonus], [expected, full.hand, full.extra]);
      delivered.add(work.id);
    }
  }
  assert.equal(names.size, 20);
  assert.equal(delivered.size, 31);
  assert.equal(t.s.log.filter(row => row.id.startsWith('equip:')).length, 60);
  assert.equal(t.guild.rate, t.guild.sites.reduce((sum, x) => sum + t.view(x.id).rate, 0));
  assert.deepEqual([t.s.empire.finalOwned, t.s.empire.finalStaff, t.s.empire.balance], [finalOwned, finalStaff, balance]);
  t.replay();
});
test('首单从油条开始，试装默认主打已学会的油条，改为包子必须先亲手交货', () => {
  const t = session(intro + ' buyBun ' + youtiao);
  assert.equal(t.view().featured, 'makeYoutiao');
  t.act(oven);
  t.reject('feature:bun:makeBun');
  t.act(youtiao);
  assert.equal(t.row.got, 57);
  t.act(bun);
  assert.equal(t.row.got, 48);
  t.act('feature:bun:makeBun ' + bun);
  assert.equal(t.row.got, 54);
  t.replay();
});
