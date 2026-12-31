# 我的破烂小店 · V10.1 · 持续经营 · A1 正式接入

保留此版本的网页源码、抖音构建工具、图片、音频与本地抖音工程。工程名沿用 `douyin-v73`。不含玩家存档。

## 构建与本地回归

使用 Windows x64、Node.js 24.19.0 和 FFmpeg 8.1.2 full build。请让 `ffmpeg` 和 `ffprobe` 在 PATH 中可用。抖音构建还需要 esbuild 0.25.12，可将可执行文件加入 PATH 或把环境变量 `ESBUILD_BINARY_PATH` 设为它的完整路径。

在仓库根目录依次运行以下命令。抖音构建会在原工程目录更新文件，保留现有的 `douyin-v73/art/`、`douyin-v73/sfx/`、`artifacts/bridge-v73/tt-art.json` 和 `artifacts/bridge-v73/tt-audio.json`，这些文件也是构建输入。保留源码换行和音画文件原始字节，构建脚本会校验哈希。

```powershell
node preview/wharf/build.cjs
node preview/wharf/tt/build.cjs
node --test --test-concurrency=2 "preview/wharf/*.test.cjs" tests/ledger.test.cjs tests/a1_kitchen.test.cjs
node preview/wharf/d10-rules.cjs
```

本地打开 `artifacts/v101/我的破烂小店-V10.1.html` 可试玩。抖音开发者工具导入 `douyin-v73`。

## A1 正式入口与进度

标准构建直接启用河街早餐铺。两个平台首次进入都从旧铺 60 金币开始。经营进度只读写 `hejie-continuous-a1`，沿用 V100 动作日志，并保存独立灶位和顾客。旧经营键和历史候选档原样保留，不自动读取或迁移。平台装饰权益另存。遇损坏记录可选择只读试玩，内存中仍可成交，不落盘。

默认 HTML 和抖音包都不含直达演示或测试存档。只有执行 `node preview/wharf/build.cjs --a1 --quick` 或 `node preview/wharf/build.cjs --a1` 时才另出历史验收入口，用于隔离回归。第二轮 A 的单笔制作与自动售出检查仅适用历史版本，正式 A1 回归按下方入口运行。

## 抖音分包

主包沿用 3.9 MiB 项目预算。新增 `breakfast/` 资源包，构建预算 1 MiB，整包本地检查上限 5 MiB。参考[抖音小游戏分包说明](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/basic-function/subpackages/basic)。旧铺首屏不等早餐图，主资源就绪后后台加载。三张图全部解码才切换到厨房。载入失败可重试或回街，不额外扣费。未提供分包 API 的整包环境直接载入本地图片。

A1 接入时的本地文件合计 51 个。主包 4,084,459 字节，早餐分包 726,160 字节。主包仍有 4,987 字节空间。实测以本次生成的 `artifacts/v101/tt-build.json` 为准。旧店及其他产业的图片和音频文件不变。分包使用原尺寸 852 × 1846 店景及独立的阿福和食物透明图集。

## 触控回归

先完成上面构建与规则夹具生成，再使用 Python、Playwright 和 Edge 运行。回归期间不要覆盖正在测试的 HTML。

```powershell
python -X utf8 -B tests/a1_release.py
python -X utf8 -B tests/tt_runtime.py
python -X utf8 -B tests/oldshop.py
python -X utf8 -B tests/river.py
python -X utf8 -B tests/contracts.py
```

`tmp/a1-release` 记录正式网页的新档、损坏档只读、四灶、逆序、写入重试和船单。`tmp/round/tt` 用真实 game.js 与分包图片，在模拟 tt 的离线浏览器中复核三种屏宽、分包失败回街、重试、存储与重复领取。不包含真实广告、支付、开发者工具或真机结论。
