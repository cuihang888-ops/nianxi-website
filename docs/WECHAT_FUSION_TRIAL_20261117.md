# 瑞丽湖畔新版微信预览 · 2026-11-17

用户授权将当前浏览器融合试玩搬到微信手机试玩。微信 AppID 沿用工程配置；本轮生成预览二维码，不提审正式版本。

## 实现

- `wechat/game.js` 使用新的 `fusion-entry.js`，保留旧 `open-world-entry.js` 可独立测试。
- `src/open-world/fusion-engine.js` 从当前 Muse 连续地图模板提取完整 Canvas 绘图、人物/羊运动、碰撞与寺院；移除网页 DOM、输入和存档代码。
- `wechat/fusion-ui.js` 提供原生 Canvas 取名、种养、背篓、安家/搬家、补给、房型、人物外观、寺院动作控件；没有 WebView 或网页嵌套。
- 使用已验证的 `fusion-progress.js`、房屋和人物 vendor、绵绵羊精灵。羊圈、家、菜地与新总佛寺入口共用同一地图与角色；寺院退出返回进入点。总佛寺是独立布局样板，姐勒金塔另保留。
- 原微信家园存档仍原样保留；新融合试玩用独立 `anheli-ruili-fusion-v1:save`。浏览器与微信设备各自存储，当前没有账号/云同步。
- 新档 1000 安币，600 安家、免费小屋/菜地、72 播种、260 领羊；主动领取一次 3000 免费测试补给。房型与人物外观免费，未启用新草稿报价、租金、功德收益或真实支付。
- 点地行走、拖动转向、双指缩放；小地图可拖动，右下角可调整大小；另有全图与缩放按钮，找回人物回跟随视角。

## 验证与范围

原 dist/wechat 被开发者工具占用，常规原位替换返回 EBUSY。保留旧工程，新增 `buildWechat({outputName:'wechat-fusion'})` 输出选项，校验只能使用 `wechat` 或 `wechat-*` 目录；新版独立包在 `dist/wechat-fusion`。

官方微信模拟器已成功显示新牧场和人物，截图在 `reports/wechat/fusion-simulator-20261117.jpg`；官方 console 读取无匹配报错。生成包另通过真实 Chrome Canvas 的 wx 平台模拟触摸：取名、安家、建屋、种植领羊、房型/人物免费保存、地图移动、寺院动作红结、重载保存；报告在 `reports/wechat-fusion/result.json`。这项运行了实际微信 bundle，没有 DOM 依赖，但不能替代用户 iPhone 真机反馈。

390/320 竖屏、844 横屏均已截图。横屏换装角色被推到屏幕顶部的问题已修复；320 短屏管理面板会暂时遮住地图人物，关闭面板正常探索可见。当前仍是免费单人本机试玩；地图将待 Muse 新版交付后替换，后续方向是贴近跟随并持续看见人物，唯美可爱。

全部 449 项逻辑回归、16 项页面 UI 回归、网页构建、日历原文件字节核验通过。页面 UI 回归记录在 `reports/wechat/fusion-ui-tests.log`。小游戏包体、模块与摘要记录在 `reports/wechat/fusion-final-package.json`；预览结果与二维码分别在 `reports/wechat/fusion-preview-result.json`、`reports/wechat/fusion-preview-20261117.png`。微信官方返回 `success:true`，上传预览总大小 363866 字节。

## 手机进入

用已绑定本小游戏的管理员或开发者微信扫描本次新预览码。进入先取名，再点“安家选址 → 羊圈旁推荐地 → 安家”，点“种养背篓”搭屋、开田、种菜、领养小羊；余额不足可主动领取一次试玩补给。人物与房型改好后须点击保存。预览码有时效，旧码不能代表本次更新。
