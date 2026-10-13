const { createPlatform } = require('./platform');
const { box, ellipse, line, drawShopScene } = require('./art');
const { ITEMS } = require('./catalog');
const {
  DAILY_CUSTOMERS, restoreGame, offerPrices, offer, acceptCounter,
  passCustomer, repairOptions, repair, sell, continueDay, upgradeShop,
  takeAdvance, nextDay, itemType, rarityType, SHOP_STAGES, CUSTOMERS,
  SKILLS, COLLECTION_REWARDS, DAILY_GOALS, skillLevel, unlockedItems, nextShopGoal,
  inspect, appraisalEstimate, claimDaily, claimCollection, claimOrder, nextOrder, requestReward
} = require('./core');

const WIDTH = 390;
const HEIGHT = 844;
const SAVE_KEY = 'my-secondhand-shop-v1';
const C = {
  dark: '#203f40', teal: '#2b7770', coral: '#e56e57', ink: '#243a3a',
  muted: '#697e79', cream: '#f6f4e9', line: '#dce5df', pale: '#eaf3ee',
  gold: '#edbd73', white: '#ffffff'
};

const platform = createPlatform();
const canvas = platform.canvas;
const ctx = canvas.getContext('2d');
let state = restoreGame(platform.load(SAVE_KEY));
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let dpr = 1;
let buttons = [];
let ledgerTab = null;
let adPending = false;

function resize() {
  const view = platform.viewport();
  dpr = view.dpr;
  canvas.width = Math.round(view.width * dpr);
  canvas.height = Math.round(view.height * dpr);
  const safeHeight = Math.max(1, view.height - view.safeTop - view.safeBottom);
  scale = Math.min(view.width / WIDTH, safeHeight / HEIGHT);
  offsetX = (view.width - WIDTH * scale) / 2;
  offsetY = view.safeTop + (safeHeight - HEIGHT * scale) / 2;
}

function label(value, x, y, size = 16, color = C.ink, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}
function fitLabel(value, x, y, width, size = 14, color = C.ink, weight = 'normal', align = 'left') {
  let fitted = size;
  ctx.font = `${weight} ${fitted}px sans-serif`;
  while (fitted > 9 && ctx.measureText(value).width > width) { fitted -= 0.5; ctx.font = `${weight} ${fitted}px sans-serif`; }
  label(value, x, y, fitted, color, weight, align);
}
function pill(x, y, text, color = C.pale, foreground = C.teal) {
  ctx.font = 'bold 12px sans-serif';
  const width = Math.max(65, ctx.measureText(text).width + 23);
  box(ctx, x, y, width, 25, 12, color);
  label(text, x + width / 2, y + 17, 12, foreground, 'bold', 'center');
}
function button(x, y, w, h, title, action, style = 'primary', detail = '') {
  const disabled = style === 'disabled' || adPending;
  const background = style === 'primary' ? C.teal : style === 'coral' ? C.coral :
    disabled ? '#e6eae5' : style === 'outline' ? C.white : C.pale;
  const foreground = style === 'primary' || style === 'coral' ? C.white : disabled ? '#a5b1aa' : C.dark;
  box(ctx, x, y, w, h, 8, background, style === 'outline' ? C.line : null, 1.5);
  fitLabel(title, x + w / 2, y + (detail ? h / 2 - 2 : h / 2 + 6), w - 16, detail ? 15 : 16, foreground, 'bold', 'center');
  if (detail) fitLabel(detail, x + w / 2, y + h / 2 + 18, w - 16, 12, style === 'primary' || style === 'coral' ? '#e8f7ec' : C.muted, 'normal', 'center');
  if (!disabled && action) buttons.push({ x, y, w, h, action });
}
function divider(y) { line(ctx, 20, y, 370, y, C.line, 1); }
function panelBase(tag, title, subtitle) {
  box(ctx, 0, 348, 390, 515, 18, C.white);
  ctx.fillStyle = C.white; ctx.fillRect(0, 369, 390, 475);
  pill(20, 368, tag);
  label(title, 20, 423, 26, C.dark, 'bold');
  if (subtitle) fitLabel(subtitle, 20, 452, 350, 14, C.muted);
}
function money(value) { return `¥${Math.abs(value).toLocaleString('zh-CN')}`; }
function statusMessage() {
  if (adPending || state.message) fitLabel(adPending ? '视频加载中…' : state.message, 195, 831, 354, 12, C.muted, 'normal', 'center');
}

