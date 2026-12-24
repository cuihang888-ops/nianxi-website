# 安和里：三份样板与现有微信游戏的融合交接

日期：2026-11-16。依据本地代码只读核实与用户最新确认编写，供 Claude Code、Muse 和 Codex 协作。本文是交接与实施约束，不表示下面的融合已经完成。

后续状态：用户随后授权实际融合，现已完成首版单人同入口试玩，详见 [本轮实际交付](OPEN_WORLD_TRIAL_20261116.md)。本文后续的“尚未融合”与接口建议为实施前记录，不替代当前代码。

## 1. 用户刚确认的羊圈就是「绵绵牧场」

用户明确指向 `demos/mianmian-pasture/index.html`：羊圈的画面和互动以这个可运行页面为准。不要把世界地图样板中的简化羊当作最终画面，也不要重新退回简单几何动物。

- 保留圆润蓬松的羊毛、面部表情、配饰和柔和接地阴影。
- 保留草地、溪流、树木花草、篱笆与整体取景；不能只取羊的图形而丢掉牧场环境。
- 保留取名、颜色、配饰、性格、小故事，以及点击打开衣橱、抱起移动。
- 保留近看小羊、牧场全景、拖动环视和双指缩放。
- 融合目标是在同一个瑞丽游戏里，从家园进入这样的牧场、再去寺院，并能返回。区块加载或场景切换可以使用，但玩家身份、出入口、小地图和家园存档必须接续。

当前真实状态：这份牧场是浏览器独立试玩，尚未接入微信主游戏、安币、家园经营存档和多人。其本地外观保存不等于正式游戏存档。

三份样板各有分工：

| 样板 | 可复用内容 | 当前缺口 |
| --- | --- | --- |
| `demos/mianmian-pasture/index.html` | 用户确认的牧场画面、羊造型、外观编辑、抱起、镜头 | 稳定动物身份、经营数据绑定、微信接入 |
| `demos/shansi-temple/index.html` | 庭院画面、合掌/礼拜/木鱼/念珠/静坐、音效与输入反馈 | 瑞丽入口衔接、大殿内部、永久红结、真实多人 |
| `demos/world-core/index.html` | 连续地形、分块加载、导航、昼夜、缩放 | 玩家角色、碰撞、安家、经济、游戏状态存档；其中羊与人物是本地占位实体 |

寺院样板标题仍是「山寺」，不能声称已经复刻瑞丽总佛寺。地形按坐标重新生成也不等于保存了玩家世界状态。

## 2. 实际基线与权限问题

本机仓库是 `D:\CodexStorage\projects\nianxi-website`，分支 `codex/dehong-world-framework`，核实时 HEAD 为 `45ccab5`。远端为 `https://github.com/cuihang888-ops/nianxi-website.git`。

三个 `demos/` 样板与三个 `scripts/verify-*-demo.mjs` 脚本目前未提交，因此只拉 GitHub 不能保证拿到这些文件。不要默认切回或拉取 main 覆盖本分支。先检查实际最新提交与工作区差异，再开协作分支。`.claude/` 是用户已有未跟踪内容，保留，不读取或打包。

当前会话能够读取上述代码；另一会话的目录或网络权限失败，不代表代码不存在。对方必须在获得该 D 盘项目访问后再实施；仅有本文不能替代源文件。不要凭本文猜出不存在的接口。

先读根目录 `AGENTS.md` 和 `docs/MUSE_VISUAL_TEMPLE_REALIGNMENT_20261115.md`，再读本文。商城、支付、订单、ERP、会员、数据库、全局导航和原日历/罗盘不在本轮改动范围。不接真实充值，不自动部署或提审。

## 3. 对转来的实施方案的必要更正

1. **保存器和旧档恢复已有实现。** 应复用现有事务、校验和回滚，按新增字段需要扩展迁移；无需先重写整套存档。
2. **家园地址并非统一字符串 plotId。** 固定地使用坝与数字索引，自选地使用坝内平面坐标。像素坐标不进存档；自由安家不能被强制改成预设地块。
3. **老档不自动补钱，但可主动领一次测试补给。** 新档初始 1000 安币；无领取标记的有效旧档也可主动领取 3000，保存失败需回滚。不能改成旧玩家一律不能领。
4. **HTML 样板画面主要是 Canvas 2D。** DOM 衣橱与按钮需要替换，已有 Canvas 绘制可评估复用。不是所有画面都必须重画成 Three.js，也不能把整个 HTML 直接嵌进小游戏。
5. **场景 NPC 动画与持久资产分开。** 不必为保持存档而禁止所有随机动画；只有需要复现或同步的规则才要求受控随机。不能把 NPC 冒充真人玩家。
6. **存储隔离和包体限制需按实际平台核验。** 不将「体验版与正式版必然隔离」或某一固定包体数字当作未经验证的前提。以实际 AppID、构建类型、微信工具报告和当前官方规则验收。

