const { createPlatform } = require('./platform');
const { box, ellipse, line, drawShopScene, drawItem } = require('./art');
const { ITEMS } = require('./catalog');
const {
  DAILY_CUSTOMERS, restoreGame, offerPrices, offer, acceptCounter,
  passCustomer, repairOptions, repair, sell, continueDay, upgradeShop,
  takeAdvance, nextDay, itemType, rarityType, SHOP_STAGES, CUSTOMERS,
  SKILLS, COLLECTION_REWARDS, DAILY_GOALS, skillLevel, unlockedItems, nextShopGoal,
  inspect, appraisalEstimate, claimDaily, claimCollection, claimOrder, nextOrder, requestReward
} = require('./core');
const { COLORS: C, DESIGN_WIDTH, DESIGN_HEIGHT, AUTHOR_TO_DESIGN, layoutViewport, text, fitText, dashedLine } = require('./ui');

const WIDTH = 390;
const SAVE_KEY = 'my-secondhand-shop-v1';
const platform = createPlatform();
const canvas = platform.canvas;
const ctx = canvas.getContext('2d');
let state = restoreGame(platform.load(SAVE_KEY));
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let dpr = 1;
let height = DESIGN_HEIGHT / AUTHOR_TO_DESIGN;
let buttons = [];
let ledgerTab = null;
let growthSection = 'road';
let collectionPage = 0;
let adPending = false;
let touchFeedback = null;
let sceneAsset = null;
let sceneAssetStatus = 'loading';

function loadSceneAsset() {
  try {
    const image = typeof tt !== 'undefined' && tt.createImage ? tt.createImage() :
      typeof Image !== 'undefined' ? new Image() : null;
    if (!image) { sceneAssetStatus = 'fallback'; return; }
    image.onload = () => { sceneAsset = image; sceneAssetStatus = 'loaded'; };
    image.onerror = () => { sceneAssetStatus = 'fallback'; };
    image.src = 'assets/ui/shop-scene.png';
  } catch (_) { sceneAssetStatus = 'fallback'; }
}

function resize() {
  const view = platform.viewport();
  const layout = layoutViewport(view);
  dpr = view.dpr;
  canvas.width = Math.round(view.width * dpr);
  canvas.height = Math.round(view.height * dpr);
  scale = layout.scale;
  height = layout.height;
  offsetX = layout.offsetX;
  offsetY = layout.offsetY;
}
const label = (...args) => text(ctx, ...args);
const fitLabel = (...args) => fitText(ctx, ...args);
function money(value) { return `¥${Math.abs(value).toLocaleString('zh-CN')}`; }
function compactMoney(value) {
  if (Math.abs(value) >= 1e8) return `¥${(Math.abs(value) / 1e8).toFixed(2)}亿`;
  if (Math.abs(value) >= 1e5) return `¥${(Math.abs(value) / 1e4).toFixed(1)}万`;
  return money(value);
}
function divider(y) { dashedLine(ctx, 22, y, 368); }
function sceneBottom() { return Math.max(220, 264 + (height - 694) * (height < 694 ? 0.95 : 0.78)); }

function icon(kind, x, y, color = C.teal, size = 18) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 18, size / 18);
  if (kind === 'close') {
    line(ctx, -5, -5, 5, 5, color, 2); line(ctx, -5, 5, 5, -5, color, 2);
  } else if (kind === 'arrow') {
    line(ctx, -6, 0, 6, 0, color, 2); line(ctx, 2, -4, 6, 0, color, 2); line(ctx, 2, 4, 6, 0, color, 2);
  } else if (kind === 'inspect') {
    ellipse(ctx, -2, -2, 5, 5, null, color, 2); line(ctx, 2, 2, 7, 7, color, 2.5);
  } else if (kind === 'ledger') {
    box(ctx, -6, -8, 12, 16, 2, null, color, 1.6);
    line(ctx, -2, -3, 3, -3, color, 1.5); line(ctx, -2, 1, 3, 1, color, 1.5);
  } else if (kind === 'collection') {
    box(ctx, -7, -6, 14, 13, 2, null, color, 1.6); line(ctx, -7, -1, 7, -1, color, 1.4);
    box(ctx, -2, -8, 4, 4, 1, color);
  } else if (kind === 'check') {
    line(ctx, -6, 0, -2, 4, color, 2.3); line(ctx, -2, 4, 6, -5, color, 2.3);
  } else if (kind === 'play') {
    ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(6, 0); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  ctx.restore();
}

