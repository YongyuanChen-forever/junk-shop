'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const old = require('./business');
const g = require('./ranks');

const first = 'buy wipe sell camera buy fix sell robot buy sell';
const bun = 'bun makeBun dough steam deliver';
const egg = 'bun makeEgg crack pan deliver';
const tea = 'tea makeTea leaves pour deliver';
const wheat = 'wheat makeWheat sickle mill deliver';
const plane = 'robot makeToyPlane wing propeller deliver';
const week = [
  'next task snack buy good0 good1 sell next task job1 buy sell buy good0 good1 sell',
  'next task good0 good2 confirm next task skip next task lens spot2 spot1 spot0 next'
].join(' ');
const lights = 'task light0 light1 light2 light3 light4 celebrate';
const film = [
  'next tvBuy signal tvSell next task lift stock0 stock1 next task shift2 wipe next task windWindow',
  'next task base0 pick0 consign wait hammer next task repair hang next task seat2 seat0 seat1 pull'
].join(' ');
const sail = [
  'next task bell axle next task gearSmall next task teaSeat next task photoCard',
  'next task mount ring next task routeGuests next task sail'
].join(' ');
const festival = [
  'next task basket lid next task bunCart next task rose ribbon next task flowerCase',
  'next task pot sticks next task noodleSign next task bunBox flowerBox noodleBox'
].join(' ');
const farms = [
  'next task sickle mill next task grass pail next task water apple',
  'next task milkDeal next task fruitDeal next task wheatDeal next task supply'
].join(' ');
const campaign = [first, week, lights, film, sail, festival, farms].join(' ');
const save = (path = '') => ({ v: 77, seed: 0, events: path ? path.split(' ') : [], muted: false, legacyCount: 0 });
const legacy = path => ({ v: 76, seed: 0, events: path.split(' '), muted: true });
const repeat = (path, n) => Array(n).fill(path).join(' ');
const blocked = (s, ...actions) => {
  for (const id of actions) assert.equal(g.step(s, id), s, 'Accepted ' + id + ' on day ' + s.day);
};
function play(s, path, data) {
  for (const id of path.split(' ')) {
    const next = g.step(s, id);
    assert.notEqual(next, s, 'Rejected ' + id + ' in ' + s.stage + ' on day ' + s.day);
    assert.ok(next.cash >= 0);
    if (data) {
      data.events.push(id);
      assert.deepEqual(g.replay(data), next);
    }
    s = next;
  }
  return s;
}
function check(s, level, nextSites) {
  const r = g.rank(s);
  assert.equal(r.level, level);
  assert.equal(r.title, ['', '旧货摊主', '街坊帮手', '小店掌柜', '河街掌柜', '桥头合伙人', '渡口东家', '商会理事'][level]);
  assert.deepEqual(r.nextSites, nextSites);
  assert.equal(!!r.need, level < 7);
  for (const [i, site] of g.businessSites.entries()) {
    const shop = g.business(s, site);
    assert.equal(shop.requiredRank, [2, 3, 4, 4, 5, 5, 6, 6, 7, 7][i]);
    assert.equal(shop.eligible, shop.owned || level >= shop.requiredRank);
    if (!shop.eligible) {
      assert.equal(shop.canBuy, false);
      blocked(s, shop.action);
    }
  }
}

test('three valid openings unlock only breakfast, and a completed handover unlocks the tea shop', () => {
  const two = play(g.fresh(), 'buy wipe sell camera buy raw');
  check(two, 1, ['bun']);
  for (const [start, cash] of [['buy wipe sell camera buy raw robot buy raw', 130], [first, 150],
    ['buy wipe sell robot buy fix sell camera buy sell', 160]]) {
    const s = g.replay(save(start));
    assert.equal(s.cash, cash);
    check(s, 2, ['tea']);
    const ready = play(s, 'bun buyBun makeBun dough steam');
    check(ready, 2, ['tea']);
    assert.equal(ready.cash, cash - 80);
    const sold = play(ready, 'deliver');
    check(sold, 3, ['wheat', 'flower']);
    assert.equal(sold.cash, cash - 40);
    assert.equal(g.business(sold, 'tea').canBuy, false);
    blocked(sold, 'deliver');
    if (cash === 130) {
      assert.equal(play(sold, bun + ' hireBun next').cash, 50);
      assert.equal(play(sold, repeat(bun, 3) + ' buyTea').cash, 50);
    }
    if (cash === 150) {
      assert.equal(g.business(sold, 'bun').hireCost + 20 - sold.cash, 10);
      assert.equal(g.business(sold, 'tea').price + 20 - sold.cash, 70);
    }
  }
});

