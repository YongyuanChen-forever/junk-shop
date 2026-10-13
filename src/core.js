const { ITEMS, RARITY } = require('./catalog');
const { SHOP_STAGES, CUSTOMERS, SKILLS, COLLECTION_REWARDS, DAILY_GOALS } = require('./progression');

const SAVE_VERSION = 2;
const DAILY_CUSTOMERS = 5;
const UPGRADE_COST = 900;
const rewardRequests = new WeakSet();

function integer(value, max = 1000000) { return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, max) : 0; }
function skillLevel(state, id) {
  const config = SKILLS.find((entry) => entry.id === id);
  return config ? Math.min(5, Math.floor(integer(state.skills && state.skills[id]) / config.step)) : 0;
}
function unlockedItems(state) {
  const ids = SHOP_STAGES.slice(0, state.shopLevel + 1).flatMap((entry) => entry.items);
  return ITEMS.filter((entry) => ids.includes(entry.id));
}
function salesCount(state) { return Object.values(state.collection || {}).reduce((sum, record) => sum + record.sales, 0); }
function nextShopGoal(state) {
  const next = SHOP_STAGES[state.shopLevel + 1];
  if (!next) return null;
  const sales = salesCount(state);
  const kinds = Object.keys(state.collection).length;
  return { ...next, salesNow: sales, kindsNow: kinds, ready: state.cash >= next.cost && sales >= next.sales && kinds >= next.kinds };
}
function dailyProgress() { return { sales: 0, repairs: 0, appraisals: 0, claimed: [] }; }
function createOrder(state, sequence = 0) {
  const pool = unlockedItems(state);
  const type = pool[sequence % pool.length];
  return { sequence, itemId: type.id, quantity: state.shopLevel < 2 ? 2 : 3,
    condition: state.shopLevel < 2 ? 0.60 : 0.72, progress: 0, claimed: false,
    reward: 180 + state.shopLevel * 130 };
}

function money(value) { return Math.round(value / 10) * 10; }
function random(state) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
function itemType(item) { return ITEMS.find((entry) => entry.id === item.id); }
function rarityType(item) { return RARITY.find((entry) => entry.id === item.rarity); }
function marketValue(item) {
  const type = itemType(item);
  const rarity = rarityType(item);
  const fixed = item.repairsUsed && item.repairsUsed.includes('full');
  const patched = item.repairsUsed && item.repairsUsed.includes('parts');
  const functionalValue = item.fault ? fixed ? 1 : patched ? 0.82 : 0.38 : 1;
  return money(type.baseValue * (0.42 + 0.82 * item.condition) * rarity.multiplier * item.hiddenMultiplier * functionalValue);
}
function offerPrices(item) {
  return [money(item.ask * 0.45), money(item.ask * 0.7), item.ask];
}

function spawnCustomer(state) {
  const pool = unlockedItems(state);
  const type = pool[Math.floor(random(state) * pool.length)];
  const customers = CUSTOMERS.filter((entry) => entry.minimum <= state.shopLevel);
  const customer = customers[Math.floor(random(state) * customers.length)];
  const condition = Math.round((0.34 + random(state) * 0.43) * 100) / 100;
  const roll = random(state);
  const commonChance = Math.max(0.42, 0.72 - state.shopLevel * 0.06);
  const treasureChance = 0.06 + state.shopLevel * 0.025;
  const rarity = roll < commonChance ? 'common' : roll < 1 - treasureChance ? 'rare' : 'treasure';
  const hiddenMultiplier = rarity === 'treasure' ? 1.25 + random(state) * 0.7 : 1;
  const ask = Math.max(80, money(type.baseValue * (0.34 + condition * 0.42) * (0.83 + random(state) * 0.32)));
  const minAccept = money(ask * (0.52 + random(state) * 0.23) * customer.acceptance);
  const patience = random(state);
  const rareMark = random(state) < (rarity === 'common' ? 0.15 : 0.82);
  const fault = random(state) < 0.18;
  state.item = {
    id: type.id, name: type.name, baseValue: type.baseValue,
    repairCost: type.repairCost, image: type.id,
    condition, rarity, hiddenMultiplier, ask, minAccept, patience,
    clues: [type.clues[0], fault ? '功能检测有异常波动' : type.clues[1], rareMark ? type.rareClue : type.clues[2]],
    rareMark, paid: 0, repairSpent: 0, repairsUsed: [], offerAttempts: 0,
    customerId: customer.id, inspected: false, expert: false, fault
  };
  state.stage = 'customer';
  state.message = '';
}