function button(x, y, w, h, title, action, style = 'primary', detail = '', glyph = null) {
  const disabled = style === 'disabled' || adPending;
  const solid = style === 'primary' || style === 'coral';
  const background = disabled ? '#edf0eb' : style === 'primary' ? C.teal : style === 'coral' ? C.coral :
    style === 'outline' ? C.white : C.pale;
  const foreground = disabled ? '#929f98' : solid ? C.white : C.dark;
  if (solid && !disabled) box(ctx, x, y + 3, w, h, 7, style === 'coral' ? '#b85649' : '#165b47');
  box(ctx, x, y, w, h, 7, background, solid ? null : disabled ? '#e1e6e0' : C.line, 1);
  if (solid && !disabled) line(ctx, x + 11, y + 2, x + w - 11, y + 2, '#ffffff35', 1);
  const labelX = x + w / 2 + (glyph ? 10 : 0);
  if (glyph) icon(glyph, glyph === 'close' ? x + w / 2 : x + Math.max(21, (w - Math.min(180, title.length * 15)) / 2 - 8), y + h / 2 - (detail ? 7 : 0), foreground, 17);
  if (glyph !== 'close') {
    fitLabel(title, labelX, y + (detail ? h / 2 - 2 : h / 2 + 5.5), w - (glyph ? 44 : 18), detail ? 14 : 15, foreground, 'bold', 'center');
    if (detail) fitLabel(detail, x + w / 2, y + h / 2 + 17, w - 18, 11.5,
      disabled ? '#84928a' : solid ? '#ffffffdb' : C.muted, 'normal', 'center');
  }
  buttons.push({ x, y, w, h, title, action, disabled });
}

function progressBar(x, y, w, value, color = C.teal) {
  box(ctx, x, y, w, 5, 2.5, C.line);
  if (value > 0) box(ctx, x, y, Math.max(5, w * Math.min(1, value)), 5, 2.5, color);
}

function panelBase(tag, title, subtitle) {
  const top = sceneBottom();
  const compact = height < 670;
  ctx.fillStyle = C.cream; ctx.fillRect(0, top, WIDTH, height - top);
  line(ctx, 0, top, WIDTH, top, '#dddace', 1);
  if (!compact) {
    box(ctx, 22, top + 15, 7, 7, 1, C.coral);
    label(tag, 36, top + 23, 11.5, C.teal, 'bold');
  }
  label(title, 22, top + (compact ? 33 : 55), compact ? 21 : 23, C.dark, 'bold');
  if (subtitle) fitLabel(subtitle, 22, top + (compact ? 54 : 79), 346, 12, C.muted);
  return top;
}

function statusMessage() {
  if (adPending || state.message) fitLabel(adPending ? '视频加载中…' : state.message,
    195, height - 11, 348, 11.5, C.muted, 'normal', 'center');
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

function drawHeader() {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, WIDTH, 72);
  label('我的破烂小店', 19, 30, 22, C.dark, 'bold');
  fitLabel(`${SHOP_STAGES[state.shopLevel].name} · 第${state.day}天`, 20, 54, 123, 12, C.muted);
  fitLabel(compactMoney(state.cash), 245, 53, 98, 17, C.teal, 'bold', 'right');
  button(263, 12, 52, 48, '经营', () => { ledgerTab = 'growth'; return true; }, 'soft');
  button(321, 12, 52, 48, '藏品', () => { ledgerTab = 'collection'; return true; }, 'soft');
  line(ctx, 0, 71, 390, 71, C.line, 1);
}