function rewarded(kind) {
  if (adPending || !platform.hasRewardedAd()) return false;
  adPending = true;
  requestReward(state, kind, platform.showRewardedAd).then((rewarded) => {
    adPending = false;
    platform.save(SAVE_KEY, JSON.stringify(state));
    if (rewarded) platform.vibrate();
  }, () => { adPending = false; state.message = '视频暂时不可用，请继续正常经营'; });
  return false;
}

function progressBar(x, y, w, value, color = C.teal) {
  box(ctx, x, y, w, 5, 2, C.line);
  if (value > 0) box(ctx, x, y, Math.max(5, w * Math.min(1, value)), 5, 2, color);
}

function drawHeader() {
  ctx.fillStyle = C.dark; ctx.fillRect(0, 0, 390, 98);
  ellipse(ctx, 32, 32, 13, 13, C.gold);
  label('拾', 32, 37, 13, C.dark, 'bold', 'center');
  label('我的破烂小店', 55, 38, 20, C.white, 'bold');
  button(263, 12, 51, 31, '经营', () => { ledgerTab = 'growth'; return true; }, 'outline');
  button(321, 12, 51, 31, '藏品', () => { ledgerTab = 'collection'; return true; }, 'outline');
  label(SHOP_STAGES[state.shopLevel].name, 21, 73, 13, '#b9d7ce');
  fitLabel(`第${state.day}天 ${Math.min(state.served + 1, DAILY_CUSTOMERS)}/${DAILY_CUSTOMERS}`, 126, 73, 94, 12, '#b9d7ce');
  fitLabel(money(state.cash), 369, 73, 142, 19, C.gold, 'bold', 'right');
}

function drawTarget() {
  const next = nextShopGoal(state);
  box(ctx, 14, 106, 362, 26, 4, '#203f40e8');
  const orderReady = state.order.progress >= state.order.quantity && !state.order.claimed;
  const dailyReady = DAILY_GOALS.some((goal) => state.daily[goal.id] >= goal.target && !state.daily.claimed.includes(goal.id));
  const text = orderReady || dailyReady ? '委托 / 今日目标有奖励可领取' : next ?
    `下一站 ${next.name} · 成交 ${Math.min(next.salesNow, next.sales)}/${next.sales} · 藏品 ${next.kindsNow}/${next.kinds}` :
    `拾光收藏馆 · 委托 ${state.order.sequence + 1} · 图鉴 ${Object.keys(state.collection).length}/10`;
  fitLabel(text, 195, 124, 340, 12, '#f9efd2', 'bold', 'center');
  if (!adPending) buttons.push({ x: 14, y: 106, w: 362, h: 26, action: () => { ledgerTab = orderReady || dailyReady ? 'orders' : 'growth'; return true; } });
}

function drawLedger() {
  buttons = [];
  ctx.fillStyle = 'rgba(22, 50, 48, .68)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  box(ctx, 12, 105, 366, 720, 8, C.white);
  label('拾光经营手册', 28, 149, 24, C.dark, 'bold');
  button(322, 119, 42, 40, '×', () => { ledgerTab = null; return true; }, 'outline');
  [['growth', '成长'], ['orders', '委托'], ['collection', '藏品']].forEach(([id, name], index) =>
    button(25 + index * 116, 169, 109, 37, name, () => { ledgerTab = id; return true; }, ledgerTab === id ? 'primary' : 'soft'));
  if (ledgerTab === 'growth') growthLedger();
  else if (ledgerTab === 'orders') ordersLedger();
  else collectionLedger();
}

