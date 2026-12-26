'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('./guild');

const minute = 60000;
const start = 1700000000000;
const intro = 'buy wipe sell camera buy raw robot buy raw';
const bun = 'bun makeBun dough steam deliver';
const breakfast = intro + ' buyBun ' + bun;
const playFirst = 'leagueStart0 leaguePick0 leaguePick1 leaguePick2';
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
  'next task milkDeal next task fruitDeal next task wheatDeal next task supply'
].join(' ');

// Every state, including the late game, is built from legal saved actions.
function session(path) {
  const data = { v: 78, seed: 0, muted: false, legacyCount: 0, events: [], times: [] };
  let s = game.fresh(), now = start;
  function act(events, elapsed = 0) {
    now += elapsed;
    for (const id of events.split(' ')) {
      const next = game.step(s, id, now);
      assert.notEqual(next, s, 'Rejected ' + id + ' in ' + s.stage + ' with ' + s.cash);
      data.events.push(id);
      data.times.push(now);
      s = next;
    }
  }
  act(path);
  return {
    act, data, get s() { return s; }, get view() { return game.league(s); }, get guild() { return game.guild(s); },
    reject(ids) {
      for (const id of ids.split(' ')) assert.equal(game.step(s, id, now), s, 'Accepted ' + id);
    },
    fund(cost) {
      while (s.cash < cost + 20) act('collect', 10 * minute);
    },
    replay() {
      assert.deepEqual(game.replay(JSON.parse(JSON.stringify(data))), s);
      assert.equal(s.cash, 60 + s.log.reduce((n, row) => n + row.profit, 0));
      for (const row of s.log) {
        assert.equal(row.profit, row.got - row.paid);
        assert.ok(game.catalog[row.id]?.name, row.id);
      }
    }
  };
}

const orders = ['012', '021', '102', '120', '201', '210'];
const scores = lines => orders.map(order =>
  lines.filter(({ scores, target }, i) => scores[order[i]] > target).length);

test('代工、只买早餐店和旧档回放不送奖励，旧版前缀仍拒绝商会事件', () => {
  const t = session(intro + ' tea makeTea leaves pour deliver buyBun');
  assert.equal(t.view.open, false);
  t.reject('leagueStart0 leagueEnd leaguePick1 leagueBuy0 leagueHire3 place3:bun train3 route3');
  t.act(bun);
  assert.equal(t.view.open, true);
  assert.equal(t.s.guild.league, undefined);
  assert.equal(t.view.won, 0);
  assert.equal(t.view.passive, 0);
  assert.equal(t.guild.people.length, 3);
  assert.deepEqual(t.view.people.map(x => x.skill), [0, 2, 1, 2, 0, 1]);
  assert.deepEqual(t.view.recruits.map(x => [x.after, x.canHire]), [[1, false], [3, false], [5, false]]);
  t.reject('leagueStart1 leagueStart3 leagueWin0 leagueBuy0 leagueHire3');
  t.replay();
  for (const v of [76, 77]) {
    const old = { v, seed: 0, muted: true, events: t.data.events, legacyCount: 0 };
    const convert = v === 76 ? game.fromV76 : game.fromV77;
    const data = convert(old, start);
    assert.deepEqual(game.replay(data), t.s);
    assert.throws(() => convert({ ...old, events: old.events.concat('leagueStart0') }, start));
    data.events.push('leagueStart0');
    data.times.push(start);
    assert.equal(game.league(game.replay(data)).bout.turn, 0);
    assert.throws(() => game.replay({ ...data, legacyCount: data.events.length }));
  }
});

test('不派驻也可争单，败退免费，三轮打满才结账，重复与伪造领取都拒绝', () => {
  const t = session(breakfast);
  const { cash, log } = t.s;
  const preview = game.matchup(t.s, 0);
  assert.ok(preview.ready && preview.possible);
  assert.deepEqual(scores(preview.lines), [2, 1, 0, 0, 0, 1]);
  t.act('leagueStart0 leaguePick0');
  assert.equal(t.guild.people.length, 6);
  t.reject('leaguePick0 leagueStart0 leagueBuy0 leagueHire3');
  t.act('leagueEnd leagueStart0 leaguePick2 leaguePick1 leaguePick0');
  assert.equal(t.view.bout.finished, true);
  assert.equal(t.view.bout.victory, false);
  assert.equal(t.view.won, 0);
  t.reject('leaguePick0 leagueStart0 leagueWin0 leagueBuy0');
  assert.equal(t.s.log, log);
  assert.equal(t.s.cash, cash);
  t.replay();
  t.act('leagueEnd leagueStart0 leaguePick0 leaguePick1');
  assert.equal(t.view.bout.wins, 2);
  assert.equal(t.view.bout.finished, false);
  assert.equal(t.s.log, log);
  t.replay();
  t.act('leaguePick2');
  assert.equal(t.view.bout.victory, true);
  assert.equal(t.view.won, 1);
  assert.equal(t.s.cash, cash + 60);
  assert.equal(t.s.log.at(-1).id, 'leagueWin0');
  t.reject('leaguePick0 leaguePick1 leaguePick2 leagueStart0 leagueWin0 leagueBuy1 leagueHire4');
  t.replay();
  t.act('leagueEnd');
  t.reject('leagueEnd leaguePick2 leagueWin0');
  assert.equal(t.view.bout, null);
  assert.ok(t.view.rounds[0].costOK && t.view.recruits[0].canHire);
  t.replay();
});

