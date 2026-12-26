# COASTAL CHAOS · 滨海浩劫

在浏览器里俯瞰一座有 91 栋建筑的滨海小镇。你可以沿着海岸追踪龙卷风，让海啸冲进街道，或让地震和陨石接连袭来，观察建筑解体和废墟被再次卷起的过程。

**[立即试玩](https://denglongfa831-cmyk.github.io/coastal-chaos/)** · [下载源码 ZIP](./Coastal-Chaos-Source.zip?raw=true) · [本地运行](RUN.md) · [实测与限制](TESTS.md)

![小镇实机截图](cover.png)

## 玩法

1. 选择底部灾害卡片，点击地图指定目标，调整 1～10 级强度后释放。
2. 左键旋转，右键平移，滚轮缩放。手机可用单指旋转、双指平移和缩放。
3. 按空格暂停，按 R 重建。选择末日模式可在同一场景叠加四种灾害。

## 技术

使用 Three.js、WebGL 2、Rapier 3D 和 Web Audio 构建。海啸采用近似高度场，物理参数仅用于游戏。建议开启浏览器硬件加速。

## 开发与发布

使用 Node.js 22.12+，执行 `npm ci` 和 `npm run dev`。运行 `npm run build` 构建后，将 dist 目录内容同步到 docs。GitHub Pages 使用 main 分支的 docs 目录。