function growthLedger() {
  SHOP_STAGES.forEach((stage, index) => {
    const y = 225 + index * 45;
    const reached = index <= state.shopLevel;
    ellipse(ctx, 38, y + 13, 10, 10, reached ? C.teal : '#cbd8d0');
    label(index + 1, 38, y + 17, 11, C.white, 'bold', 'center');
    label(stage.name, 58, y + 17, 15, reached ? C.dark : C.muted, 'bold');
    label(index === state.shopLevel ? '营业中' : reached ? '已达成' : money(stage.cost), 354, y + 17, 12, index === state.shopLevel ? C.teal : C.muted, 'bold', 'right');
    fitLabel(`${stage.unlock} · ${stage.customer}`, 58, y + 35, 295, 11, C.muted);
  });
  divider(452);
  label('经营技能', 28, 480, 16, C.dark, 'bold');
  SKILLS.forEach((skill, index) => {
    const y = 497 + index * 53;
    const level = skillLevel(state, skill.id);
    label(`${skill.name} Lv.${level}`, 28, y + 17, 14, C.teal, 'bold');
    label(level === 5 ? '已精通' : `${state.skills[skill.id] % skill.step}/${skill.step}`, 354, y + 17, 12, C.muted, 'normal', 'right');
    label(skill.effect, 128, y + 17, 11, C.muted);
    progressBar(28, y + 28, 326, level === 5 ? 1 : state.skills[skill.id] % skill.step / skill.step);
  });
  const next = nextShopGoal(state);
  if (next) {
    fitLabel(`下一站：${next.name} · 售价加成 ${Math.round((next.multiplier - 1) * 100)}%`, 28, 679, 327, 14, C.dark, 'bold');
    label(`成交 ${Math.min(next.salesNow, next.sales)}/${next.sales} · 藏品 ${next.kindsNow}/${next.kinds} · 资金 ${money(next.cost)}`, 28, 706, 12, C.muted);
    button(26, 735, 338, 61, next.ready ? '升级店铺' : '继续经营，达成升级目标', () => upgradeShop(state),
      next.ready && state.stage === 'summary' ? 'coral' : 'disabled', state.stage === 'summary' ? '现金、成交与藏品达标即可升级' : '每日打烊后可办理升级');
  } else {
    label('收藏馆已经开张', 28, 690, 18, C.teal, 'bold');
    label('继续收集全图鉴、精通技能和完成委托', 28, 721, 13, C.muted);
    button(26, 752, 338, 45, '查看今日委托', () => { ledgerTab = 'orders'; return true; });
  }
}

function ordersLedger() {
  const order = state.order;
  const type = itemType({ id: order.itemId });
  label(`长期委托 #${order.sequence + 1}`, 28, 239, 17, C.dark, 'bold');
  label(`${type.name} ×${order.quantity} · 品相至少 ${Math.round(order.condition * 100)}%`, 28, 269, 14, C.teal, 'bold');
  label('功能正常且品相达标的成交自动交付', 28, 296, 12, C.muted);
  progressBar(28, 311, 326, order.progress / order.quantity);
  label(`已交付 ${order.progress}/${order.quantity} · 奖励 ${money(order.reward)}`, 28, 342, 13, C.dark);
  button(28, 358, 326, 42, order.claimed ? '接取下一份委托' : order.progress >= order.quantity ? '领取委托奖励' : '等待符合要求的成交',
    () => order.claimed ? nextOrder(state) : claimOrder(state), order.claimed || order.progress >= order.quantity ? 'primary' : 'disabled');
  divider(420);
  label('今日经营目标', 28, 451, 17, C.dark, 'bold');
  DAILY_GOALS.forEach((goal, index) => {
    const y = 474 + index * 87;
    const claimed = state.daily.claimed.includes(goal.id);
    label(goal.name, 28, y + 17, 15, C.dark, 'bold');
    label(`${state.daily[goal.id]}/${goal.target} · 奖励 ${money(goal.reward)}`, 28, y + 44, 12, C.muted);
    progressBar(28, y + 58, 199, state.daily[goal.id] / goal.target);
    button(250, y + 7, 104, 46, claimed ? '已领取' : '领取', () => claimDaily(state, goal.id),
      !claimed && state.daily[goal.id] >= goal.target ? 'coral' : 'disabled');
  });
  label('每日目标随新营业日更新；长期委托保留', 28, 774, 12, C.muted);
}

