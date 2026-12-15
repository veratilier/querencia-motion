# 羽翼 · Vault Wings

[银羽](https://veratilier.github.io/querencia-motion/vault-wings/?wing=1) · [白羽](https://veratilier.github.io/querencia-motion/vault-wings/?wing=2) · [透光羽](https://veratilier.github.io/querencia-motion/vault-wings/?wing=3) · [独立 HTML](../../vault-wings/index.html)

页面只绘制羽翼和飘落的羽毛。左右滑动或按左右方向键切换三种形态。轻点羽毛会让它抬起，按住沿着羽翼拖动，附近的羽毛会跟随指尖。空格键暂停或恢复。系统开启减少动态效果时默认暂停。

## 嵌入

```html
<iframe title="羽翼" src="https://veratilier.github.io/querencia-motion/vault-wings/?wing=1&amp;background=transparent"
        style="display:block;width:100%;aspect-ratio:402/554;border:0"></iframe>
```

用 `wing=1`、`wing=2` 或 `wing=3` 指定初始形态。移除 `background=transparent` 后会使用跟随系统的浅色或深色背景。需要叠加自己的控件时，可以把这个 iframe 放在底层。

独立 HTML 包含全部渲染代码，可离线打开。在羽翼页面内，或通过同源 iframe 的 `contentWindow`，可以用下面的接口控制动画。

```js
window.VaultWings.setWing(3)
window.VaultWings.getWing()
window.VaultWings.setPaused(false)
window.addEventListener('vault:change', event => console.log(event.detail.wing))
```

## 修改动效

在仓库根目录运行 `npm ci` 和 `npm run build`，生成 `vault-wings/index.html`。

| 想改什么 | 文件 |
| --- | --- |
| 羽根位置、三套羽轴曲线、不同层的羽毛数量 | [plumage.js](plumage.js) |
| 挥动幅度、羽片曲面、羽枝、反光、透光和落羽轨迹 | [shaders.js](shaders.js) |
| WebGL 2 网格与两层柔光 | [renderer.js](renderer.js) |
| 触摸跟随、回弹、切换、键盘和暂停 | [interaction.js](interaction.js) |
| 不支持 WebGL 2 时的简化绘制 | [canvas.js](canvas.js) |
| 尺寸与背景 | [page.html](page.html) |