function newGame(seed = Date.now()) {
  const state = {
    version: SAVE_VERSION,
    seed: Number(seed) >>> 0,
    cash: 1500,
    day: 1,
    served: 0,
    shopLevel: 0,
    totalProfit: 0,
    totalDebt: 0,
    collection: {},
    skills: { appraisal: 0, repair: 0, bargaining: 0 },
    daily: dailyProgress(),
    collectionClaimed: [],
    order: null,
    stats: { revenue: 0, purchases: 0, repairs: 0 },
    stage: 'customer',
    item: null,
    lastResult: null,
    message: ''
  };
  state.order = createOrder(state);
  spawnCustomer(state);
  return state;
}

function restoreGame(value) {
  try {
    const state = typeof value === 'string' ? JSON.parse(value) : value;
    if (!state || ![1, SAVE_VERSION].includes(state.version) || !Number.isFinite(state.cash) ||
        state.cash < 0 || !Number.isInteger(state.day) || state.day < 1 ||
        !Number.isInteger(state.served) || state.served < 0 || state.served > DAILY_CUSTOMERS ||
        !state.stats || !['revenue', 'purchases', 'repairs'].every((key) => Number.isFinite(state.stats[key]) && state.stats[key] >= 0) ||
        !Number.isFinite(state.totalDebt) || state.totalDebt < 0 ||
        !Number.isInteger(state.shopLevel) || state.shopLevel < 0 || state.shopLevel >= SHOP_STAGES.length ||
        !Number.isFinite(state.totalProfit) || Math.abs(state.totalProfit) > 1e12 ||
        !Number.isInteger(state.seed) ||
        !['customer', 'counter', 'repair', 'result', 'walked', 'summary'].includes(state.stage)) return newGame();
    if (state.item && (!itemType(state.item) || !rarityType(state.item) ||
        !Number.isFinite(state.item.condition) || state.item.condition < 0 || state.item.condition > 1 ||
        !Number.isFinite(state.item.ask) || state.item.ask <= 0 || state.item.ask > 1e9 ||
        !Number.isFinite(state.item.minAccept) || state.item.minAccept < 0 || state.item.minAccept > state.item.ask ||
        !Number.isFinite(state.item.hiddenMultiplier) || state.item.hiddenMultiplier < 1 || state.item.hiddenMultiplier > 3 ||
        !Number.isFinite(state.item.paid) || state.item.paid < 0 || state.item.paid > 1e9 ||
        !Number.isFinite(state.item.repairSpent) || state.item.repairSpent < 0 || state.item.repairSpent > 1e9 ||
        !Number.isFinite(state.item.patience) || state.item.patience < 0 || state.item.patience > 1 ||
        !Array.isArray(state.item.repairsUsed) || !Array.isArray(state.item.clues))) return newGame();
    if (state.stage === 'counter' && (!state.item || !Number.isFinite(state.item.counter) || state.item.counter <= 0 || state.item.counter > 1e9)) return newGame();
    if (state.stage !== 'summary' && !state.item) return newGame();
    if (state.stage === 'result' && (!state.lastResult ||
        !ITEMS.some((entry) => entry.id === state.lastResult.itemId) ||
        !RARITY.some((entry) => entry.id === state.lastResult.rarity) ||
        !['paid', 'repairSpent', 'salePrice', 'profit'].every((key) => Number.isFinite(state.lastResult[key])))) return newGame();
    const savedCollection = state.collection && typeof state.collection === 'object' && !Array.isArray(state.collection) ? state.collection : {};
    state.collection = {};
    for (const type of ITEMS) {
      const record = savedCollection[type.id];
      if (record && Number.isSafeInteger(record.sales) && record.sales > 0 && record.sales <= 1000000 &&
          Number.isFinite(record.bestProfit) && Math.abs(record.bestProfit) <= 1e9) {
        state.collection[type.id] = { sales: record.sales, bestProfit: record.bestProfit };
      }
    }
    state.version = SAVE_VERSION;
    state.day = Math.min(state.day, 1000000);
    state.seed = state.seed >>> 0;
    state.cash = Math.min(state.cash, 1e12);
    state.totalDebt = Math.min(state.totalDebt, 1e12);
    state.skills = Object.fromEntries(SKILLS.map((entry) => [entry.id, integer(state.skills && state.skills[entry.id], entry.step * 5)]));
    const savedDaily = state.daily || {};
    state.daily = dailyProgress();
    for (const entry of DAILY_GOALS) state.daily[entry.id] = integer(savedDaily[entry.id], entry.target);
    state.daily.claimed = DAILY_GOALS.filter((entry) => Array.isArray(savedDaily.claimed) && savedDaily.claimed.includes(entry.id) && state.daily[entry.id] >= entry.target).map((entry) => entry.id);
    state.collectionClaimed = COLLECTION_REWARDS.filter((entry) => Array.isArray(state.collectionClaimed) && state.collectionClaimed.includes(entry.kinds) && Object.keys(state.collection).length >= entry.kinds).map((entry) => entry.kinds);
    const savedOrder = state.order;
    const validOrder = savedOrder && ITEMS.some((entry) => entry.id === savedOrder.itemId) &&
      Number.isInteger(savedOrder.sequence) && savedOrder.sequence >= 0 && savedOrder.sequence <= 1000000 &&
      [2, 3].includes(savedOrder.quantity) && [0.60, 0.72].includes(savedOrder.condition) &&
      Number.isInteger(savedOrder.progress) && savedOrder.progress >= 0 && savedOrder.progress <= savedOrder.quantity &&
      Number.isInteger(savedOrder.reward) && savedOrder.reward >= 180 && savedOrder.reward <= 700;
    state.order = validOrder ? { sequence: savedOrder.sequence, itemId: savedOrder.itemId,
      quantity: savedOrder.quantity, condition: savedOrder.condition, progress: savedOrder.progress,
      reward: savedOrder.reward, claimed: Boolean(savedOrder.claimed && savedOrder.progress === savedOrder.quantity) } : createOrder(state);
    if (state.item) {
      state.item.customerId = CUSTOMERS.some((entry) => entry.id === state.item.customerId) ? state.item.customerId : 'neighbor';
      state.item.inspected = state.item.inspected === true;
      state.item.expert = state.item.expert === true;
      state.item.fault = state.item.fault === true;
      state.item.rareMark = state.item.rareMark === true;
      state.item.offerAttempts = integer(state.item.offerAttempts, 100);
      state.item.repairsUsed = ['clean', 'parts', 'full'].filter((id) => state.item.repairsUsed.includes(id));
      state.item.clues = state.item.clues.filter((entry) => typeof entry === 'string').slice(0, 3).map((entry) => entry.slice(0, 40));
    }
    if (state.lastResult) {
      state.lastResult.bonusClaimed = state.lastResult.bonusClaimed === true;
      state.lastResult.bonus = integer(state.lastResult.bonus, 1e9);
      state.lastResult.repaid = integer(state.lastResult.repaid, 1e9);
      state.lastResult.faultStatus = ['有故障', '已维修'].includes(state.lastResult.faultStatus) ? state.lastResult.faultStatus : '';
    }
    state.message = '';
    return state;
  } catch (_) { return newGame(); }
}