function collectionLedger() {
  label(`已售种类 ${Object.keys(state.collection).length} / ${ITEMS.length}`, 28, 232, 14, C.teal, 'bold');
  const pool = unlockedItems(state);
  ITEMS.forEach((type, index) => {
    const record = state.collection[type.id];
    const y = 247 + index * 39;
    if (index % 2 === 0) box(ctx, 22, y, 346, 37, 4, '#f2f7f2');
    ellipse(ctx, 37, y + 19, 6, 6, record ? type.color : '#b7c7bf');
    label(type.name, 54, y + 16, 13, record ? C.dark : C.muted, 'bold');
    label(record ? `已售 ${record.sales} 件` : pool.some((entry) => entry.id === type.id) ? '等待首次成交' : '店铺升级后解锁', 54, y + 31, 10, C.muted);
    label(record ? `最佳 ${record.bestProfit < 0 ? '-' : '+'}${money(record.bestProfit)}` : '等待发现',
      356, y + 23, 12, record && record.bestProfit >= 0 ? C.teal : C.muted, 'bold', 'right');
  });
  COLLECTION_REWARDS.forEach((milestone, index) => {
    const claimed = state.collectionClaimed.includes(milestone.kinds);
    const ready = Object.keys(state.collection).length >= milestone.kinds;
    button(26 + (index % 2) * 173, 654 + Math.floor(index / 2) * 70, 165, 61,
      `${milestone.kinds}种 · ${milestone.name}`, () => claimCollection(state, milestone.kinds),
      !claimed && ready ? 'coral' : 'disabled', claimed ? '已领取' : `奖励 ${money(milestone.reward)}`);
  });
}

function customerPanel() {
  const item = state.item;
  const type = itemType(item);
  const customer = CUSTOMERS.find((entry) => entry.id === item.customerId);
  panelBase('上门鉴宝', '这件收不收？', `${type.name} · ${customer.name} · 品相 ${Math.round(item.condition * 100)}%`);
  label('鉴定线索', 20, 482, 13, C.muted, 'bold');
  item.clues.forEach((clue, index) => {
    ellipse(ctx, 28, 500 + index * 23, 3, 3, index === 2 && item.rareMark ? C.coral : C.teal);
    label(clue, 40, 505 + index * 23, 14, C.ink);
  });
  button(20, 566, 168, 39, item.inspected ? '已仔细鉴定' : '仔细鉴定', () => inspect(state), item.inspected ? 'disabled' : 'soft');
  if (platform.hasRewardedAd()) button(202, 566, 168, 39, item.expert ? '专家已鉴定' : '视频 · 专家鉴定',
    () => rewarded('expert'), item.expert ? 'disabled' : 'outline');
  else label(`鉴定技能 Lv.${skillLevel(state, 'appraisal')}`, 285, 591, 13, C.teal, 'bold', 'center');
  label(`开价 ${money(item.ask)}`, 20, 638, 19, C.dark, 'bold');
  const estimate = appraisalEstimate(state);
  const valueText = estimate ? estimate.exact ? `${estimate.rarity} · ${money(estimate.low)}` : `估价 ${money(estimate.low)}~${money(estimate.high)}` : '结合线索判断价值';
  fitLabel(valueText, 369, 634, 205, 12, estimate && estimate.exact ? C.coral : C.muted, 'normal', 'right');
  label('你的报价', 20, 665, 13, C.muted, 'bold');
  const prices = offerPrices(item);
  const names = ['试探', '稳妥', '原价'];
  prices.forEach((price, index) => {
    const x = 20 + index * 119;
    button(x, 681, 111, 57, `${money(price)}`, () => offer(state, price),
      price > state.cash ? 'disabled' : index === 1 ? 'primary' : 'outline');
    label(names[index], x + 55.5, 756, 11, C.muted, 'normal', 'center');
  });
  button(20, 771, 350, 43, '这件先不收', () => passCustomer(state), 'soft');
  statusMessage();
}

