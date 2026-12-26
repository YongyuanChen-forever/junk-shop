'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const g = require('./guild');
const ranks = require('./ranks');
const business = require('./business');

const start = 1700000000000;
const minute = 60000;
const low = 'buy wipe sell camera buy raw robot buy raw';
const bun = 'bun makeBun dough steam deliver';
const egg = 'bun makeEgg crack pan deliver';
const youtiao = 'bun makeYoutiao stretch fry deliver';
const tea = 'tea makeTea leaves pour deliver';
const breakfast = [low, 'buyBun', bun].join(' ');
const week = [
  'next task snack buy good0 good1 sell next task job1 buy sell buy good0 good1 sell',
  'next task good0 good2 confirm next task skip next task lens spot2 spot1 spot0 next'
].join(' ');
const story = [
  low, week, 'task light0 light1 light2 light3 light4 celebrate',
  'next tvBuy signal tvSell next task lift stock0 stock1 next task shift2 wipe next task windWindow',
  'next task base0 pick0 consign wait hammer next task repair hang next task seat2 seat0 seat1 pull',
  'next task bell axle next task gearSmall next task teaSeat next task photoCard',
  'next task mount ring next task routeGuests next task sail',
  'next task basket lid next task bunCart next task rose ribbon next task flowerCase',
  'next task pot sticks next task noodleSign next task bunBox flowerBox noodleBox',
  'next task sickle mill next task grass pail next task water apple',
  'next task milkDeal next task fruitDeal next task wheatDeal next task supply'
].join(' ');
const repeat = (path, n) => Array(n).fill(path).join(' ');
const save = (path = '', at = start) => {
  const events = path ? path.split(' ') : [];
  return { v: 78, seed: 0, legacyCount: 0, muted: false, events, times: events.map(() => at) };
};
const old = (path, v = 77) => ({ v, seed: 0, legacyCount: 0, muted: true, events: path.split(' ') });
const play = (s, path, at = start, data) => {
  for (const id of path.split(' ')) {
    const next = g.step(s, id, at);
    assert.notEqual(next, s, 'Rejected ' + id + ' on day ' + s.day + ' in ' + s.stage);
    if (data) {
      data.events.push(id);
      data.times.push(at);
    }
    s = next;
  }
  return s;
};
const blocked = (s, ids, at = start) => {
  for (const id of ids.split(' ')) assert.equal(g.step(s, id, at), s, 'Accepted ' + id);
};
const receipt = s => s.log[s.log.length - 1];
const matchBooks = s => {
  assert.equal(s.cash, 60 + s.log.reduce((sum, row) => sum + row.profit, 0));
  for (const row of s.log) {
    assert.equal(row.profit, row.got - row.paid);
    assert.ok(g.catalog[row.id]?.name, row.id);
  }
};

test('自营交货才开始计时，接手前的委托不追补，已有店员的老店可营业', () => {
  const first = play(g.fresh(), low + ' ' + repeat(tea, 12) + ' buyBun');
  assert.equal(g.guild(first).sites[0].active, false);
  const ready = play(first, 'bun makeBun dough steam');
  assert.equal(g.guild(ready, start + minute).amount, 0);
  const sold = play(ready, 'deliver buyTea', start + minute);
  assert.deepEqual(g.guild(sold).sites.map(x => [x.id, x.active, x.rate]), [['bun', true, 12], ['tea', false, 0]]);
  assert.equal(g.guild(sold).amount, 0);
  blocked(sold, 'place0:tea place1:bun place2:bun helper:tea helper:bun train1 route0');
  const staffed = play(sold, 'hireTea', start + 2 * minute);
  assert.equal(g.guild(staffed).amount, 12);
  assert.equal(g.guild(staffed).sites[1].active, true);
  assert.equal(g.guild(staffed).people[1].unlocked, false);
  assert.deepEqual(staffed.milestones.ownSites, ['bun']);
  assert.equal(g.guild(play(staffed, tea)).people[1].unlocked, true);
});