test('第二场连续两单要快送，第一单出快送反而输，中途升级和重载不改约定分数', () => {
  const t = session(breakfast + ' ' + playFirst + ' leagueEnd');
  const preview = game.matchup(t.s, 0);
  assert.deepEqual(preview.lines.map(x => x.request), [1, 1, 2]);
  assert.deepEqual(scores(preview.lines), [2, 0, 1, 0, 0, 1]);
  t.act('leagueStart0 leaguePick1 leaguePick0 leaguePick2');
  assert.equal(t.view.bout.victory, false);
  t.act('leagueEnd leagueStart0 leaguePick0');
  assert.equal(t.view.bout.wins, 0);
  const snapshot = structuredClone(t.view.bout);
  t.act('bun makeBun dough');
  t.reject('leaguePick1 leagueEnd leagueHire3 leagueBuy0');
  t.act('steam');
  t.reject('leaguePick1 leagueEnd leagueBuy0');
  t.act('deliver place0:bun train0');
  assert.deepEqual(t.view.bout, snapshot);
  assert.notDeepEqual(game.matchup(t.s, 0).lines, snapshot.lines);
  assert.throws(() => { t.view.bout.lines[0].scores[0] = 999; }, TypeError);
  t.replay();
  t.act('leaguePick1 leaguePick2 leagueEnd');
  assert.equal(t.view.won, 2);
  assert.match(t.view.rounds[2].requirement, /还需1家/);
  t.reject('leagueStart0');
  t.act('buyTea');
  t.reject('leagueStart0');
  t.act('tea makeTea leaves pour deliver');
  assert.ok(game.matchup(t.s, 1).ready);
  t.replay();
});

test('摊位单独计息，收购前不倒补，保留零头与离线上限，跑商不放大摊位收益', () => {
  const t = session(breakfast + ' ' + playFirst + ' leagueEnd');
  const { business, milestones, empire } = t.s;
  t.act('leagueBuy0', minute);
  assert.equal(t.s.cash, 50);
  assert.equal(t.s.business, business);
  assert.equal(t.s.milestones, milestones);
  assert.equal(t.s.empire, empire);
  assert.equal(game.eastIncome(t.s), 0);
  assert.deepEqual([t.guild.amount, t.guild.rate, t.guild.cap, t.view.passive], [12, 20, 100, 8]);
  t.reject('leagueBuy0 leagueBuy1 leagueHire3');
  t.act('collect', 1500);
  assert.equal(t.guild.fill, 0.5);
  assert.equal(t.s.cash, 62);
  t.act('place0:bun route0', minute * 60);
  assert.deepEqual([t.guild.amount, t.guild.rate, t.guild.sites[0].rate, t.guild.cap], [100, 27, 19, 135]);
  t.act('collect');
  t.reject('collect leagueBuy0');
  t.act('collect', 10 * minute);
  assert.equal(t.s.log.at(-1).got, 135);
  assert.equal(t.view.passive, 8);
  t.replay();
});

test('招募和收购都保留 20 周转，未入职不可擅自派人、参赛或跑商', () => {
  const t = session(breakfast + ' ' + playFirst + ' leagueEnd upBun');
  assert.equal(t.s.cash, 110);
  assert.equal(t.view.rounds[0].costOK, false);
  t.reject('leagueBuy0 leagueHire4 place3:bun train3 route3 leagueStart3');
  assert.equal(game.preview(t.s, 3, 'bun').gain, 0);
  t.act('leagueHire3');
  assert.equal(t.s.cash, 20);
  assert.equal(t.guild.people[3].unlocked, true);
  t.reject('leagueHire3 train3 route3 leagueBuy0');
  t.act('place3:bun');
  assert.equal(t.guild.sites[0].manager, 3);
  t.act('place0:bun');
  assert.equal(t.guild.people[3].site, '');
  t.fund(100);
  t.reject('leagueHire3');
  t.act('leagueBuy0');
  t.replay();
});

test('损坏事件、重复招式、越级开赛和非整数时间拒绝回放', () => {
  const t = session(breakfast + ' leagueStart0 leaguePick0');
  const next = id => ({ ...t.data, events: t.data.events.concat([id]), times: t.data.times.concat(start) });
  for (const id of ['leagueStart0', 'leaguePick0', 'leaguePick3', 'leaguePick10', 'leaguePick-1', 'leagueWin0',
    'leagueBuy8', 'leagueHire6', 'leagueBuy0', 'leagueEnd0', 'leagueStart6', 'league', null, 1, {}, ['leaguePick1']]) {
    assert.equal(game.step(t.s, id, start), t.s);
    assert.throws(() => game.replay(next(id)));
  }
  const badTime = next('leaguePick1');
  badTime.times[badTime.times.length - 1] = 1.5;
  assert.throws(() => game.replay(badTime));
  t.replay();
});

