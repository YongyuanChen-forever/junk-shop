const SHOP_STAGES = [
  { name: '路边摊', cost: 0, sales: 0, kinds: 0, multiplier: 1, items: ['phone', 'radio', 'robot'], unlock: '旧手机、收音机、机器人', customer: '街坊邻居' },
  { name: '二手小店', cost: 900, sales: 3, kinds: 2, multiplier: 1.08, items: ['console', 'watch', 'tv'], unlock: '游戏机、手表、电视', customer: '回头熟客' },
  { name: '修复工坊', cost: 2400, sales: 12, kinds: 5, multiplier: 1.13, items: ['computer', 'camera'], unlock: '笔记本、复古相机', customer: '修复师傅' },
  { name: '精品旧物店', cost: 6500, sales: 28, kinds: 7, multiplier: 1.18, items: ['guitar', 'vase'], unlock: '吉他、花纹瓷瓶', customer: '古物藏家' },
  { name: '拾光收藏馆', cost: 16000, sales: 55, kinds: 9, multiplier: 1.25, items: [], unlock: '珍品来访机会提升', customer: '收藏馆采购员' }
];

const CUSTOMERS = [
  { id: 'neighbor', name: '街坊邻居', line: '家里整理出旧物，你帮忙看看。', minimum: 0, acceptance: 1 },
  { id: 'regular', name: '回头熟客', line: '上次买卖很愉快，这次给你实在价。', minimum: 1, acceptance: 0.94 },
  { id: 'craftsman', name: '修复师傅', line: '东西能修好，零件也值得研究。', minimum: 2, acceptance: 0.98 },
  { id: 'collector', name: '古物藏家', line: '旧物的细节，比外观更有价值。', minimum: 3, acceptance: 1.03 },
  { id: 'curator', name: '收藏馆采购员', line: '馆藏整理，今天带来一件好东西。', minimum: 4, acceptance: 1.06 }
];

const SKILLS = [
  { id: 'appraisal', name: '鉴定', step: 6, effect: '估价区间逐渐收窄' },
  { id: 'repair', name: '修复', step: 6, effect: '成本降低、品相提升增加' },
  { id: 'bargaining', name: '议价', step: 8, effect: '顾客底价与离开概率降低' }
];

const COLLECTION_REWARDS = [
  { kinds: 3, reward: 250, name: '旧物初识' },
  { kinds: 5, reward: 600, name: '旧物行家' },
  { kinds: 8, reward: 1200, name: '珍藏之路' },
  { kinds: 10, reward: 2500, name: '拾光全图鉴' }
];

const DAILY_GOALS = [
  { id: 'sales', name: '成交 3 件旧物', target: 3, reward: 120 },
  { id: 'appraisals', name: '仔细鉴定 3 次', target: 3, reward: 80 },
  { id: 'repairs', name: '完成 2 次翻新', target: 2, reward: 100 }
];

module.exports = { SHOP_STAGES, CUSTOMERS, SKILLS, COLLECTION_REWARDS, DAILY_GOALS };
