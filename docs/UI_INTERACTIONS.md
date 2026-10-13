# 界面与交互绑定

本轮仅改变 Canvas 渲染、布局、场景素材和输入坐标映射。所有业务动作调用既有核心方法，成功与失败仍遵从核心校验。

| 界面 | 可用交互 | 原有绑定 |
| --- | --- | --- |
| 所有经营页面 | 经营、藏品、经营目标条 | 打开 growth / collection / orders 手册 |
| 上门鉴宝 customer | 仔细鉴定、三档报价、这件先不收 | inspect、offer、passCustomer |
| 讨价还价 counter | 成交、算了不收 | acceptCounter、passCustomer |
| 翻新 repair | 清洁、更换零件、全面翻新、出售 | repair、sell |
| 成交 result | 下一位顾客 / 今日账本 | continueDay |
| 未成交 walked | 下一位顾客 / 今日账本 | continueDay |
| 打烊 summary | 店铺升级 / 查看成长、新一天、低现金周转金 | upgradeShop、nextDay、takeAdvance |
| 成长手册 growth | 三手册标签、关闭、打烊且达标升级 | ledgerTab、upgradeShop |
| 委托手册 orders | 领取长期委托、接取下一委托、三个每日目标 | claimOrder、nextOrder、claimDaily |
| 藏品手册 collection | 查看十种旧物、四个藏品里程碑 | claimCollection |
| 短屏成长分页 | 店铺路线、经营技能 | 仅修改 growthSection，不改存档 |
| 短屏藏品分页 | 上页、下页 | 仅修改 collectionPage，不改存档 |

## 广告

专家鉴定和成交额外收益入口只有 `platform.hasRewardedAd()` 返回 true 才绘制。两处分别调用 `requestReward(state, 'expert' / 'profit', platform.showRewardedAd)`。未配置时正常经营不受影响，失败、取消和提前关闭仍不发放奖励。

## 事件与存档

所有动作仍由 `platform.onTap` 处理。屏幕点减去安全区偏移后除以实际缩放，与当前帧绘制的按钮矩形命中；禁用按钮不执行。可用按钮执行后仍保存同一个存档键，成功动作保留短振动。打开手册时重建命中列表，底层交易按钮不可穿透点击。

本项目没有独立首页、设置、背包或联网账户，本轮未新增这些业务页面。

## 自动检查入口

浏览器提供只读 `window.__secondhandShopUI.snapshot()`：界面名、复制后的存档状态、按钮实际 Canvas 坐标、素材状态和设计尺寸。它不提供状态写入或业务绕过接口，原生抖音环境不暴露该对象。

自动截图脚本使用隔离浏览器存档和真实 touch 输入，不覆盖用户现有浏览器数据。
