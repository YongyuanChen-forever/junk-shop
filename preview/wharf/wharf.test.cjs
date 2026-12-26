'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const g = require('./wharf');
const d1 = 'buy wipe sell camera buy fix sell robot buy sell';
const d2 = 'next task snack buy good0 good1 sell';
const d3 = 'next task job1 buy sell buy good0 good1 sell';
const d7 = 'next task light0 light1 light2 light3 light4 celebrate';
const first = [d1, d2, d3, 'next task good0 good2 confirm next task skip next task lens spot2 spot1 spot0', d7].join(' ');
const second = [
  'next tvBuy signal tvSell next task lift stock0 stock1 next task shift2 wipe next task windWindow',
  'next task base0 pick0 consign wait hammer next task repair hang next task seat2 seat0 seat1 pull'
].join(' ');
const wharf = () => play(g.fresh(), first + ' ' + second + ' next');
const blocked = (s, ...actions) => {
  for (const id of actions) assert.equal(g.step(s, id), s, id + ' in ' + s.stage + ' on day ' + s.day);
};

function check(s) {
  let pending = ['clean', 'choose', 'sort', 'sell'].includes(s.stage) ? g.current(s).buy : 0;
  if (s.day === 8 && ['tune', 'tvChoice'].includes(s.bridge.phase)) pending += 60;
  if (s.mode === 'buyout' && ['rostrum', 'bidding'].includes(s.stage)) pending += 80;
  if (s.day > 14 && ['assistWipe', 'assistSort'].includes(s.stage)) pending += 20;
  assert.equal(s.cash, 60 + s.log.reduce((total, row) => total + row.profit, 0) - pending);
  assert.equal(s.invested, 0);
  assert.ok(s.cash >= 0);
  assert.equal(s.visited.length, new Set(s.visited).size);
  for (const row of s.log) {
    assert.ok(g.catalog[row.id], row.id);
    assert.equal(row.got - row.paid, row.profit);
  }
}
function play(s, path, save) {
  for (const id of path.split(' ')) {
    const next = g.step(s, id);
    assert.notEqual(next, s, 'Rejected ' + id + ' in ' + s.stage + ' on day ' + s.day);
    check(next);
    if (save) {
      save.events.push(id);
      assert.deepEqual(g.replay(save), next);
    }
    s = next;
  }
  return s;
}

test('three storefronts finish opening day in either order, including raw sales and optional work', () => {
  for (const path of [d1, 'buy wipe sell robot buy fix sell camera buy sell', 'buy wipe sell robot buy raw camera buy raw']) {
    const s = play(g.fresh(), path);
    assert.deepEqual(s.owned, ['staff', 'store']);
    assert.equal(s.count, 3);
    assert.ok(g.canNext(s));
    blocked(s, 'night', 'tea', 'camera', 'robot');
    const paid = play(s, 'staff buy');
    assert.equal(paid.cash, s.cash - 20);
    blocked(paid, 'next', 'buy');
    const optional = play(paid, 'sell store buy good0 good1 sell');
    assert.equal(optional.cash, s.cash + 100);
    assert.ok(g.canNext(play(optional, 'night wait hammer')));
    const shift = play(optional, d2 + ' next task job2 buy wipe sell buy');
    assert.deepEqual(shift.packed, [2]);
    assert.equal(g.net(play(shift, 'good3 sell')), 110);
    assert.equal(g.net(play(s, d2 + ' ' + d3)), 100);
  }
  const partial = play(g.fresh(), 'buy wipe sell robot buy raw');
  blocked(partial, 'next', 'staff', 'store', 'robot');
  assert.ok(g.canVisit(partial, 'camera'));
});

test('unpaid map orders can return to the exact prior map, even after a reload', () => {
  const save = { v: 74, seed: 0, events: [] };
  const map = play(g.fresh(), 'buy wipe sell', save);
  assert.deepEqual(play(map, 'camera back robot back', save), map);
  const used = play(map, 'camera buy fix sell');
  assert.deepEqual(play(used, 'robot back'), used);
  const opened = play(used, 'robot buy sell');
  assert.deepEqual(play(opened, 'staff back store back'), opened);
  const room = play(opened, 'next tea buy wipe sell');
  const partial = play(wharf(), 'task bell back store buy good2 good3 sell');
  for (const s of [room, partial]) {
    for (const id of [...g.street.filter(k => g.canVisit(s, k)), ...g.choices]) {
      const unpaid = play(s, id);
      assert.ok(g.canReturn(unpaid));
      assert.deepEqual(play(unpaid, 'back'), s);
      const paid = play(unpaid, 'buy');
      assert.equal(g.canReturn(paid), false);
      blocked(paid, 'back');
    }
  }
});