test('按真实毫秒计价，尾数保留，点击才到账，重复领取和时钟倒退不能多发', () => {
  const data = save(breakfast), s = g.replay(data);
  const snapshot = structuredClone(s);
  assert.equal(g.guild(s, start + 2500).fill, 0.5);
  assert.equal(g.guild(s, start + 4999).amount, 0);
  blocked(s, 'collect', start + 4999);
  assert.deepEqual(s, snapshot);
  const a = play(s, 'collect', start + 7500, data);
  assert.equal(a.cash, s.cash + 1);
  assert.equal(g.guild(a).fill, 0.5);
  blocked(a, 'collect', start + 7500);
  blocked(a, 'collect', start - minute);
  const b = play(a, 'collect', start + 10000, data);
  assert.equal(b.cash, s.cash + 2);
  assert.equal(g.guild(b).fill, 0);
  assert.equal(receipt(b).id, 'collect');
  const c = play(b, 'place0:bun', start + 2000, data);
  assert.equal(c.guild.last, start + 10000);
  assert.equal(g.guild(c, start + 10000).amount, 0);
  assert.equal(g.guild(c, start + 70000).amount, 18);
  assert.equal(c.cash, b.cash);
  assert.deepEqual(g.replay(data), c);
  matchBooks(c);
});

test('超长离线以身份容量为限，调走掌柜后不丢存量，收空以后不补超时产出', () => {
  const s = play(g.fresh(), breakfast + ' place0:bun');
  const far = start + 90 * 86400000;
  const full = g.guild(s, far);
  assert.deepEqual([full.minutes, full.rate, full.cap, full.amount, full.fill], [5, 18, 90, 90, 1]);
  const moved = play(s, 'place0:', far);
  assert.equal(g.guild(moved).amount, 90);
  const taken = play(moved, 'collect', far);
  assert.equal(taken.cash, s.cash + 90);
  assert.equal(g.guild(taken).amount, 0);
  assert.equal(g.guild(taken).cap, 60);
  blocked(taken, 'collect', far);
  assert.equal(g.guild(taken, far + minute).amount, 12);
  const promoted = play(s, egg + ' ' + week + ' task light0 light1 light2 light3 light4 celebrate', far);
  assert.equal(g.guild(promoted).minutes, 6);
  assert.equal(g.guild(promoted).amount, 90);
  assert.equal(g.guild(promoted, far + minute).amount, 108);
});

test('原雇员、升级和两个额外帮工分别计价，旧店员每晚仍只收一笔', () => {
  const data = save(breakfast + ' ' + repeat(bun, 17));
  let s = g.replay(data);
  blocked(s, 'helper:bun');
  s = play(s, 'hireBun', start + minute / 2, data);
  assert.deepEqual([g.guild(s).amount, g.guild(s).rate, g.eastIncome(s)], [6, 30, 20]);
  s = play(s, 'upBun', start + minute * 1.5, data);
  assert.deepEqual([g.guild(s).amount, g.guild(s).rate, g.eastIncome(s)], [36, 36, 25]);
  for (const [i, cost] of [120, 240].entries()) {
    const prev = g.guild(s).sites[0];
    assert.ok(prev.canHelp);
    assert.equal(prev.cost, cost);
    s = play(s, 'helper:bun', start + minute * (2.5 + i), data);
    const after = g.guild(s).sites[0];
    assert.equal(after.rate, prev.rate + prev.gain);
    assert.equal(after.helpers, i + 1);
    assert.equal(receipt(s).paid, cost);
  }
  assert.deepEqual([g.guild(s).amount, g.guild(s).rate], [120, 60]);
  assert.equal(g.guild(s).sites[0].cost, 0);
  assert.equal(g.guild(s).sites[0].canHelp, false);
  blocked(s, 'helper:bun');
  const next = play(s, 'next', start + minute * 3.5, data);
  assert.equal(next.cash - s.cash, 25);
  assert.equal(next.log.filter(x => x.auto).length, 1);
  assert.equal(g.guild(next).amount, 120);
  assert.deepEqual(g.replay(data), next);
  matchBooks(next);
});

