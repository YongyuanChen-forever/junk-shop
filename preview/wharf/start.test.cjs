'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const game = require('./guild');
const start = 1700000000000, minute = 60000;
const radio = 'buy wipe sell';
const camera = radio + ' camera buy fix sell robot buy sell';
const robot = radio + ' robot buy fix sell camera buy sell';
const raw = radio + ' camera buy raw robot buy raw';
const bun = 'bun makeBun dough steam deliver';
const youtiao = 'bun makeYoutiao stretch fry deliver';
const opening = 'buyBun ' + bun;
const hang = 'hangGift';
const noGift = { source: '', name: '', active: false, canHang: false, hand: 0, rate: 0 };

function session(path, data = { v: 78, seed: 0, muted: false, legacyCount: 0, events: [], times: [] }) {
  let s = game.replay(data), now = start;
  function act(ids, delay = 0) {
    now += delay;
    for (const id of ids.split(' ')) {
      const next = game.step(s, id, now);
      assert.notEqual(next, s, 'Rejected ' + id + ' on day ' + s.day + ' in ' + s.stage);
      s = next;
      data.events.push(id);
      data.times.push(now);
    }
  }
  if (path) act(path);
  return {
    act, data, get s() { return s; }, get row() { return s.log.at(-1); },
    get gift() { return game.gift(s); }, get till() { return game.guild(s, now); },
    blocked(id = hang) {
      assert.equal(game.step(s, id, now + minute), s, 'Accepted ' + id);
      assert.throws(() => game.replay({ ...data, events: data.events.concat([id]), times: data.times.concat(now + minute) }));
    },
    replay() {
      assert.deepEqual(game.replay(JSON.parse(JSON.stringify(data))), s);
      assert.equal(s.cash, 60 + s.log.reduce((sum, r) => sum + r.profit, 0));
      for (const row of s.log) assert.equal(row.profit, row.got - row.paid);
    }
  };
}

test('只有首日修好并卖出的旧货决定开店礼物，两店顺序和先卖原样都正确', () => {
  for (const [item, other, name, hand, rate] of [
    ['camera', 'robot', '招牌照', 8, 0],
    ['robot', 'camera', '迎宾玩偶', 0, 5]
  ]) {
    for (const first of [true, false]) {
      const t = session(radio + ' ' + other + ' back');
      if (!first) t.act(other + ' buy raw');
      t.act(item + ' buy fix');
      assert.deepEqual(t.gift, noGift);
      t.blocked();
      t.act('sell');
      const expected = { source: item, name, active: false, canHang: false, hand, rate };
      assert.deepEqual(t.gift, expected);
      assert.equal(t.s.guild.gift, undefined);
      t.blocked();
      if (first) t.act(other + ' buy sell');
      assert.deepEqual(t.gift, expected);
      assert.equal(t.s.cash, item === 'camera' ? 150 : 160);
      t.act('bun buyBun');
      t.blocked();
      t.act('makeBun dough steam');
      t.blocked();
      t.act('deliver');
      assert.deepEqual(t.gift, { ...expected, canHang: true });
      assert.equal(t.row.got, 40);
      assert.equal(t.row.giftBonus, undefined);
      assert.equal(t.till.rate, 12);
      const before = t.s;
      t.act(hang);
      assert.equal(t.s.guild.gift, item);
      assert.deepEqual(t.gift, { ...expected, active: true });
      assert.equal(t.s.cash, before.cash);
      assert.equal(t.s.log, before.log);
      assert.equal(before.guild.gift, undefined);
      assert.equal(t.till.rate, 12 + rate);
      assert.equal(game.business(t.s, 'bun').jobs[0].earn, 40 + hand);
      t.blocked();
      t.replay();
    }
  }
});

test('两件都原样出售时没有礼物，次日修相机、机器人或旧铺工作均不能补领', () => {
  const t = session([raw, opening, 'next camera makeCamera lens focus deliver robot makeRobot gear wind deliver',
    'task snack buy good0 good1 sell next task job1 buy sell buy good0 good1 sell'].join(' '));
  assert.equal(t.s.day, 3);
  assert.ok(t.s.milestones.breakfast);
  assert.ok(t.s.log.some(row => row.id === 'makeCamera'));
  assert.ok(t.s.log.some(row => row.id === 'makeRobot'));
  assert.deepEqual(t.gift, noGift);
  t.blocked();
  assert.equal(t.s.guild.gift, undefined);
  t.replay();
});