test('the opening radio, teahouse snack and both scheduled shifts cannot be cancelled', () => {
  const snack = play(g.fresh(), d1 + ' next task snack');
  const day = play(snack, 'buy good0 good1 sell next');
  assert.deepEqual(play(day, 'staff back store back'), day);
  const shift = play(day, 'task job1');
  for (const s of [g.fresh(), snack, shift, play(shift, 'buy sell')]) {
    assert.equal(s.stage, 'buy');
    assert.equal(g.canReturn(s), false);
    blocked(s, 'back');
  }
});

test('each returning shop gets one daily order with its own part, independent of the main task', () => {
  const room = play(g.fresh(), d1 + ' next');
  assert.equal(room.stage, 'map');
  const day = play(room, 'robot buy fix sell camera buy fix sell tea buy wipe sell');
  assert.deepEqual(day.visited, ['robot', 'camera', 'tea']);
  assert.equal(g.net(day), 120);
  for (const id of g.street) assert.equal(g.canVisit(day, id), false);
  blocked(day, 'next', 'robot', 'camera', 'tea');
  const job = play(day, 'task snack buy good0 good1 sell next');
  assert.deepEqual(job.visited, []);
  const done = play(job, 'camera buy raw task job1 buy sell buy good0 good1 sell robot buy raw');
  assert.equal(g.net(done), 140);
  assert.ok(g.canNext(done));
  blocked(done, 'task', 'camera', 'robot');
});

test('all three chapters replay event by event with accurate ledgers through the day 21 ending', () => {
  const save = { v: 74, seed: 0, events: [], muted: true };
  let s = g.fresh();
  const act = path => { s = play(s, path, save); };
  act(first);
  assert.deepEqual([s.stage, s.cash], ['summary', 450]);
  act(second);
  assert.deepEqual([s.stage, s.cash], ['screening', 590]);
  const acts = ['bell axle', 'gearSmall', 'teaSeat', 'photoCard', 'mount ring', 'routeGuests', 'sail'];
  const sites = ['dock', 'robot', 'tea', 'camera', 'shop', 'dock', 'dock'];
  for (let i = 0; i < acts.length; i++) {
    act('next');
    assert.deepEqual([s.day, s.stage, g.wharfTask(s).site], [15 + i, 'map', sites[i]]);
    blocked(s, 'next', 'sail', 'bell', 'ring');
    act('task');
    assert.equal(s.stage, 'voyage');
    blocked(s, 'next', 'shop', 'task');
    act(acts[i]);
    assert.equal(g.wharfTask(s), null);
    assert.ok(g.wharfReport(s));
    assert.ok(g.canNext(s));
    blocked(s, 'sail', 'task', 'ring');
  }
  assert.deepEqual([s.stage, s.cash, s.wharf.balance, s.wharf.ending], ['voyage', 890, 890, '满船新朋友']);
  assert.equal(s.history.length, 21);
  assert.equal(s.history.reduce((n, row) => n + row.net, 60), s.cash);
  assert.deepEqual(s.history.map(row => row.day), Array.from({ length: 21 }, (_, i) => i + 1));
  act('next shop wipe');
  assert.deepEqual([s.log.at(-1).bonus, g.net(s), s.cash], [30, 110, 1000]);
  act('next camera buy raw next staff buy sell');
  assert.deepEqual([s.day, s.cash, s.wharf.balance, s.bridge.balance, s.history.length], [24, 1070, 890, 590, 21]);
  assert.ok(g.canNext(s));
});