test('掌柜按交付种类与第七天解锁，免费换岗会腾出旧店并替换现任，预估与实际一致', () => {
  const s = play(g.fresh(), breakfast + ' ' + repeat(bun, 9));
  assert.deepEqual(g.guild(s).people.map(x => x.unlocked), [true, false, false]);
  const early = play(s, egg + ' buyTea ' + tea + ' place0:bun place1:tea');
  assert.deepEqual(g.guild(early).people.map(x => x.unlocked), [true, true, false]);
  blocked(early, 'place2:tea train2 place0:bun place0:shop');
  assert.equal(g.preview(early, 2, 'bun').gain, 0);
  const first = play(early, week);
  assert.equal(first.day, 7);
  assert.equal(g.guild(first).people[2].unlocked, true);
  let state = first;
  for (const [i, site] of [[0, 'tea'], [1, 'bun'], [0, ''], [2, 'bun'], [0, 'bun']]) {
    const preview = g.preview(state, i, site);
    const next = play(state, 'place' + i + ':' + site);
    const v = g.guild(next);
    assert.equal(v.rate, preview.rate);
    assert.equal(v.rate - g.guild(state).rate, preview.gain);
    assert.equal(v.sites.find(x => x.id === site)?.rate || 0, preview.local);
    assert.equal(v.people[i].site, site);
    const posts = v.people.map(x => x.site).filter(Boolean);
    assert.equal(posts.length, new Set(posts).size);
    assert.equal(next.cash, first.cash);
    assert.equal(next.log, first.log);
    state = next;
  }
  assert.deepEqual(g.guild(state).sites.map(x => x.manager), [0, -1]);
  assert.deepEqual(g.guild(state).people.map(x => x.site), ['bun', '', '']);
  blocked(state, 'place1: place2:');
});

test('培训封顶三级，升级、帮工及开商路均需留够周转金', () => {
  const poor = play(g.fresh(), breakfast + ' place0:bun');
  blocked(poor, 'train0');
  const hired = play(poor, bun + ' hireBun');
  blocked(hired, 'helper:bun');
  let s = play(poor, repeat(bun, 10));
  for (const cost of [100, 300]) {
    const view = g.guild(s), p = view.people[0];
    assert.equal(p.cost, cost);
    assert.ok(p.canTrain);
    s = play(s, 'train0');
    assert.equal(receipt(s).paid, cost);
    assert.equal(g.guild(s).people[0].level, p.level + 1);
    assert.equal(g.guild(s).rate, view.rate + p.gain);
  }
  assert.equal(g.guild(s).people[0].cost, 0);
  blocked(s, 'train0');
  const short = play(poor, 'upBun');
  assert.equal(short.cash, 50);
  assert.equal(g.guild(short).offers[0].reason, '还差5币');
  blocked(short, 'route0');
  const enough = play(short, 'collect route0', start + 11112);
  assert.equal(enough.cash, 20);
  matchBooks(enough);
});

test('首单就能开第一站，第二站同一阵容由不同掌柜谈判会改变结果', () => {
  const first = play(g.fresh(), breakfast);
  assert.equal(first.cash, 90);
  blocked(first, 'route0 route1 route2');
  const wrong = play(first, egg + ' place1:bun');
  const proposal = g.guild(wrong).offers[1];
  assert.equal(proposal.ready, false);
  assert.match(proposal.reason, /能力差/);
  blocked(wrong, 'route1');
  const posted = play(first, 'place0:bun');
  const offer = g.guild(posted).offers[0];
  assert.deepEqual([offer.ready, offer.power], [true, 23]);
  const signed = play(posted, 'route0', start + minute);
  assert.equal(signed.cash, 55);
  assert.equal(g.guild(signed).rate, 18 + offer.gain);
  assert.equal(g.guild(signed).amount, 18);
  assert.equal(receipt(signed).route, '晨雾埠');
  const both = play(signed, repeat(bun, 9) + ' buyTea ' + tea + ' place1:tea', start + minute);
  const v = g.guild(both);
  assert.equal(v.completed, 1);
  assert.equal(v.bonus, 10);
  assert.equal(v.rate, 39);
  assert.deepEqual(v.offers.map(x => x.power), [41, 49, 0]);
  blocked(both, 'route0 route2');
  const second = play(both, 'route1', start + minute);
  assert.equal(g.guild(second).completed, 2);
  assert.equal(g.guild(second).rate, v.rate + v.offers[1].gain);
  assert.equal(receipt(second).manager, 1);
  assert.equal(receipt(second).paid, 135);
  matchBooks(second);
});

