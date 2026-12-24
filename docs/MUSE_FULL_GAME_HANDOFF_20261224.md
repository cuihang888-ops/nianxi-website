# 安和里 · Muse 完整交接

交接分支：`codex/anheli-muse-full-handoff-20261224`。以 Muse 的环湖评审分支 `bebd31e` 为公开基线，纳入 Codex 本机的安和里游戏源码、素材、样板、微信入口、独立服务、构建脚本和测试。本次只整理与交接，不继续修改玩法，不发布微信版本。

## 从这里开始

- **直接试玩**：在浏览器打开 `demos/anheli-module-yard/play.html`。要以空地开始，请用新浏览器资料，并在地址末尾加 `?survival=1`。这是前一轮留下的单文件试玩，未包含本轮停工时的经济草稿。体验金为 10,000 安币，不是充值余额。
- **从源码重建**：Node.js 22.13 或更新版本，先运行 `npm ci`。`node scripts/build-anheli-module-yard.mjs` 会重建上述网页；`node scripts/build-wechat-yard.mjs` 会构建 `dist/wechat-yard/`，将该目录导入微信开发者工具即可模拟运行。这两个命令不会上传或发布。
- **验收**：`npm test`、`npm run verify:calendar`、`node scripts/build-wechat-yard.mjs --check`。需要验证微信触屏流程时，先构建 `dist/wechat-yard/` 再运行 `node scripts/verify-wechat-yard.mjs`。桌面模拟器通过不等于 iPhone 真机验收。

## 文件入口

| 位置 | 内容 |
| --- | --- |
| `demos/anheli-module-yard/` | 主试玩：湖水、岸线、昼夜与四季、路面和林地、人物、房型、圈地、钓鱼、种养、市场、安币及本机存档 |
| `wechat/yard-entry.js`、`wechat/yard-controls.js`、`wechat/platform/` | 微信主试玩入口、摇杆与点按移动、触屏界面、运行与存档适配；其他原型入口也一并保留 |
| `demos/`、`src/open-world/`、`modules/ruili-map/` | 早期庭院、绵绵牧场、山寺、瑞丽村落、地图、建筑、人物和植被模块 |
| `src/`、`service/`、`tests/`、`scripts/` | 网页游戏、独立服务的开发源码及验证；不需要生产商城或生产数据库 |

## 先接哪两件事

1. **瑞丽弄莫湖**：保留可步行的环湖路、岸边就近钓鱼与已有宅地。参考[《掌上钟山》](https://www.douyin.com/video/7711978614161476904)远看成景、近看有细节的层次，用原创的瑞丽景观做湖水、步道、季节植被和光色，同一机位对比春夏秋冬。留意玩家、屋门和道路的比例，以及移动端帧率。
2. **买地之后还有事做**：保留自由安家和经营，先验证多块田的种、浇、收和可持续收入能否形成投入、生产、集市、再投资的闭环。`livestock.js`、`economy-config.js` 和 `yard-land.js` 包含停工前的未验收草稿；`fieldWorkQuote`、`plantPlots`、`waterPlots`、`harvestPlots` 暂未接入界面。先补计价、扣费和存档测试，再决定是否接入；不要因此改动旧档余额或重置家园。

[上次 Muse 环湖评审](CLAUDE_LAKESIDE_REVIEW_RESULT_20261122.md)针对 `2bc29ea`，用来追踪回归，不代表本分支一定仍有同样问题。上次触屏验收通过的是本机生成的旧微信包，SHA-256 为 `0465a356ac951b31646c598f0740358ba578607e13862150642483f388ab4d15`；当前源码重建包不同，尚未就这次交接复跑真机试玩。

请从此分支新开 `muse/` 功能分支。保留已有存档和操作路径，先给出可玩的湖岸与多地经营小样，再提交变更清单、同机位截图和测试结果。不接充值，不改商城、支付、生产服务或 `public/calendar/`，不把本机试买角色或存档说成真实多人、云存档。此包不含用户存档、数据库、私有配置、试玩码、依赖缓存或构建目录。
