# HANDOFF.md · 念西项目 · 模组交接

> 交接对象：Codex（代码 agent）
> 交接方：上一会话（Claude），无仓库访问权限
> 状态：设计已完成，代码未落盘，未经任何运行验证

---

## 0. 读这份文档前必须知道的三件事

1. **本项目自带的模组代码尚未写入仓库。** 全部代码仅存在于对话记录中，未落盘。
   接下任务后第一件事是取得代码正文并写入 `src/mods/`（或项目既有目录约定）。
2. **代码从未被运行过。** 无渲染验证、无真机验证、无单元测试执行。
   不要假设它能跑，先跑再生效。
3. **仓库现状未知。** 交接方无法访问仓库，没读过 `AGENTS.md`、存档结构、
   主循环入口、既有测试。所有模组都写成不依赖现有函数的独立文件，
   但**集成点必须由你根据实际代码确认**。

---

## 1. 项目事实

- 形态：微信小游戏，2.5D canvas（非 3D）
- 路径：`D:\CodexStorage\projects\nianxi-website`
- 仓库：https://github.com/cuihang888-ops/nianxi-website
- 题材：云南德宏瑞丽边境，傣族/景颇族/阿昌族/德昂族/傈僳族文化

### 已具备能力（勿重写）
人物行走、骑马、自由选址安家、种植养殖、集市、小地图、
同坝与跨坝搬家、本地存档（家园、余额）。

### 已通过
- 全套 412 项测试
- 日历校验、自动罗盘校验（**未变，不得改动**）
- 开发者工具出手机试玩码，iPhone 真机进入过庭院

### 尚未完成
- 确认代码版本审核状态
- 正式公开发布
- 真实微信账号打通、云存档、多人同场、永久共享红结

### 禁止触碰
商城、日历、支付、存档根结构、多人系统。

### 经济设定（已定，勿改）
- 新档 1000 安币
- 一次性可领 3000 安币测试补给
- 老档不重置
- 无真实充值
- 安家只看资金 + 地形；**不要求临路、等级、任务**
- 修路是可选玩法

### 目标闭环（当前优先级最高的可玩路径）
进入瑞丽 → 选址安家 → 种植/养殖 → 去寺院 → 退出重进 → 家园、余额、作物状态仍在

---

## 2. 待落盘文件清单

按 `content-manifest.js` 的 `ORDER` 加载，顺序不可乱。

| 顺序 | 文件 | 全局导出 | 层 | 状态 |
|---|---|---|---|---|
| 1 | `content-registry.js` | `NXContent` | 契约 | 保留 |
| 2 | `content-flora.js` | `NXFlora` | 数据 | 保留，Tiny Glade 方向下升为核心 |
| 3 | `house-modules.js` | `NXHouses` | 数据 | **待替换**（见 §5） |
| 4 | `avatar-modules.js` | `NXAvatar` | 数据 | 视路线去留（见 §4） |
| 5 | `content-regions.js` | `NXRegions` | 数据 | 保留 |
| 6 | `content-terrain.js` | `NXTerrain` | 数据 | 保留，**判定逻辑需反转**（见 §5） |
| 7 | `content-fauna.js` | `NXFauna` | 数据 | 保留，降级为氛围 |
| 8 | `content-items.js` | `NXItems` | 数据 | **待废弃**（见 §5） |
| 9 | `content-audio.js` | `NXAudio` | 表现 | 保留，升为核心 |
| 10 | `content-weather-festival.js` | `NXWeather` | 数据 | 保留，权重下调 |
| 11 | `content-festival-flow.js` | `NXFestival` | 系统 | **待废弃**（见 §5） |
| — | `content-manifest.js` | `NXBoot` | 契约 | 保留 |
| — | `content-selftest.js` | `NXSelfTest` | 测试 | 保留，断言需改 |

全部为 UMD 风格（`module.exports` / `globalThis` 双挂载），无 DOM 依赖，
浏览器 canvas 与微信小游戏 canvas 通用。

---

## 3. 关键接口契约

### 3.1 启动

```js
const ok = NXBoot.boot({ save: 读出的存档, strict: true });
// ok.packs       注册的内容包 [{id, version, ns}]
// ok.diagnostics 跨包引用错误数组，CI 应视为硬失败
// ok.save        已迁移的存档