test('detours preserve work, charge once, and never let free sales replace a story step', () => {
  const s = play(g.fresh(), first + ' next tvBuy back robot buy raw');
  blocked(s, 'next', 'tvBuy');
  const rent = play(s, 'task signal tvKeep next task lift stock0 back camera buy fix sell task');
  blocked(rent, 'next', 'lift', 'stock0');
  const tray = play(rent, 'stock1 nightOrder');
  const paid = play(tray, g.packList(tray).map(i => 'pack' + i).join(' '));
  blocked(paid, 'nightOrder');
  assert.equal(g.net(paid), -40);
  const boat = play(wharf(), 'task axle back staff buy sell shop wipe tea buy wipe sell task');
  assert.deepEqual(g.wharfTask(boat).choices.map(x => x.id), ['bell']);
  blocked(boat, 'next', 'axle', 'mount', 'sail');
  const mounted = play(boat, 'bell next task gearBig next task teaPack next task photoSell next task mount back');
  blocked(mounted, 'next', 'ring');
  const rerouted = play(mounted, 'rehang grocery hang task');
  blocked(rerouted, 'mount');
  const offer = play(rerouted, 'ring rehang repair hang next task');
  assert.deepEqual([offer.wharf.sign, offer.bridge.sign], ['grocery', 'repair']);
  const launch = play(offer, 'routeGoods next task back shop wipe task sail');
  assert.equal(g.ferry(launch).income, 220);
  assert.equal(g.net(launch), 300);
  blocked(launch, 'sail', 'back');
});

test('all 32 combinations pay the quoted fares and lasting bonuses for both shop types', () => {
  const start = play(wharf(), 'task bell axle');
  for (let i = 0; i < 32; i++) {
    const [big, serve, print, grocery, cargo] = [1, 2, 4, 8, 16].map(bit => !!(i & bit));
    const choose = play(start, [
      'next task', big ? 'gearBig' : 'gearSmall', 'next task', serve ? 'teaSeat' : 'teaPack',
      'next task', print ? 'photoCard' : 'photoSell', 'next', grocery ? 'rehang grocery hang task' : 'task',
      'mount ring next task'
    ].join(' '));
    const earned = (serve ? 0 : 60) + (print ? 0 : 80);
    const income = cargo ? 180 + 40 * big + 20 * !grocery : 140 + 40 * !big + 20 * grocery + 50 * serve + 70 * print;
    const bonus = cargo ? 10 + 5 * big + 5 * !grocery : 15 + 5 * !big + 5 * grocery + 5 * serve + 5 * print;
    const quote = g.ferry(choose, cargo ? 'goods' : 'guests');
    assert.deepEqual([quote.income, quote.bonus], [income, bonus]);
    assert.equal(choose.cash, start.cash + earned);
    const end = play(choose, (cargo ? 'routeGoods' : 'routeGuests') + ' next task sail');
    assert.deepEqual(g.ferry(end), quote);
    assert.equal(end.wharf.balance, start.cash + earned + income);
    const branch = play(end, grocery ? 'next rehang repair hang shop wipe' : 'next shop wipe');
    const pack = play(branch, 'rehang grocery hang shop');
    const sale = play(pack, 'pack' + g.packList(pack)[1]);
    assert.equal(g.net(sale), 140 + 2 * bonus);
    assert.equal(sale.wharf.balance, end.cash);
    assert.deepEqual(g.ferry(sale), quote);
    assert.equal(sale.log.filter(row => row.bonus === bonus).length, 2);
  }
});

test('only valid current saves replay, without migration, duplicate credits or premature departures', () => {
  const base = { v: 74, seed: 0, events: [] };
  const events = (first + ' ' + second + ' next task axle').split(' ');
  for (const data of [null, {}, { ...base, v: 71 }, { ...base, v: 73 }, { ...base, muted: 1 },
    { ...base, seed: -1 }, { ...base, seed: 2 ** 32 }, { ...base, seed: 0.5 }, { ...base, events: {} },
    { ...base, events: ['buy', 'buy'] }, { ...base, events: [null] }, { ...base, events: events.concat('axle') },
    { ...base, events: events.concat('next') }, { ...base, events: events.concat('sail') }]) {
    assert.throws(() => g.replay(data));
  }
  assert.deepEqual(g.replay(base), g.fresh());
  assert.deepEqual(g.replay({ ...base, seed: 0xffffffff }), g.fresh(0xffffffff));
});