## 4. 现有存档与安家接口

以下文件与符号真实存在，行号会随后续提交变化：

| 文件/符号 | 当前职责 |
| --- | --- |
| `wechat/platform/preview-save.js` / `createPreviewSave` | 使用当前保存器；仅新键不存在时读取旧 `anheli-minigame-v1` 并迁移，不删旧键 |
| `wechat/platform/save-repository.js` / `createLocalSaveRepository` | 校验 JSON、大小、版本与 revision，按 expectedRevision 防止旧写覆盖 |
| `wechat/vendor/daily-state.cjs` / `validateState`, `normalizeLegacyState`, `createStateSession` | 状态白名单、旧档补缺省、事务与失败回滚 |
| 同上 / `claimHome`, `claimCustomHome`, `relocateHome`, `claimTrialSupply` | 固定/自选安家、保留家当迁居、一次性主动测试补给 |
| `wechat/home-controller.js` / `restoreVisual`, `commit` | 从存档恢复场景，通过事务执行玩家操作 |
| `wechat/vendor/dam-world.cjs` / `checkCustomPlotSpot`, `claimCustomPlot`, `restoreCustomPlot` | 占地完整几何检查、新建与老家园恢复分流 |

保存键是 `anheli-minigame-v2:save`，envelope 为：

```js
{ formatVersion: 1, schemaVersion: 1, revision, savedAt, state }
```

namespace 的 v2 不表示 schemaVersion 为 2。当前 repository 遇到不支持的 schema 会保留原数据并返回 `SAVE_UNSUPPORTED`，没有通用的任意跨版本迁移链。

state 严格限制字段。现有必填包括 `coins, jingxinDate, signin, quests, home, latestDay`；可选包括 `horse, album, festJoined, lit, trialSupplyClaimed, playerRoads`。不能直接加 `ranch` 或 state 内的 `schemaVersion` 就认为保存兼容。新持久字段须同时设计校验、缺省、迁移与失败回滚。当前写入是完整验证后保存快照，不是任意字段追加。

家园地址：

- 固定地：`home.dam` + `home.site`（0–1）+ `home.plot`（0–7）。旧档缺 dam 时按已有规则归入 mangshi；索引含义不能随新地图排序改变。
- 自选地：`home.dam` + `site:-1, plot:-1, custom:{x,z}`。x/z 是坝内平面坐标，非屏幕像素。
- 搬家保留房屋、田地、作物计时、动物、产出、背篓等；当前同坝和跨坝搬家免费。不要因换画面而重置资产或生产时钟。
- 新选址需保留完整占地、地形、水面、公共空间、已占地与预留地检查；资金与基本坝界校验在 Daily 中，完整地形检查在 world/controller 中。仅调用 Daily 不足以判断可建。
- 不要求临路或先修路，不加等级、签到、任务或祈福门槛。玩家自费修路保持可选。
- 恢复已有家园与新选址分开。新画面不覆盖旧家园时，应保留旧坐标映射/可用场景并显式处理，不能夹紧坐标、挪到最近空地或静默丢弃。

共享村落是另一套契约：`shared-village.cjs` 中村落原点在坝内 `(-64,66)`，`toDamCoords/toVillageCoords` 负责转换；`wechat/shared-world-layout.js` 的 `projectRuiliVillagePlots` 校验服务端目录并投影。它的字符串 plotId 不能直接取代所有本机家园地址。

## 5. 最小地图适配契约（建议，尚未实现）

先保留现有地址与坝内坐标，新 renderer 在边界做投影，避免仅为换画面就迁移玩家资产。明确区分坝坐标、村落局部坐标、绘制坐标、屏幕坐标与小地图坐标。

```ts
type DamPoint = { dam: string; x: number; z: number };
type HomeAddress =
  | { kind: 'fixed'; dam: string; site: number; plot: number }
  | { kind: 'custom'; dam: string; x: number; z: number };
type Result<T> = { ok: true; value: T } | { ok: false; code: string };
type RenderPoint = { x: number; y: number; z: number };
type MapPoint = { x: number; y: number };
// FixedCatalog、MapView、PlacementContext 需按实际接入代码具体定义。
resolveHomeAddress(home: HomeAddress, fixedCatalog: FixedCatalog): Result<DamPoint>;
toRenderPoint(point: DamPoint): RenderPoint;
fromRenderPoint(point: RenderPoint, dam: string): Result<DamPoint>;
projectToMinimap(point: DamPoint, view: MapView): MapPoint;
unprojectMinimap(point: MapPoint, view: MapView): Result<DamPoint>;
checkPlacement(point: DamPoint, context: PlacementContext): Result<DamPoint>;
```