function drawTarget() {
  const next = nextShopGoal(state);
  const orderReady = state.order.progress >= state.order.quantity && !state.order.claimed;
  const dailyReady = DAILY_GOALS.some((goal) => state.daily[goal.id] >= goal.target && !state.daily.claimed.includes(goal.id));
  ctx.fillStyle = '#edf5ef'; ctx.fillRect(0, 72, WIDTH, 44);
  icon('ledger', 23, 94, C.teal, 17);
  const text = orderReady || dailyReady ? '委托 / 今日目标有奖励可领取' : next ?
    `下一站 ${next.name} · 成交 ${Math.min(next.salesNow, next.sales)}/${next.sales} · 藏品 ${next.kindsNow}/${next.kinds}` :
    `委托 ${state.order.sequence + 1} · 图鉴 ${Object.keys(state.collection).length}/10`;
  fitLabel(text, 39, 98, 292, 12, C.teal, 'bold');
  icon('arrow', 360, 94, C.teal, 18);
  buttons.push({ x: 0, y: 72, w: 390, h: 44, title: '经营目标', disabled: adPending,
    action: () => { ledgerTab = orderReady || dailyReady ? 'orders' : 'growth'; return true; } });
}

function customerPanel() {
  const item = state.item;
  const type = itemType(item);
  const customer = CUSTOMERS.find((entry) => entry.id === item.customerId);
  const top = panelBase('上门鉴宝', '这件收不收？', `${type.name} · ${customer.name} · 品相 ${Math.round(item.condition * 100)}%`);
  const compact = height < 670;
  item.clues.forEach((clue, index) => {
    const y = top + (compact ? 78 : 104) + index * (compact ? 19 : 23);
    ellipse(ctx, 28, y - 4, 2.7, 2.7, index === 2 && item.rareMark ? C.coral : C.teal);
    fitLabel(clue, 40, y, 326, 13, C.ink);
  });
  const inspectionY = top + (compact ? 126 : 167);
  button(22, inspectionY, 169, 46, item.inspected ? '已仔细鉴定' : '仔细鉴定', () => inspect(state), item.inspected ? 'disabled' : 'soft', '', 'inspect');
  if (platform.hasRewardedAd()) button(202, inspectionY, 166, 46, item.expert ? '专家已鉴定' : '视频 · 专家鉴定',
    () => rewarded('expert'), item.expert ? 'disabled' : 'outline', '', 'play');
  else label(`鉴定 Lv.${skillLevel(state, 'appraisal')}`, 367, inspectionY + 28, 12.5, C.teal, 'bold', 'right');
  const offerY = height - 148;
  label('老板开价', 22, offerY - 56, 12, C.muted);
  fitLabel(money(item.ask), 22, offerY - 30, 138, 24, C.dark, 'bold');
  const estimate = appraisalEstimate(state);
  const valueText = estimate ? estimate.exact ? `${estimate.rarity} · ${money(estimate.low)}` : `${money(estimate.low)}~${money(estimate.high)}` : '结合线索判断价值';
  label(estimate ? '鉴定估价' : '尚未鉴定', 368, offerY - 56, 11.5, C.muted, 'normal', 'right');
  fitLabel(valueText, 368, offerY - 32, 193, 13, estimate && estimate.exact ? C.coral : C.muted, 'bold', 'right');
  const names = ['试探价', '稳妥价', '原价收'];
  offerPrices(item).forEach((price, index) => button(22 + index * 119, offerY, 108, 60, money(price),
    () => offer(state, price), price > state.cash ? 'disabled' : index === 1 ? 'primary' : 'outline', names[index]));
  button(22, height - 70, 346, 46, '这件先不收', () => passCustomer(state), 'soft');
  statusMessage();
}

function counterPanel() {
  const item = state.item;
  const top = panelBase('讨价还价', '再加一点，就卖给你', `${itemType(item).name} · 原开价 ${money(item.ask)}`);
  label('顾客还价', 22, top + 119, 13, C.muted);
  fitLabel(money(item.counter), 368, top + 159, 275, 40, C.coral, 'bold', 'right');
  divider(top + 180);
  fitLabel('“这件东西还好好的，老板再看看！”', 22, top + 210, 346, 14, C.dark);
  button(22, height - 148, 346, 60, `成交 ${money(item.counter)}`, () => acceptCounter(state),
    item.counter > state.cash ? 'disabled' : 'primary', '', 'check');
  button(22, height - 70, 346, 46, '算了，不收', () => passCustomer(state), 'outline');
  statusMessage();
}