test('零购店看完故事再逐站扩张，八场都能胜，摊位不算自营店，三位新掌柜均可派驻、进修、带船', () => {
  const t = session(story);
  assert.equal(t.s.day, 35);
  assert.equal(t.s.business.owned.length, 0);
  const original = require('./ranks').replay({ ...t.data, v: 77 });
  assert.equal(t.s.cash, original.cash);
  assert.deepEqual(t.s.log, original.log);
  assert.equal(t.s.guild.league, undefined);
  const { finalOwned, balance, finalTitle } = t.s.empire;
  t.reject('leagueStart2 leagueBuy0 leagueHire3');
  t.act('next buyBun ' + bun + ' bun makeEgg crack pan deliver hireBun next');
  const shops = ['bun', 'tea', 'wheat', 'flower', 'milk', 'fruit', 'noodle'];
  let income = 0;
  for (const [i, count] of [1, 1, 2, 2, 3, 4, 5, 7].entries()) {
    while (t.s.business.owned.length < count) {
      const id = shops[t.s.business.owned.length], shop = game.business(t.s, id);
      t.reject('leagueStart0');
      t.fund(shop.cost);
      t.act(shop.action);
      t.reject('leagueStart0');
      const job = shop.jobs[0];
      t.act([id, job.id, ...job.items.map(x => x.id), 'deliver'].join(' '));
    }
    const round = t.view.rounds[i];
    assert.equal(round.requirement, '');
    assert.equal(round.costOK, false);
    t.reject('leagueBuy' + i);
    let best;
    for (const [j, p] of t.view.people.entries()) {
      const plan = game.matchup(t.s, j);
      assert.equal(plan.ready, p.unlocked);
      if (!plan.ready) continue;
      const table = scores(plan.lines), wins = Math.max(...table);
      assert.equal(plan.possible, wins >= 2);
      assert.ok(Math.min(...table) < 2, 'all permutations win round ' + i);
      if (!best || wins > best.wins) best = { j, wins, order: orders[table.indexOf(wins)] };
    }
    assert.ok(best.wins >= 2, 'no winning assignment for ' + round.firm);
    const before = t.s.cash;
    t.act('leagueStart' + best.j);
    for (const move of best.order) {
      t.act('leaguePick' + move);
      t.reject('leaguePick' + move);
    }
    assert.equal(t.view.won, i + 1);
    assert.equal(t.view.bout.wins, best.wins);
    assert.equal(t.s.cash, before + round.reward);
    t.act('leagueEnd');
    t.fund(round.price);
    assert.equal(t.view.rounds[i].costOK, true);
    const oldRate = t.guild.rate;
    t.act('leagueBuy' + i);
    t.reject('leagueBuy' + i);
    assert.ok(t.view.rounds[i].owned);
    income += round.income;
    assert.equal(t.view.passive, income);
    assert.equal(t.guild.rate, oldRate + round.income);
    assert.equal(t.guild.rate, t.guild.sites.reduce((sum, shop) => sum + shop.rate, income));
    assert.deepEqual(t.s.business.owned, shops.slice(0, count));
    for (const recruit of t.view.recruits) {
      const id = 'leagueHire' + recruit.index;
      if (recruit.after !== i + 1) {
        t.reject(id);
        continue;
      }
      t.fund(recruit.fee);
      t.act(id);
      t.reject(id);
      assert.ok(t.guild.people[recruit.index].unlocked);
      assert.equal(t.s.log.at(-1).paid, recruit.fee);
    }
    t.replay();
  }
  assert.equal(t.view.won, 8);
  assert.equal(t.view.passive, 286);
  assert.equal(t.s.log.filter(x => x.id.startsWith('leagueWin')).length, 8);
  assert.equal(game.matchup(t.s, 0).ready, false);
  t.reject('leagueStart0 leagueStart1 leagueStart2 leagueStart3 leagueStart4 leagueStart5 leagueBuy7');
  for (const [i, site] of [[4, 'bun'], [3, 'tea'], [5, 'milk']]) {
    const view = game.preview(t.s, i, site);
    t.act('place' + i + ':' + site);
    assert.equal(t.guild.rate, view.rate);
    for (const cost of [100, 300]) {
      t.fund(cost);
      const old = t.guild;
      t.act('train' + i);
      assert.equal(t.guild.rate, old.rate + old.people[i].gain);
      assert.equal(t.s.log.at(-1).paid, cost);
    }
    t.reject('train' + i);
    const route = t.guild.routes[t.guild.completed];
    t.fund(route.fee);
    const offer = t.guild.offers[i];
    assert.ok(offer.ready);
    assert.equal(offer.extra, Math.ceil(t.guild.rate * 35 / 100));
    t.act('route' + i);
    assert.equal(t.s.log.at(-1).manager, i);
    assert.equal(t.guild.rate, t.guild.sites.reduce((sum, shop) => sum + shop.rate, income));
  }
  assert.equal(t.guild.pending, 3);
  assert.deepEqual([t.s.empire.finalOwned, t.s.empire.balance, t.s.empire.finalTitle],
    [finalOwned, balance, finalTitle]);
  t.replay();
});
