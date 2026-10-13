const ITEMS = [
  { id: 'phone', name: '旧手机', baseValue: 680, repairCost: 85, color: '#7ca8aa', clues: ['屏幕有细纹', '电池衰减', '镜头仍可用'], rareClue: '背壳有停产批号' },
  { id: 'console', name: '掌上游戏机', baseValue: 520, repairCost: 65, color: '#df8f68', clues: ['按键手感发涩', '屏幕有划痕', '卡槽能读取'], rareClue: '卡槽刻着首发批号' },
  { id: 'camera', name: '复古相机', baseValue: 800, repairCost: 100, color: '#777f8d', clues: ['镜头盖磨损', '快门声清脆', '皮套有旧痕'], rareClue: '底座刻有早期序号' },
  { id: 'watch', name: '老式手表', baseValue: 470, repairCost: 80, color: '#c9a162', clues: ['表带已经开裂', '机芯仍在走', '背面有刻字'], rareClue: '背盖保留手工刻印' },
  { id: 'radio', name: '木纹收音机', baseValue: 390, repairCost: 55, color: '#b47d5b', clues: ['旋钮有些松', '木壳完整', '能收到电台'], rareClue: '内部留有旧厂印章' },
  { id: 'tv', name: '迷你电视', baseValue: 620, repairCost: 85, color: '#84948e', clues: ['外壳泛黄', '画面偶尔闪', '天线可伸缩'], rareClue: '铭牌标着限量批次' },
  { id: 'computer', name: '旧笔记本', baseValue: 920, repairCost: 115, color: '#798b9e', clues: ['键盘缺一角', '硬盘可启动', '外壳有磕碰'], rareClue: '主板留有稀有标记' },
  { id: 'robot', name: '玩具机器人', baseValue: 310, repairCost: 45, color: '#dc8269', clues: ['涂层有掉色', '关节还能转', '胸口有编号'], rareClue: '胸口编号非常靠前' },
  { id: 'vase', name: '花纹瓷瓶', baseValue: 740, repairCost: 110, color: '#77a8a0', clues: ['釉面有灰尘', '瓶口没有裂', '底部印记模糊'], rareClue: '瓶底留有窑口暗款' },
  { id: 'guitar', name: '旧木吉他', baseValue: 580, repairCost: 90, color: '#c18b61', clues: ['琴弦需要更换', '琴箱音色温暖', '背板有划痕'], rareClue: '琴颈内侧有匠人签名' }
];

const RARITY = [
  { id: 'common', name: '普通', multiplier: 1 },
  { id: 'rare', name: '稀有', multiplier: 1.55 },
  { id: 'treasure', name: '隐藏珍品', multiplier: 2.4 }
];
module.exports = { ITEMS, RARITY };