test('招牌照只加在早餐店四种亲手交货上，菜单、扩建、制作与实收一致', () => {
  const t = session([camera, opening, hang].join(' '));
  const menu = game.business(t.s, 'bun');
  assert.equal(t.s.cash, 110);
  assert.deepEqual(menu.jobs.map(x => x.earn), [48, 51, 55, 58]);
  assert.deepEqual(menu.nextJobs.map(x => x.earn), [58, 61, 65, 68]);
  assert.deepEqual([menu.earn, menu.maxEarn, menu.nextEarn], [48, 58, 58]);
  assert.deepEqual(game.eastShop(t.s, 'bun'), menu);
  for (const work of menu.jobs) {
    const cash = t.s.cash;
    t.act('bun ' + work.id);
    assert.equal(game.craft(t.s).earn, work.earn);
    t.act(work.items.map(x => x.id).join(' '));
    assert.equal(game.craft(t.s).earn, work.earn);
    t.act('deliver');
    assert.deepEqual([t.s.cash - cash, t.row.got, t.row.giftBonus], [work.earn, work.earn, 8]);
    t.blocked('deliver');
  }
  t.act('upBun');
  assert.deepEqual(game.business(t.s, 'bun').jobs.map(x => x.earn), menu.nextJobs.map(x => x.earn));
  t.act('buyTea tea makeTea leaves pour deliver');
  assert.equal(t.row.got, 55);
  assert.equal(t.row.giftBonus, undefined);
  assert.equal(t.till.sites[0].rate, 18);
  t.replay();
});

test('旧档挂照后库存、手艺、主打、船单和礼物各叠加一次，过夜店员照旧收款', () => {
  const old = [camera, 'buyBun', ...Array(12).fill(bun), youtiao, 'bun makeSoy beans grind deliver',
    'bun makeEgg crack pan deliver', bun, 'buyMilk hireBun upBun'].join(' ');
  const data = game.fromV76({ v: 76, seed: 0, events: old.split(' '), muted: true }, start);
  const t = session('equip:bun:0:1 place0:bun route0 milk makeMilk grass pail deliver', data);
  assert.equal(t.till.order.job, 'makeBun');
  assert.equal(t.s.empire.stock.milk, 1);
  const history = structuredClone(t.s.log);
  assert.equal(game.business(t.s, 'bun').jobs[0].earn, 114);
  t.act(hang);
  const menu = game.business(t.s, 'bun');
  assert.equal(menu.jobs[0].earn, 122);
  assert.equal(menu.nextJobs[0].earn, 107);
  assert.equal(menu.auto, 25);
  assert.equal(menu.nextAuto, 30);
  t.act('next');
  assert.deepEqual([t.row.id, t.row.got, t.row.giftBonus], ['autoBun', 25, undefined]);
  assert.equal(t.s.empire.stock.milk, 1);
  assert.equal(t.till.pending, 1);
  t.act('bun makeBun dough back makeBun dough steam');
  assert.equal(game.craft(t.s).earn, 122);
  t.replay();
  t.act('deliver');
  assert.deepEqual([t.row.got, t.row.resource, t.row.gearBonus, t.row.featureBonus, t.row.shipBonus, t.row.giftBonus],
    [122, 'milk', 8, 6, 25, 8]);
  assert.equal(t.s.empire.stock.milk, 0);
  assert.equal(t.till.pending, 0);
  t.act(bun);
  assert.deepEqual([t.row.got, t.row.resource, t.row.shipBonus, t.row.giftBonus], [72, null, undefined, 8]);
  assert.deepEqual(t.s.log.slice(0, history.length), history);
  t.replay();
});

test('迎宾玩偶只提升本店计时收入，挂前按旧速率，掌柜、商路与推车按原顺序计算', () => {
  const t = session([robot, opening].join(' '));
  const before = game.business(t.s, 'bun');
  assert.equal(t.s.cash, 120);
  t.act(hang, 37500);
  assert.deepEqual([t.till.rate, t.till.amount, t.till.fill], [17, 7, 0.5]);
  assert.deepEqual(game.business(t.s, 'bun'), before);
  assert.equal(game.preview(t.s, 0, 'bun').local, 25);
  t.act('place0:bun', minute);
  assert.deepEqual([t.till.rate, t.till.amount, t.till.fill], [25, 24, 0.5]);
  t.act('route0', minute);
  assert.deepEqual([t.till.rate, t.till.amount, t.till.fill], [28, 49, 0.5]);
  assert.equal(game.fitout(t.s, 'bun').items[1].rate, 42);
  t.act('equip:bun:1:1', minute);
  assert.deepEqual([t.till.rate, t.till.amount, t.till.fill], [42, 77, 0.5]);
  t.act('collect', minute);
  assert.deepEqual([t.row.got, t.s.cash, t.till.amount, t.till.fill], [119, 149, 0, 0.5]);
  t.act(bun);
  assert.equal(t.row.got, 40);
  assert.equal(t.row.giftBonus, undefined);
  t.act('buyTea tea makeTea leaves pour deliver');
  assert.deepEqual(t.till.sites.map(x => x.rate), [42, 16]);
  t.blocked();
  t.replay();
});

