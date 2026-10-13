const test = require('node:test');
const assert = require('node:assert/strict');
const {
  newGame, restoreGame, offerPrices, offer, acceptCounter, passCustomer,
  repairOptions, repair, sell, continueDay, marketValue, upgradeShop,
  nextDay, takeAdvance
} = require('../src/core');

test('negotiation, repair, sale and saved state form a complete visit', () => {
  const game = newGame(7);
  game.item.patience = 1;
  const ask = game.item.ask;
  assert.equal(offer(game, offerPrices(game.item)[0]), true);
  assert.equal(game.stage, 'counter');
  assert.ok(game.item.counter < ask);
  assert.equal(acceptCounter(game), true);
  assert.equal(game.stage, 'repair');
  const paid = game.item.paid;
  const cost = repairOptions(game.item)[0].cost;
  assert.equal(repair(game, 'clean'), true);
  assert.equal(game.item.repairSpent, cost);
  assert.equal(repair(game, 'clean'), false);
  const value = marketValue(game.item);
  assert.equal(sell(game), true);
  assert.equal(game.lastResult.profit, value - paid - cost);
  assert.equal(game.stats.revenue, value);
  assert.equal(restoreGame(JSON.stringify(game)).stage, 'result');
  assert.equal(continueDay(game), true);
  assert.equal(game.served, 1);
  assert.equal(game.stage, 'customer');
});

test('five visits produce an accurate day summary and next day', () => {
  const game = newGame(99);
  for (let i = 0; i < 5; i++) {
    assert.equal(passCustomer(game), true);
    assert.equal(continueDay(game), true);
  }
  assert.equal(game.stage, 'summary');
  assert.equal(game.served, 5);
  assert.equal(offer(game, 1), false);
  assert.equal(upgradeShop(game), false);
  game.collection = { phone: { sales: 2, bestProfit: 100 }, radio: { sales: 1, bestProfit: 100 } };
  assert.equal(upgradeShop(game), true);
  assert.equal(game.shopLevel, 1);
  assert.equal(nextDay(game), true);
  assert.equal(game.day, 2);
  assert.equal(game.served, 0);
  assert.equal(game.stage, 'customer');
});

test('cash limits repairs and emergency advance avoids a dead end', () => {
  const game = newGame(5);
  assert.equal(offer(game, offerPrices(game.item)[2]), true);
  game.cash = 0;
  assert.equal(repair(game, 'full'), false);
  assert.equal(sell(game), true);
  assert.ok(game.cash > 0);
  continueDay(game);
  while (game.stage !== 'summary') {
    passCustomer(game);
    continueDay(game);
  }
  game.cash = 0;
  assert.equal(takeAdvance(game), true);
  assert.equal(game.cash, 400);
  assert.equal(game.totalDebt, 400);
});

test('invalid saves recover to a fresh game', () => {
  assert.equal(restoreGame('{bad json').day, 1);
  assert.equal(restoreGame('{"version":1,"cash":3,"stage":"repair"}').stage, 'customer');
  const brokenResult = newGame(4);
  brokenResult.stage = 'result';
  brokenResult.lastResult = null;
  assert.equal(restoreGame(JSON.stringify(brokenResult)).stage, 'customer');
});

test('the upgraded shop gives a sale bonus', () => {
  const basic = newGame(11);
  const upgraded = newGame(11);
  basic.stage = 'repair';
  upgraded.stage = 'repair';
  upgraded.shopLevel = 1;
  sell(basic);
  sell(upgraded);
  assert.ok(upgraded.lastResult.salePrice > basic.lastResult.salePrice);
});

test('the collection keeps each item\'s best sale across visits and old saves', () => {
  const game = newGame(11);
  const id = game.item.id;
  game.stage = 'repair';
  game.item.paid = 1000;
  assert.equal(sell(game), true);
  const firstProfit = game.lastResult.profit;
  assert.deepEqual(game.collection[id], { sales: 1, bestProfit: firstProfit });
  continueDay(game);
  game.item.id = id;
  game.item.paid = 0;
  game.stage = 'repair';
  assert.equal(sell(game), true);
  assert.equal(game.collection[id].sales, 2);
  assert.equal(game.collection[id].bestProfit, Math.max(firstProfit, game.lastResult.profit));
  const bestProfit = game.collection[id].bestProfit;
  continueDay(game);
  game.item.id = id;
  game.item.paid = 10000;
  game.stage = 'repair';
  assert.equal(sell(game), true);
  assert.equal(game.collection[id].sales, 3);
  assert.equal(game.collection[id].bestProfit, bestProfit);
  const restored = restoreGame(JSON.stringify(game));
  assert.deepEqual(restored.collection[id], game.collection[id]);
  delete game.collection;
  assert.deepEqual(restoreGame(JSON.stringify(game)).collection, {});
});

test('invalid collection entries cannot corrupt the saved collection', () => {
  const game = newGame(9);
  game.collection = { phone: { sales: -1, bestProfit: Infinity }, unknown: { sales: 4, bestProfit: 10 } };
  assert.deepEqual(restoreGame(JSON.stringify(game)).collection, {});
});

test('special marks offer a useful but imperfect appraisal clue', () => {
  const counts = { common: [0, 0], rare: [0, 0] };
  for (let seed = 1; seed <= 2000; seed++) {
    const item = newGame(seed).item;
    const group = item.rarity === 'common' ? counts.common : counts.rare;
    group[0] += Number(item.rareMark);
    group[1] += 1;
    if (item.rareMark) assert.equal(item.clues[2], require('../src/catalog').ITEMS.find((type) => type.id === item.id).rareClue);
  }
  const commonRate = counts.common[0] / counts.common[1];
  const rareRate = counts.rare[0] / counts.rare[1];
  assert.ok(commonRate > 0 && commonRate < 0.3);
  assert.ok(rareRate > 0.65 && rareRate < 1);
});

test('an insulting offer may make a customer leave', () => {
  const game = newGame(19);
  game.item.patience = 0;
  assert.equal(offer(game, offerPrices(game.item)[0]), true);
  assert.equal(game.stage, 'walked');
  assert.equal(game.cash, 1500);
});

test('sale proceeds repay an emergency advance', () => {
  const game = newGame(23);
  game.stage = 'summary';
  game.cash = 0;
  assert.equal(takeAdvance(game), true);
  assert.equal(nextDay(game), true);
  const price = offerPrices(game.item)[0];
  game.item.patience = 1;
  offer(game, price);
  if (game.stage === 'counter') acceptCounter(game);
  const cashBeforeSale = game.cash;
  assert.equal(sell(game), true);
  assert.equal(game.lastResult.repaid, Math.min(400, game.lastResult.salePrice));
  assert.equal(game.totalDebt, 400 - game.lastResult.repaid);
  assert.equal(game.cash, cashBeforeSale + game.lastResult.salePrice - game.lastResult.repaid);
});
