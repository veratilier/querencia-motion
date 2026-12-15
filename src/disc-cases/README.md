# 光盘盒 · Disc cases

[打开网页演示](https://veratilier.github.io/querencia-motion/disc-cases/) · [独立 HTML](../../disc-cases/index.html) · [示例歌单](discs.js)

横滑歌单架，或点两侧的盒子让它移到前排。点选中的歌单，它会向上抽出、转到侧面，再展开成斜排的单曲。横滑选盘，点一张打开透明盒盖，再点一次合上。点「歌单架」原路收回。也可以用左右方向键、回车和 Esc。

演示只处理展示和交互，音频由接入方管理。默认数据和盘面都在本地，保存 HTML 即可离线运行。设备未启用 WebGL 2 时使用 CSS 3D，开启减少动态效果时直接显示动作终点。

## 接入自己的歌单

只展示动效时，用[仓库首页的 iframe](../../README.md#嵌入自己的页面) 即可。需要传入数据或监听事件时，把 [disc-cases/index.html](../../disc-cases/index.html) 复制到自己站点的静态目录，与父页面**同源**部署。以下示例按 `/motion/disc-cases.html` 存放。

```html
<iframe id="shelf" title="歌单架" style="width:100%;height:520px;border:0"></iframe>
<script>
  const shelf = document.getElementById('shelf');
  shelf.addEventListener('load', () => {
    const view = shelf.contentWindow;
    view.addEventListener('spn:open', ({detail}) => {
      // 盒盖完全打开后，用这两个 ID 通知自己的播放器。
      console.log(detail.playlistId, detail.trackId);
    });
    view.SPNDiscCases.setPlaylists([{
      id: 'road', title: 'Night Drive', design: 'halo',
      tracks: [
        {id: 'a', title: 'Midnight', artist: 'North'},
        {id: 'b', title: 'Blue Hour', artist: 'East', tint: '#587399'},
        {id: 'c', title: 'Dawn', artist: 'West'}
      ]
    }], 0);
  });
  shelf.src = '/motion/disc-cases.html?background=transparent';
</script>
```

在自己的前端请求歌单接口，把返回值整理成示例中的数组后调用 `setPlaylists(data, index)`。至少需要一份歌单，每份歌单至少有一首歌。歌单和歌曲都需要 `title`。建议提供稳定的 `id`，省略时使用所在数组的下标。第二个参数是默认选中的歌单下标，从 0 开始。重新传入数据会取消当前动画并回到歌单架。

歌单和歌曲都可传 `cover` 作为封面，推荐同源 URL 或内嵌 data URL。外站图片需要允许跨域读取。未提供封面时默认绘制银色符印，`design: 'halo'` 使用蓝色火环，`tint` 可调整颜色。

## 事件

在光盘盒页面的 window 上监听事件。每次 `event.detail` 都包含 `playlistId`、`trackId`、`index` 和 `title`。在架上时 `trackId` 为 null。也可以调用 `SPNDiscCases.selection()` 读取当前选择。

| 事件 | 触发时机 |
| --- | --- |
| `spn:select` | 切换到另一份歌单或歌曲并停稳 |
| `spn:enter` | 歌单完全展开 |
| `spn:open` / `spn:close` | 盒盖完全打开或合上 |
| `spn:back` | 收回歌单架 |

## 修改源码

在仓库根目录运行 `npm ci` 和 `npm run build`，生成独立的 `disc-cases/index.html`。要保留修改，请编辑本目录的源文件。

| 文件 | 内容 |
| --- | --- |
| [shelf.js](shelf.js) | 金属架、扇形排布、抽出与归架、展开时序 |
| [layout.js](layout.js) | 斜排间距、缩放、盒盖转角、五盒可见范围 |
| [model.js](model.js) | 相机、灯光、实体盒子、铰链、点选和 CSS 3D 兼容模式 |
| [textures.js](textures.js) | 盘面、盒脊、透明盒盖和反光 |
| [cases.js](cases.js) | 手势、可逆转场、数据接口和事件 |
| [discs.js](discs.js) | 离线示例歌单与歌曲 |
| [page.html](page.html) | 布局、深浅外观与透明背景 |