上述是函数签名草案，不是可直接导入的模块。实现前先冻结固定地址到坝内锚点的目录；正反投影要有往返误差测试，找不到映射须显式失败。渲染器不写资产、不发奖励、不自行生成另一份主存档。

## 6. 绵绵牧场的实际接入点

`demos/mianmian-pasture/index.html` 的可复用函数：

- 造型：`drawHat`, `makeSheepSprite`, `drawSheepSprite`；羊精灵含毛团层次、渐变、脸与配饰，缓存最多 48 张。
- 环境：`seedScene`, `terrainColor`, `bake`, `drawRivers`, `render`。
- 个体与动作：`makeSheep`, `startWander`, `updateSheep`。
- 镜头：`project`, `unproject`, `smoothCam`, `setView`。
- 衣橱：`buildUI`, `syncPanel`, `openPanel`。
- 抱起：`pickSheep`、pointer 处理、`endDrag`。当前按下即可抱起，短移动点击打开衣橱；不是必须长按。双指取消抱起并进入缩放。
- 浏览器保存：`saveState/loadState`，键 `mianmian-pasture-v1`，按羊数组顺序存名字/颜色/配饰/性格/故事，不存位置和经营数据，没有稳定的持久 animalId。

融合时先定义稳定 animalId 与现有动物资产的映射；示例羊不能自动变成玩家免费新增的经营资产。外观和生产状态分离，旧有一只迁移后仍是一只，不影响数量、余额和产出计时。若加入独立外观子树，须走上面的状态校验与迁移流程。

`world-core` 中 `drawSheep` 是简化占位绘制，没有完整衣橱/抱起/外观保存。它不作为牧场质量验收依据。

微信使用现有 `wechat/platform/game-host.js` 的 `createWechatGameHost` 与 `wechat/game-entry.js` 的 `createGame(context)` 生命周期。DOM、pointer 事件、localStorage、Web Audio 和离屏 canvas 创建接平台能力；不要另建并行 RAF、全局触控和持久化循环。抱起回弹也纳入宿主 update。木鱼、环境声、静音、前后台恢复要做 iPhone 实测。

## 7. 建议施工与验收顺序

1. **固定实际基线。** 检查当前分支、未提交样板、AGENTS 与现有测试；不覆盖用户或他人修改。此前完整测试结果为 412 通过、0 失败，记录在 `reports/world-core/project-tests.log`，本次文档工作未重新跑测试。
2. **冻结地址投影，接现有游戏逻辑。** 新画面沿用当前安家/迁居/经营事务。先做固定地址与自选坐标的往返、旧家园恢复和小地图定位。
3. **优先保留用户选定的牧场效果。** 接羊造型、环境、镜头与触控；定义动物身份与外观存档后接编辑保存。已有地图只作为承载与导航层，不能用简化占位降级牧场。
4. **跑通一个瑞丽闭环。** 进入瑞丽 → 自由选址安家 → 种植/养殖一次 → 进入完整牧场 → 返回 → 退出重进；家园、余额、作物时钟、动物与外观不变。新档与已有档都验，写失败必须回滚。
5. **接寺院和往返。** 复用山寺样板动作与声音，合掌/礼拜/静坐自主，进入离开不丢角色位置。寺院不成为经营门槛；永久红结和真人多人另行接服务。
6. **微信与 iPhone 验收。** 验证真实入口首屏、触控、横竖屏、安全区、音频、切后台、重启、包体、纹理、帧率与内存。world-core 的 48 MiB 只是稳定时分块像素预算，不代表整机内存或性能已达标。用户确认实际手机画面后再扩五坝。

复用 `tests/wechat-preview-save.test.mjs` 的合成 establishedHome fixture，已有闭环、同坝/跨坝迁居、旧余额、一次性补给与保存失败回滚覆盖。无需公开真实玩家存档。新测试集中在新投影、个体外观持久化和接入后的旧功能回归。

代码改动按现有协作要求执行 `npm test`、`npm run build`、`npm run build:wechat`、`npm run verify:calendar`；界面/场景改动再执行 `npm run test:ui` 和对应实际视觉交互检查。不能用 412 个逻辑测试通过替代用户对牧场画面的确认。

平台状态：用户已确认主体认证或游戏类目审核通过；这不等于游戏代码审核、正式发布或新地图微信验收完成。现有单人本机微信试玩曾在 iPhone 进入庭院，三份新样板还没有替换微信版本。账号打通、云存档、真人多人、永久共享红结继续列为后续工作，不能展示成已上线能力。