function repairPanel() {
  const item = state.item;
  const top = panelBase('翻新工作台', `给${itemType(item).name}整整容`, `收购 ${money(item.paid)} · 当前品相 ${Math.round(item.condition * 100)}%`);
  repairOptions(item, state).forEach((option, index) => {
    const y = top + (height < 670 ? 76 : 96) + index * 70;
    const used = item.repairsUsed.includes(option.id) || item.repairsUsed.includes('full');
    const unavailable = used || option.cost > state.cash;
    box(ctx, 22, y, 346, 61, 6, unavailable ? '#eff1eb' : C.white, '#dce6df');
    ellipse(ctx, 47, y + 30, 17, 17, unavailable ? '#dbe3d9' : index === 2 ? '#ffede5' : C.pale);
    if (used) icon('check', 47, y + 30, '#92a192', 18);
    else if (index === 0) { line(ctx, 40, y + 37, 49, y + 23, C.teal, 4); line(ctx, 41, y + 22, 52, y + 26, C.teal, 5); }
    else if (index === 1) { line(ctx, 41, y + 36, 51, y + 24, C.teal, 4); ellipse(ctx, 51, y + 24, 4, 4, null, C.teal, 2); }
    else { line(ctx, 41, y + 35, 52, y + 24, C.coral, 3); line(ctx, 40, y + 22, 53, y + 36, C.coral, 3); }
    label(option.name, 74, y + 26, 15, unavailable ? '#89988b' : C.dark, 'bold');
    fitLabel(used ? '已完成' : option.detail, 74, y + 46, 203, 11.5, C.muted);
    fitLabel(money(option.cost), 354, y + 34, 78, 15, unavailable ? '#89988b' : C.coral, 'bold', 'right');
    buttons.push({ x: 22, y, w: 346, h: 61, title: option.name, action: () => repair(state, option.id), disabled: unavailable || adPending });
  });
  button(22, height - 94, 346, 65, '摆上货架，出售', () => sell(state), 'coral', '可以直接出售，也可以继续翻新', 'arrow');
  statusMessage();
}

function receiptRow(title, value, y, emphasize = false, color = C.teal) {
  label(title, 36, y, emphasize ? 15 : 13, emphasize ? C.dark : C.muted, emphasize ? 'bold' : 'normal');
  fitLabel(value, 354, y + (emphasize ? 4 : 0), 234, emphasize ? 31 : 16, emphasize ? color : C.dark, 'bold', 'right');
}

function resultPanel() {
  const result = state.lastResult;
  const rarity = rarityType({ rarity: result.rarity });
  const top = panelBase('成交记录', result.profit >= 0 ? '旧物找到了新主人' : '这单有点亏', itemType({ id: result.itemId }).name);
  const body = top - (height < 670 ? 33 : 0);
  box(ctx, 22, body + 95, 346, height - body - 198, 3, C.white);
  label('鉴定结果', 36, body + 121, 12, C.muted);
  fitLabel(`${rarity.name}${result.faultStatus ? ` · ${result.faultStatus}` : ''}`, 354, body + 121, 232, 15,
    rarity.id === 'treasure' ? '#ad7620' : C.teal, 'bold', 'right');
  dashedLine(ctx, 36, body + 139, 354);
  receiptRow('成交售价', money(result.salePrice), body + 167);
  receiptRow('收购成本', `-${money(result.paid)}`, body + 195);
  receiptRow('翻新费用', `-${money(result.repairSpent)}`, body + 223);
  dashedLine(ctx, 36, body + 239, 354);
  receiptRow(result.profit >= 0 ? '本单利润' : '本单亏损', `${result.profit < 0 ? '-' : '+'}${money(result.profit)}`,
    body + 274, true, result.profit >= 0 ? C.teal : C.coral);
  if (platform.hasRewardedAd() && result.profit > 0) {
    button(22, height - 144, 346, 46, result.bonusClaimed ? `额外收益已领取 ${money(result.bonus || 0)}` : `视频 · 额外获得 ${money(Math.max(10, Math.round(result.profit * 0.5 / 10) * 10))}`,
      () => rewarded('profit'), result.bonusClaimed ? 'disabled' : 'outline', '', 'play');
  } else fitLabel(result.repaid ? `已归还周转金 ${money(result.repaid)}` : `委托进度 ${state.order.progress}/${state.order.quantity} · 议价经验已增长`,
    195, height - 108, 344, 12, C.teal, 'normal', 'center');
  button(22, height - 86, 346, 58, state.served + 1 >= DAILY_CUSTOMERS ? '查看今日账本' : '迎接下一位顾客',
    () => continueDay(state), 'primary', '', 'arrow');
  statusMessage();
}

