# 纪念岛 · Anniversary Island

在顶栏点击心形图标，打开纪念岛的插件面板。支持展开页的宿主还可以从「设置 → 插件 → 纪念岛 → 快捷面板」进入。选择「添加纪念日」，填名称，再用「上一年」「上个月」「下个月」「下一年」调整日历。点选日期后，上方标题会显示完整的年月日。点「保存」或按回车即可。

也可以一次输入 `2028-02-29 生日`。日期和名称之间留一个空格，输入的日期优先于日历选择。支持 1900 至 2199 年。日期无效时会提示，原记录保持不变。

- 点「回到今天」可重新选择本机日期。切换到天数较少的月份时，日期自动调整到当月最后一天。
- 过去的日期显示已过天数，未来的日期显示剩余天数。按本地公历日计算，起始日为第 0 天。选择「每年重复」可追踪生日，2 月 29 日在平年按 2 月 28 日计算。
- 最多可添加 80 项，第一项是主纪念日。点击列表中的日期即可修改。保留原名时可留空，切换「设为主纪念日」后点「保存」生效。点「取消」放弃修改，删除需再点一次确认。
- 数据只保存在本机，升级沿用原有记录。插件不请求网络或额外权限。

## 安装

本版等待宿主支持，暂停商店分发。本地测试可将构建的 `anniversary-island-1.0.1.zip` 解压至 `%APPDATA%\DeskGlaze\plugins\anniversary-island\` 后重新载入。需要 DeskGlaze API 10 或更高版本。

在支持 `island_expanded` 的宿主中，启用官方灵动岛或兼容提供者后，展开灵动岛即可查看只读摘要。收起时不显示活动或圆点。DeskGlaze 0.3.0 及更早版本仅提供顶栏入口。编辑始终在顶栏心形图标的插件面板中进行。

![设计示意图，实际样式随宿主和岛提供者而变化](preview.jpg)

## English

Open the heart on the top bar. Choose **Add a date**, enter a name, move through years or months, then pick a day. The heading displays the full selected date. Press Enter or Save. Alternatively, enter `2028-02-29 Birthday` in one step. A typed date overrides the calendar selection. The supported years are 1900 through 2199.

Tap a list item to edit it. Leave the name blank to keep it. Enable **Pin first** and save to make it the main date. Cancel discards the draft. Deletion requires confirmation. Choose **Yearly** for birthdays. February 29 falls on February 28 in non-leap years. Counts start at zero and use local calendar days. The plugin stores up to 80 entries locally and keeps existing records across updates.

Store distribution is paused pending host support. The panel requires plugin API 10 or later. Hosts supporting `island_expanded` and a compatible island provider show a read-only summary on the expanded island. DeskGlaze 0.3.0 and earlier only show the top-bar entry. The preview illustrates the design.

## 构建与测试 · Build and test

Node.js 22+

```sh
node --test main.test.mjs
node tools/package.mjs v1.0.1
```

Windows QuickJS · `node tools/host.mjs path/to/deskglaze.exe`

MIT
