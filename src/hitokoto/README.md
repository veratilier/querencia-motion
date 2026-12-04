# Hitokoto · 一言

[打开在线演示](https://veratilier.github.io/querencia-motion/hitokoto/) · [下载独立 HTML](../../hitokoto/index.html)

横滑浏览按日期排列的摘句。当前卡片吸附到中间，相邻卡片最多缩小 5.5%。支持键盘方向键、深浅色与减少动态效果。示例的三张卡可以离线看，寻句需要联网。收藏、笔记和新卡保存在当前浏览器。

## 寻句

点「寻句」，选分类，输入作品名、作者或关键词，可搜索多个来源或限定一个。「搜索原文」列出作品，点作品后可以选句、在原段落中截短句子、选择配图。「替我找一句」自动读取候选、从原文摘取一句并加入卡组。可用英文关键词搜 Commons 配图。外文作品显示原句，附原文链接。

| 来源 | 可搜索的内容 |
| --- | --- |
| 中文、英文维基文库 | 通过各自的 MediaWiki API 搜相关页面，再读取作品正文 |
| 中华古籍选集 | 搜《诗经》《幽梦影》的书名、篇名和正文，数据取自 [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry/tree/b8594f81a89752241442f2ce267d6f66f96704ee) |
| Standard Ebooks | 按英文书名或作者搜官方书目，再从 EPUB 阅读顺序里的开篇章节摘句，链接指向该章节 |

卡片只接受读过的段落中实际出现的文字。配图来自 Wikimedia Commons 的公有领域或 CC0 搜索结果，图源和许可随卡保存。部分来源超时或限流时可换源重试。数据源与摘句验证在 [finder.mjs](finder.mjs)，网页寻句操作在 [search.js](search.js)。

## 在本地自动找一句

Node.js 22 或更高版本。命令输出一张 JSON 卡片，可以保存到自己的内容库。示例浏览器与命令行共用检索、校验和配图逻辑。

```sh
node src/hitokoto/curate.mjs --source ebooks --query Walden --image 'forest lake'
node src/hitokoto/curate.mjs --source anthology --query 关雎 --image 'river bird' --genre 诗歌
```

加 `--ai` 可使用本机已登录的 Codex CLI 从候选原句和图片中挑选组合。模型只返回候选编号。加 `--recent cards.json` 可读入既有卡片数组，跳过最近用过的作品、原句和图片。定时执行时可把这条命令接到自己的调度器。

## 嵌入或修改

网页构建和透明背景嵌入方式见[仓库首页](../../README.md)。[carousel.js](carousel.js) 控制布局与交互，[cards.json](cards.json) 是示例数据。外部卡片使用 HTTPS 的 `cover`、`sourceURL`、`artURL`，以及 `credit`、`licence` 记录出处。

[Hitokoto.swift](Hitokoto.swift) 从 Querencia 的 SwiftUI 卡片视图提取。把它、cards.json 和 art 内三个 WebP 文件加入 iOS 17+ App target，在 WindowGroup 中使用 `HitokotoDemo()` 即可浏览。原生轮播提供收藏、笔记和阅读回调，可对接自己的服务。网页与 CLI 提供本文所述的跨源检索。

## 许可与素材

组件源码及三条原创示范手记采用 [MIT](LICENSE)。封面是歌川广重的三幅版画，来自 Cleveland Museum of Art Open Access，每件藏品均标为 CC0。实时检索所得作品与图片保留各自来源和许可。

- [蒲原夜雪（1985.317）](https://clevelandart.org/art/1985.317)
- [大桥骤雨（1921.318）](https://clevelandart.org/art/1921.318)
- [江户赏月（1985.320）](https://clevelandart.org/art/1985.320)