function walkedPanel() {
  const top = panelBase('买卖未成', '顾客带着东西走了', `${itemType(state.item).name} · 今天还有机会`);
  icon('collection', 195, top + 151, C.teal, 54);
  label('收货也要看准时机', 195, top + 214, 20, C.dark, 'bold', 'center');
  label('下一位顾客，说不定带来宝贝。', 195, top + 244, 13, C.muted, 'normal', 'center');
  button(22, height - 86, 346, 58, state.served + 1 >= DAILY_CUSTOMERS ? '查看今日账本' : '迎接下一位顾客',
    () => continueDay(state), 'primary', '', 'arrow');
  statusMessage();
}

function summaryPanel() {
  const profit = state.stats.revenue - state.stats.purchases - state.stats.repairs;
  const top = panelBase('日结账本', `第 ${state.day} 天打烊`, `${DAILY_CUSTOMERS} 位顾客接待完毕`);
  const body = top - (height < 670 ? 30 : 0);
  box(ctx, 22, body + 95, 346, 164, 3, C.white);
  receiptRow('营业额', money(state.stats.revenue), body + 122);
  receiptRow('采购成本', `-${money(state.stats.purchases)}`, body + 150);
  receiptRow('维修成本', `-${money(state.stats.repairs)}`, body + 178);
  dashedLine(ctx, 36, body + 192, 354);
  receiptRow('今日利润', `${profit < 0 ? '-' : '+'}${money(profit)}`, body + 225, true, profit >= 0 ? C.teal : C.coral);
  const next = nextShopGoal(state);
  if (next) button(22, height - 164, 346, 66, next.ready ? `升级${next.name} · ${money(next.cost)}` : `下一站 · ${next.name}`,
    () => next.ready ? upgradeShop(state) : (ledgerTab = 'growth', true), next.ready ? 'coral' : 'outline',
    `成交 ${Math.min(next.salesNow, next.sales)}/${next.sales} · 藏品 ${next.kindsNow}/${next.kinds} · 需 ${money(next.cost)}`);
  else button(22, height - 164, 346, 66, '拾光收藏馆 · 查看委托', () => { ledgerTab = 'orders'; return true; }, 'soft', '继续完成委托、精通技能、收集藏品');
  if (state.cash < 250) {
    button(22, height - 82, 164, 54, '借周转金 +¥400', () => takeAdvance(state), 'outline');
    button(198, height - 82, 170, 54, '开始新一天', () => nextDay(state), 'primary');
  } else button(22, height - 82, 346, 54, '开始新一天', () => nextDay(state), 'primary', '', 'arrow');
  statusMessage();
}

function drawLedger() {
  buttons = [];
  ctx.fillStyle = 'rgba(29, 47, 39, .58)'; ctx.fillRect(0, 0, WIDTH, height);
  box(ctx, 14, 73, 362, height - 93, 8, C.cream);
  box(ctx, 14, 73, 8, height - 93, 2, C.teal);
  label('拾光经营手册', 31, 109, 22, C.dark, 'bold');
  button(319, 82, 47, 47, '关闭', () => { ledgerTab = null; return true; }, 'outline', '', 'close');
  [['growth', '成长'], ['orders', '委托'], ['collection', '藏品']].forEach(([id, name], index) =>
    button(29 + index * 113, 140, 106, 46, name, () => { ledgerTab = id; return true; }, ledgerTab === id ? 'primary' : 'soft'));
  if (ledgerTab === 'growth') growthLedger();
  else if (ledgerTab === 'orders') ordersLedger();
  else collectionLedger();
}