function counterPanel() {
  const item = state.item;
  panelBase('讨价还价', '顾客摇了摇头', `${itemType(item).name} · 原开价 ${money(item.ask)}`);
  box(ctx, 20, 481, 350, 139, 8, '#edf3eb');
  label('“这个价卖不了。', 42, 521, 20, C.dark, 'bold');
  label('再加一点，我就给你！”', 42, 552, 20, C.dark, 'bold');
  label('顾客还价', 42, 592, 13, C.muted);
  label(money(item.counter), 350, 595, 25, C.coral, 'bold', 'right');
  label('你可以接受，也可以让顾客离开', 20, 660, 14, C.muted);
  button(20, 683, 350, 62, `成交 ${money(item.counter)}`, () => acceptCounter(state),
    item.counter > state.cash ? 'disabled' : 'primary');
  button(20, 762, 350, 50, '算了，不收', () => passCustomer(state), 'outline');
  statusMessage();
}

function repairPanel() {
  const item = state.item;
  panelBase('翻新工作台', `给${itemType(item).name}整整容`, `收购 ${money(item.paid)} · 当前品相 ${Math.round(item.condition * 100)}%`);
  label('选择翻新方式', 20, 481, 13, C.muted, 'bold');
  const options = repairOptions(item, state);
  options.forEach((option, index) => {
    const y = 494 + index * 69;
    const used = item.repairsUsed.includes(option.id) || item.repairsUsed.includes('full');
    const unavailable = used || option.cost > state.cash;
    box(ctx, 20, y, 350, 60, 8, unavailable ? '#f1f2ef' : '#edf4ef', unavailable ? null : '#d8e8df');
    ellipse(ctx, 45, y + 30, 15, 15, unavailable ? '#d9ddd7' : index === 2 ? C.coral : C.teal);
    label(index === 0 ? '✦' : index === 1 ? '⚙' : '★', 45, y + 35, 15, C.white, 'bold', 'center');
    label(option.name, 70, y + 27, 15, unavailable ? '#a6ada9' : C.dark, 'bold');
    label(used ? '已完成' : option.detail, 70, y + 46, 11, C.muted);
    label(money(option.cost), 355, y + 36, 15, unavailable ? '#a6ada9' : C.coral, 'bold', 'right');
    if (!unavailable && !adPending) buttons.push({ x: 20, y, w: 350, h: 60, action: () => repair(state, option.id) });
  });
  divider(710);
  button(20, 725, 350, 75, '摆上货架，出售', () => sell(state), 'coral', '可以直接出售，也可以继续翻新');
  statusMessage();
}

function resultPanel() {
  const result = state.lastResult;
  const rarity = rarityType({ rarity: result.rarity });
  panelBase('成交记录', result.profit >= 0 ? '卖出去了！' : '这单有点亏', itemType({ id: result.itemId }).name);
  box(ctx, 20, 478, 350, 58, 8, rarity.id === 'treasure' ? '#f8ead1' : C.pale);
  label('鉴定结果', 37, 502, 13, C.muted);
  fitLabel(`${rarity.name}${result.faultStatus ? ` · ${result.faultStatus}` : ''}`, 353, 513, 225, 19, rarity.id === 'treasure' ? '#aa6d28' : C.teal, 'bold', 'right');
  label('成交售价', 20, 574, 14, C.muted);
  label(money(result.salePrice), 369, 582, 30, C.dark, 'bold', 'right');
  divider(598);
  label(result.profit >= 0 ? '本单利润' : '本单亏损', 20, 638, 15, C.muted);
  label(`${result.profit < 0 ? '-' : '+'}${money(result.profit)}`, 369, 645, 33,
    result.profit >= 0 ? C.teal : C.coral, 'bold', 'right');
  label(`收购 ${money(result.paid)}   ·   翻新 ${money(result.repairSpent)}`, 20, 686, 14, C.muted);
  if (platform.hasRewardedAd() && result.profit > 0) {
    button(20, 698, 350, 32, result.bonusClaimed ? `额外收益已领取 ${money(result.bonus || 0)}` : `视频 · 额外获得 ${money(Math.max(10, Math.round(result.profit * 0.5 / 10) * 10))}`,
      () => rewarded('profit'), result.bonusClaimed ? 'disabled' : 'outline');
  } else fitLabel(result.repaid ? `已归还周转金 ${money(result.repaid)}` :
    `议价经验已增长 · 委托进度 ${state.order.progress}/${state.order.quantity}`, 20, 714, 350, 12, C.teal);
  button(20, 738, 350, 68, state.served + 1 >= DAILY_CUSTOMERS ? '查看今日账本' : '迎接下一位顾客',
    () => continueDay(state), 'primary');
  statusMessage();
}

