const test = require('node:test');
const assert = require('node:assert/strict');
const {
  newGame, restoreGame, SAVE_VERSION, SHOP_STAGES, unlockedItems, nextShopGoal,
  upgradeShop, inspect, appraisalEstimate, skillLevel, repairOptions,
  offer, repair, sell, continueDay, nextDay, claimDaily, claimCollection,
  claimOrder, nextOrder, requestReward
} = require('../src/core');
const { ITEMS } = require('../src/catalog');

test('all five shop stages require actual sales, collection breadth and funds', () => {
  const game = newGame(51);
  assert.deepEqual(unlockedItems(game).map((item) => item.id), ['phone', 'radio', 'robot']);
  game.stage = 'summary';
  game.cash = 100000;
  assert.equal(upgradeShop(game), false);
  const expectedCounts = [3, 6, 8, 10, 10];
  for (let level = 1; level < SHOP_STAGES.length; level++) {
    const target = SHOP_STAGES[level];
    game.collection = Object.fromEntries(ITEMS.slice(0, target.kinds).map((item) => [item.id, { sales: target.sales, bestProfit: 20 }]));
    game.cash = target.cost - 1;
    assert.equal(nextShopGoal(game).ready, false);
    assert.equal(upgradeShop(game), false);
    game.cash = target.cost;
    assert.equal(upgradeShop(game), true);
    assert.equal(game.shopLevel, level);
    assert.equal(game.cash, 0);
    assert.equal(unlockedItems(game).length, expectedCounts[level]);
  }
  assert.equal(nextShopGoal(game), null);
  assert.equal(upgradeShop(game), false);
});

test('inspection is once per visit and appraisal training improves estimates', () => {
  const game = newGame(22);
  assert.equal(appraisalEstimate(game), null);
  assert.equal(inspect(game), true);
  assert.equal(inspect(game), false);
  assert.equal(game.skills.appraisal, 1);
  assert.equal(game.daily.appraisals, 1);
  const first = appraisalEstimate(game);
  game.skills.appraisal = 30;
  assert.equal(skillLevel(game, 'appraisal'), 5);
  const expert = appraisalEstimate(game);
  assert.ok(expert.high - expert.low < first.high - first.low);
  assert.deepEqual(appraisalEstimate(game), expert);
});

test('repair and bargaining skills affect the actual transaction rules', () => {
  const game = newGame(34);
  const base = repairOptions(game.item, game)[1];
  game.skills.repair = 30;
  const trained = repairOptions(game.item, game)[1];
  assert.ok(trained.cost < base.cost);
  assert.ok(trained.gain > base.gain);
  game.item.ask = 300;
  game.item.minAccept = 225;
  game.skills.bargaining = 40;
  assert.equal(offer(game, 210), true);
  assert.equal(game.stage, 'repair');
  assert.equal(repair(game, 'parts'), true);
  assert.equal(game.item.repairSpent, trained.cost);
  assert.equal(game.daily.repairs, 1);
});

test('orders count only matching quality sales, claim once and persist across days', () => {
  const game = newGame(31);
  const order = { ...game.order };
  game.item.fault = false;
  game.item.id = order.itemId;
  game.item.condition = 0.4;
  game.stage = 'repair';
  sell(game);
  assert.equal(game.order.progress, 0);
  assert.equal(claimOrder(game), false);
  continueDay(game);
  for (let i = 0; i < order.quantity; i++) {
    game.item.id = order.itemId;
    game.item.condition = order.condition;
    game.item.fault = false;
    game.stage = 'repair';
    assert.equal(sell(game), true);
    continueDay(game);
  }
  const restored = restoreGame(JSON.stringify(game));
  assert.equal(restored.order.progress, order.quantity);
  const before = restored.cash;
  assert.equal(claimOrder(restored), true);
  assert.equal(claimOrder(restored), false);
  assert.equal(restored.cash, before + order.reward);
  assert.equal(nextOrder(restored), true);
  assert.equal(nextOrder(restored), false);
  assert.equal(restored.order.sequence, order.sequence + 1);
  restored.stage = 'summary';
  nextDay(restored);
  assert.equal(restored.order.sequence, order.sequence + 1);
});

test('faulty goods lose value and need actual repairs before order delivery', () => {
  const game = newGame(31);
  game.item.id = game.order.itemId;
  game.item.condition = 0.8;
  game.item.fault = true;
  game.item.clues[1] = '功能检测有异常波动';
  const { marketValue } = require('../src/core');
  const brokenValue = marketValue(game.item);
  game.stage = 'repair';
  assert.equal(repair(game, 'clean'), true);
  assert.equal(sell(game), true);
  assert.equal(game.order.progress, 0);
  continueDay(game);
  game.item.id = game.order.itemId;
  game.item.condition = 0.8;
  game.item.fault = true;
  game.stage = 'repair';
  assert.equal(repair(game, 'parts'), true);
  assert.ok(marketValue(game.item) > brokenValue * 1.5);
  assert.equal(sell(game), true);
  assert.equal(game.order.progress, 1);
  assert.equal(game.lastResult.faultStatus, '已维修');
});

