# Muse 第九轮微信接入评审

日期：2026-11-13。附件只读检查，未解压覆盖、未运行或合并附件代码。本轮首次出现可提取的无 DOM 庭院场景，但独立小游戏工程仍未接入当前正式微信宿主。

## 本轮增量

附件仍基于 `a28d1b7`，本轮包含两个增量提交：`30a09cb574a8e1217861fc99a81de6ec1f91f728`（大厅签到与每日小确幸）和 `9218016b3846fc6d5167f3e393be07c6e3b2e1ff`（首个微信场景）。相对第八轮新增：

- `files/minigame/js/anheli-scene.js`：UMD 模块 `createAnheliScene(THREE)`，纯 Three.js 场景，不使用 DOM 或 `wx`。返回 `scene`、`camera`、`resize(width,height)`、`handleDrag`、`handlePinch`、`update(dt,time)`；画面是总佛寺前庭院、安和里大厅、放生池、大榕树、经幡、石灯笼、远山和江面。
- `files/minigame/libs/threejs-miniprogram.js`：微信适配 Three r108 的 vendored 文件；同目录有 MIT `LICENSE`。
- `files/minigame/game.js`：独立示例宿主，自己调用 `wx.createCanvas()`、`createScopedThreejs`、触摸监听和 `requestAnimationFrame`。
- `files/minigame/game.json`、`project.config.json`、`README.md`：横屏小游戏示例，AppID 为 `touristappid` 占位。
- `files/src/minigame-preview.js` 与 `minigame-preview.html`：网页预览宿主；只用于浏览器验证。

签到、小确幸仍写在网页 `dehong-main.js` 与本机 `localStorage`，尚未迁移到小游戏场景。

## 与正式微信宿主的关系

当前正式平台基线是 `codex/dehong-world-framework` 的 `86500727aea4858cd5e4accf8046843b6eca0580`。正式入口由 `wechat/game.js` 和 `wechat/platform/game-host.js` 管理，`wechat/game-entry.js` 要求 `createGame(context)`；宿主拥有画布、主循环、触摸归一化、前后台生命周期和平台适配器。第九轮的独立 `minigame/game.js` 不能整体覆盖正式入口，正式 AppID `wx24c1d8b3a00f962e` 也不能被 `touristappid` 替换。

可复用的是 `anheli-scene.js` 和经许可保留的 Three 适配库。接入时需要一个薄包装：在 `context.canvas` 上只初始化一次 `createScopedThreejs` 与 renderer；把 `context.viewport` 的逻辑尺寸和像素比传给 renderer/场景；用宿主 `input.subscribe` 将单指拖动、双指捏合及 `end/cancel` 转换为场景输入；为 `update(dt)` 累加场景所需的时间参数；补充 `dispose()` 释放 renderer、几何体、材质、纹理并取消输入订阅。不要保留附件的第二套 RAF、`wx` 监听或重复画布。

## 仍未实现

第九轮只接通静态庭院观景和镜头操作，未接微信登录、存档、农场、安币、共建、商城或服务端。场景没有 `render`/`dispose` hook，也未在本轮由 Codex 的正式宿主或微信开发者工具独立验证；Muse 的网页截图和 `node --check` 不能替代模拟器、真机、前后台切换与低端性能检查。

## 交接要求

从 `8650072` 制作增量，保留现有平台层、日历和测试，不整体套用累计 ZIP。先把庭院场景包装成一个 `createGame(context)`，验证主画布、触摸、resize、暂停/恢复、释放和 `dist/wechat` 构建，再逐步迁移画布 UI 与玩法；本阶段不接支付。

附件记录：`nianxi-anheli-muse-round9-cumulative-20261113.zip`，61 个条目，压缩大小 3,463,374 字节，展开大小 5,063,640 字节；SHA256 `8333E85713C6307FE121755C167F930E106D3468C3456F857525532CB0938105`。