function walkedPanel() {
  panelBase('买卖未成', '顾客带着东西走了', `${itemType(state.item).name} · 今天还有机会`);
  box(ctx, 20, 500, 350, 125, 8, C.pale);
  label('收货也要看准时机。', 195, 551, 21, C.dark, 'bold', 'center');
  label('下一位顾客，说不定带来宝贝。', 195, 585, 14, C.muted, 'normal', 'center');
  button(20, 741, 350, 66, state.served + 1 >= DAILY_CUSTOMERS ? '查看今日账本' : '迎接下一位顾客',
    () => continueDay(state), 'primary');
  statusMessage();
}

function summaryRow(title, value, y, emphasize = false) {
  label(title, 29, y, emphasize ? 17 : 15, emphasize ? C.dark : C.muted, emphasize ? 'bold' : 'normal');
  label(value, 357, y, emphasize ? 22 : 16, emphasize ? C.teal : C.dark, 'bold', 'right');
}
function summaryPanel() {
  const profit = state.stats.revenue - state.stats.purchases - state.stats.repairs;
  panelBase('日结账本', `第 ${state.day} 天打烊`, `${DAILY_CUSTOMERS} 位顾客接待完毕`);
  box(ctx, 20, 477, 350, 172, 8, '#f5f7f1');
  summaryRow('营业额', money(state.stats.revenue), 509);
  summaryRow('采购成本', `-${money(state.stats.purchases)}`, 545);
  summaryRow('维修成本', `-${money(state.stats.repairs)}`, 581);
  line(ctx, 29, 599, 359, 599, '#d9e3d8', 1);
  summaryRow('今日利润', `${profit < 0 ? '-' : '+'}${money(profit)}`, 631, true);
  const next = nextShopGoal(state);
  if (next) {
    button(20, 670, 350, 75, next.ready ? `升级${next.name} · ${money(next.cost)}` : `下一站 · ${next.name}`,
      () => next.ready ? upgradeShop(state) : (ledgerTab = 'growth', true), next.ready ? 'coral' : 'outline',
      `成交 ${Math.min(next.salesNow, next.sales)}/${next.sales} · 藏品 ${next.kindsNow}/${next.kinds} · 需 ${money(next.cost)}`);
  } else {
    box(ctx, 20, 670, 350, 75, 8, C.pale);
    button(20, 670, 350, 75, '拾光收藏馆 · 查看委托', () => { ledgerTab = 'orders'; return true; }, 'soft', '继续完成委托、精通技能、收集藏品');
  }
  if (state.cash < 250) {
    button(20, 754, 164, 58, '借周转金 +¥400', () => takeAdvance(state), 'outline');
    button(194, 754, 176, 58, '开始新一天', () => nextDay(state), 'primary');
  } else button(20, 754, 350, 58, '开始新一天', () => nextDay(state), 'primary');
  statusMessage();
}

function frame(timestamp) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = C.dark;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
  buttons = [];
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawHeader();
  drawShopScene(ctx, state, timestamp || 0);
  drawTarget();
  if (state.stage === 'customer') customerPanel();
  else if (state.stage === 'counter') counterPanel();
  else if (state.stage === 'repair') repairPanel();
  else if (state.stage === 'result') resultPanel();
  else if (state.stage === 'walked') walkedPanel();
  else summaryPanel();
  if (ledgerTab) drawLedger();
  platform.requestFrame(frame);
}

platform.onTap((point) => {
  const x = (point.x - offsetX) / scale;
  const y = (point.y - offsetY) / scale;
  const hit = buttons.find((entry) => x >= entry.x && x <= entry.x + entry.w && y >= entry.y && y <= entry.y + entry.h);
  if (hit) {
    if (hit.action()) platform.vibrate();
    platform.save(SAVE_KEY, JSON.stringify(state));
  }
});
platform.onResize(resize);
resize();
platform.requestFrame(frame);
