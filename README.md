# Querencia Motion

[打开 Querencia Motion](https://veratilier.github.io/querencia-motion/)，在手机或电脑上选择一个动效。

| 分类 | 在线演示 | 可修改的源码 |
| --- | --- | --- |
| 月相 · Moon | [看月相，拖动轨道](https://veratilier.github.io/querencia-motion/moon/) | [月相源码](src/moon/) |
| 翻书 · Book | [打开书，点按或滑动翻页](https://veratilier.github.io/querencia-motion/book/) | [翻书源码](src/book/) |
| 唱片机 · Record player | [转动唱片、拖动唱针、滑动封套换片](https://veratilier.github.io/querencia-motion/record-player/) | [唱片机源码](src/record-player/) |
| 光盘盒 · Disc cases | [从歌单架抽出，横滑选盘，点按开盒](https://veratilier.github.io/querencia-motion/disc-cases/) | [歌单架、光盘盒和接入示例](src/disc-cases/) |
| 一言 · Hitokoto | [横滑摘句卡、跨来源寻句](https://veratilier.github.io/querencia-motion/hitokoto/) | [网页、SwiftUI 和寻句源码](src/hitokoto/) |
| 羽翼 · Vault wings | [左右滑动切换三种羽翼，按住拨动羽毛](https://veratilier.github.io/querencia-motion/vault-wings/) | [羽翼源码和嵌入说明](src/vault-wings/) |

每个页面都是独立的 HTML 文件，保存后可以离线打开。Three.js 的许可见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。

## 嵌入自己的页面

把下面的 HTML 放进要展示动效的位置，保留需要的那一行即可。画布会根据容器尺寸重新布局。示例使用透明底，可以透出父页面的颜色或壁纸。移除 `?background=transparent` 就使用演示自带的深浅底色。

```html
<iframe title="月相" src="https://veratilier.github.io/querencia-motion/moon/?background=transparent"
        style="display:block; width:100%; height:360px; border:0"></iframe>
<iframe title="翻书" src="https://veratilier.github.io/querencia-motion/book/?background=transparent"
        style="display:block; width:100%; height:500px; border:0"></iframe>
<iframe title="唱片机" src="https://veratilier.github.io/querencia-motion/record-player/?background=transparent"
        style="display:block; width:100%; height:460px; border:0"></iframe>
<iframe title="光盘盒" src="https://veratilier.github.io/querencia-motion/disc-cases/?background=transparent"
        style="display:block; width:100%; height:520px; border:0"></iframe>
<iframe title="一言" src="https://veratilier.github.io/querencia-motion/hitokoto/?background=transparent"
        style="display:block; width:100%; height:640px; border:0"></iframe>
<iframe title="羽翼" src="https://veratilier.github.io/querencia-motion/vault-wings/?wing=1&amp;background=transparent"
        style="display:block; width:100%; aspect-ratio:402/554; border:0"></iframe>
```

React / Vue 项目可以把需要的 HTML 放进自己的静态资源目录。例如将唱片机存为 `public/motion/record-player.html`，再把 iframe 的 src 指向 `/motion/record-player.html`。

## 修改动效

Fork 或下载仓库，修改 `src/` 里的文件，在仓库根目录执行 `npm ci`、`npm run build`。生成的 `moon/index.html`（月相）、`book/index.html`（翻书）、`record-player/index.html`（唱片机）、`disc-cases/index.html`（光盘盒）、 `hitokoto/index.html`（一言）和 `vault-wings/index.html`（羽翼）可直接打开或部署到静态站点。发布成品时无需安装 Node.js。

| 想改什么 | 从哪里改 |
| --- | --- |
| 月相大小、数量、轨迹、自动转速 | [月相场景](src/moon/scene.js) 中的 `disc`、`count`、`orbitPoints`、`orbitPeriodMs` |
| 拖动方向、灵敏度 | [月相手势](src/moon/interaction.js) |
| 纸色、横线、绘制自己的正文 | [书页绘制](src/book/interaction.js) 开头的 `paper` 和 `ink` |
| 书脊、封套、纸张弯曲 | [立体书本](src/book/book.js)；无 WebGL 时的外观见 [Canvas 回退](src/book/paperCanvas.js) |
| 开本、快速翻页的时长 | [翻页编排](src/book/turn.js) 中的 `length` 和各段时序 |
| 留白、背景、画布尺寸 | [月相页面](src/moon/page.html) 和 [书本页面](src/book/page.html) 的 CSS |
| 唱片机封套、唱针、示例数据 | [页面与材质](src/record-player/page.html)、[唱针绘制](src/record-player/arm.js)、[演示数据](src/record-player/albums.js) |
| 唱片播放、拖动和换片 | [唱片交互](src/record-player/player.js) |
| 歌单架、抽盒和斜排 | [架子与转场](src/disc-cases/shelf.js)、[排列参数](src/disc-cases/layout.js)、[模型](src/disc-cases/model.js) |
| 光盘封面、歌单和开盒回调 | [示例数据](src/disc-cases/discs.js)、[接入说明](src/disc-cases/) |
| 一言卡片、数据源、自动摘句 | [Hitokoto 源码与使用说明](src/hitokoto/) |
| 羽翼形态、触摸、落羽与光泽 | [羽毛曲线](src/vault-wings/plumage.js)、[材质与运动](src/vault-wings/shaders.js)、[交互](src/vault-wings/interaction.js) |