test('首站船单从包子引向油条，菜单、工序、交货同价，撤销与重载不会重复奖励', () => {
  const data = save(breakfast + ' place0:bun route0');
  let s = g.replay(data);
  const order = { site: 'bun', job: 'makeYoutiao', name: '炸油条', bonus: 25, port: '晨雾埠' };
  assert.deepEqual(g.guild(s).order, order);
  assert.equal(g.guild(s).pending, 1);
  assert.equal(g.guild(s).routes[0].shipBonus, 25);
  const shop = g.business(s, 'bun'), ordinary = ranks.business(s, 'bun');
  assert.deepEqual(shop.jobs.map(x => x.earn), [40, 68, 47, 50]);
  assert.deepEqual({ ...shop, jobs: ordinary.jobs }, ordinary);
  assert.equal(g.business(s, 'missing'), null);
  const act = path => { s = play(s, path, start, data); };
  act('bun makeYoutiao stretch back back ' + bun);
  assert.equal(receipt(s).got, 40);
  assert.deepEqual(g.guild(s).order, order);
  act('bun makeYoutiao');
  assert.equal(g.craft(s).earn, 68);
  act('stretch fry');
  assert.deepEqual(g.replay(data), s);
  assert.equal(g.craft(s).earn, 68);
  const { cash, log } = s;
  act('deliver');
  assert.equal(s.cash, cash + 68);
  assert.equal(s.log.length, log.length + 1);
  assert.deepEqual(receipt(s), { id: 'makeYoutiao', site: 'bun', day: 1, paid: 0, got: 68,
    profit: 68, resource: null, shipBonus: 25, shipName: '晨雾埠' });
  assert.equal(g.guild(s).order, null);
  assert.equal(g.guild(s).pending, 0);
  blocked(s, 'deliver');
  act(youtiao);
  assert.equal(receipt(s).got, 43);
  assert.equal(receipt(s).shipBonus, undefined);
  assert.deepEqual(g.replay(data), s);
  matchBooks(s);
});

test('优先给另一家营业店的生配方，先做后续订单只得普通收入且不改变队首', () => {
  const data = save([breakfast, repeat(bun, 10), 'buyTea', tea, 'place0:bun route0 place1:tea route1'].join(' '));
  const first = g.replay(data);
  assert.deepEqual(first.guild.orders.map(o => [o.site, o.job, o.bonus]),
    [['tea', 'makeTeapot', 25], ['bun', 'makeYoutiao', 50]]);
  const early = play(first, youtiao, start, data);
  assert.equal(receipt(early).got, 43);
  assert.equal(g.guild(early).pending, 2);
  assert.deepEqual(g.business(early, 'bun'), ranks.business(early, 'bun'));
  const paid = play(early, 'tea makeTeapot brush polish deliver', start, data);
  assert.equal(receipt(paid).got, 85);
  assert.equal(receipt(paid).shipName, '晨雾埠');
  assert.equal(g.guild(paid).pending, 1);
  assert.equal(g.business(paid, 'bun').jobs[1].earn, 93);
  const done = play(paid, youtiao, start, data);
  assert.equal(receipt(done).shipName, '荷香集');
  assert.equal(receipt(done).got, 93);
  assert.equal(g.guild(done).pending, 0);
  assert.deepEqual(g.replay(data), done);
  matchBooks(done);
});