test('离线挂玩偶不扩大旧存量或补发，时间倒退不会重复收账', () => {
  const t = session([robot, opening].join(' '));
  assert.equal(t.till.cap, 60);
  t.act(hang, 24 * 60 * minute);
  assert.deepEqual([t.till.amount, t.till.cap], [60, 85]);
  const last = t.s.guild.last;
  t.act('collect', -minute);
  assert.equal(t.row.got, 60);
  assert.equal(t.s.guild.last, last);
  assert.equal(game.guild(t.s, last).amount, 0);
  assert.equal(game.guild(t.s, last + minute).amount, 17);
  t.replay();
});

test('招牌照不改变旧版或新版的外销、在途单和商队，收款后仍可正常使用', () => {
  for (const version of ['freight', 'exchange']) {
    const t = session([camera, opening, version + ':order:bun:0'].join(' '));
    const old = game.freight(t.s), current = game.exchange(t.s);
    t.act(hang);
    assert.deepEqual(game.freight(t.s), old);
    assert.deepEqual(game.exchange(t.s), current);
    t.act(['mix', 'pack', 'send'].map(step => version + ':' + step + ':0').join(' '));
    assert.deepEqual([t.row.got, t.row.orderProfit, t.row.giftBonus], [95, 55, undefined]);
    assert.equal(game.freight(t.s).orders[0].price, 83);
    assert.equal(game.exchange(t.s).orders[0].price, 87);
    t.act('fleet:go:bun:1');
    t.act('fleet:claim:1', minute);
    assert.deepEqual([t.row.got, t.row.orderProfit, t.row.giftBonus], [87, 32, undefined]);
    t.act(youtiao);
    assert.equal(t.row.got, 51);
    t.replay();
  }
});

test('旧档自营首单已完仍须主动挂，原报价、历史、时间戳与旧版前缀权限保持不变', () => {
  const events = [camera, opening, youtiao, 'next'].join(' ').split(' ');
  for (const v of [76, 77, 78]) {
    const old = { v, seed: 0, muted: true, legacyCount: 0, events: events.slice() };
    const data = v === 76 ? game.fromV76(old, start) : v === 77 ? game.fromV77(old, start) :
      { ...old, times: events.map((_, i) => start - events.length + i) };
    const prefix = structuredClone(data);
    const t = session('', data);
    const history = structuredClone(t.s.log);
    assert.equal(t.s.day, 2);
    assert.equal(t.s.guild.gift, undefined);
    assert.equal(t.gift.canHang, true);
    assert.deepEqual(history.slice(-2).map(x => x.got), [40, 43]);
    assert.equal(game.business(t.s, 'bun').jobs[1].earn, 43);
    t.act(hang);
    assert.deepEqual(t.s.log, history);
    assert.deepEqual(t.data.events, prefix.events.concat(hang));
    assert.deepEqual(t.data.times, prefix.times.concat(start));
    assert.throws(() => game.fromV76({ ...old, v: 76, events: prefix.events.concat(hang) }, start));
    t.act(youtiao);
    assert.equal(t.row.got, 51);
    assert.deepEqual(t.s.log.slice(0, history.length), history);
    t.replay();
  }
});

test('菜单、制作、交货待确认阶段均不挂，伪造来源、坏时间和重复挂礼物被拒绝', () => {
  const t = session([camera, opening, 'bun'].join(' '));
  for (const action of ['makeYoutiao stretch', 'fry', 'deliver']) {
    assert.equal(t.gift.canHang, false);
    t.blocked();
    t.act(action);
  }
  assert.equal(t.row.got, 43);
  assert.equal(t.gift.canHang, true);
  for (const id of ['hangGift:robot', 'hangGift:camera', 'hangGift ', 'gift', 'hanggift', [hang], {}, null]) t.blocked(id);
  for (const at of [-1, 0.5, '0', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(game.step(t.s, hang, at), t.s);
    assert.throws(() => game.replay({ ...t.data, events: t.data.events.concat(hang), times: t.data.times.concat(at) }));
  }
  t.act(hang);
  t.blocked();
  t.replay();
});
