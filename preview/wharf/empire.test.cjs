'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const old = require('./wharf');
const g = require('./empire');
const d1 = 'buy wipe sell camera buy fix sell robot buy sell';
const d2 = 'task snack buy good0 good1 sell';
const opening = [
  d1, 'next', d2, 'next task job1 buy sell buy good0 good1 sell next task good0 good2 confirm',
  'next task skip next task lens spot2 spot1 spot0 next task light0 light1 light2 light3 light4 celebrate',
  'next tvBuy signal tvSell next task lift stock0 stock1 next task shift2 wipe next task windWindow',
  'next task base0 pick0 consign wait hammer next task repair hang next task seat2 seat0 seat1 pull',
  'next task bell axle next task gearSmall next task teaSeat next task photoCard',
  'next task mount ring next task routeGuests next task sail next'
].join(' ');
const save = (path = '') => ({ v: 74, seed: 0, events: path ? path.split(' ') : [], muted: false });
const market = () => g.replay(save(opening));
const workers = 'upBun upBun upFlower upFlower upNoodle upNoodle';
const investment = [
  'task basket lid next task bunCart next task rose ribbon next task flowerCase',
  'next task pot sticks next task noodleSign next task bunBox flowerBox noodleBox', workers,
  'next task sickle mill next task grass pail next task water apple'
].join(' ');
function blocked(s, ...events) {
  for (const id of events) assert.equal(g.step(s, id), s, id + ' in ' + s.stage + ' day ' + s.day);
}
function play(s, path, data) {
  for (const id of path.split(' ')) {
    const next = g.step(s, id);
    assert.notEqual(next, s, 'Rejected ' + id + ' in ' + s.stage + ' day ' + s.day);
    if (data) {
      data.events.push(id);
      assert.deepEqual(g.replay(data), next);
    }
    s = next;
  }
  return s;
}
function ledger(s) {
  assert.equal(s.cash, 60 + s.log.reduce((n, row) => n + row.profit, 0));
  assert.ok(s.cash >= 0);
  for (const row of s.log) {
    assert.ok(g.catalog[row.id], row.id);
    assert.equal(row.profit, row.got - row.paid);
  }
}

test('the first-day breakfast is optional, cancellable and paid at most once', () => {
  const data = save();
  const first = play(g.fresh(), 'buy wipe sell', data);
  blocked(first, 'bun', 'flower', 'noodle', 'upBun');
  const map = play(first, 'camera buy fix sell robot buy sell', data);
  assert.ok(g.canEast(map, 'bun'));
  assert.deepEqual(play(map, 'bun dough back', data), map);
  const order = play(map, 'bun', data);
  assert.deepEqual(g.eastOrder(order).choices.map(x => x.id), ['dough']);
  blocked(order, 'steam', 'upBun', 'next');
  const sample = play(order, 'dough steam', data);
  blocked(sample, 'steam', 'bun', 'upBun');
  assert.deepEqual([sample.cash, sample.empire.sample, sample.empire.levels.bun], [190, true, 0]);
  for (const s of [map, sample]) {
    const morning = play(s, 'next');
    assert.deepEqual(morning.empire.levels, { bun: 1, flower: 0, noodle: 0 });
    const two = play(morning, 'bun dough steam bun dough steam');
    assert.equal(g.net(two), 80);
    blocked(two, 'next', 'flower', 'noodle', 'wheat');
    assert.equal(play(two, d2).done, true);
  }
});

test('upgrade reserve, previews and one credit per employee after closing the prior day', () => {
  const data = save(d1 + ' next');
  const s = g.replay(data);
  assert.equal(g.eastShop(s, 'bun').reserve, 250);
  blocked(s, 'upBun', 'upFlower');
  const work = play(s, Array(6).fill('bun dough steam').join(' ') + ' bun dough', data);
  const preview = g.eastShop(work, 'bun');
  assert.deepEqual([preview.cost, preview.nextEarn, preview.nextAuto], [120, 50, 0]);
  const upgraded = play(work, 'upBun', data);
  assert.deepEqual(g.eastOrder(upgraded).picked, ['dough']);
  blocked(upgraded, 'upBun', 'upFlower');
  const rich = play(upgraded, 'steam ' + Array(4).fill('bun dough steam').join(' '), data);
  assert.equal(g.eastShop(rich, 'bun').nextAuto, 40);
  const staffed = play(rich, 'upBun ' + d2, data);
  assert.equal(g.eastIncome(staffed), 40);
  assert.equal(staffed.log.filter(r => r.auto).length, 0);
  blocked(staffed, 'upBun', 'autoBun');
  const tomorrow = play(staffed, 'next', data);
  assert.equal(tomorrow.dayStart, staffed.cash);
  assert.equal(tomorrow.history.at(-1).cash, staffed.cash);
  assert.equal(g.net(tomorrow), 40);
  assert.deepEqual(tomorrow.log.at(-1), { id: 'autoBun', paid: 0, got: 40, profit: 40, site: 'bun', day: 3, auto: true });
  blocked(tomorrow, 'next', 'autoBun');
  ledger(tomorrow);
});