test('员工过夜不交船单，所有配方已学会仍轮换，升级只叠加一次加价', () => {
  const path = [breakfast, youtiao, 'bun makeSoy beans grind deliver', egg, bun, 'hireBun place0:bun route0'].join(' ');
  const data = save(path), first = g.replay(data);
  assert.equal(g.guild(first).order.job, 'makeBun');
  assert.equal(g.business(first, 'bun').auto, 20);
  assert.equal(g.business(first, 'bun').nextAuto, 25);
  assert.equal(g.business(first, 'bun').nextJobs[0].earn, 50);
  const next = play(first, 'next', start, data);
  assert.equal(receipt(next).job, 'makeBun');
  assert.equal(receipt(next).got, 20);
  assert.equal(receipt(next).shipBonus, undefined);
  assert.equal(g.guild(next).pending, 1);
  const upgraded = play(next, 'upBun ' + bun, start, data);
  assert.equal(receipt(upgraded).got, 75);
  assert.equal(g.guild(upgraded).pending, 0);
  const second = play(upgraded, 'route0', start, data);
  assert.equal(g.guild(second).order.job, 'makeYoutiao');
  assert.deepEqual(g.replay(data), second);
  matchBooks(second);
});

test('第35天留影后照常扩张，从零店到八站，后两站需要多店，十店回放每笔可核算', () => {
  const data = save(story);
  let s = g.replay(data), now = start;
  const snapshot = structuredClone(s.empire);
  assert.equal(s.day, 35);
  assert.equal(s.business.owned.length, 0);
  const act = path => { s = play(s, path, now, data); };
  const fund = cost => {
    while (s.cash < cost + 20) {
      now += 10 * minute;
      act('collect');
    }
  };
  act('next buyBun ' + bun + ' ' + egg + ' hireBun next');
  function develop(id) {
    let shop = g.business(s, id);
    if (!shop.owned) {
      fund(shop.cost);
      act(shop.action);
      shop = g.business(s, id);
      const job = shop.jobs[0];
      act([id, job.id, ...job.items.map(item => item.id), 'deliver'].join(' '));
      fund(shop.hireCost);
      act(shop.hire);
    }
    for (let i = 0; i < 2; i++) {
      shop = g.business(s, id);
      fund(shop.cost);
      act(shop.action);
      fund(g.guild(s).sites.find(x => x.id === id).cost);
      act('helper:' + id);
    }
  }
  function assign(i, id) {
    act('place' + i + ':' + id);
    for (let j = 0; j < 2; j++) {
      fund(g.guild(s).people[i].cost);
      act('train' + i);
    }
  }
  function sign() {
    const v = g.guild(s), r = v.routes[v.completed];
    fund(r.fee);
    const offer = g.guild(s).offers[r.match];
    assert.ok(offer.ready, r.name + ' ' + offer.reason);
    act('route' + r.match);
    assert.equal(receipt(s).route, r.name);
    assert.equal(g.guild(s).rate, v.rate + offer.gain);
  }
  develop('bun');
  assign(0, 'bun');
  sign();
  develop('tea');
  assign(1, 'tea');
  sign();
  develop('wheat');
  assign(2, 'wheat');
  sign();
  sign();
  sign();
  develop('flower');
  act('place1:flower');
  sign();
  assert.equal(g.guild(s).offers[1].reason, '还需1店');
  blocked(s, 'route0 route1 route2', now);
  develop('milk');
  sign();
  develop('fruit');
  assert.equal(g.guild(s).offers[0].reason, '还需1店');
  blocked(s, 'route0 route1 route2', now);
  develop('noodle');
  act('place0:noodle');
  sign();
  for (const id of ['camera', 'robot', 'shop']) develop(id);
  act('place2:shop');
  const end = g.guild(s);
  assert.deepEqual([end.completed, end.bonus, end.minutes, end.sites.length], [8, 90, 9, 10]);
  assert.equal(end.rate, end.sites.reduce((n, shop) => n + shop.rate, 0));
  assert.ok(end.offers.every(x => !x.ready && x.reason === '全线开通'));
  blocked(s, 'route0 route1 route2 train0 train1 train2 helper:shop', now);
  assert.equal(s.empire.balance, snapshot.balance);
  assert.equal(s.empire.finalOwned, snapshot.finalOwned);
  assert.equal(s.empire.finalTitle, snapshot.finalTitle);
  assert.equal(end.pending, 8);
  assert.deepEqual(s.guild.orders.map(o => o.bonus), [25, 50, 80, 120, 180, 250, 360, 500]);
  assert.deepEqual(g.replay(JSON.parse(JSON.stringify(data))), s);
  for (const route of end.routes) {
    const { site, job, port } = g.guild(s).order;
    assert.equal(port, route.name);
    const base = ranks.business(s, site).jobs.find(x => x.id === job);
    const before = s.cash;
    act([site, job, ...base.items.map(item => item.id), 'deliver'].join(' '));
    assert.equal(receipt(s).shipBonus, route.shipBonus);
    assert.equal(s.cash - before, base.earn + route.shipBonus);
  }
  assert.equal(g.guild(s).pending, 0);
  assert.equal(s.log.filter(x => x.shipBonus).length, 8);
  assert.deepEqual(g.replay(JSON.parse(JSON.stringify(data))), s);
  matchBooks(s);
});