function growthLedger() {
  if (height < 670) {
    compactGrowthLedger();
    return;
  }
  const row = Math.min(44, Math.max(32, (height - 540) / 5));
  SHOP_STAGES.forEach((stage, index) => {
    const y = 211 + index * row;
    const reached = index <= state.shopLevel;
    if (index < SHOP_STAGES.length - 1) line(ctx, 43, y + 9, 43, y + row, C.line, 2);
    ellipse(ctx, 43, y + 4, 10, 10, reached ? C.teal : '#d4dfd5');
    label(index + 1, 43, y + 8, 11, reached ? C.white : C.muted, 'bold', 'center');
    label(stage.name, 64, y + 6, 14, reached ? C.dark : C.muted, 'bold');
    label(index === state.shopLevel ? '营业中' : reached ? '已达成' : money(stage.cost), 351, y + 6, 12, index === state.shopLevel ? C.teal : C.muted, 'bold', 'right');
    fitLabel(`${stage.unlock} · ${stage.customer}`, 64, y + 23, 288, 11, C.muted);
  });
  const skillsY = 216 + SHOP_STAGES.length * row;
  dashedLine(ctx, 31, skillsY, 355);
  label('经营技能', 31, skillsY + 28, 16, C.dark, 'bold');
  SKILLS.forEach((skill, index) => {
    const y = skillsY + 48 + index * 46;
    const level = skillLevel(state, skill.id);
    label(`${skill.name} Lv.${level}`, 31, y, 13, C.teal, 'bold');
    fitLabel(skill.effect, 121, y, 193, 11, C.muted);
    label(level === 5 ? '已精通' : `${state.skills[skill.id] % skill.step}/${skill.step}`, 353, y + 18, 11, C.muted, 'normal', 'right');
    progressBar(31, y + 12, 260, level === 5 ? 1 : state.skills[skill.id] % skill.step / skill.step);
  });
  const next = nextShopGoal(state);
  if (next) {
    fitLabel(`下一站 ${next.name} · 售价加成 ${Math.round((next.multiplier - 1) * 100)}%`, 31, height - 123, 322, 13, C.dark, 'bold');
    fitLabel(`成交 ${Math.min(next.salesNow, next.sales)}/${next.sales} · 藏品 ${next.kindsNow}/${next.kinds} · 资金 ${money(next.cost)}`, 31, height - 102, 322, 11.5, C.muted);
    button(29, height - 83, 332, 49, next.ready ? '升级店铺' : '继续经营，达成升级目标', () => upgradeShop(state),
      next.ready && state.stage === 'summary' ? 'coral' : 'disabled', state.stage === 'summary' ? '现金、成交与藏品达标即可升级' : '每日打烊后可办理升级');
  } else {
    label('收藏馆已经开张', 31, height - 110, 17, C.teal, 'bold');
    button(29, height - 83, 332, 49, '查看今日委托', () => { ledgerTab = 'orders'; return true; });
  }
}

function compactGrowthLedger() {
  button(29, 202, 161, 46, '店铺路线', () => { growthSection = 'road'; return true; }, growthSection === 'road' ? 'primary' : 'soft');
  button(200, 202, 161, 46, '经营技能', () => { growthSection = 'skills'; return true; }, growthSection === 'skills' ? 'primary' : 'soft');
  if (growthSection === 'road') {
    SHOP_STAGES.forEach((stage, index) => {
      const y = 273 + index * 37;
      const reached = index <= state.shopLevel;
      ellipse(ctx, 43, y + 3, 9, 9, reached ? C.teal : '#d4dfd5');
      label(index + 1, 43, y + 7, 10.5, reached ? C.white : C.muted, 'bold', 'center');
      label(stage.name, 62, y + 5, 13, reached ? C.dark : C.muted, 'bold');
      label(index === state.shopLevel ? '营业中' : reached ? '已达成' : money(stage.cost), 351, y + 5, 11.5, C.muted, 'bold', 'right');
      fitLabel(`${stage.unlock} · ${stage.customer}`, 62, y + 22, 289, 11, C.muted);
    });
  } else {
    SKILLS.forEach((skill, index) => {
      const y = 280 + index * 62;
      const level = skillLevel(state, skill.id);
      label(`${skill.name} Lv.${level}`, 31, y, 15, C.teal, 'bold');
      label(skill.effect, 31, y + 24, 12, C.muted);
      label(level === 5 ? '已精通' : `${state.skills[skill.id] % skill.step}/${skill.step}`, 353, y + 24, 11, C.muted, 'normal', 'right');
      progressBar(31, y + 35, 322, level === 5 ? 1 : state.skills[skill.id] % skill.step / skill.step);
    });
  }
  const next = nextShopGoal(state);
  if (next) {
    fitLabel(`下一站 ${next.name} · 成交 ${Math.min(next.salesNow, next.sales)}/${next.sales} · 藏品 ${next.kindsNow}/${next.kinds}`,
      31, height - 112, 322, 12, C.dark, 'bold');
    button(29, height - 83, 332, 49, next.ready ? '升级店铺' : '继续经营，达成升级目标', () => upgradeShop(state),
      next.ready && state.stage === 'summary' ? 'coral' : 'disabled', `需 ${money(next.cost)} · 打烊后办理升级`);
  } else button(29, height - 83, 332, 49, '查看今日委托', () => { ledgerTab = 'orders'; return true; });
}