test('past V7.4 sandbox nights remain legal and paid work survives without skipping the new story', () => {
  for (const tail of ['shop wipe', 'shop wipe next shop', 'camera buy raw next tea buy',
    'shop wipe next staff buy sell next rehang grocery hang shop', 'staff buy sell next store buy']) {
    const data = save(opening + ' ' + tail);
    const previous = old.replay(data);
    const s = g.replay(data);
    assert.equal(s.day, previous.day);
    assert.equal(s.empire.day, 22);
    assert.equal(s.done, false);
    for (const key of ['cash', 'dayStart', 'stage', 'order', 'packed', 'visited', 'log', 'bridge', 'wharf']) {
      assert.deepEqual(s[key], previous[key], key);
    }
    blocked(s, 'next');
    const finish = { assistWipe: 'wipe', assistSort: 'pack' + g.packList(s)[1], clean: 'wipe sell', sort: 'good2 good3 sell' };
    const map = s.stage === 'map' ? s : play(s, finish[s.stage], data);
    ledger(map);
    blocked(map, 'next');
    assert.equal(g.empireTask(map).site, 'bun');
    const first = play(map, 'task basket lid next', data);
    assert.deepEqual([first.day, first.empire.day], [previous.day + 1, 23]);
    assert.equal(first.history.length, previous.day);
  }
});

test('story steps survive detours, ordinary work never skips a day, and opening unlocks persist', () => {
  const data = save();
  const s = play(g.fresh(), opening, data);
  assert.deepEqual(s.empire.levels, { bun: 1, flower: 1, noodle: 1 });
  assert.equal(s.cash, 890);
  assert.equal(g.empireTask(s).site, 'bun');
  blocked(s, 'lid', 'wheat', 'milk', 'fruit', 'next');
  const work = play(s, 'task basket back bun dough steam staff buy sell shop wipe camera buy raw', data);
  assert.equal(work.done, false);
  blocked(work, 'next');
  const resumed = play(work, 'task', data);
  assert.deepEqual(g.empireTask(resumed).picked, ['basket']);
  blocked(resumed, 'basket', 'bun', 'next', 'upFlower');
  const done = play(resumed, 'lid upBun upBun bun dough steam', data);
  assert.ok(g.canNext(done));
  blocked(done, 'lid', 'task', 'upBun');
  ledger(done);
});

test('supplies belong to one shop, survive cancellations, and can be replenished by hand', () => {
  const data = save(opening);
  const s = play(g.replay(data), investment, data);
  assert.deepEqual(s.empire.stock, { wheat: 1, milk: 1, fruit: 1 });
  assert.equal(g.eastIncome(s), 150);
  blocked(s, 'wheat', 'milk', 'fruit');
  const done = play(s, 'bun dough back bun dough steam', data);
  assert.deepEqual(done.empire.stock, { wheat: 1, milk: 0, fruit: 1 });
  assert.equal(done.cash - s.cash, 100);
  const again = play(done, 'bun dough steam', data);
  assert.equal(again.cash - done.cash, 75);
  assert.deepEqual(play(again, 'milk grass back'), again);
  const full = play(again, 'milk grass pail', data);
  blocked(full, 'milk', 'pail');
  assert.deepEqual(full.empire.stock, s.empire.stock);
  const free = play(full, 'next task milkDeal next task fruitDeal next task wheatDeal next task supply next', data);
  assert.equal(free.empire.finalIncome, 240);
  assert.equal(g.net(free), 240);
  assert.equal(free.empire.finalDay, 35);
  assert.equal(free.empire.balance, free.dayStart);
  assert.deepEqual(free.empire.finalLevels, { bun: 3, flower: 3, noodle: 3 });
  assert.deepEqual(free.empire.stock, full.empire.stock);
  blocked(free, 'next', 'task', 'supply');
  const later = play(free, 'flower rose ribbon next noodle pot sticks next', data);
  assert.equal(later.empire.day, 36);
  assert.equal(later.day, 38);
  assert.equal(later.history.length, 35);
  assert.equal(later.empire.balance, free.dayStart);
  ledger(later);
});

