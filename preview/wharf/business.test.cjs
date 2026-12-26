'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const g = require('./business');
const old = require('./empire');

const first = 'buy wipe sell camera buy fix sell robot buy sell';
const bun = 'bun makeBun dough steam deliver';
const tea = 'tea makeTea leaves pour deliver';
const robot = 'robot makeRobot gear wind deliver';
const week = [
  first, 'next task snack buy good0 good1 sell next task job1 buy sell buy good0 good1 sell',
  'next task good0 good2 confirm next task skip next task lens spot2 spot1 spot0 next'
].join(' ');
const campaign = [
  week, 'task light0 light1 light2 light3 light4 celebrate',
  'next tvBuy signal tvSell next task lift stock0 stock1 next task shift2 wipe next task windWindow',
  'next task base0 pick0 consign wait hammer next task repair hang next task seat2 seat0 seat1 pull',
  'next task bell axle next task gearSmall next task teaSeat next task photoCard',
  'next task mount ring next task routeGuests next task sail next'
].join(' ');
const late = [
  'task basket lid next task bunCart next task rose ribbon next task flowerCase',
  'next task pot sticks next task noodleSign next task bunBox flowerBox noodleBox',
  'next task sickle mill next task grass pail next task water apple',
  'next task milkDeal next task fruitDeal next task wheatDeal next task supply'
].join(' ');
const save = (path = '') => ({ v: 76, seed: 0, events: path ? path.split(' ') : [], muted: false });
const map = () => g.replay(save(first));
const blocked = (s, ...events) => {
  for (const id of events) assert.equal(g.step(s, id), s, 'Unexpected ' + id + ' in ' + s.stage);
};
function play(s, path, data) {
  for (const id of path.split(' ')) {
    const next = g.step(s, id);
    assert.notEqual(next, s, 'Rejected ' + id + ' in ' + s.stage + ' day ' + s.day);
    assert.ok(next.cash >= 0);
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
  for (const row of s.log) {
    assert.ok(g.catalog[row.id], row.id);
    assert.equal(row.profit, row.got - row.paid);
  }
}

test('on the leanest opening all ten sites can be browsed and two bun sales fund a first hire', () => {
  const two = play(g.fresh(), 'buy wipe sell camera buy raw');
  blocked(two, 'bun', 'buyBun', 'shop', 'wheat', 'tea');
  const s = play(two, 'robot buy raw');
  assert.equal(s.cash, 130);
  for (const site of g.businessSites) {
    assert.ok(g.canBrowse(s, site));
    const inside = play(s, site);
    assert.equal(inside.stage, 'crafts');
    assert.equal(inside.business.site, site);
    const spec = g.business(inside, site);
    assert.equal(spec.open, g.street.includes(site));
    if (!spec.open) blocked(inside, ...spec.jobs.map(x => x.id));
    assert.deepEqual(play(inside, 'back'), s);
  }
  blocked(s, 'buyTea', 'hireBun', 'upBun');
  const breakfast = play(s, 'bun buyBun');
  assert.equal(breakfast.cash, 50);
  blocked(breakfast, 'buyBun', 'hireBun', 'buyTea', 'upBun');
  const once = play(breakfast, 'makeBun dough steam deliver');
  blocked(once, 'hireBun');
  const hired = play(once, bun + ' hireBun');
  assert.deepEqual([hired.cash, g.eastIncome(hired), hired.business.staff.bun], [30, 20, 'makeBun']);
  assert.equal(g.business(hired, 'bun').level, 1);
  ledger(hired);
});

test('making, cancellation, customer delivery and first-time teaching survive every save', () => {
  const data = save(first);
  const owner = play(map(), 'buyBun bun', data);
  assert.deepEqual(play(owner, 'makeEgg crack back', data), owner);
  const started = play(owner, 'makeBun dough', data);
  blocked(started, 'dough', 'deliver', 'next', 'buyTea', 'hireBun', 'makeEgg');
  const order = play(started, 'steam', data);
  assert.equal(order.stage, 'customer');
  assert.deepEqual(order.log, owner.log);
  assert.equal(order.cash, owner.cash);
  assert.deepEqual(g.craft(order).picked, ['dough', 'steam']);
  assert.equal(g.craft(order).learned, false);
  blocked(order, 'back', 'next', 'steam', 'task', 'hireBun');
  const paid = play(order, 'deliver', data);
  assert.equal(paid.cash - order.cash, 40);
  blocked(paid, 'deliver');
  const again = play(paid, 'bun makeBun', data);
  assert.equal(g.craft(again).learned, true);
  const repeated = play(again, 'dough steam deliver', data);
  assert.deepEqual(repeated.business.learned, ['makeBun']);
  ledger(repeated);
});

test('all 31 crafts use real deliveries and increasing shop prices buy higher manual and staff income', () => {
  let s = map(), previous = null;
  const seen = new Set();
  for (const site of g.businessSites) {
    const listing = g.business(s, site);
    while (s.cash < listing.price + 20) s = play(s, tea);
    const paid = play(s, listing.action);
    assert.equal(s.cash - paid.cash, listing.price);
    s = paid;
    const spec = g.business(s, site);
    assert.equal(spec.level, 1);
    assert.equal(spec.open, true);
    assert.equal(spec.auto, 0);
    assert.ok(spec.jobs.length >= 3 && spec.jobs.length <= 5);
    for (const row of spec.jobs) {
      assert.ok(!seen.has(row.id));
      seen.add(row.id);
      assert.ok(row.items.length === 2 || row.items.length === 3);
      const order = play(s, [site, row.id, ...row.items.map(x => x.id)].join(' '));
      assert.equal(order.stage, 'customer');
      assert.equal(order.cash, s.cash);
      const quoted = g.craft(order);
      const sold = play(order, 'deliver');
      assert.equal(sold.cash - s.cash, quoted.earn);
      assert.equal(sold.log.at(-1).id, row.id);
      s = sold;
    }
    // Compare like with like once any single-use farm delivery has been consumed.
    const base = g.business(s, site);
    if (previous) {
      assert.ok(base.price > previous.price && base.hireCost > previous.hireCost);
      assert.ok(base.jobs[0].auto > previous.jobs[0].auto);
      assert.ok(base.jobs[0].earn > previous.jobs[0].earn);
    }
    previous = base;
    while (s.cash < spec.hireCost + 20) s = play(s, bun);
    s = play(s, spec.hire);
    assert.ok(g.business(s, site).auto > 0);
    blocked(s, spec.hire);
  }
  assert.equal(seen.size, 31);
  assert.equal(s.business.owned.length, 10);
  assert.equal(s.business.learned.length, 31);
  const ratio = previous.price / g.business(s, 'bun').price;
  assert.ok(ratio >= 9 && ratio <= 12);
  const next = play(s, 'next');
  assert.equal(next.cash - s.cash, g.eastIncome(s));
  assert.equal(new Set(next.log.filter(x => x.auto).map(x => x.site)).size, 10);
  ledger(next);
});

test('level three has no automatic hire and employees only run a learned job at their own store', () => {
  const data = save(first);
  const trained = play(map(), 'buyBun ' + Array(6).fill(bun).join(' ') + ' upBun upBun', data);
  assert.deepEqual([trained.business.levels.bun, g.eastIncome(trained)], [3, 0]);
  assert.equal(play(trained, 'next').cash, trained.cash);
  blocked(trained, 'upBun', 'useEgg', 'useBun', 'hireTea');
  const hired = play(trained, 'hireBun', data);
  blocked(hired, 'hireBun', 'useBun', 'useEgg');
  assert.equal(g.eastIncome(hired), 30);
  const egg = play(hired, 'bun makeEgg crack pan deliver', data);
  assert.equal(egg.business.staff.bun, 'makeBun');
  const assigned = play(egg, 'bun useEgg back', data);
  assert.equal(g.eastIncome(assigned), 35);
  blocked(assigned, 'useEgg', 'useRobot');
  const next = play(assigned, 'next', data);
  assert.deepEqual(next.log.at(-1), { id: 'autoBun', site: 'bun', day: 2, got: 35, paid: 0,
    profit: 35, auto: true, job: 'makeEgg' });
  assert.equal(next.business.levels.bun, 3);
  blocked(next, 'autoBun', 'next', 'delegate');
  ledger(next);
});

test('a player with 20 left can earn the TV and rent without losing work or making a second payment', () => {
  const s = play(g.fresh(), week + ' buyBun buyFlower upBun task light0 light1 light2 light3 light4 celebrate next');
  assert.deepEqual([s.day, s.stage, s.cash], [8, 'tvBuy', 20]);
  blocked(s, 'tvBuy');
  const tuner = play(s, 'back ' + tea + ' ' + tea + ' task tvBuy');
  assert.deepEqual([tuner.stage, tuner.cash], ['tune', 20]);
  const shutter = play(tuner, 'back task signal tvKeep next task');
  blocked(shutter, 'lift', 'next');
  const stall = play(shutter, 'back ' + robot + ' ' + robot + ' task lift stock0 back');
  assert.equal(stall.cash, 0);
  blocked(stall, 'next');
  const done = play(stall, tea + ' task stock1');
  assert.equal(done.cash, 30);
  assert.equal(done.log.filter(x => x.id === 'lift').length, 1);
  assert.ok(g.canNext(done));
  ledger(done);
});

test('all 35 story days remain playable without free shops, staff, or an obligatory purchase', () => {
  const data = save();
  const end = play(g.fresh(), campaign + ' ' + late, data);
  assert.equal(end.day, 35);
  assert.deepEqual(end.business.owned, []);
  assert.deepEqual(end.empire.finalLevels, { bun: 0, flower: 0, noodle: 0 });
  assert.deepEqual([end.empire.finalIncome, end.empire.finalStaff, end.empire.finalOwned], [0, 0, 0]);
  assert.equal(end.history.length, 35);
  assert.equal(end.history.reduce((cash, row) => cash + row.net, 60), end.cash);
  const free = play(end, 'next', data);
  blocked(free, 'next', 'delegate');
  for (const id of ['bun', 'noodle', 'flower']) assert.equal(g.canWork(free, id), false);
  for (const id of ['wheat', 'milk', 'fruit', 'shop']) assert.equal(g.canWork(free, id), true);
  ledger(free);
});

test('warehouse stock, story bonuses, bridge signs and delegation apply once and at the correct point', () => {
  const s = play(g.fresh(), campaign + ' buyBun ' + bun + ' hireBun ' + late);
  assert.equal(s.empire.finalIncome, 50);
  const free = play(s, 'next');
  assert.equal(g.net(free), 50);
  const delegated = play(free, 'delegate');
  assert.equal(delegated.cash - free.cash, 50);
  assert.equal(delegated.day, 37);
  assert.deepEqual(delegated.empire.stock, { wheat: 1, milk: 1, fruit: 1 });
  assert.equal(g.business(delegated, 'shop').jobs[0].earn, 110);
  const order = play(delegated, 'rehang grocery hang bun makeBun dough steam');
  assert.equal(g.business(order, 'shop').jobs[0].earn, 90);
  assert.equal(order.empire.stock.milk, 1);
  assert.equal(g.craft(order).earn, 80);
  const sold = play(order, 'deliver');
  assert.equal(sold.empire.stock.milk, 0);
  assert.equal(sold.cash - order.cash, 80);
  blocked(sold, 'delegate', 'deliver');
  const supplied = play(sold, 'milk makeMilk grass pail deliver');
  assert.equal(supplied.empire.stock.milk, 1);
  assert.equal(g.net(play(supplied, 'next')), 50);
  ledger(supplied);
});

test('V7.6 starts fresh and never replays a prior save or accepts forged receipts and hires', () => {
  const legacy = { ...save(campaign), v: 74 };
  assert.equal(old.replay(legacy).day, 22);
  for (const data of [legacy, { ...legacy, v: 75 }, null, {}, { ...save(), seed: -1 }, { ...save(), muted: 0 },
    save('buy buy'), save(first + ' bun makeBun'), save(first + ' upBun'), save(first + ' autoBun'),
    save(first + ' buyBun hireBun'), save(first + ' buyBun bun makeBun deliver'), save(first + ' ' + tea + ' deliver')]) {
    assert.throws(() => g.replay(data));
  }
});