function buy(state, price) {
  if (price > state.cash || price < 0) return false;
  state.cash -= price;
  state.stats.purchases += price;
  state.item.paid = price;
  state.stage = 'repair';
  state.skills.bargaining = Math.min(40, state.skills.bargaining + 1);
  state.message = `以 ¥${price} 收下了！`;
  return true;
}

function offer(state, price) {
  if (state.stage !== 'customer' || !offerPrices(state.item).includes(price)) return false;
  if (price > state.cash) { state.message = '手头现金不够'; return false; }
  const bargaining = skillLevel(state, 'bargaining');
  const minimum = money(state.item.minAccept * (1 - bargaining * 0.025));
  if (price >= minimum) return buy(state, price);
  state.item.offerAttempts += 1;
  if (price === offerPrices(state.item)[0] && state.item.patience < Math.max(0.15, 0.38 - bargaining * 0.035)) {
    state.stage = 'walked';
    state.message = '报价太低，顾客直接离开了';
    return true;
  }
  state.item.counter = money(minimum * 1.06);
  state.stage = 'counter';
  state.message = '老板，这价也太低啦！';
  return true;
}

function acceptCounter(state) {
  if (state.stage !== 'counter') return false;
  if (state.item.counter > state.cash) { state.message = '手头现金不够'; return false; }
  return buy(state, state.item.counter);
}

function passCustomer(state) {
  if (!['customer', 'counter'].includes(state.stage)) return false;
  state.stage = 'walked';
  state.message = '这笔买卖没谈成';
  return true;
}