test('day and collection rewards cannot be repeatedly claimed after reload', () => {
  const game = newGame(32);
  game.daily.sales = 3;
  game.collection = Object.fromEntries(ITEMS.slice(0, 3).map((item) => [item.id, { sales: 1, bestProfit: 20 }]));
  const before = game.cash;
  assert.equal(claimDaily(game, 'sales'), true);
  assert.equal(claimCollection(game, 3), true);
  assert.equal(game.cash, before + 120 + 250);
  const restored = restoreGame(JSON.stringify(game));
  assert.equal(claimDaily(restored, 'sales'), false);
  assert.equal(claimCollection(restored, 3), false);
  restored.stage = 'summary';
  nextDay(restored);
  assert.equal(restored.daily.sales, 0);
  assert.equal(claimDaily(restored, 'sales'), false);
  assert.equal(claimCollection(restored, 3), false);
});

test('v1 saves keep their cash, store, collection and in-flight purchase', () => {
  const game = newGame(91);
  game.version = 1;
  game.shopLevel = 1;
  game.cash = 5432;
  game.item.id = 'camera';
  game.item.paid = 120;
  game.stage = 'repair';
  game.collection.phone = { sales: 4, bestProfit: 70 };
  for (const key of ['skills', 'daily', 'collectionClaimed', 'order']) delete game[key];
  const restored = restoreGame(JSON.stringify(game));
  assert.equal(restored.version, SAVE_VERSION);
  assert.equal(restored.shopLevel, 1);
  assert.equal(restored.cash, 5432);
  assert.equal(restored.item.id, 'camera');
  assert.equal(restored.item.paid, 120);
  assert.deepEqual(restored.collection.phone, { sales: 4, bestProfit: 70 });
  assert.deepEqual(restored.skills, { appraisal: 0, repair: 0, bargaining: 0 });
  assert.equal(sell(restored), true);
});

test('invalid progression fields are bounded without destroying valid legacy progress', () => {
  const game = newGame(91);
  game.cash = 2540;
  game.skills = { appraisal: -1, repair: 100000, bargaining: '10' };
  game.daily = { sales: 1, repairs: -9, appraisals: 9999, claimed: ['sales', 'appraisals', 'fake'] };
  game.order = { itemId: 'fake', progress: 999999, reward: 1000000 };
  game.collectionClaimed = [3, 3, 100];
  const restored = restoreGame(JSON.stringify(game));
  assert.equal(restored.cash, 2540);
  assert.deepEqual(restored.skills, { appraisal: 0, repair: 30, bargaining: 0 });
  assert.deepEqual(restored.daily.claimed, ['appraisals']);
  assert.equal(restored.daily.repairs, 0);
  assert.equal(restored.order.progress, 0);
  assert.deepEqual(restored.collectionClaimed, []);
});

test('failed and rejected ads grant no appraisal or currency', async () => {
  const game = newGame(66);
  const before = game.cash;
  assert.equal(await requestReward(game, 'expert', async () => false), false);
  assert.equal(await requestReward(game, 'expert', async () => { throw new Error('offline'); }), false);
  assert.equal(game.item.expert, false);
  assert.equal(game.skills.appraisal, 0);
  game.stage = 'repair';
  sell(game);
  const saleCash = game.cash;
  assert.equal(await requestReward(game, 'profit', async () => false), false);
  assert.equal(game.cash, saleCash);
  assert.equal(game.lastResult.bonusClaimed, false);
  assert.ok(saleCash >= before);
});

test('ad rewards are once per transaction, survive reload and reject concurrent calls', async () => {
  const game = newGame(66);
  let complete;
  const waiting = requestReward(game, 'expert', () => new Promise((resolve) => { complete = resolve; }));
  assert.equal(await requestReward(game, 'expert', async () => true), false);
  complete(true);
  assert.equal(await waiting, true);
  assert.equal(appraisalEstimate(game).exact, true);
  assert.equal(await requestReward(game, 'expert', async () => true), false);
  game.stage = 'repair';
  sell(game);
  const before = game.cash;
  assert.equal(await requestReward(game, 'profit', async () => true), true);
  assert.ok(game.cash > before);
  const saved = restoreGame(JSON.stringify(game));
  const after = saved.cash;
  assert.equal(await requestReward(saved, 'profit', async () => true), false);
  assert.equal(saved.cash, after);
});

test('finishing an ad after moving to another customer cannot reward that customer', async () => {
  const game = newGame(66);
  let complete;
  const waiting = requestReward(game, 'expert', () => new Promise((resolve) => { complete = resolve; }));
  game.stage = 'walked';
  continueDay(game);
  complete(true);
  assert.equal(await waiting, false);
  assert.equal(game.item.expert, false);
});