test('repetition, commissioned work, later ownership and automatic receipts cannot fake distinct personal deliveries', () => {
  const rich = g.replay(save([first, repeat(plane, 50), tea].join(' ')));
  check(rich, 2, ['tea']);
  assert.ok(rich.cash > 900);
  assert.deepEqual(g.rank(rich).progress.ownJobs, []);
  const counter = play(rich, 'shop');
  blocked(counter, 'buyShop', 'makeWatch');
  assert.equal(g.business(counter, 'shop').canBuy, false);
  const one = play(rich, ['buyBun', repeat(bun, 50), 'buyTea hireTea', week, lights].join(' '));
  check(one, 3, ['wheat', 'flower']);
  const p = g.rank(one).progress;
  assert.equal(p.employeeIncome, true);
  assert.deepEqual(p.ownJobs, ['makeBun']);
  assert.deepEqual(p.ownSites, ['bun']);
  const second = play(one, 'next back ' + tea);
  check(second, 4, ['milk', 'fruit']);
  assert.deepEqual(g.rank(second).progress.ownSites, ['bun', 'tea']);
});

test('all seven ranks follow actual completions and remember milestones earned in advance on either branch', () => {
  for (const other of [false, true]) {
    const data = save();
    let s = g.fresh();
    const act = path => { s = play(s, path, data); };
    act([first, 'buyBun', bun, egg, 'hireBun', other ? week.replace('lens', 'lantern') : week].join(' '));
    check(s, 3, ['wheat', 'flower']);
    assert.ok(g.rank(s).progress.employeeIncome);
    act(lights);
    check(s, 4, ['milk', 'fruit']);
    act('next back buyWheat ' + wheat + ' task');
    assert.ok(g.rank(s).progress.material);
    act((other ? film.replace('tvSell', 'tvKeep') : film).split(' ').slice(1, -1).join(' '));
    check(s, 4, ['milk', 'fruit']);
    act('pull');
    check(s, 5, ['noodle', 'camera']);
    act((other ? sail.replace('gearSmall', 'gearBig').replace('routeGuests', 'routeGoods') : sail).split(' ').slice(0, -1).join(' '));
    check(s, 5, ['noodle', 'camera']);
    act('sail');
    check(s, 6, ['robot', 'shop']);
    act(festival.split(' ').slice(0, -1).join(' '));
    check(s, 6, ['robot', 'shop']);
    act('noodleBox');
    check(s, 7, []);
    act(farms);
    assert.deepEqual([s.empire.finalLevel, s.empire.finalTitle], [7, '商会理事']);
    assert.equal(s.cash, 60 + s.log.reduce((n, row) => n + row.profit, 0));
  }
});

test('no staff or ownership needed for day 35, late hires need a real first income and the photo stays historical', () => {
  const end = g.replay(save(campaign));
  assert.equal(end.cash, old.replay(legacy(campaign)).cash);
  assert.deepEqual([end.empire.finalOwned, end.empire.finalStaff, end.empire.finalTitle], [0, 0, '街坊帮手']);
  check(end, 2, ['tea']);
  assert.equal(g.rank(end).progress.material, false);
  const hired = play(end, ['next buyBun', bun, egg, 'hireBun'].join(' '));
  check(hired, 4, ['milk', 'fruit']);
  assert.equal(g.rank(hired).progress.employeeIncome, false);
  const paid = play(hired, 'next');
  check(paid, 5, ['noodle', 'camera']);
  const manager = play(paid, 'buyTea ' + tea);
  check(manager, 6, ['robot', 'shop']);
  const bread = play(manager, 'wheat makeBread dough bake deliver');
  check(bread, 6, ['robot', 'shop']);
  for (const path of [wheat, 'fruit makeFruit water apple deliver', 'milk makeMilk grass pail deliver']) {
    const pending = play(bread, path.split(' ').slice(0, -1).join(' '));
    check(pending, 6, ['robot', 'shop']);
    const final = play(pending, 'deliver');
    check(final, 7, []);
    assert.equal(final.empire.finalTitle, '街坊帮手');
    assert.deepEqual(g.rank(final).progress.ownSites, ['bun', 'tea']);
  }
});

