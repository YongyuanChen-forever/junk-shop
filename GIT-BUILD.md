# 我的破烂小店 · 自动交付 · 第一步

保留此版本的网页源码、抖音构建工具、图片、音频与已验证的抖音工程。工程名沿用 `douyin-v73`。不含玩家存档。

## 构建与本地回归

使用 Windows x64、Node.js 24.19.0 和 FFmpeg 8.1.2 full build。请让 `ffmpeg` 和 `ffprobe` 在 PATH 中可用。此分支使用 `preview/wharf/tt/private-calls.cjs` 做局部函数名压缩。

在仓库根目录依次运行以下命令。抖音构建会在原工程目录更新文件，保留现有的 `douyin-v73/art/`、`douyin-v73/sfx/`、`artifacts/bridge-v73/tt-art.json` 和 `artifacts/bridge-v73/tt-audio.json`，这些文件也是构建输入。保留源码换行和音画文件原始字节，构建脚本会校验哈希。

```powershell
node preview/wharf/build.cjs
node preview/wharf/tt/build.cjs
node --test --test-concurrency=2 "preview/wharf/*.test.cjs"
```

本地打开 `artifacts/step1/我的破烂小店-自动交付.html` 可试玩。抖音开发者工具导入 `douyin-v73`。

## 快照验证

网页和抖音工程已在独立副本构建。94 项测试通过。抖音工程的 47 个文件与导出前逐字节一致。未做平台真机验证或上传。