function repairOptions(item, state) {
  const type = itemType(item);
  const level = state ? skillLevel(state, 'repair') : 0;
  return [
    { id: 'clean', name: '仔细清洁', cost: money(type.repairCost * 0.27), gain: 0.08, detail: '除尘抛光 · 小幅增值' },
    { id: 'parts', name: '更换零件', cost: money(type.repairCost), gain: 0.20, detail: '换掉损坏零件 · 稳定增值' },
    { id: 'full', name: '全面翻新', cost: money(type.repairCost * 2), gain: 0.35, detail: '内外焕新 · 最大增值' }
  ].map((entry) => ({ ...entry, cost: Math.max(10, money(entry.cost * (1 - level * 0.05))), gain: entry.gain + level * 0.01,
    detail: item.fault && entry.id === 'parts' ? '维修故障 · 恢复大部分价值' : item.fault && entry.id === 'full' ? '彻底维修 · 恢复完整价值' : entry.detail }));
}

function repair(state, id) {
  if (state.stage !== 'repair') return false;
  const option = repairOptions(state.item, state).find((entry) => entry.id === id);
  if (!option || state.item.repairsUsed.includes(id) || state.item.repairsUsed.includes('full')) return false;
  if (option.cost > state.cash) { state.message = '现金不足，先直接出售吧'; return false; }
  state.cash -= option.cost;
  state.stats.repairs += option.cost;
  state.item.repairSpent += option.cost;
  state.item.condition = Math.min(0.98, Math.round((state.item.condition + option.gain) * 100) / 100);
  state.item.repairsUsed.push(id);
  state.skills.repair = Math.min(30, state.skills.repair + 1);
  state.daily.repairs = Math.min(2, state.daily.repairs + 1);
  state.message = `${option.name}完成，品相提升！`;
  return true;
}

function sell(state) {
  if (state.stage !== 'repair') return false;
  const salePrice = money(marketValue(state.item) * SHOP_STAGES[state.shopLevel].multiplier);
  const profit = salePrice - state.item.paid - state.item.repairSpent;
  state.cash += salePrice;
  const repaid = Math.min(state.totalDebt, salePrice);
  state.cash -= repaid;
  state.totalDebt -= repaid;
  state.stats.revenue += salePrice;
  state.totalProfit += profit;
  state.lastResult = {
    itemId: state.item.id,
    rarity: state.item.rarity,
    paid: state.item.paid,
    repairSpent: state.item.repairSpent,
    salePrice,
    profit, repaid, bonusClaimed: false,
    faultStatus: state.item.fault ? state.item.repairsUsed.some((id) => ['parts', 'full'].includes(id)) ? '已维修' : '有故障' : ''
  };
  if (!state.collection) state.collection = {};
  const record = state.collection[state.item.id];
  state.collection[state.item.id] = {
    sales: Math.min(1000000, (record ? record.sales : 0) + 1),
    bestProfit: record ? Math.max(record.bestProfit, profit) : profit
  };
  state.daily.sales = Math.min(3, state.daily.sales + 1);
  if (state.order && !state.order.claimed && state.order.itemId === state.item.id &&
      state.item.condition >= state.order.condition && (!state.item.fault || state.item.repairsUsed.some((id) => ['parts', 'full'].includes(id)))) {
    state.order.progress = Math.min(state.order.quantity, state.order.progress + 1);
  }
  state.stage = 'result';
  state.message = profit >= 0 ? '这单赚到了！' : '这单亏了，下一件再看准些';
  return true;
}

function continueDay(state) {
  if (!['result', 'walked'].includes(state.stage)) return false;
  state.served += 1;
  if (state.served >= DAILY_CUSTOMERS) {
    state.stage = 'summary';
    state.item = null;
    state.message = '';
  } else spawnCustomer(state);
  return true;
}

function upgradeShop(state) {
  const next = nextShopGoal(state);
  if (state.stage !== 'summary' || !next || !next.ready) return false;
  state.cash -= next.cost;
  state.shopLevel += 1;
  state.message = `${SHOP_STAGES[state.shopLevel].name}开张！解锁${SHOP_STAGES[state.shopLevel].customer}`;
  return true;
}

function takeAdvance(state) {
  if (state.stage !== 'summary' || state.cash >= 250) return false;
  state.cash += 400;
  state.totalDebt += 400;
  state.message = '借到 ¥400 周转金，售出后归还';
  return true;
}

function nextDay(state) {
  if (state.stage !== 'summary') return false;
  state.day += 1;
  state.served = 0;
  state.stats = { revenue: 0, purchases: 0, repairs: 0 };
  state.daily = dailyProgress();
  state.lastResult = null;
  spawnCustomer(state);
  return true;
}