test('a low balance still permits commissions during the TV and bridge supplies story', () => {
  const path = [first, 'buyBun', bun, egg, week, 'buyTea upTea upTea upBun', lights, 'next'].join(' ');
  const tv = g.replay(save(path));
  assert.equal(tv.cash, 20);
  blocked(tv, 'tvBuy');
  const shutter = play(tv, 'back ' + plane + ' task tvBuy signal tvKeep next task');
  assert.equal(shutter.cash, 20);
  blocked(shutter, 'lift');
  const free = play(shutter, 'back ' + repeat('robot makeRobot gear wind deliver', 2) + ' task lift stock0 back');
  assert.equal(free.cash, 0);
  const done = play(free, plane + ' task stock1');
  assert.equal(done.cash, 60);
  assert.equal(done.log.filter(r => r.id === 'lift').length, 1);
  assert.ok(g.canNext(done));
});

test('migration accepts a real V7.6 day-one ten-store prefix and keeps over-rank work, hires and upgrades usable', () => {
  const path = [first, repeat(plane, 100)];
  for (const site of old.businessSites) {
    const shop = old.business(old.replay(legacy(path.join(' '))), site);
    path.push(shop.action);
    for (const work of shop.jobs) path.push(site, work.id, ...work.items.map(x => x.id), 'deliver');
  }
  path.push('hireShop shop makeWatch wipe wind');
  const original = legacy(path.join(' ')), previous = old.replay(original), data = g.fromV76(original);
  assert.equal(data.v, 77);
  assert.equal(data.legacyCount, original.events.length);
  assert.notEqual(data.events, original.events);
  assert.equal(data.muted, true);
  const s = g.replay(data);
  assert.equal(s.day, 1);
  for (const key of ['cash', 'stage', 'business', 'log', 'history']) assert.deepEqual(s[key], previous[key]);
  assert.equal(s.business.learned.length, 31);
  assert.equal(s.business.owned.length, 10);
  check(s, 3, ['wheat', 'flower']);
  assert.equal(g.business(s, 'shop').eligible, true);
  const tomorrow = play(s, 'deliver upShop next', data);
  assert.ok(g.rank(tomorrow).progress.employeeIncome);
  assert.equal(tomorrow.business.levels.shop, 2);
  assert.deepEqual(old.replay(original), previous);
  const early = g.fromV76(legacy(first + ' ' + repeat(plane, 40) + ' buyShop'));
  const single = g.replay(early);
  check(single, 2, ['tea']);
  assert.ok(old.business(single, 'robot').canBuy);
  blocked(single, 'buyRobot');
  assert.throws(() => g.replay({ ...early, events: early.events.concat('buyRobot') }));
});

test('migration restores the original day 35 identity instead of attributing later purchases to the photo', () => {
  const data = legacy([campaign, 'next buyBun', bun, egg, 'hireBun next'].join(' '));
  const s = g.replay(g.fromV76(data));
  check(s, 5, ['noodle', 'camera']);
  assert.deepEqual([s.empire.finalLevel, s.empire.finalTitle, s.empire.finalOwned, s.empire.finalStaff],
    [2, '街坊帮手', 0, 0]);
});

test('corrupt versions, legacy boundaries and impossible prefixes are rejected', () => {
  const valid = save(first);
  for (const data of [null, {}, legacy(first), { ...valid, events: null }, { ...valid, legacyCount: -1 },
    { ...valid, legacyCount: 0.5 }, { ...valid, legacyCount: valid.events.length + 1 },
    { ...valid, muted: 1 }, { ...valid, seed: -1 }, { ...valid, seed: 0x100000000 },
    { ...valid, legacyCount: 1, events: ['sell'] }, save(first + ' buyShop')]) {
    assert.throws(() => g.replay(data));
  }
  assert.throws(() => g.fromV76(legacy('buy buy')));
  assert.throws(() => g.fromV76(valid));
});