function ordersLedger() {
  const order = state.order;
  const type = itemType({ id: order.itemId });
  label(`长期委托 #${order.sequence + 1}`, 31, 217, 17, C.dark, 'bold');
  label(`${type.name} ×${order.quantity} · 品相至少 ${Math.round(order.condition * 100)}%`, 31, 244, 13, C.teal, 'bold');
  label('功能正常且品相达标的成交自动交付', 31, 266, 11.5, C.muted);
  progressBar(31, 279, 322, order.progress / order.quantity);
  label(`已交付 ${order.progress}/${order.quantity} · 奖励 ${money(order.reward)}`, 31, 307, 12.5, C.dark);
  button(29, 321, 332, 46, order.claimed ? '接取下一份委托' : order.progress >= order.quantity ? '领取委托奖励' : '等待符合要求的成交',
    () => order.claimed ? nextOrder(state) : claimOrder(state), order.claimed || order.progress >= order.quantity ? 'primary' : 'disabled');
  dashedLine(ctx, 31, 386, 353);
  label('今日经营目标', 31, 414, 17, C.dark, 'bold');
  const compact = height < 670;
  const dailyTop = compact ? 395 : 435;
  if (compact) {
    ctx.fillStyle = C.cream; ctx.fillRect(29, 374, 332, 62);
    label('今日经营目标', 31, 386, 16, C.dark, 'bold');
  }
  const row = Math.min(82, Math.max(56, (height - dailyTop - 50) / 3));
  DAILY_GOALS.forEach((goal, index) => {
    const y = dailyTop + index * row;
    const claimed = state.daily.claimed.includes(goal.id);
    label(goal.name, 31, y + 14, 14, C.dark, 'bold');
    label(`${state.daily[goal.id]}/${goal.target} · 奖励 ${money(goal.reward)}`, 31, y + 37, 11.5, C.muted);
    progressBar(31, y + 48, 205, state.daily[goal.id] / goal.target);
    button(257, y + 4, 96, 47, claimed ? '已领取' : '领取', () => claimDaily(state, goal.id),
      !claimed && state.daily[goal.id] >= goal.target ? 'coral' : 'disabled');
  });
  fitLabel('每日目标随新营业日更新；长期委托保留', 195, height - 35, 327, 11, C.muted, 'normal', 'center');
}