test('迁移旧档以导入时刻起算，旧版特许前缀不延伸，新档继续支持中途回放', () => {
  const early = [low, repeat('robot makeToyPlane wing propeller deliver', 19), 'buyShop shop makeWatch wipe wind deliver'].join(' ');
  const v76 = old(early, 76);
  const v77 = ranks.fromV76(v76);
  v77.events.push('bun', 'buyBun', 'makeBun', 'dough', 'steam', 'deliver', 'placebo');
  assert.throws(() => g.fromV77(v77, start));
  v77.events.pop();
  const recent = old(breakfast + ' ' + bun + ' hireBun next');
  for (const data of [v76, v77, recent, old(story)]) {
    const previous = (data.v === 76 ? business : ranks).replay(data);
    const updated = (data.v === 76 ? g.fromV76 : g.fromV77)(data, start);
    assert.equal(updated.v, 78);
    assert.equal(updated.muted, true);
    assert.equal(updated.legacyCount, data.v === 76 ? data.events.length : data.legacyCount);
    assert.notEqual(data.events, updated.events);
    assert.ok(updated.times.slice(0, -1).every(n => n === 0));
    assert.equal(updated.times.at(-1), start);
    const s = g.replay(updated);
    for (const k of Object.keys(previous)) {
      if (k === 'empire' && data.v === 76) continue;
      assert.deepEqual(s[k], previous[k], k);
    }
    assert.equal(g.guild(s, start).amount, 0);
    assert.equal(g.guild(s, start + minute).amount, g.guild(s).rate);
    if (data === v76) {
      blocked(s, 'buyRobot');
      const after = play(s, 'collect', start + minute, updated);
      assert.deepEqual(g.replay(updated), after);
    }
  }
});

test('非地图动作、错序事件、坏时间和损坏存档原样拒绝', () => {
  const staffed = play(g.fresh(), breakfast + ' ' + repeat(bun, 18) + ' hireBun place0:bun');
  for (const id of ['bun', 'bun makeBun dough', 'bun makeBun dough steam']) {
    blocked(play(staffed, id), 'collect helper:bun place0: place0:bun route0 train0', start + minute);
  }
  blocked(staffed, 'place-1:tea place0:constructor place1:tea place0:__proto__ helper:bad train4 route3 route00 collect:');
  for (const bad of [-1, 0.25, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', {}, null]) {
    assert.equal(g.step(staffed, 'train0', bad), staffed);
    assert.throws(() => g.fromV77(old(breakfast), bad));
    assert.throws(() => g.replay({ ...save('buy'), times: [bad] }));
  }
  const standard = save(breakfast);
  const badSaves = [null, {}, old(breakfast), { ...standard, seed: 0x100000000 }, { ...standard, muted: 1 },
    { ...standard, legacyCount: -1 }, { ...standard, legacyCount: 999 }, { ...standard, legacyCount: 0.5 },
    { ...standard, times: null }, { ...standard, times: [] }, { ...standard, events: null },
    { ...standard, legacyCount: 2 }, save(breakfast + ' collect'), save(breakfast + ' route0'), save(low + ' buyShop')];
  for (const bad of badSaves) assert.throws(() => g.replay(bad));
  assert.throws(() => g.fromV76(old('buy sell', 76)));
  assert.throws(() => g.fromV77(old('buy sell')));
  const untimed = g.replay(save(breakfast, 0));
  assert.equal(g.guild(untimed, start).amount, 0);
  const timed = play(untimed, 'place0:bun');
  assert.equal(g.guild(timed, start + minute).amount, 18);
});