function inspect(state) {
  if (!['customer', 'counter'].includes(state.stage) || state.item.inspected) return false;
  state.item.inspected = true;
  state.skills.appraisal = Math.min(30, state.skills.appraisal + 1);
  state.daily.appraisals = Math.min(3, state.daily.appraisals + 1);
  state.message = '鉴定经验 +1，结合线索再报价';
  return true;
}

function appraisalEstimate(state) {
  const item = state.item;
  if (!item || (!item.inspected && !item.expert)) return null;
  const value = money(marketValue(item) * SHOP_STAGES[state.shopLevel].multiplier);
  if (item.expert) return { low: value, high: value, exact: true, rarity: rarityType(item).name };
  const uncertainty = 0.48 - skillLevel(state, 'appraisal') * 0.065;
  // Stable uncertainty keeps repeated inspection from revealing an exact value.
  const center = value * (item.rareMark ? 1.08 : 0.93);
  return { low: money(center * (1 - uncertainty)), high: money(center * (1 + uncertainty)), exact: false };
}

function claimDaily(state, id) {
  const goal = DAILY_GOALS.find((entry) => entry.id === id);
  if (!goal || state.daily[goal.id] < goal.target || state.daily.claimed.includes(id)) return false;
  state.daily.claimed.push(id);
  state.cash += goal.reward;
  state.message = `今日目标完成，获得 ¥${goal.reward}`;
  return true;
}

function claimCollection(state, kinds) {
  const milestone = COLLECTION_REWARDS.find((entry) => entry.kinds === kinds);
  if (!milestone || Object.keys(state.collection).length < kinds || state.collectionClaimed.includes(kinds)) return false;
  state.collectionClaimed.push(kinds);
  state.cash += milestone.reward;
  state.message = `${milestone.name}达成，获得 ¥${milestone.reward}`;
  return true;
}

function claimOrder(state) {
  if (!state.order || state.order.claimed || state.order.progress < state.order.quantity) return false;
  state.order.claimed = true;
  state.cash += state.order.reward;
  state.message = `委托完成，获得 ¥${state.order.reward}`;
  return true;
}

function nextOrder(state) {
  if (!state.order || !state.order.claimed) return false;
  state.order = createOrder(state, Math.min(1000000, state.order.sequence + 1));
  state.message = '新委托已接下，符合要求的成交会计入进度';
  return true;
}

async function requestReward(state, kind, showAd) {
  const item = state.item;
  const result = state.lastResult;
  if (rewardRequests.has(state) || typeof showAd !== 'function') return false;
  if (kind === 'expert' && (!['customer', 'counter'].includes(state.stage) || !item || item.expert)) return false;
  if (kind === 'profit' && (state.stage !== 'result' || !result || result.profit <= 0 || result.bonusClaimed)) return false;
  if (!['expert', 'profit'].includes(kind)) return false;
  rewardRequests.add(state);
  let completed = false;
  try { completed = await showAd() === true; } catch (_) { completed = false; }
  rewardRequests.delete(state);
  if (!completed) { state.message = '未完成视频，本次未领取奖励'; return false; }
  if (kind === 'expert') {
    if (state.item !== item || !['customer', 'counter'].includes(state.stage) || item.expert) return false;
    inspect(state);
    item.expert = true;
    state.message = '专家鉴定完成：已显示当前真实估价';
  } else {
    if (state.lastResult !== result || state.stage !== 'result' || result.bonusClaimed) return false;
    result.bonusClaimed = true;
    const bonus = Math.max(10, money(result.profit * 0.5));
    const repaid = Math.min(state.totalDebt, bonus);
    state.totalDebt -= repaid;
    state.cash += bonus - repaid;
    result.bonus = bonus;
    state.message = `额外收益 ¥${bonus}${repaid ? `，归还周转金 ¥${repaid}` : ''}`;
  }
  return true;
}

module.exports = {
  SAVE_VERSION, DAILY_CUSTOMERS, UPGRADE_COST, newGame, restoreGame, marketValue,
  offerPrices, offer, acceptCounter, passCustomer, repairOptions, repair, sell,
  continueDay, upgradeShop, takeAdvance, nextDay, itemType, rarityType,
  SHOP_STAGES, CUSTOMERS, SKILLS, COLLECTION_REWARDS, DAILY_GOALS, unlockedItems,
  salesCount, nextShopGoal, skillLevel, inspect, appraisalEstimate, claimDaily,
  claimCollection, claimOrder, nextOrder, requestReward
};