test('delegating an idle postgame day pays once per staffed shop without consuming stock', () => {
  const finale = 'next task milkDeal next task fruitDeal next task wheatDeal next task supply';
  const data = save([opening, investment, finale].join(' '));
  const ending = g.replay(data);
  const empty = play(market(), investment.replace(workers + ' ', '') + ' ' + finale + ' next');
  const today = play(ending, 'next', data);
  const sale = play(today, 'bun dough steam');
  assert.ok(g.canNext(sale));
  for (const unavailable of [play(market(), 'upBun upBun'), ending, empty, sale, play(today, 'bun dough'),
    play(today, 'shop'), play(today, 'shop wipe'), play(today, 'camera buy raw')]) {
    assert.equal(g.canDelegate(unavailable), false);
    blocked(unavailable, 'delegate');
  }
  assert.ok(g.canDelegate(today));
  blocked(today, 'next');
  const tomorrow = play(today, 'delegate', data);
  assert.deepEqual([tomorrow.day, tomorrow.dayStart, tomorrow.cash], [37, today.cash, today.cash + 240]);
  assert.deepEqual(tomorrow.empire.stock, today.empire.stock);
  assert.equal(tomorrow.empire.balance, ending.cash);
  assert.deepEqual(tomorrow.log.slice(today.log.length).map(r => [r.day, r.site, r.profit]),
    [[37, 'bun', 70], [37, 'flower', 80], [37, 'noodle', 90]]);
  blocked(tomorrow, 'next', 'supply', 'autoBun');
  const later = play(tomorrow, 'delegate bun dough steam next', data);
  assert.equal(later.day, 39);
  assert.equal(later.log.filter(r => r.auto && r.day === 39).length, 3);
  ledger(later);
});

test('all 128 sales, investment, supply and finale combinations retain their distinct benefits', () => {
  const start = market();
  for (let mask = 0; mask < 128; mask++) {
    const [b, f, n, m, a, w, fair] = [1, 2, 4, 8, 16, 32, 64].map(bit => !!(mask & bit));
    const path = [
      'basket lid', b ? 'bunCart' : 'bunSell', 'rose ribbon', f ? 'flowerCase' : 'flowerSell',
      'pot sticks', n ? 'noodleSign' : 'noodleSell', 'bunBox flowerBox noodleBox ' + workers,
      'sickle mill', 'grass pail', 'water apple', m ? 'milkDeal' : 'milkSell',
      a ? 'fruitDeal' : 'fruitSell', w ? 'wheatDeal' : 'wheatSell', fair ? 'fair' : 'supply'
    ];
    const final = play(start, 'task ' + path.join(' next task '));
    assert.ok(g.canNext(final));
    blocked(final, 'task', 'supply', 'fair', 'back');
    const hand = [b, f, n], contracts = [m, a, w];
    for (const [i, site] of ['bun', 'flower', 'noodle'].entries()) {
      const shop = g.eastShop(final, site);
      assert.equal(shop.earn, 40 + 10 * i + 20 + 15 * hand[i] + 25 + 20 * fair);
      assert.equal(shop.auto, 40 + 10 * i + 20 * contracts[i] + (fair ? 0 : 10));
    }
    const sales = 90 * !b + 110 * !f + 130 * !n + 120 * !m + 140 * !a + 160 * !w;
    const priorIncome = 7 * 150 + 60 * m + 40 * a + 20 * w;
    assert.equal(final.cash, start.cash + 360 - 1080 + sales + priorIncome);
    assert.equal(final.history.reduce((sum, row) => sum + row.net, 60), final.cash);
    const later = play(final, 'next');
    assert.equal(later.cash, final.cash + g.eastIncome(final));
    ledger(later);
  }
});

test('malformed saves and impossible events stay rejected after adding the compatible prefix', () => {
  for (const data of [null, {}, { ...save(), v: 75 }, { ...save(), seed: -1 }, { ...save(), muted: 1 },
    save('bun'), save('buy buy'), save(d1 + ' bun steam'), save(opening + ' next'),
    save(opening + ' task basket back shop wipe next'), save(opening + ' task basket lid lid'),
    save(opening + ' upBun upBun upBun'), save(opening + ' bun dough steam next')]) {
    assert.throws(() => g.replay(data));
  }
});
