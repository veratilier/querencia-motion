# 健康唱片机

这是 Querencia 原版唱片机的 SwiftUI 绘制与交互源码。唱片、唱针、换封套和播放进度均在 RecordPlayer.swift 中。播放演示让唱针沿数据时间轴移动。

**在 iPhone 上预览**　新建 iOS 17 或更高版本的 SwiftUI App，将 RecordPlayer.swift 加入目标，将两个 imageset 拖入项目的 Assets.xcassets，在 WindowGroup 中使用 RecordPlayerDemo()。示例使用合成数据，可离线运行。

**适配自己的前端**　HealthRecordTrack 的 from 和 to 是 0 到 1 的时间位置，color 和 weight 控制沟槽的颜色和线宽，title 和 value 是唱针选中这一段时的文案。HealthRecordPlayer 管理换片、播放和拖动，HealthTonearm 和 HealthRecordPressing 分别绘制唱针和唱片。Web 项目可以参考这些坐标和交互实现。

封套心脏插图来自 Ryan Kissinger / NIAID，BioArt 228（Human Heart），此处为调色版。
