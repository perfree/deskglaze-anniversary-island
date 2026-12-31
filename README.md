# 纪念岛 · Anniversary Island

点顶栏的心形图标，选择「添加纪念日」。填名称、点日历选日期，按回车或点保存。过去的日期自动正数，未来的日期自动倒数。

- 生日等每年重复的事件只需切换到「每年重复」。2 月 29 日在平年按 2 月 28 日计算。
- 第一项是主纪念日。点击其他日期选择「设为主纪念日」，也能修改或二次确认删除。
- 最多 80 个纪念日。按本地公历日计算，起始日记为第 0 天。

## 安装

在 DeskGlaze 的插件中心搜索「纪念岛」并启用。启用官方灵动岛或兼容提供者后，会在岛上显示活动。管理和输入请用顶栏面板。插件不请求网络或额外权限，数据保存在本机。

也可从 [Releases](https://github.com/perfree/deskglaze-anniversary-island/releases) 下载 `anniversary-island-1.0.0.zip`，解压到 `%APPDATA%\DeskGlaze\plugins\anniversary-island\` 后重新载入插件。需要 DeskGlaze API 10 或更高版本。

![界面设计示意，实际样式取决于宿主和岛提供者](preview.jpg)

## English

Open the heart in the top bar. Add a name, pick a date and save. The first entry is featured. Tap an entry to edit, pin or remove it. Choose Yearly for birthdays. February 29 falls on February 28 in non-leap years. Counts start at zero, use local calendar days and support up to 80 entries.

Install from the DeskGlaze plugin store and enable it. Use the top bar panel for editing. An island provider is required for the island view. The preview illustrates the design. Layout varies by provider. Local storage only, no network access.

## 构建与测试 · Build and test

Node.js 22+

```sh
node --test
node tools/package.mjs v1.0.0
```

Windows QuickJS · `node tools/host.mjs path/to/deskglaze.exe`

MIT