function collectionLedger() {
  label(`已售种类 ${Object.keys(state.collection).length} / ${ITEMS.length}`, 31, 216, 13, C.teal, 'bold');
  const pool = unlockedItems(state);
  const compact = height < 670;
  const entries = compact ? ITEMS.slice(collectionPage * 5, collectionPage * 5 + 5) : ITEMS;
  if (compact) {
    button(242, 198, 49, 46, '上页', () => { collectionPage = 0; return true; }, collectionPage === 0 ? 'disabled' : 'soft');
    button(306, 198, 49, 46, '下页', () => { collectionPage = 1; return true; }, collectionPage === 1 ? 'disabled' : 'soft');
  }
  const row = compact ? 37 : Math.min(39, Math.max(27, (height - 382) / ITEMS.length));
  entries.forEach((type, index) => {
    const record = state.collection[type.id];
    const y = (compact ? 254 : 229) + index * row;
    if (index % 2 === 0) { ctx.fillStyle = '#edf3ec'; ctx.fillRect(29, y, 332, row); }
    ctx.save(); ctx.globalAlpha = record ? 1 : 0.40;
    drawItem(ctx, type.id, 47, y + row / 2 - 1, row / 190); ctx.restore();
    label(type.name, 67, y + 15, 12.5, record ? C.dark : C.muted, 'bold');
    fitLabel(record ? `已售 ${record.sales} 件` : pool.some((entry) => entry.id === type.id) ? '等待首次成交' : '升级店铺后解锁',
      67, y + 28, 149, 10.5, C.muted);
    fitLabel(record ? `${record.bestProfit < 0 ? '-' : '+'}${money(record.bestProfit)}` : '等待发现',
      351, y + row / 2 + 4, 125, 12, record && record.bestProfit >= 0 ? C.teal : C.muted, 'bold', 'right');
  });
  const rewardsY = height - 148;
  COLLECTION_REWARDS.forEach((milestone, index) => {
    const claimed = state.collectionClaimed.includes(milestone.kinds);
    const ready = Object.keys(state.collection).length >= milestone.kinds;
    button(29 + (index % 2) * 171, rewardsY + Math.floor(index / 2) * 61, 161, 49,
      `${milestone.kinds}种 · ${milestone.name}`, () => claimCollection(state, milestone.kinds),
      !claimed && ready ? 'coral' : 'disabled', claimed ? '已领取' : `奖励 ${money(milestone.reward)}`);
  });
}

function frame(timestamp) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Existing 390-unit artwork is mapped through the 750-unit design canvas.
  const designScale = scale / AUTHOR_TO_DESIGN;
  ctx.setTransform(dpr * designScale, 0, 0, dpr * designScale, dpr * offsetX, dpr * offsetY);
  ctx.scale(AUTHOR_TO_DESIGN, AUTHOR_TO_DESIGN);
  buttons = [];
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, WIDTH, height);
  drawShopScene(ctx, state, timestamp || 0, { top: 116, bottom: sceneBottom(), image: sceneAsset });
  drawHeader(); drawTarget();
  if (state.stage === 'customer') customerPanel();
  else if (state.stage === 'counter') counterPanel();
  else if (state.stage === 'repair') repairPanel();
  else if (state.stage === 'result') resultPanel();
  else if (state.stage === 'walked') walkedPanel();
  else summaryPanel();
  if (ledgerTab) drawLedger();
  if (touchFeedback) {
    const age = (timestamp || 0) - touchFeedback.at;
    if (age >= 0 && age < 180) {
      ctx.save(); ctx.globalAlpha = (1 - age / 180) * 0.28;
      ellipse(ctx, touchFeedback.x, touchFeedback.y, 9 + age / 10, 9 + age / 10, null, C.gold, 2);
      ctx.restore();
    } else if (age >= 180) touchFeedback = null;
  }
  platform.requestFrame(frame);
}

platform.onTap((point) => {
  const x = (point.x - offsetX) / scale;
  const y = (point.y - offsetY) / scale;
  const hit = buttons.find((entry) => !entry.disabled && x >= entry.x && x <= entry.x + entry.w && y >= entry.y && y <= entry.y + entry.h);
  if (hit) {
    touchFeedback = { x, y, at: typeof performance !== 'undefined' ? performance.now() : Date.now() };
    if (hit.action()) platform.vibrate();
    platform.save(SAVE_KEY, JSON.stringify(state));
  }
});

if (typeof window !== 'undefined') {
  Object.defineProperty(window, '__secondhandShopUI', { value: Object.freeze({
    snapshot: () => ({ screen: ledgerTab || state.stage, state: JSON.parse(JSON.stringify(state)),
      design: { width: DESIGN_WIDTH, height: DESIGN_HEIGHT, actualHeight: height * AUTHOR_TO_DESIGN },
      sceneAssetStatus, canvas: { width: canvas.width, height: canvas.height },
      buttons: buttons.map(({ x, y, w, h, title, disabled }) => ({ title, disabled,
        x: offsetX + x * scale, y: offsetY + y * scale, w: w * scale, h: h * scale })) })
  }), configurable: true });
}
platform.onResize(resize);
loadSceneAsset(); resize(); platform.requestFrame(frame);
