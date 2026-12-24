(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // wechat/vendor/preview-economy.cjs
  var require_preview_economy = __commonJS({
    "wechat/vendor/preview-economy.cjs"(exports, module) {
      "use strict";
      var HOME2 = Object.freeze({
        PLOT_PRICE: 400,
        CARROT_SEED_PER_BED: 18,
        BEDS: 4,
        CARROT_GROW_SEC: 60,
        CARROT_YIELD_PER_BED: 2,
        CARROT_SELL: 15,
        ANIMAL_PRICE: Object.freeze({ chicken: 140, rabbit: 180, sheep: 260 }),
        PRODUCE_INTERVAL: Object.freeze({ chicken: 45, rabbit: 60, sheep: 75 }),
        PRODUCE_OF: Object.freeze({ chicken: "egg", rabbit: "fur", sheep: "wool" }),
        PRODUCE_SELL: Object.freeze({ egg: 16, fur: 22, wool: 32 }),
        PRODUCE_CAP: 3,
        BAMBOO_PRICE: 500,
        HORSE_PRICE: 1200,
        TELEPORT_PRICE: 0.5,
        CUSTOM_PLOT_PRICE: 600
      });
      var DAMS = Object.freeze({
        mangshi: Object.freeze({ name: "\u8292\u5E02\u575D", sites: Object.freeze(["\u897F\u57FA\u5740", "\u4E1C\u57FA\u5740"]), xRadius: 265, zRadius: 215 }),
        ruili: Object.freeze({ name: "\u745E\u4E3D\u575D", sites: Object.freeze(["\u6E56\u7554\u57FA\u5740", "\u5854\u4E0B\u57FA\u5740"]), xRadius: 250, zRadius: 205 }),
        yingjiang: Object.freeze({ name: "\u76C8\u6C5F\u575D", sites: Object.freeze(["\u6C5F\u897F\u57FA\u5740", "\u6C5F\u4E1C\u57FA\u5740"]), xRadius: 255, zRadius: 210 }),
        longchuan: Object.freeze({ name: "\u9647\u5DDD\u575D", sites: Object.freeze(["\u6CB3\u7554\u57FA\u5740", "\u5C71\u811A\u57FA\u5740"]), xRadius: 250, zRadius: 205 }),
        lianghe: Object.freeze({ name: "\u6881\u6CB3", sites: Object.freeze(["\u5E2E\u76D6\u57FA\u5740", "\u5854\u5F71\u57FA\u5740"]), xRadius: 248, zRadius: 203 })
      });
      module.exports = Object.freeze({
        initialCoins: 1e3,
        trialSupplyCoins: 3e3,
        signinCoins: 5,
        questReward: 40,
        milestones: Object.freeze({ 3: 60, 7: 150, 15: 350, 25: 700 }),
        plotPrice: 400,
        carrotSale: 15,
        cropRegrowthSeconds: 18,
        meditationMilliseconds: 5e3,
        teleportPrice: 0.5,
        horseStart: Object.freeze({ x: 17, z: 51 }),
        horseBounds: Object.freeze({ xRadius: 265, zRadius: 215 }),
        festivalReward: 30,
        BOND: Object.freeze({ START: 10, FEED: 6, BRUSH: 4, DAILY_CARES: 2, FOLLOW_AT: 50, CALL_AT: 80, MAX: 100, BASE_SPEED: 30, SPEED_PER_BOND: 0.06 }),
        DAMS,
        HOME: HOME2
      });
    }
  });

  // src/open-world/vendor/houses.cjs
  var require_houses = __commonJS({
    "src/open-world/vendor/houses.cjs"(exports, module) {
      (function(root, factory) {
        if (typeof module === "object" && module.exports) module.exports = factory();
        else root.NXHouses = factory();
      })(typeof globalThis !== "undefined" ? globalThis : exports, function() {
        "use strict";
        const KX = 0.62, KY = 0.34, FH = 2.55;
        const TUNABLES = { rentPerComfort: 3.2, salvage: 0.4, wComfort: 0.6, wPrestige: 1.4, wTaste: 18 };
        function hash32(str) {
          let h = 2166136261 >>> 0;
          for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
          }
          return h >>> 0;
        }
        function mulberry32(a) {
          return function() {
            a |= 0;
            a = a + 1831565813 | 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
          };
        }
        const PAL = {
          bamboo: { wall: "#E3CD9A", dark: "#C6A970", line: "#A98A56", trim: "#F2E4BE" },
          plank: { wall: "#C79A6A", dark: "#A87E51", line: "#8A6236", trim: "#E2C096" },
          lumber: { wall: "#A87A50", dark: "#8A6139", line: "#684728", trim: "#C9A176" },
          plaster: { wall: "#EFE7DA", dark: "#D9CEBD", line: "#B4A794", trim: "#FFFFFF" },
          brick: { wall: "#E2D3BC", dark: "#CBB99B", line: "#9E8B6F", trim: "#F8F2E7" },
          tileFace: { wall: "#F3EDE3", dark: "#DBD1C0", line: "#B0A592", trim: "#FFFFFF" }
        };
        const ROOF = {
          thatch: { a: "#C99152", b: "#AE7739", line: "#8C5A26", ridge: "#7A4C1F", soffit: "#8A5C2C" },
          tin: { a: "#A9B4BC", b: "#8B959D", line: "#6E7981", ridge: "#5B656C", soffit: "#8F9AA2" },
          tileDark: { a: "#5C5C68", b: "#474751", line: "#33333B", ridge: "#282830", soffit: "#4E4E58" },
          tileRed: { a: "#B06052", b: "#944E42", line: "#7A3D33", ridge: "#683328", soffit: "#9C574A" },
          shingle: { a: "#91714E", b: "#795B3B", line: "#5C4327", ridge: "#4C361F", soffit: "#7B5F40" },
          flat: { a: "#DDD6C9", b: "#C9C1B2", line: "#ADA392", ridge: "#B6AB99", soffit: "#CFC7B8" }
        };
        const STYLES = [
          {
            id: "thatch_bamboo",
            name: "\u8305\u8349\u7AF9\u697C",
            family: "\u6746\u680F",
            blurb: "\u7AF9\u6728\u7ACB\u67B6\u3001\u68D5\u53F6\u94FA\u9876\uFF0C\u5BE8\u5B50\u8FB9\u4E0A\u6700\u4FBF\u5B9C\u7684\u8D77\u624B\u5C4B\u3002",
            tags: ["\u4F20\u7EDF", "\u4F4E\u6210\u672C", "\u6746\u680F"],
            footprint: { w: 5.5, d: 4 },
            costs: [800, 1400, 2200],
            comfort: [10, 16, 22],
            prestige: [1, 3, 6],
            capacity: [2, 3, 3],
            params: { roof: "thatch", wall: "bamboo", stilt: 1.3, storeys: 1, pitch: 1.05 },
            tiers: [
              {},
              { stilt: 1.5, deck: true, railing: true },
              { stilt: 1.6, deck: true, railing: true, lowerEave: true, plants: 1, ridgeOrnament: true }
            ]
          },
          {
            id: "tin_stilt",
            name: "\u94C1\u76AE\u6746\u680F\u697C",
            family: "\u6746\u680F",
            blurb: "\u6728\u677F\u5899\u914D\u9540\u950C\u94C1\u76AE\u9876\uFF0C\u8FB9\u5883\u5BE8\u5B50\u6700\u666E\u904D\u7684\u4E00\u79CD\u3002",
            tags: ["\u5B9E\u7528", "\u6746\u680F", "\u4E34\u8DEF"],
            footprint: { w: 6, d: 4.2 },
            costs: [1600, 2600, 4200],
            comfort: [18, 26, 34],
            prestige: [4, 7, 11],
            capacity: [3, 4, 4],
            params: { roof: "tin", wall: "plank", stilt: 1.4, storeys: 1, deck: true, pitch: 0.62 },
            tiers: [
              {},
              { railing: true, windows: 2 },
              { railing: true, lowerEave: true, plants: 1, windows: 3 }
            ]
          },
          {
            id: "lumber_cabin",
            name: "\u6728\u695E\u623F",
            family: "\u5C71\u5730",
            blurb: "\u539F\u6728\u6A2A\u53E0\u3001\u56DB\u89D2\u54AC\u5408\uFF0C\u666F\u9887\u5C71\u5BE8\u7684\u8001\u505A\u6CD5\u3002",
            tags: ["\u4F20\u7EDF", "\u5C71\u5730", "\u5C71"],
            footprint: { w: 5, d: 4 },
            costs: [1800, 3e3, 4600],
            comfort: [20, 28, 36],
            prestige: [3, 6, 10],
            capacity: [3, 4, 5],
            params: { roof: "shingle", wall: "lumber", stilt: 0.25, storeys: 1, pitch: 0.72, chimney: true },
            tiers: [
              {},
              { windows: 2, plants: 1 },
              { windows: 3, lowerEave: true, plants: 1, annex: true }
            ]
          },
          {
            id: "veranda_wood",
            name: "\u524D\u5ECA\u6728\u697C",
            family: "\u7816\u6728",
            blurb: "\u4E00\u9053\u5E26\u680F\u6746\u7684\u957F\u5ECA\u671D\u7740\u9662\u5B50\uFF0C\u6652\u8C37\u7EB3\u51C9\u5F85\u5BA2\u90FD\u5728\u8FD9\u513F\u3002",
            tags: ["\u4F20\u7EDF", "\u4E34\u8DEF", "\u6709\u6C34"],
            footprint: { w: 6.5, d: 4.2 },
            costs: [2600, 4200, 6400],
            comfort: [26, 36, 46],
            prestige: [6, 10, 15],
            capacity: [3, 4, 5],
            params: { roof: "tileDark", wall: "plank", stilt: 0.9, storeys: 1, deck: true, railing: true, pitch: 0.78 },
            tiers: [
              {},
              { windows: 3, ridgeOrnament: true },
              { storeys: 2, lowerEave: true, windows: 3, plants: 1 }
            ]
          },
          {
            id: "dai_stilt",
            name: "\u50A3\u5F0F\u9ED1\u74E6\u7AF9\u697C",
            family: "\u50A3\u5F0F",
            blurb: "\u9661\u5761\u9ED1\u74E6\u3001\u9AD8\u811A\u67B6\u7A7A\uFF0C\u5C4B\u810A\u4E24\u7AEF\u8D77\u7FD8\u3002",
            tags: ["\u50A3\u5F0F", "\u4F20\u7EDF", "\u6746\u680F"],
            footprint: { w: 7, d: 4.6 },
            costs: [6e3, 9e3, 14e3],
            comfort: [40, 52, 64],
            prestige: [14, 20, 28],
            capacity: [4, 5, 6],
            params: { roof: "tileDark", wall: "bamboo", stilt: 1.8, storeys: 1, deck: true, railing: true, pitch: 1.15, ridgeOrnament: true },
            tiers: [
              {},
              { windows: 3, deck: true },
              { storeys: 2, lowerEave: true, windows: 3, plants: 2, annex: true }
            ]
          },
          {
            id: "brick_dai",
            name: "\u7816\u6DF7\u50A3\u5F0F\u5C0F\u697C",
            family: "\u7816\u6DF7",
            blurb: "\u4E24\u5C42\u5C0F\u697C\uFF0C\u74F7\u7816\u8D34\u9762\uFF0C\u9633\u53F0\u6311\u51FA\u3002\u745E\u4E3D\u8857\u4E0A\u6700\u5E38\u89C1\u7684\u65B0\u5F0F\u50A3\u5B85\u3002",
            tags: ["\u73B0\u4EE3", "\u4E34\u8DEF", "\u4F53\u9762"],
            footprint: { w: 6.5, d: 5 },
            costs: [12e3, 18e3, 26e3],
            comfort: [58, 70, 84],
            prestige: [22, 30, 40],
            capacity: [5, 6, 7],
            params: { roof: "tileRed", wall: "tileFace", stilt: 0, storeys: 2, pitch: 0.55, balcony: true, windows: 3 },
            tiers: [
              {},
              { lowerEave: true, ridgeOrnament: true, plants: 1 },
              { lowerEave: true, ridgeOrnament: true, plants: 2, waterJar: true }
            ]
          },
          {
            id: "myanmar_villa",
            name: "\u7F05\u5F0F\u91D1\u9876\u5B85\u9662",
            family: "\u7F05\u5F0F",
            blurb: "\u9662\u5899\u56F4\u5408\uFF0C\u5C4B\u810A\u7ACB\u5C0F\u91D1\u5854\u3002\u505A\u7389\u77F3\u3001\u6728\u6750\u751F\u610F\u7684\u8FB9\u8D38\u4EBA\u5BB6\u559C\u6B22\u8FD9\u4E48\u76D6\u3002",
            tags: ["\u7F05\u5F0F", "\u4F53\u9762", "\u4E34\u8DEF"],
            footprint: { w: 7.5, d: 5.5 },
            costs: [22e3, 32e3, 46e3],
            comfort: [76, 88, 100],
            prestige: [34, 44, 56],
            capacity: [6, 7, 8],
            params: {
              roof: "tileRed",
              wall: "plaster",
              stilt: 0,
              storeys: 2,
              pitch: 1,
              courtyard: true,
              spire: true,
              ridgeOrnament: true,
              windows: 3
            },
            tiers: [
              {},
              { lowerEave: true, plants: 2 },
              { lowerEave: true, plants: 2, waterJar: true, annex: true }
            ]
          },
          {
            id: "border_shophouse",
            name: "\u53E3\u5CB8\u5546\u4F4F\u697C",
            family: "\u5546\u4F4F",
            blurb: "\u5E95\u5546\u4E0A\u4F4F\uFF0C\u5377\u5E18\u95E8\u4E00\u62C9\u5F00\u5C31\u662F\u94FA\u9762\uFF0C\u62DB\u724C\u671D\u7740\u53E3\u5CB8\u90A3\u6761\u8857\u3002",
            tags: ["\u73B0\u4EE3", "\u4E34\u8DEF", "\u5546\u4E1A"],
            footprint: { w: 6, d: 5.5 },
            costs: [3e4, 45e3, 65e3],
            comfort: [70, 82, 95],
            prestige: [40, 52, 66],
            capacity: [6, 8, 10],
            params: {
              roof: "flat",
              wall: "plaster",
              stilt: 0,
              storeys: 3,
              windows: 3,
              shopfront: true,
              sign: true,
              awning: true
            },
            tiers: [{}, { plants: 1 }, { plants: 2, waterJar: true, lowerEave: true }]
          },
          {
            id: "dai_compound",
            name: "\u50A3\u5F0F\u5927\u9662",
            family: "\u50A3\u5F0F",
            blurb: "\u95E8\u697C\u3001\u9662\u5899\u3001\u6C34\u4E95\u3001\u4E3B\u697C\u5E26\u53A2\u623F\uFF0C\u4E00\u4E2A\u5BE8\u5B50\u91CC\u53EA\u6709\u51E0\u6237\u76D6\u5F97\u8D77\u3002",
            tags: ["\u50A3\u5F0F", "\u4F53\u9762", "\u4F20\u7EDF"],
            footprint: { w: 9, d: 6.5 },
            costs: [38e3, 55e3, 8e4],
            comfort: [90, 105, 120],
            prestige: [55, 70, 90],
            capacity: [8, 10, 12],
            params: {
              roof: "tileDark",
              wall: "plaster",
              stilt: 1.2,
              storeys: 2,
              pitch: 1.05,
              courtyard: true,
              ridgeOrnament: true,
              windows: 3,
              plants: 2,
              waterJar: true,
              well: true
            },
            tiers: [
              {},
              { lowerEave: true, annex: true },
              { lowerEave: true, annex: true, spire: true, plants: 3 }
            ]
          }
        ];
        const STYLE_MAP = {};
        STYLES.forEach(function(s) {
          STYLE_MAP[s.id] = s;
        });
        const COST_BANDS = [
          { max: 1200, label: "\u8D77\u624B", note: "\u81EA\u642D\u8349\u68DA\u7684\u6C34\u51C6" },
          { max: 2600, label: "\u6E29\u9971", note: "\u7AF9\u697C\u3001\u94C1\u76AE\u697C\uFF0C\u80FD\u906E\u96E8" },
          { max: 5200, label: "\u5B89\u7A33", note: "\u6728\u695E\u623F\u3001\u524D\u5ECA\u6728\u697C\uFF0C\u50CF\u4E2A\u5BB6" },
          { max: 12e3, label: "\u4F53\u9762", note: "\u50A3\u5F0F\u9ED1\u74E6\uFF0C\u5BE8\u5B50\u91CC\u8FC7\u5F97\u53BB\u7684\u95E8\u9762" },
          { max: 26e3, label: "\u6BB7\u5B9E", note: "\u7816\u6DF7\u5C0F\u697C\uFF0C\u5F00\u59CB\u8BB2\u7A76" },
          { max: 46e3, label: "\u5BCC\u6237", note: "\u91D1\u9876\u9662\u3001\u5546\u4F4F\u697C" },
          { max: Infinity, label: "\u5934\u4EBA", note: "\u50A3\u5F0F\u5927\u9662\u90A3\u4E00\u6863" }
        ];
        function clampTier(t) {
          t = t | 0;
          return t < 0 ? 0 : t > 2 ? 2 : t;
        }
        function resolveParams(style2, tier) {
          return Object.assign({}, style2.params, style2.tiers[clampTier(tier)] || {});
        }
        function variantFor(styleId, tier, seed) {
          return hash32(styleId + "|" + clampTier(tier) + "|" + (seed == null ? "" : String(seed)));
        }
        function bandOf(cost) {
          for (let i = 0; i < COST_BANDS.length; i++) if (cost <= COST_BANDS[i].max) return COST_BANDS[i];
          return COST_BANDS[COST_BANDS.length - 1];
        }
        function listBuilds() {
          const out = [];
          STYLES.forEach(function(s) {
            for (let t = 0; t < 3; t++) {
              out.push({
                styleId: s.id,
                name: s.name,
                family: s.family,
                tier: t,
                tierName: ["\u7B80", "\u5E38", "\u7CBE"][t],
                cost: s.costs[t],
                comfort: s.comfort[t],
                prestige: s.prestige[t],
                capacity: s.capacity[t],
                footprint: s.footprint,
                tags: s.tags,
                blurb: s.blurb
              });
            }
          });
          return out.sort(function(a, b) {
            return a.cost - b.cost;
          });
        }
        function canBuild(styleId, tier, funds) {
          const s = STYLE_MAP[styleId];
          if (!s) return { ok: false, reason: "\u672A\u77E5\u623F\u578B", cost: 0 };
          const cost = s.costs[clampTier(tier)];
          if (funds < cost) return { ok: false, reason: "\u5B89\u5E01\u4E0D\u8DB3", cost, short: cost - funds };
          return { ok: true, cost, short: 0 };
        }
        function upgradeCost(styleId, fromTier, toTier) {
          const s = STYLE_MAP[styleId];
          if (!s) return null;
          let a = clampTier(fromTier), b = clampTier(toTier), total = 0;
          if (b <= a) return 0;
          for (let t = a; t < b; t++) total += s.costs[t + 1] - s.costs[t] * TUNABLES.salvage;
          return Math.round(total);
        }
        function dailyRent(styleId, tier) {
          const s = STYLE_MAP[styleId];
          return s ? Math.round(s.comfort[clampTier(tier)] * TUNABLES.rentPerComfort) : 0;
        }
        function chooseHouseForResident(resident, options) {
          const opt = options || {};
          const budget = resident && typeof resident.budget === "number" ? resident.budget : 4e3;
          const taste = resident && resident.taste || [];
          const maxTier = opt.maxTier == null ? 2 : clampTier(opt.maxTier);
          const rid = resident && resident.id || "anon";
          let best = null;
          STYLES.forEach(function(s) {
            for (let t = 0; t <= maxTier; t++) {
              const cost = s.costs[t];
              if (cost > budget) continue;
              let score = s.comfort[t] * TUNABLES.wComfort + s.prestige[t] * TUNABLES.wPrestige;
              taste.forEach(function(tag) {
                if (s.tags.indexOf(tag) >= 0) score += TUNABLES.wTaste;
              });
              score += hash32(rid + "|" + s.id + "|" + t) % 1e3 / 1e4;
              if (!best || score > best.score) best = { score, styleId: s.id, tier: t, cost };
            }
          });
          if (!best) return { styleId: "thatch_bamboo", tier: 0, cost: 800, seed: rid, budget, fallback: true };
          best.seed = rid;
          best.budget = budget;
          return best;
        }
        function newBuildRecord(styleId, tier, seed) {
          return { styleId, tier: clampTier(tier), seed: seed == null ? "" : String(seed) };
        }
        function normalizeBuildRecord(rec) {
          if (!rec || typeof rec !== "object") return null;
          const id = STYLE_MAP[rec.styleId] ? rec.styleId : "thatch_bamboo";
          return {
            styleId: id,
            tier: clampTier(typeof rec.tier === "number" ? rec.tier : 0),
            seed: rec.seed == null ? "" : String(rec.seed)
          };
        }
        function shade2(hex, amt) {
          const n = parseInt(hex.slice(1), 16);
          let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
          r = Math.round(Math.min(255, Math.max(0, r * (1 + amt))));
          g = Math.round(Math.min(255, Math.max(0, g * (1 + amt))));
          b = Math.round(Math.min(255, Math.max(0, b * (1 + amt))));
          return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        }
        function poly(ctx, pts, fill, stroke, lw) {
          if (!pts || !pts.length) return;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath();
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw || 0.05;
            ctx.stroke();
          }
        }
        function seg(ctx, a, b, stroke, lw) {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw || 0.05;
          ctx.stroke();
        }
        function measureHouse(styleId, tier) {
          const s = STYLE_MAP[styleId];
          if (!s) return { w: 10, h: 10, ox: 5, oy: 9 };
          const p = resolveParams(s, clampTier(tier));
          const top = p.stilt + FH * p.storeys;
          const out = p.roof === "thatch" ? 1.05 : p.roof === "flat" ? 0.22 : 0.85;
          const rise = p.roof === "flat" ? 0.9 : (p.pitch || 0.9) * (s.footprint.d / 2 + out * 0.5);
          const xmin = -out - (p.courtyard ? 1.1 : 0);
          const xmax = s.footprint.w + out + (s.footprint.d + out) * KX + 0.3;
          const ytop = -(top + rise) - s.footprint.d / 2 * KY - 0.4;
          const ybot = (p.courtyard ? 2 : 1.4) * KY + 0.3;
          return { w: xmax - xmin, h: ybot - ytop, ox: -xmin, oy: -ytop };
        }
        function drawHouse(ctx, o) {
          const style2 = STYLE_MAP[o.styleId];
          if (!style2) return;
          const tier = clampTier(o.tier);
          const p = resolveParams(style2, tier);
          const pal = PAL[p.wall] || PAL.plank;
          const rp = ROOF[p.roof] || ROOF.thatch;
          const rng = mulberry32(variantFor(style2.id, tier, o.seed));
          const W = style2.footprint.w, D = style2.footprint.d;
          const st = p.stilt, top = st + FH * p.storeys;
          const out = p.roof === "thatch" ? 1.05 : p.roof === "flat" ? 0.22 : 0.85;
          const rise = p.roof === "flat" ? 0.9 : (p.pitch || 0.9) * (D / 2 + out * 0.5);
          const ridgeY = D / 2, ridgeZ = top + rise;
          const xL = -out, xR = W + out, yF = -out, yB = D + out, eaveZ = top - 0.06;
          const P = function(x, y, z) {
            return [x + y * KX, -z - y * KY];
          };
          const L1 = 0.045, L2 = 0.08;
          ctx.save();
          if (o.alpha != null) ctx.globalAlpha = o.alpha;
          ctx.translate(o.x || 0, o.y || 0);
          ctx.scale(o.s || 20, o.s || 20);
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          ctx.save();
          ctx.globalAlpha *= 0.16;
          poly(ctx, [P(-0.4, -0.6, 0), P(W + 0.4, -0.6, 0), P(W + 0.4, D + 0.5, 0), P(-0.4, D + 0.5, 0)], "#3A2A18");
          ctx.restore();
          if (st > 0.15) {
            poly(ctx, [
              P(0.12, 0.12, st - 0.06),
              P(W - 0.12, 0.12, st - 0.06),
              P(W - 0.12, D - 0.12, st - 0.06),
              P(0.12, D - 0.12, st - 0.06)
            ], "#2C2014");
            const n = Math.max(3, Math.round(W / 1.7) + 1);
            for (let i = 0; i < n; i++) {
              const x = 0.2 + i * (W - 0.4) / (n - 1);
              poly(ctx, [
                P(x - 0.085, 0.3, 0),
                P(x + 0.085, 0.3, 0),
                P(x + 0.085, 0.3, st),
                P(x - 0.085, 0.3, st)
              ], shade2(pal.wall, -0.2), pal.line, L1 * 0.7);
            }
            const m = Math.max(2, Math.round(D / 1.8));
            for (let i = 0; i < m; i++) {
              const y = 0.45 + i * (D - 0.9) / (m - 1);
              poly(ctx, [
                P(W - 0.13, y - 0.07, 0),
                P(W - 0.13, y + 0.07, 0),
                P(W - 0.13, y + 0.07, st),
                P(W - 0.13, y - 0.07, st)
              ], shade2(pal.wall, -0.28), pal.line, L1 * 0.7);
            }
          }
          if (p.deck) {
            const dy = -1.05;
            poly(ctx, [P(-0.35, dy, st), P(W + 0.35, dy, st), P(W + 0.35, 0.18, st), P(-0.35, 0.18, st)], shade2(pal.trim, -0.06));
            poly(
              ctx,
              [P(-0.35, dy, st), P(W + 0.35, dy, st), P(W + 0.35, dy, st - 0.18), P(-0.35, dy, st - 0.18)],
              shade2(pal.dark, -0.12),
              pal.line,
              L1
            );
            if (p.railing) {
              const n = Math.max(4, Math.round(W / 1.1));
              for (let i = 0; i <= n; i++) {
                const x = -0.3 + i * (W + 0.6) / n;
                poly(ctx, [
                  P(x - 0.045, dy, st),
                  P(x + 0.045, dy, st),
                  P(x + 0.045, dy, st + 0.72),
                  P(x - 0.045, dy, st + 0.72)
                ], shade2(pal.trim, -0.02), pal.line, L1 * 0.6);
              }
              seg(ctx, P(-0.35, dy, st + 0.72), P(W + 0.35, dy, st + 0.72), shade2(pal.trim, -0.1), L2 * 0.9);
            }
          }
          poly(ctx, [P(0, 0, st), P(W, 0, st), P(W, 0, top), P(0, 0, top)], pal.wall, pal.line, L1);
          poly(ctx, [P(W, 0, st), P(W, D, st), P(W, D, top), P(W, 0, top)], pal.dark, pal.line, L1);
          if (p.wall === "plank" || p.wall === "lumber" || p.wall === "bamboo") {
            const step = p.wall === "lumber" ? 0.42 : 0.33;
            for (let z = st + step; z < top - 0.1; z += step) {
              seg(ctx, P(0, 0, z), P(W, 0, z), shade2(pal.line, 0.06), L1 * 0.55);
              seg(ctx, P(W, 0.02, z), P(W, D, z), shade2(pal.line, -0.16), L1 * 0.55);
            }
          } else {
            for (let f = 1; f < p.storeys; f++) {
              const z = st + f * FH;
              poly(ctx, [
                P(-0.02, -0.02, z - 0.1),
                P(W + 0.02, -0.02, z - 0.1),
                P(W + 0.02, -0.02, z),
                P(-0.02, -0.02, z)
              ], pal.trim, pal.line, L1 * 0.6);
            }
          }
          function win(x0, z0, w, h, side) {
            const q = side ? [P(W, x0, z0), P(W, x0 + w, z0), P(W, x0 + w, z0 + h), P(W, x0, z0 + h)] : [P(x0, 0, z0), P(x0 + w, 0, z0), P(x0 + w, 0, z0 + h), P(x0, 0, z0 + h)];
            poly(ctx, q, shade2(pal.trim, 0.04), pal.line, L1 * 0.7);
            const q2 = side ? [
              P(W, x0 + w * 0.16, z0 + h * 0.16),
              P(W, x0 + w * 0.84, z0 + h * 0.16),
              P(W, x0 + w * 0.84, z0 + h * 0.84),
              P(W, x0 + w * 0.16, z0 + h * 0.84)
            ] : [
              P(x0 + w * 0.16, 0, z0 + h * 0.16),
              P(x0 + w * 0.84, 0, z0 + h * 0.16),
              P(x0 + w * 0.84, 0, z0 + h * 0.84),
              P(x0 + w * 0.16, 0, z0 + h * 0.84)
            ];
            const glassy = p.wall === "plaster" || p.wall === "tileFace";
            poly(ctx, q2, glassy ? "#8FA3AA" : "#3E3226");
            if (p.windows >= 3 || p.storeys > 1) seg(
              ctx,
              side ? P(W, x0 + w / 2, z0 + h * 0.2) : P(x0 + w / 2, 0, z0 + h * 0.2),
              side ? P(W, x0 + w / 2, z0 + h * 0.8) : P(x0 + w / 2, 0, z0 + h * 0.8),
              shade2(pal.line, 0.1),
              L1 * 0.5
            );
          }
          const nWin = p.windows || 2;
          for (let f = 0; f < p.storeys; f++) {
            const z0 = st + f * FH + 0.78;
            if (f === 0 && (p.shopfront || !p.deck)) {
              const dw = 0.95, dx = W * 0.5 - dw * 0.5;
              if (p.shopfront) {
                poly(ctx, [
                  P(0.25, 0, st + 0.15),
                  P(W - 0.25, 0, st + 0.15),
                  P(W - 0.25, 0, st + 1.7),
                  P(0.25, 0, st + 1.7)
                ], "#6F8A93");
                for (let i = 1; i < 3; i++) {
                  const xx = 0.25 + (W - 0.5) * i / 3;
                  seg(ctx, P(xx, 0, st + 0.15), P(xx, 0, st + 1.7), "#DCE7EA", L1 * 0.9);
                }
              } else {
                poly(ctx, [
                  P(dx, 0, st + 0.02),
                  P(dx + dw, 0, st + 0.02),
                  P(dx + dw, 0, st + 1.75),
                  P(dx, 0, st + 1.75)
                ], "#4A3624", pal.line, L1);
                poly(ctx, [
                  P(dx + 0.08, 0, st + 0.1),
                  P(dx + dw - 0.08, 0, st + 0.1),
                  P(dx + dw - 0.08, 0, st + 1.66),
                  P(dx + 0.08, 0, st + 1.66)
                ], "#2F2318");
              }
              if (nWin >= 2) {
                win(W * 0.07, z0, 0.85, 1);
                win(W - 0.92, z0, 0.85, 1);
              }
            } else {
              for (let i = 0; i < nWin; i++) {
                const span = W / (nWin + 1), ww = Math.min(1.05, span * 0.62);
                win(span * (i + 1) - ww / 2, z0, ww, 1);
              }
            }
          }
          if (p.storeys > 1) win(D * 0.42, st + FH + 0.85, 1, 0.95, true);
          if (p.lowerEave && p.roof !== "flat") {
            const hz = p.storeys > 1 ? st + FH * (p.storeys - 1) : st + FH * 0.62;
            poly(ctx, [
              P(-0.62, -0.66, hz),
              P(W + 0.62, -0.66, hz),
              P(W + 0.62, 0.16, hz + 0.5),
              P(-0.62, 0.16, hz + 0.5)
            ], rp.a, rp.line, L1);
            poly(ctx, [
              P(W + 0.62, -0.66, hz),
              P(W + 0.62, D + 0.4, hz),
              P(W + 0.05, D + 0.4, hz + 0.5),
              P(W + 0.05, -0.66, hz + 0.5)
            ], shade2(rp.a, -0.14), rp.line, L1);
            seg(ctx, P(-0.62, -0.66, hz), P(W + 0.62, -0.66, hz), shade2(rp.ridge, 0.08), L2);
          }
          if (p.balcony) {
            const bz = st + FH * (p.storeys - 1) + 0.12;
            poly(ctx, [P(0.4, -0.85, bz), P(W - 0.4, -0.85, bz), P(W - 0.4, 0.1, bz), P(0.4, 0.1, bz)], shade2(pal.trim, -0.04));
            poly(ctx, [
              P(0.4, -0.85, bz),
              P(W - 0.4, -0.85, bz),
              P(W - 0.4, -0.85, bz - 0.22),
              P(0.4, -0.85, bz - 0.22)
            ], shade2(pal.dark, -0.06), pal.line, L1);
            for (let x = 0.5; x < W - 0.4; x += 0.32) seg(ctx, P(x, -0.85, bz), P(x, -0.85, bz + 0.72), shade2(pal.trim, -0.12), L1 * 0.8);
            seg(ctx, P(0.4, -0.85, bz + 0.72), P(W - 0.4, -0.85, bz + 0.72), shade2(pal.trim, -0.05), L2 * 0.85);
          }
          if (p.roof === "flat") {
            poly(ctx, [P(0, 0, top), P(W, 0, top), P(W, D, top), P(0, D, top)], shade2(rp.a, -0.05));
            poly(ctx, [
              P(-0.12, -0.12, top),
              P(W + 0.12, -0.12, top),
              P(W + 0.12, -0.12, top + 0.52),
              P(-0.12, -0.12, top + 0.52)
            ], rp.a, rp.line, L1);
            poly(ctx, [
              P(W + 0.12, -0.12, top),
              P(W + 0.12, D + 0.12, top),
              P(W + 0.12, D + 0.12, top + 0.52),
              P(W + 0.12, -0.12, top + 0.52)
            ], shade2(rp.b, -0.05), rp.line, L1);
            poly(ctx, [
              P(W * 0.55, D * 0.3, top),
              P(W * 0.55 + 1.6, D * 0.3, top),
              P(W * 0.55 + 1.6, D * 0.3, top + 1.4),
              P(W * 0.55, D * 0.3, top + 1.4)
            ], shade2(pal.wall, -0.05), pal.line, L1);
            poly(
              ctx,
              [
                P(W * 0.55 - 0.4, D * 0.3 - 0.4, top + 1.4),
                P(W * 0.55 + 2, D * 0.3 - 0.4, top + 1.4),
                P(W * 0.55 + 2, D * 0.3 + 0.05, top + 1.9),
                P(W * 0.55 - 0.4, D * 0.3 + 0.05, top + 1.9)
              ],
              ROOF.tileRed.a,
              ROOF.tileRed.line,
              L1
            );
          } else {
            poly(ctx, [P(xR, yF, eaveZ), P(xR, yB, eaveZ), P(xR, ridgeY, ridgeZ)], rp.soffit, rp.line, L1);
            poly(ctx, [P(W, 0, top), P(W, D, top), P(W, ridgeY, ridgeZ)], pal.dark, pal.line, L1 * 0.75);
            poly(ctx, [P(xL, yF, eaveZ), P(xR, yF, eaveZ), P(xR, ridgeY, ridgeZ), P(xL, ridgeY, ridgeZ)], rp.a, rp.line, L1);
            const rows = p.roof === "thatch" ? 14 : p.roof === "tin" ? 5 : 10;
            for (let i = 1; i < rows; i++) {
              const f = i / rows, y = yF + (ridgeY - yF) * f, z = eaveZ + (ridgeZ - eaveZ) * f;
              seg(ctx, P(xL, y, z), P(xR, y, z), shade2(rp.a, -0.1 - rng() * 0.07), L1 * 0.62);
            }
            if (p.roof === "tin") {
              for (let x = xL + 0.5; x < xR; x += 0.55) seg(ctx, P(x, yF, eaveZ), P(x, ridgeY, ridgeZ), shade2(rp.a, -0.13), L1 * 0.5);
              poly(ctx, [
                P(xL, yF, eaveZ + 0.22),
                P(xR, yF, eaveZ + 0.22),
                P(xR, yF + 0.5, eaveZ + 0.5),
                P(xL, yF + 0.5, eaveZ + 0.5)
              ], "rgba(255,255,255,0.16)");
            }
            if (p.roof === "thatch") {
              for (let x = xL - 0.1; x < xR; x += 0.26) seg(ctx, P(x, yF, eaveZ), P(x + 0.06, yF - 0.12, eaveZ - 0.16), shade2(rp.b, -0.02), L1 * 0.7);
            }
            poly(ctx, [P(xL, yF, eaveZ), P(xR, yF, eaveZ), P(xR, yF, eaveZ - 0.16), P(xL, yF, eaveZ - 0.16)], shade2(rp.ridge, 0.05));
            seg(ctx, P(xL - 0.1, ridgeY, ridgeZ), P(xR + 0.1, ridgeY, ridgeZ), rp.ridge, L2 * 1.5);
            if (p.ridgeOrnament) {
              const ends = [[xL, -1], [xR, 1]];
              for (let i = 0; i < 2; i++) {
                const x = ends[i][0], d = ends[i][1];
                seg(ctx, P(x, ridgeY, ridgeZ), P(x + d * 0.1, ridgeY, ridgeZ + 0.55), rp.ridge, L2 * 0.85);
                seg(ctx, P(x + d * 0.1, ridgeY, ridgeZ + 0.55), P(x + d * 0.32, ridgeY, ridgeZ + 0.42), rp.ridge, L2 * 0.6);
              }
            }
          }
          if (p.spire) {
            const bx = W * 0.5 + ridgeY * KX, by = -ridgeZ - ridgeY * KY;
            ctx.beginPath();
            ctx.moveTo(bx - 0.34, by - 0.18);
            ctx.lineTo(bx + 0.34, by - 0.18);
            ctx.lineTo(bx, by + 0.12);
            ctx.closePath();
            ctx.fillStyle = "#D9A93C";
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(bx, by - 0.12);
            ctx.lineTo(bx, by - 1.05);
            ctx.strokeStyle = "#D9A93C";
            ctx.lineWidth = 0.13;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(bx, by - 1.16, 0.13, 0, Math.PI * 2);
            ctx.fillStyle = "#F0CC72";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(bx, by - 0.08, 0.17, 0, Math.PI * 2);
            ctx.fillStyle = "#EBC264";
            ctx.fill();
          }
          if (p.courtyard) {
            const wz = 1.05, wy = -1.75;
            poly(ctx, [
              P(-0.9, wy, 0),
              P(-0.9 + W * 0.32, wy, 0),
              P(-0.9 + W * 0.32, wy, wz),
              P(-0.9, wy, wz)
            ], shade2(pal.wall, -0.06), pal.line, L1);
            poly(ctx, [
              P(W * 0.62, wy, 0),
              P(W + 0.9, wy, 0),
              P(W + 0.9, wy, wz),
              P(W * 0.62, wy, wz)
            ], shade2(pal.wall, -0.06), pal.line, L1);
            poly(ctx, [
              P(W * 0.32 - 0.28, wy, 0),
              P(W * 0.32 + 0.28, wy, 0),
              P(W * 0.32 + 0.28, wy, wz + 0.9),
              P(W * 0.32 - 0.28, wy, wz + 0.9)
            ], shade2(pal.trim, -0.04), pal.line, L1);
            poly(ctx, [
              P(W * 0.62 - 0.28, wy, 0),
              P(W * 0.62 + 0.28, wy, 0),
              P(W * 0.62 + 0.28, wy, wz + 0.9),
              P(W * 0.62 - 0.28, wy, wz + 0.9)
            ], shade2(pal.trim, -0.04), pal.line, L1);
            poly(ctx, [
              P(W * 0.32 - 0.75, wy - 0.5, wz + 0.85),
              P(W * 0.62 + 0.75, wy - 0.5, wz + 0.85),
              P(W * 0.62 + 0.75, wy + 0.3, wz + 1.35),
              P(W * 0.32 - 0.75, wy + 0.3, wz + 1.35)
            ], rp.a, rp.line, L1);
          }
          if (p.sign) {
            const sz = st + FH * 0.78;
            poly(ctx, [P(0.3, 0, sz), P(W - 0.3, 0, sz), P(W - 0.3, 0, sz + 0.62), P(0.3, 0, sz + 0.62)], "#B8443A", "#7E2C25", L1);
            for (let i = 0; i < 4; i++) {
              const cx = 0.65 + i * 1.15;
              if (cx + 0.3 > W - 0.4) break;
              poly(ctx, [
                P(cx, 0, sz + 0.12),
                P(cx + 0.32, 0, sz + 0.12),
                P(cx + 0.32, 0, sz + 0.5),
                P(cx, 0, sz + 0.5)
              ], "#F5E6C8");
            }
          }
          if (p.awning) {
            poly(ctx, [
              P(0.2, 0, st + 1.85),
              P(W - 0.2, 0, st + 1.85),
              P(W - 0.2, -1.35, st + 1.45),
              P(0.2, -1.35, st + 1.45)
            ], "rgba(206,150,90,0.92)", "#9A6A38", L1);
          }
          if (p.annex) {
            const aw = 2.6, ad = 2.6, az = st * 0.55, ax = W + 0.1;
            poly(ctx, [
              P(ax, D - ad, az),
              P(ax + aw, D - ad, az),
              P(ax + aw, D - ad, az + 2),
              P(ax, D - ad, az + 2)
            ], shade2(pal.wall, -0.12), pal.line, L1);
            poly(ctx, [
              P(ax + aw, D - ad, az),
              P(ax + aw, D, az),
              P(ax + aw, D, az + 2),
              P(ax + aw, D - ad, az + 2)
            ], shade2(pal.dark, -0.1), pal.line, L1);
            poly(ctx, [
              P(ax - 0.5, D - ad - 0.5, az + 2),
              P(ax + aw + 0.5, D - ad - 0.5, az + 2),
              P(ax + aw + 0.5, D + 0.4, az + 2.7),
              P(ax - 0.5, D + 0.4, az + 2.7)
            ], rp.a, rp.line, L1);
          }
          if (p.waterJar) {
            poly(ctx, [
              P(W * 0.2 - 0.3, -1.25, 0.02),
              P(W * 0.2 + 0.3, -1.25, 0.02),
              P(W * 0.2 + 0.24, -1.25, 0.62),
              P(W * 0.2 - 0.24, -1.25, 0.62)
            ], "#7A6E62", "#5C5248", L1);
          }
          if (p.well) {
            const jx = W * 0.86, jy = -1.15;
            poly(ctx, [P(jx - 0.42, jy, 0), P(jx + 0.42, jy, 0), P(jx + 0.42, jy, 0.58), P(jx - 0.42, jy, 0.58)], "#9AA0A2", "#6E7476", L1);
            seg(ctx, P(jx - 0.55, jy, 0.58), P(jx - 0.55, jy, 1.45), "#7A5A34", L2 * 0.8);
            seg(ctx, P(jx + 0.55, jy, 0.58), P(jx + 0.55, jy, 1.45), "#7A5A34", L2 * 0.8);
            poly(ctx, [
              P(jx - 0.72, jy - 0.35, 1.45),
              P(jx + 0.72, jy - 0.35, 1.45),
              P(jx + 0.72, jy + 0.35, 1.75),
              P(jx - 0.72, jy + 0.35, 1.75)
            ], ROOF.tileDark.a, ROOF.tileDark.line, L1);
          }
          function plant(px, py, h, palm) {
            const b = P(px, py, 0);
            seg(ctx, b, [b[0], b[1] - h], palm ? "#5C6B3A" : "#4E6B3C", L2 * 0.7);
            for (let i = 0; i < 6; i++) {
              const a = -Math.PI / 2 + (i - 2.5) * 0.42, len = h * (0.42 + i % 2 * 0.14);
              ctx.beginPath();
              ctx.moveTo(b[0], b[1] - h);
              ctx.quadraticCurveTo(
                b[0] + Math.cos(a) * len * 0.5,
                b[1] - h - h * 0.12,
                b[0] + Math.cos(a) * len,
                b[1] - h + Math.sin(a) * len * 0.5 + h * 0.34
              );
              ctx.strokeStyle = palm ? "#6F8347" : "#5A7C46";
              ctx.lineWidth = 0.09;
              ctx.stroke();
            }
          }
          const nP = p.plants || 0;
          if (nP >= 1) plant(-0.95, -1.5, 2, true);
          if (nP >= 2) plant(W + 1.15, -1.2, 2.3, true);
          if (nP >= 3) plant(W * 0.72, -1.85, 1.7, false);
          ctx.restore();
        }
        return {
          TUNABLES,
          COST_BANDS,
          STYLES,
          STYLE_MAP,
          listBuilds,
          resolveParams,
          variantFor,
          bandOf,
          canBuild,
          upgradeCost,
          dailyRent,
          chooseHouseForResident,
          newBuildRecord,
          normalizeBuildRecord,
          measureHouse,
          drawHouse
        };
      });
    }
  });

  // src/open-world/vendor/avatar.cjs
  var require_avatar = __commonJS({
    "src/open-world/vendor/avatar.cjs"(exports, module) {
      (function(root, factory) {
        if (typeof module === "object" && module.exports) module.exports = factory();
        else root.NXAvatar = factory();
      })(typeof globalThis !== "undefined" ? globalThis : exports, function() {
        "use strict";
        const GENDERS = [{ id: "f", name: "\u5973" }, { id: "m", name: "\u7537" }];
        const AGES = [
          { id: "child", name: "\u513F\u7AE5", headF: 0.27, legF: 0.335, sh: 0.15, hip: 0.128, arm: 0.3 },
          { id: "teen", name: "\u5C11\u5E74", headF: 0.23, legF: 0.41, sh: 0.158, hip: 0.126, arm: 0.36 },
          { id: "young", name: "\u9752\u5E74", headF: 0.212, legF: 0.455, sh: 0.172, hip: 0.132, arm: 0.4 },
          { id: "middle", name: "\u4E2D\u5E74", headF: 0.214, legF: 0.435, sh: 0.184, hip: 0.146, arm: 0.378 },
          { id: "elder", name: "\u8001\u5E74", headF: 0.22, legF: 0.418, sh: 0.166, hip: 0.136, arm: 0.358 }
        ];
        const BUILDS = [
          { id: 0, name: "\u6E05\u7626", w: 0.88, belly: 0 },
          { id: 1, name: "\u5300\u79F0", w: 1, belly: 0 },
          { id: 2, name: "\u58EE\u5B9E", w: 1.14, belly: 0.012 },
          { id: 3, name: "\u5FAE\u80D6", w: 1.26, belly: 0.03 }
        ];
        const SKINS = [
          { id: 0, name: "\u767D\u7699", c: "#F4D8BE" },
          { id: 1, name: "\u81EA\u7136", c: "#EAC3A1" },
          { id: 2, name: "\u5C0F\u9EA6", c: "#D9A87F" },
          { id: 3, name: "\u871C\u8272", c: "#C08B5F" },
          { id: 4, name: "\u6DF1\u9EA6", c: "#A5703F" },
          { id: 5, name: "\u68D5", c: "#7C4E2C" }
        ];
        const FACES = [
          { id: "oval", name: "\u9E45\u86CB", w: 1, jaw: 0.9 },
          { id: "round", name: "\u5706\u8138", w: 1.07, jaw: 1.02 },
          { id: "long", name: "\u957F\u8138", w: 0.93, jaw: 0.85 },
          { id: "square", name: "\u65B9\u8138", w: 1.03, jaw: 1.08 },
          { id: "heart", name: "\u74DC\u5B50", w: 0.97, jaw: 0.76 },
          { id: "wide", name: "\u5BBD\u8138", w: 1.11, jaw: 1.04 }
        ];
        const HAIRS = [
          { id: "short", name: "\u77ED\u53D1", g: ["m"], kind: "short" },
          { id: "buzz", name: "\u5BF8\u5934", g: ["m"], kind: "buzz" },
          { id: "fringe", name: "\u9F50\u5218\u6D77", g: ["f"], kind: "fringe" },
          { id: "bob", name: "\u5185\u6263\u77ED\u53D1", g: ["f"], kind: "bob" },
          { id: "longStraight", name: "\u957F\u76F4\u53D1", g: ["f"], kind: "longStraight" },
          { id: "longWavy", name: "\u957F\u5377\u53D1", g: ["f"], kind: "longWavy" },
          { id: "ponytail", name: "\u9A6C\u5C3E", g: ["f"], kind: "ponytail" },
          { id: "twinTail", name: "\u53CC\u9A6C\u5C3E", g: ["f", "m"], kind: "twinTail" },
          { id: "bun", name: "\u76D8\u53D1", g: ["f"], kind: "bun" },
          { id: "topknot", name: "\u675F\u53D1", g: ["m"], kind: "topknot" },
          { id: "braid", name: "\u957F\u8FAB", g: ["f"], kind: "braid" },
          { id: "curly", name: "\u77ED\u5377", g: ["m", "f"], kind: "curly" },
          { id: "shaved", name: "\u5149\u5934", g: ["m"], kind: "shaved" },
          { id: "wrapped", name: "\u76D8\u5934", g: ["f"], kind: "wrapped" }
        ];
        const HAIR_COLORS = [
          { id: 0, name: "\u4E4C\u9ED1", c: "#1C1A18" },
          { id: 1, name: "\u6DF1\u68D5", c: "#2E2622" },
          { id: 2, name: "\u6817\u68D5", c: "#4A3628" },
          { id: 3, name: "\u68D5", c: "#6B4A32" },
          { id: 4, name: "\u6D45\u68D5", c: "#8C6A45" },
          { id: 5, name: "\u82B1\u767D", c: "#A8A29A" },
          { id: 6, name: "\u94F6\u767D", c: "#D8D4CC" },
          { id: 7, name: "\u67D3\u7EA2", c: "#7A2E22" }
        ];
        const TOPS = [
          { id: "tee", name: "\u5706\u9886T\u6064", kind: "tee", g: ["m", "f"], bottom: "any" },
          { id: "shirt", name: "\u77ED\u8896\u886C\u886B", kind: "shirt", g: ["m", "f"], bottom: "any" },
          { id: "longshirt", name: "\u957F\u8896\u886C\u886B", kind: "longshirt", g: ["m", "f"], bottom: "any" },
          { id: "jacket", name: "\u5939\u514B", kind: "jacket", g: ["m", "f"], bottom: "any" },
          { id: "vest", name: "\u80CC\u5FC3", kind: "vest", g: ["m", "f"], bottom: "any" },
          { id: "hoodie", name: "\u536B\u8863", kind: "hoodie", g: ["m", "f"], bottom: "any" },
          { id: "daiBlouse", name: "\u50A3\u5F0F\u7ACB\u9886\u77ED\u886B", kind: "daiF", g: ["f"], bottom: ["skirtTube", "skirtLong", "skirtPleat"] },
          { id: "daiMan", name: "\u50A3\u5F0F\u5BF9\u895F\u7537\u886B", kind: "daiM", g: ["m"], bottom: ["pants", "jeans", "shorts"] },
          { id: "jingpoTop", name: "\u666F\u9887\u7EC7\u9526\u4E0A\u8863", kind: "ethnic", g: ["f", "m"], bottom: "any" },
          { id: "achangTop", name: "\u963F\u660C\u7EC7\u9526\u4E0A\u8863", kind: "ethnic", g: ["f", "m"], bottom: "any" },
          { id: "deangTop", name: "\u5FB7\u6602\u9ED1\u7EA2\u4E0A\u8863", kind: "ethnic", g: ["f", "m"], bottom: "any" },
          { id: "lisuoTop", name: "\u5088\u50F3\u5F69\u7EBF\u4E0A\u8863", kind: "ethnic", g: ["f", "m"], bottom: "any" },
          { id: "uniform", name: "\u6821\u670D\u4E0A\u8863", kind: "shirt", g: ["m", "f"], bottom: ["shorts", "pants", "skirtPleat"] },
          { id: "apronTop", name: "\u56F4\u88D9\u4E0A\u8863", kind: "apron", g: ["f", "m"], bottom: "any" },
          { id: "raincoat", name: "\u96E8\u8863", kind: "rain", g: ["m", "f"], bottom: "any" },
          { id: "workTop", name: "\u5DE5\u88C5\u4E0A\u8863", kind: "jacket", g: ["m", "f"], bottom: "any" },
          { id: "myanTop", name: "\u7F05\u5F0F\u77ED\u886B", kind: "daiM", g: ["m", "f"], bottom: "any" },
          { id: "festiveTop", name: "\u8282\u5E86\u76DB\u88C5", kind: "ethnic", g: ["f"], bottom: ["skirtTube", "skirtLong"] },
          { id: "childVest", name: "\u5C0F\u7AE5\u80CC\u5FC3", kind: "vest", g: ["m", "f"], bottom: ["childShorts", "shorts"] }
        ];
        const TOP_COLORS = [
          { id: 0, name: "\u85CF\u9752", c: "#2F4A6B" },
          { id: 1, name: "\u767D", c: "#F2F0EA" },
          { id: 2, name: "\u975B\u84DD", c: "#35566F" },
          { id: 3, name: "\u6731\u7EA2", c: "#A8402F" },
          { id: 4, name: "\u58A8\u7EFF", c: "#34523C" },
          { id: 5, name: "\u59DC\u9EC4", c: "#C08A3E" },
          { id: 6, name: "\u7C89", c: "#D08A93" },
          { id: 7, name: "\u6D45\u84DD", c: "#A8C3D6" },
          { id: 8, name: "\u9ED1", c: "#23262A" },
          { id: 9, name: "\u7070", c: "#6E7175" }
        ];
        const BOTTOMS = [
          { id: "pants", name: "\u957F\u88E4", kind: "pants" },
          { id: "jeans", name: "\u725B\u4ED4\u88E4", kind: "pants" },
          { id: "shorts", name: "\u77ED\u88E4", kind: "shorts" },
          { id: "skirtLong", name: "\u957F\u88D9", kind: "skirtLong" },
          { id: "skirtTube", name: "\u7B52\u88D9", kind: "skirtTube" },
          { id: "skirtPleat", name: "\u767E\u8936\u88D9", kind: "skirtPleat" },
          { id: "sarong", name: "\u7B3C\u57FA", kind: "sarong" },
          { id: "workpants", name: "\u5DE5\u88C5\u88E4", kind: "pants" },
          { id: "leggings", name: "\u7D27\u8EAB\u88E4", kind: "pants" },
          { id: "childShorts", name: "\u5C0F\u7AE5\u77ED\u88E4", kind: "shorts" }
        ];
        const BOTTOM_COLORS = [
          { id: 0, name: "\u9ED1", c: "#23262A" },
          { id: 1, name: "\u6DF1\u84DD", c: "#2C3E52" },
          { id: 2, name: "\u85CF\u9752", c: "#2F4A6B" },
          { id: 3, name: "\u5361\u5176", c: "#9C8358" },
          { id: 4, name: "\u7070", c: "#6E7175" },
          { id: 5, name: "\u767D", c: "#EDEAE2" },
          { id: 6, name: "\u58A8\u7EFF", c: "#2E4A38" },
          { id: 7, name: "\u9152\u7EA2", c: "#6B2C2C" },
          { id: 8, name: "\u6DF1\u68D5", c: "#4A3A2A" },
          { id: 9, name: "\u725B\u4ED4\u84DD", c: "#4A6A8C" }
        ];
        const SHOES = [
          { id: "slipper", name: "\u62D6\u978B", kind: "flat" },
          { id: "flipflop", name: "\u4EBA\u5B57\u62D6", kind: "flip" },
          { id: "rubber", name: "\u80F6\u978B", kind: "boot" },
          { id: "sneaker", name: "\u8FD0\u52A8\u978B", kind: "shoe" },
          { id: "cloth", name: "\u5E03\u978B", kind: "flat" },
          { id: "sandal", name: "\u51C9\u978B", kind: "flip" },
          { id: "boot", name: "\u957F\u9774", kind: "boot" },
          { id: "barefoot", name: "\u8D64\u811A", kind: "none" }
        ];
        const SHOE_COLORS = [
          { id: 0, name: "\u9ED1", c: "#23262A" },
          { id: 1, name: "\u767D", c: "#EDEAE2" },
          { id: 2, name: "\u80F6\u7EFF", c: "#3E5A3A" },
          { id: 3, name: "\u68D5", c: "#5A4230" },
          { id: 4, name: "\u7C89", c: "#C9899A" },
          { id: 5, name: "\u7EA2", c: "#A33A32" }
        ];
        const HEADWEAR = [
          { id: "none", name: "\u65E0", kind: "none" },
          { id: "towel", name: "\u767D\u5305\u5934\u5DFE", kind: "towel" },
          { id: "conical", name: "\u7AF9\u7F16\u5C16\u5E3D", kind: "conical" },
          { id: "strawHat", name: "\u6597\u7B20", kind: "straw" },
          { id: "wideHat", name: "\u5BBD\u6A90\u8349\u5E3D", kind: "wide" },
          { id: "silverCrown", name: "\u94F6\u51A0", kind: "crown" },
          { id: "cap", name: "\u68D2\u7403\u5E3D", kind: "cap" },
          { id: "headband", name: "\u7EC7\u9526\u5934\u5E26", kind: "band" },
          { id: "scarf", name: "\u7F20\u5934", kind: "towel" },
          { id: "helmet", name: "\u5934\u76D4", kind: "cap" }
        ];
        const ACCS = [
          { id: "none", name: "\u65E0", kind: "none" },
          { id: "silverNeck", name: "\u94F6\u9879\u5708", kind: "neck" },
          { id: "earring", name: "\u94F6\u8033\u5760", kind: "ear" },
          { id: "beads", name: "\u73E0\u4E32", kind: "neck" },
          { id: "glasses", name: "\u773C\u955C", kind: "glass" },
          { id: "bag", name: "\u7B52\u5E15", kind: "bag" },
          { id: "basket", name: "\u8170\u7BD3", kind: "basket" },
          { id: "bracelet", name: "\u624B\u956F", kind: "wrist" },
          { id: "flower", name: "\u9B13\u8FB9\u82B1", kind: "ear" },
          { id: "phone", name: "\u624B\u673A", kind: "phone" }
        ];
        const PATTERNS = [
          { id: "none", name: "\u65E0", kind: "none" },
          { id: "stripe", name: "\u6A2A\u6761", kind: "stripe" },
          { id: "weave", name: "\u7EC7\u9526\u83F1\u5F62", kind: "weave" },
          { id: "floral", name: "\u82B1", kind: "floral" },
          { id: "check", name: "\u683C", kind: "check" },
          { id: "jacquard", name: "\u63D0\u82B1", kind: "weave" }
        ];
        const HEIGHTS = [
          { id: 0, name: "\u504F\u77EE", m: 0.94 },
          { id: 1, name: "\u7A0D\u77EE", m: 0.97 },
          { id: 2, name: "\u4E2D\u7B49", m: 1 },
          { id: 3, name: "\u7A0D\u9AD8", m: 1.035 },
          { id: 4, name: "\u9AD8\u4E2A", m: 1.07 }
        ];
        const FIELDS = [
          ["gender", GENDERS],
          ["age", AGES],
          ["build", BUILDS],
          ["skin", SKINS],
          ["face", FACES],
          ["hair", HAIRS],
          ["hairColor", HAIR_COLORS],
          ["top", TOPS],
          ["topColor", TOP_COLORS],
          ["pattern", PATTERNS],
          ["bottom", BOTTOMS],
          ["bottomColor", BOTTOM_COLORS],
          ["shoes", SHOES],
          ["shoeColor", SHOE_COLORS],
          ["head", HEADWEAR],
          ["acc", ACCS],
          ["height", HEIGHTS]
        ];
        const IDX = {};
        FIELDS.forEach(function(f) {
          IDX[f[0]] = f[1];
        });
        function indexOf(field, id) {
          const list = IDX[field];
          for (let i = 0; i < list.length; i++) if (list[i].id === id) return i;
          return 0;
        }
        function at(field, i) {
          const list = IDX[field];
          return list[i] || list[0];
        }
        const B64 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-";
        function packCode(desc) {
          const d = normalizeDesc(desc);
          let s = "A";
          FIELDS.forEach(function(f) {
            s += B64[indexOf(f[0], d[f[0]])];
          });
          return s;
        }
        function parseCode(code) {
          if (typeof code !== "string" || code.length !== 1 + FIELDS.length || code[0] !== "A") return null;
          const d = {};
          for (let i = 0; i < FIELDS.length; i++) {
            const v = B64.indexOf(code[i + 1]);
            if (v < 0) return null;
            const list = FIELDS[i][1];
            if (v >= list.length) return null;
            d[FIELDS[i][0]] = list[v].id;
          }
          return normalizeDesc(d);
        }
        function normalizeDesc(d) {
          const src = d || {};
          const out = {};
          FIELDS.forEach(function(f) {
            const field = f[0], list = f[1];
            let hit = null;
            for (let i = 0; i < list.length; i++) if (list[i].id === src[field]) {
              hit = list[i];
              break;
            }
            out[field] = hit ? hit.id : list[0].id;
          });
          if (out.shoes === "barefoot" && (!src || src.shoes == null)) out.shoes = "flipper";
          if (out.shoes === "flipper") out.shoes = "slipper";
          return out;
        }
        function hash32(str) {
          let h = 2166136261 >>> 0;
          for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
          }
          return h >>> 0;
        }
        function rngFrom(seed) {
          let a = hash32(String(seed == null ? Math.random() : seed));
          return function() {
            a |= 0;
            a = a + 1831565813 | 0;
            let t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
          };
        }
        function pick(list, rnd) {
          return list[Math.floor(rnd() * list.length) % list.length];
        }
        function compatible(topId, bottomId) {
          const t = IDX.top[indexOf("top", topId)];
          if (!t) return true;
          if (t.bottom === "any") return true;
          return t.bottom.indexOf(bottomId) >= 0;
        }
        function randomDesc(options) {
          const opt = options || {};
          const rnd = rngFrom(opt.seed);
          const gender = opt.gender || (rnd() < 0.5 ? "f" : "m");
          const ageList = opt.age ? AGES.filter(function(a) {
            return a.id === opt.age;
          }) : AGES;
          const age = opt.age ? ageList[0] : rnd() < 0.52 ? AGES[2] : pick(ageList, rnd);
          const hwise = HAIRS.filter(function(h) {
            return h.g.indexOf(gender) >= 0;
          });
          const hair = pick(hwise, rnd);
          let tops = TOPS.filter(function(t) {
            if (t.g.indexOf(gender) < 0) return false;
            if (age.id === "child") return t.id === "childVest" || t.id === "tee" || t.id === "shirt" || t.id === "hoodie" || t.id === "daiMan";
            if (age.id === "elder") return t.id !== "uniform" && t.id !== "festiveTop";
            return true;
          });
          if (opt.festive) tops = tops.filter(function(t) {
            return t.id === "festiveTop" || t.kind === "ethnic";
          });
          if (!tops.length) tops = TOPS;
          const top = pick(tops, rnd);
          const allowed = top.bottom === "any" ? BOTTOMS : BOTTOMS.filter(function(b) {
            return top.bottom.indexOf(b.id) >= 0;
          });
          let bottom = pick(allowed, rnd);
          if (age.id === "child" && top.bottom !== "any") bottom = allowed[0];
          const shortTop = top.kind === "vest" || top.kind === "tee";
          const head = rnd() < 0.55 ? "none" : pick(HEADWEAR, rnd).id;
          const acc = rnd() < 0.4 ? "none" : pick(ACCS, rnd).id;
          return normalizeDesc({
            gender,
            age: age.id,
            build: pick(BUILDS, rnd).id,
            skin: pick(SKINS, rnd).id,
            face: pick(FACES, rnd).id,
            hair: hair.id,
            hairColor: pick(HAIR_COLORS, rnd).id,
            top: top.id,
            topColor: pick(TOP_COLORS, rnd).id,
            pattern: rnd() < 0.65 ? "none" : pick(PATTERNS, rnd).id,
            bottom: bottom.id,
            bottomColor: pick(BOTTOM_COLORS, rnd).id,
            shoes: opt.festive ? "sandal" : pick(SHOES, rnd).id,
            shoeColor: pick(SHOE_COLORS, rnd).id,
            head,
            acc,
            height: pick(HEIGHTS, rnd).id
          });
        }
        const PRESETS = {
          daiGirl: {
            gender: "f",
            age: "young",
            top: "daiBlouse",
            topColor: "pink",
            pattern: "weave",
            bottom: "skirtTube",
            bottomColor: "black",
            hair: "bun",
            hairColor: "black",
            head: "none",
            acc: "silverNeck",
            shoes: "sandal",
            shoeColor: "red",
            skin: "natural",
            height: "medium"
          },
          daiBoy: {
            gender: "m",
            age: "young",
            top: "daiMan",
            topColor: "white",
            pattern: "none",
            bottom: "pants",
            bottomColor: "black",
            hair: "short",
            hairColor: "black",
            head: "none",
            acc: "bracelet",
            shoes: "flipflop",
            shoeColor: "black",
            skin: "wheat",
            height: "tall"
          },
          jingpoMum: {
            gender: "f",
            age: "middle",
            top: "jingpoTop",
            topColor: "black",
            pattern: "weave",
            bottom: "skirtTube",
            bottomColor: "black",
            hair: "wrapped",
            hairColor: "black",
            head: "headband",
            acc: "basket",
            shoes: "cloth",
            shoeColor: "black",
            skin: "honey",
            height: "slightLow"
          },
          fairYouth: {
            gender: "f",
            age: "young",
            top: "tee",
            topColor: "bluePale",
            pattern: "none",
            bottom: "jeans",
            bottomColor: "denim",
            hair: "ponytail",
            hairColor: "brown",
            head: "cap",
            acc: "phone",
            shoes: "sneaker",
            shoeColor: "white",
            skin: "natural",
            height: "medium"
          },
          oldMan: {
            gender: "m",
            age: "elder",
            top: "daiMan",
            topColor: "indigo",
            pattern: "none",
            bottom: "workpants",
            bottomColor: "darkBrown",
            hair: "shaved",
            hairColor: "gray",
            head: "towel",
            acc: "none",
            shoes: "rubber",
            shoeColor: "green",
            skin: "deepWheat",
            height: "short"
          },
          kid: {
            gender: "f",
            age: "child",
            top: "childVest",
            topColor: "red",
            pattern: "floral",
            bottom: "childShorts",
            bottomColor: "blue",
            hair: "twinTail",
            hairColor: "black",
            head: "none",
            acc: "flower",
            shoes: "sandal",
            shoeColor: "pink",
            skin: "fair",
            height: "low"
          }
        };
        const ALIAS = {
          skin: { fair: 0, natural: 1, wheat: 2, honey: 3, deepWheat: 4 },
          height: { short: 0, low: 0, slightLow: 1, medium: 2, tall: 4 },
          hairColor: { black: 0, darkBrown: 1, brown: 3, gray: 5 },
          topColor: { navy: 0, white: 1, indigo: 2, red: 3, green: 4, yellow: 5, pink: 6, bluePale: 7, black: 8, gray: 9 },
          bottomColor: { black: 0, blue: 1, navy: 2, khaki: 3, gray: 4, white: 5, green: 6, wine: 7, darkBrown: 8, denim: 9 },
          shoeColor: { black: 0, white: 1, green: 2, brown: 3, pink: 4, red: 5 }
        };
        function applyPreset(key) {
          const p = PRESETS[key];
          if (!p) return normalizeDesc(null);
          const d = Object.assign({}, p);
          Object.keys(ALIAS).forEach(function(field) {
            if (Object.prototype.hasOwnProperty.call(ALIAS[field], d[field])) d[field] = ALIAS[field][d[field]];
          });
          return normalizeDesc(d);
        }
        function hexToRgb(h) {
          const n = parseInt(h.slice(1), 16);
          return [n >> 16 & 255, n >> 8 & 255, n & 255];
        }
        function shade2(hex, amt) {
          const c = hexToRgb(hex);
          const f = function(v) {
            return Math.round(Math.min(255, Math.max(0, v * (1 + amt))));
          };
          return "#" + ((1 << 24) + (f(c[0]) << 16) + (f(c[1]) << 8) + f(c[2])).toString(16).slice(1);
        }
        function path(ctx, pts) {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath();
        }
        function fillPoly(ctx, pts, fill) {
          path(ctx, pts);
          ctx.fillStyle = fill;
          ctx.fill();
        }
        function ell(ctx, cx, cy, rx, ry, fill) {
          ctx.beginPath();
          if (ctx.ellipse) ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          else {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(rx, ry);
            ctx.arc(0, 0, 1, 0, Math.PI * 2);
            ctx.restore();
          }
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
        }
        function rr(ctx, x, y, w, h, r, fill) {
          const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
          ctx.beginPath();
          ctx.moveTo(x + rad, y);
          ctx.lineTo(x + w - rad, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
          ctx.lineTo(x + w, y + h - rad);
          ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
          ctx.lineTo(x + rad, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
          ctx.lineTo(x, y + rad);
          ctx.quadraticCurveTo(x, y, x + rad, y);
          ctx.closePath();
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
        }
        const POSES = {
          idle: { bob: 0, legSwing: 0, armSwing: 0, lean: 0, headDx: 0, legSplay: 0, sit: 0, armUp: 0 },
          walk: { bob: 1, legSwing: 1, armSwing: 1, lean: 0, headDx: 0, legSplay: 0, sit: 0, armUp: 0 },
          sit: { bob: 0, legSwing: 0, armSwing: 0, lean: 0, headDx: 0, legSplay: 0.06, sit: 1, armUp: 0 },
          pray: { bob: 0, legSwing: 0, armSwing: 0, lean: 0.02, headDx: 0, legSplay: 0.02, sit: 0, armUp: 1 },
          bow: { bob: 0, legSwing: 0, armSwing: 0, lean: 0.09, headDx: 0, legSplay: 0.02, sit: 0, armUp: 0.4 },
          carry: { bob: 0, legSwing: 0, armSwing: 0, lean: -0.02, headDx: 0, legSplay: 0.02, sit: 0, armUp: 1.3 },
          ride: { bob: 0, legSwing: 0, armSwing: 0, lean: 0.03, headDx: 0, legSplay: 0.22, sit: 0.7, armUp: 0.6 }
        };
        function drawAvatar(ctx, desc, o) {
          const d = normalizeDesc(desc);
          const opt = o || {};
          const S = opt.s || 64;
          const dir = opt.dir || "s";
          const pose = POSES[opt.pose || "idle"] || POSES.idle;
          const frame2 = (opt.frame || 0) % 4;
          const age = at("age", indexOf("age", d.age));
          const build = at("build", indexOf("build", d.build));
          const face = at("face", indexOf("face", d.face));
          const skin = at("skin", indexOf("skin", d.skin)).c;
          const hair = at("hair", indexOf("hair", d.hair));
          const hc = at("hairColor", indexOf("hairColor", d.hairColor)).c;
          const top = at("top", indexOf("top", d.top));
          const tc = at("topColor", indexOf("topColor", d.topColor)).c;
          const pat = at("pattern", indexOf("pattern", d.pattern));
          const bot = at("bottom", indexOf("bottom", d.bottom));
          const bc = at("bottomColor", indexOf("bottomColor", d.bottomColor)).c;
          const shoe = at("shoes", indexOf("shoes", d.shoes));
          const sc = at("shoeColor", indexOf("shoeColor", d.shoeColor)).c;
          const head = at("head", indexOf("head", d.head));
          const acc = at("acc", indexOf("acc", d.acc));
          const hMul = at("height", indexOf("height", d.height)).m;
          const LINE = "rgba(38,30,22,0.55)";
          const LW = 75e-4;
          ctx.save();
          if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
          ctx.translate(opt.x || 0, opt.y || 0);
          if (dir === "w") ctx.scale(-1, 1);
          ctx.scale(S * hMul, S * hMul);
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          const t = frame2 / 4 * Math.PI * 2;
          const swing = pose.legSwing ? Math.sin(t) : 0;
          const bob = pose.bob ? Math.abs(Math.cos(t)) * 0.012 : 0;
          const sitOff = pose.sit * 0.16;
          const headF = age.headF;
          const legF = age.legF - sitOff * 0.55;
          const hipY = -legF;
          const neckY = -1 + headF;
          const shoulderY = neckY + 0.024;
          const torsoH = hipY - shoulderY;
          const wMul = build.w;
          const shW = age.sh * wMul;
          const hipW = age.hip * wMul;
          const headW = headF * 0.8 * face.w;
          const headCY = -1 + headF * 0.5;
          const lean = pose.lean;
          const cx = 0;
          const bodyShift = bob - sitOff * 0.15;
          ctx.save();
          ctx.globalAlpha *= 0.18;
          ell(ctx, 0, 5e-3, shW * 1.25, 0.028, "#2A1E12");
          ctx.restore();
          drawHairBack(ctx, hair.kind, cx, headCY, headW, headF, hc, dir);
          const legW = Math.max(0.03, hipW * 0.4);
          for (let i = 0; i < 2; i++) {
            const sgn = i === 0 ? -1 : 1;
            const sw = swing * sgn * 0.03;
            const lift = pose.legSwing ? Math.max(0, -swing * sgn) * 0.014 : 0;
            const lx = sgn * hipW * 0.4 + sw + sgn * pose.legSplay * 0.2;
            const footY = 0 + lift;
            drawLeg(ctx, lx, hipY, footY, legW, bot, bc, legF, pose.sit, dir);
            drawShoe(ctx, lx, footY, legW, shoe, sc, sgn, dir);
          }
          drawBottom(ctx, bot, bc, hipW, hipY, torsoH, shoulderY, legW, pose, dir);
          ctx.save();
          ctx.translate(0, bodyShift);
          if (lean) {
            ctx.translate(0, shoulderY);
            ctx.rotate(lean);
            ctx.translate(0, -shoulderY);
          }
          drawTorso(ctx, top, tc, pat, shW, hipW, shoulderY, hipY, torsoH, build.belly, skin, dir);
          drawArms(ctx, top, tc, skin, shW, shoulderY, age.arm, hipY, pose, swing, dir);
          drawAccBody(ctx, acc, shW, shoulderY, hipY, torsoH, dir);
          ctx.restore();
          ctx.save();
          ctx.translate(0, bodyShift);
          if (lean) {
            ctx.translate(0, shoulderY);
            ctx.rotate(lean * 1.2);
            ctx.translate(0, -shoulderY);
          }
          drawNeck(ctx, skin, headW, neckY);
          drawHead(ctx, skin, face, cx, headCY, headW, headF, dir, d.age);
          drawHairFront(ctx, hair.kind, cx, headCY, headW, headF, hc, dir);
          drawHeadwear(ctx, head, cx, headCY, headW, headF, hc, dir);
          drawAccHead(ctx, acc, cx, headCY, headW, headF, dir);
          ctx.restore();
          ctx.restore();
        }
        function drawNeck(ctx, skin, headW, neckY) {
          rr(ctx, -headW * 0.16, neckY - 0.03, headW * 0.32, 0.06, 0.012, shade2(skin, -0.1));
        }
        function drawLeg(ctx, x, hipY, footY, w, bot, bc, legF, sit, dir) {
          const col = bot.kind === "pants" || bot.kind === "shorts" || bot.kind === "skirtLong" || bot.kind === "skirtTube" || bot.kind === "skirtPleat" || bot.kind === "sarong" ? shade2(bc, 0.02) : "#EAC3A1";
          rr(ctx, x - w / 2, footY + (sit ? 0.02 : 0.03), w, hipY - footY - 0.02, w * 0.42, col);
        }
        function drawShoe(ctx, x, footY, legW, shoe, sc, sgn, dir) {
          if (shoe.kind === "none") return;
          const y = footY + 0.012;
          const w = legW * 1.35, h = 0.028;
          if (shoe.kind === "boot") {
            rr(ctx, x - w / 2, y - 0.055, w, h + 0.055, 0.01, sc);
          } else if (shoe.kind === "flip") {
            rr(ctx, x - w / 2, y, w, h * 0.7, 6e-3, sc);
            rr(ctx, x - w * 0.12, y + h * 0.7, 8e-3, 0.016, 4e-3, sc);
          } else {
            rr(ctx, x - w / 2, y, w, h, 8e-3, sc);
          }
        }
        function drawBottom(ctx, bot, bc, hipW, hipY, torsoH, shoulderY, legW, pose, dir) {
          const topY = hipY + torsoH * 0.42;
          switch (bot.kind) {
            case "pants":
              rr(ctx, -hipW, hipY - torsoH * 0.1, hipW * 2, torsoH * 0.3, 0.012, bc);
              break;
            case "shorts":
              rr(ctx, -hipW * 1.02, hipY - torsoH * 0.1, hipW * 2.04, torsoH * 0.52, 0.012, bc);
              break;
            case "skirtLong":
              fillPoly(ctx, [
                [-hipW * 1, hipY + torsoH * 0.06],
                [hipW * 1, hipY + torsoH * 0.06],
                [hipW * 1.45, 0.03],
                [-hipW * 1.45, 0.03]
              ], bc);
              break;
            case "skirtPleat":
              fillPoly(ctx, [
                [-hipW * 1, hipY + torsoH * 0.06],
                [hipW * 1, hipY + torsoH * 0.06],
                [hipW * 1.55, 0.05],
                [-hipW * 1.55, 0.05]
              ], bc);
              for (let i = -4; i <= 4; i++) {
                const xx = i * hipW * 0.36;
                ctx.beginPath();
                ctx.moveTo(xx * 0.72, hipY + torsoH * 0.06);
                ctx.lineTo(xx, 0.05);
                ctx.strokeStyle = shade2(bc, -0.18);
                ctx.lineWidth = 6e-3;
                ctx.stroke();
              }
              break;
            case "skirtTube":
              fillPoly(ctx, [
                [-hipW * 0.92, hipY + torsoH * 0.1],
                [hipW * 0.92, hipY + torsoH * 0.1],
                [hipW * 0.8, 0.045],
                [-hipW * 0.8, 0.045]
              ], bc);
              for (let y = 0.1; y < 0.62; y += 0.09) {
                ctx.beginPath();
                ctx.moveTo(-hipW, -y);
                ctx.lineTo(hipW, -y);
                ctx.strokeStyle = shade2(bc, 0.22);
                ctx.lineWidth = 0.01;
                ctx.stroke();
              }
              break;
            case "sarong":
              fillPoly(ctx, [
                [-hipW * 0.95, hipY + torsoH * 0.12],
                [hipW * 0.95, hipY + torsoH * 0.12],
                [hipW * 0.88, 0.02],
                [-hipW * 0.88, 0.02]
              ], bc);
              fillPoly(ctx, [
                [-hipW * 0.96, hipY + torsoH * 0.12],
                [hipW * 0.96, hipY + torsoH * 0.12],
                [hipW * 0.96, hipY + torsoH * 0.2],
                [-hipW * 0.96, hipY + torsoH * 0.2]
              ], shade2(bc, -0.2));
              break;
            default:
              rr(ctx, -hipW, hipY - torsoH * 0.1, hipW * 2, torsoH * 0.3, 0.012, bc);
          }
        }
        function drawTorso(ctx, top, tc, pat, shW, hipW, shoulderY, hipY, torsoH, belly, skin, dir) {
          const pts = [
            [-shW, shoulderY],
            [-shW * 0.98, shoulderY + torsoH * 0.26],
            [-hipW - belly, hipY + torsoH * 0.06],
            [hipW + belly, hipY + torsoH * 0.06],
            [shW * 0.98, shoulderY + torsoH * 0.26],
            [shW, shoulderY],
            [shW * 0.3, shoulderY - 0.018],
            [-shW * 0.3, shoulderY - 0.018]
          ];
          fillPoly(ctx, pts, tc);
          ctx.strokeStyle = "rgba(38,30,22,0.35)";
          ctx.lineWidth = 6e-3;
          path(ctx, pts);
          ctx.stroke();
          const collar = top.kind === "daiF" ? "high" : top.kind === "daiM" ? "crossed" : top.kind === "vest" ? "deep" : "round";
          if (collar === "high") {
            fillPoly(ctx, [
              [-shW * 0.3, shoulderY - 0.018],
              [shW * 0.3, shoulderY - 0.018],
              [shW * 0.16, shoulderY + 0.045],
              [-shW * 0.16, shoulderY + 0.045]
            ], tc);
            fillPoly(ctx, [
              [-shW * 0.19, shoulderY - 0.01],
              [shW * 0.19, shoulderY - 0.01],
              [0, shoulderY + 0.03]
            ], shade2(skin, 0.02));
          } else if (collar === "crossed") {
            fillPoly(ctx, [
              [-shW * 0.22, shoulderY - 0.012],
              [shW * 0.22, shoulderY - 0.012],
              [shW * 0.1, shoulderY + 0.09],
              [-shW * 0.02, shoulderY + 0.05]
            ], shade2(skin, 0.04));
            ctx.beginPath();
            ctx.moveTo(-shW * 0.22, shoulderY - 0.012);
            ctx.lineTo(shW * 0.1, shoulderY + 0.09);
            ctx.strokeStyle = shade2(tc, -0.3);
            ctx.lineWidth = 8e-3;
            ctx.stroke();
          } else if (collar === "deep") {
            fillPoly(ctx, [
              [-shW * 0.34, shoulderY],
              [shW * 0.34, shoulderY],
              [0, shoulderY + 0.11]
            ], shade2(skin, 0.02));
          } else {
            ell(ctx, 0, shoulderY + 6e-3, shW * 0.24, 0.032, shade2(skin, 0.02));
          }
          if (top.kind === "shirt" || top.kind === "longshirt" || top.kind === "jacket") {
            ctx.beginPath();
            ctx.moveTo(0, shoulderY + 0.01);
            ctx.lineTo(0, hipY + torsoH * 0.05);
            ctx.strokeStyle = shade2(tc, -0.3);
            ctx.lineWidth = 7e-3;
            ctx.stroke();
            for (let i = 0; i < 3; i++) {
              const yy = shoulderY + 0.06 + i * torsoH * 0.3;
              ell(ctx, 0.012, yy, 0.01, 0.01, shade2(tc, -0.4));
            }
          }
          if (top.kind === "apron") {
            fillPoly(ctx, [
              [-shW * 0.55, shoulderY + torsoH * 0.18],
              [shW * 0.55, shoulderY + torsoH * 0.18],
              [shW * 0.75, hipY + torsoH * 0.24],
              [-shW * 0.75, hipY + torsoH * 0.24]
            ], "#EFE7DA");
            ctx.strokeStyle = "#B9AA94";
            ctx.lineWidth = 6e-3;
            path(ctx, [
              [-shW * 0.55, shoulderY + torsoH * 0.18],
              [shW * 0.55, shoulderY + torsoH * 0.18],
              [shW * 0.75, hipY + torsoH * 0.24],
              [-shW * 0.75, hipY + torsoH * 0.24]
            ]);
            ctx.stroke();
          }
          if (top.kind === "rain") {
            ctx.beginPath();
            ctx.moveTo(-shW * 1.02, shoulderY + 0.01);
            ctx.quadraticCurveTo(0, shoulderY - 0.06, shW * 1.02, shoulderY + 0.01);
            ctx.lineTo(shW * 1.1, hipY + torsoH * 0.18);
            ctx.lineTo(-shW * 1.1, hipY + torsoH * 0.18);
            ctx.closePath();
            ctx.fillStyle = "rgba(120,160,150,0.55)";
            ctx.fill();
          }
          if (pat.kind !== "none") drawPattern(ctx, pat.kind, tc, shW, shoulderY, hipY, torsoH);
        }
        function drawPattern(ctx, kind, base, shW, shoulderY, hipY, torsoH) {
          ctx.save();
          ctx.strokeStyle = shade2(base, 0.45);
          ctx.lineWidth = 9e-3;
          const y0 = shoulderY + torsoH * 0.12, y1 = hipY + torsoH * 0.02;
          if (kind === "stripe") {
            for (let y = y0; y < y1; y += 0.045) {
              ctx.beginPath();
              ctx.moveTo(-shW * 0.9, y);
              ctx.lineTo(shW * 0.9, y);
              ctx.stroke();
            }
          } else if (kind === "check") {
            for (let y = y0; y < y1; y += 0.05) {
              ctx.beginPath();
              ctx.moveTo(-shW * 0.9, y);
              ctx.lineTo(shW * 0.9, y);
              ctx.stroke();
            }
            for (let x = -shW * 0.9; x < shW * 0.9; x += 0.05) {
              ctx.beginPath();
              ctx.moveTo(x, y0);
              ctx.lineTo(x, y1);
              ctx.stroke();
            }
          } else if (kind === "weave") {
            for (let y = y0; y < y1; y += 0.075) {
              for (let x = -shW * 0.85; x < shW * 0.85; x += 0.075) {
                ctx.beginPath();
                ctx.moveTo(x, y - 0.022);
                ctx.lineTo(x + 0.024, y);
                ctx.lineTo(x, y + 0.022);
                ctx.lineTo(x - 0.024, y);
                ctx.closePath();
                ctx.stroke();
              }
            }
          } else if (kind === "floral") {
            for (let y = y0 + 0.02; y < y1; y += 0.09) {
              for (let x = -shW * 0.7; x < shW * 0.7; x += 0.1) {
                for (let i = 0; i < 5; i++) {
                  const a = i / 5 * Math.PI * 2;
                  ell(ctx, x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, 8e-3, 8e-3, shade2(base, 0.4));
                }
              }
            }
          }
          ctx.restore();
        }
        function drawArms(ctx, top, tc, skin, shW, shoulderY, armLen, hipY, pose, swing, dir) {
          const sleeve = top.kind === "vest" ? 0 : top.kind === "tee" || top.kind === "shirt" ? 0.42 : top.kind === "rain" ? 1 : 0.92;
          for (let i = 0; i < 2; i++) {
            const sgn = i === 0 ? -1 : 1;
            const sx = sgn * shW * 0.94;
            const sw = swing * sgn * 0.028 * (pose.armSwing ? 1 : 0);
            let ex = sx + sw + sgn * 0.012;
            let ey = shoulderY + armLen;
            if (pose.armUp) {
              ex = sx + sgn * 0.012 + (pose.armUp > 1 ? sgn * 0.03 : 0);
              ey = shoulderY + armLen * (1 - Math.min(1, pose.armUp) * 0.62);
            }
            ctx.beginPath();
            ctx.moveTo(sx, shoulderY + 0.01);
            ctx.lineTo(ex, ey);
            ctx.strokeStyle = tc;
            ctx.lineWidth = shW * 0.4;
            ctx.lineCap = "round";
            ctx.stroke();
            const cut = shoulderY + 0.01 + (ey - shoulderY - 0.01) * sleeve;
            if (sleeve < 1) {
              ctx.beginPath();
              ctx.moveTo(sx, cut);
              ctx.lineTo(ex, ey);
              ctx.strokeStyle = skin;
              ctx.lineWidth = shW * 0.3;
              ctx.stroke();
              ell(ctx, ex, ey, shW * 0.16, shW * 0.16, skin);
            }
          }
        }
        function drawAccBody(ctx, acc, shW, shoulderY, hipY, torsoH, dir) {
          switch (acc.kind) {
            case "neck":
              ctx.beginPath();
              ctx.arc(0, shoulderY + 0.012, shW * 0.34, 0.15, Math.PI - 0.15);
              ctx.strokeStyle = "#C9CBD0";
              ctx.lineWidth = 0.012;
              ctx.stroke();
              break;
            case "bag":
              ctx.beginPath();
              ctx.moveTo(-shW * 0.9, shoulderY + 0.02);
              ctx.lineTo(shW * 0.55, hipY + torsoH * 0.02);
              ctx.strokeStyle = "#8A5C34";
              ctx.lineWidth = 0.014;
              ctx.stroke();
              rr(ctx, shW * 0.42, hipY - torsoH * 0.02, shW * 0.62, torsoH * 0.3, 0.012, "#A87448");
              break;
            case "basket":
              rr(ctx, -shW * 1.35, hipY + torsoH * 0.1, shW * 0.62, torsoH * 0.34, 0.014, "#B79A62");
              break;
            case "phone":
              rr(ctx, shW * 0.75, hipY + torsoH * 0.1, shW * 0.26, torsoH * 0.16, 6e-3, "#2B2F33");
              break;
            default:
              break;
          }
        }
        function drawHead(ctx, skin, face, cx, cy, w, h, dir, ageId) {
          const rx = w * 0.5, ry = h * 0.5;
          ell(ctx, cx, cy, rx, ry, skin);
          if (face.jaw !== 1) ell(ctx, cx, cy + ry * 0.3, rx * (0.72 + face.jaw * 0.22), ry * 0.34, skin);
          ell(ctx, cx - rx * 0.98, cy + ry * 0.04, rx * 0.14, ry * 0.2, shade2(skin, -0.06));
          ell(ctx, cx + rx * 0.98, cy + ry * 0.04, rx * 0.14, ry * 0.2, shade2(skin, -0.06));
          const eyeY = cy - ry * 0.1;
          const eyeX = rx * 0.4;
          const eyeR = rx * 0.085;
          const dark = "#2A2320";
          ell(ctx, cx - eyeX, eyeY, eyeR, eyeR * 1.15, dark);
          ell(ctx, cx + eyeX, eyeY, eyeR, eyeR * 1.15, dark);
          ctx.strokeStyle = "rgba(40,32,26,0.65)";
          ctx.lineWidth = 6e-3;
          ctx.beginPath();
          ctx.moveTo(cx - eyeX - eyeR, eyeY - ry * 0.16);
          ctx.lineTo(cx - eyeX + eyeR, eyeY - ry * 0.13);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx + eyeX - eyeR, eyeY - ry * 0.13);
          ctx.lineTo(cx + eyeX + eyeR, eyeY - ry * 0.16);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(cx, eyeY + ry * 0.06);
          ctx.lineTo(cx + rx * 0.04, eyeY + ry * 0.24);
          ctx.strokeStyle = shade2(skin, -0.14);
          ctx.lineWidth = 5e-3;
          ctx.stroke();
          if (ageId === "elder") {
            ctx.beginPath();
            ctx.moveTo(cx - rx * 0.16, eyeY + ry * 0.42);
            ctx.lineTo(cx + rx * 0.16, eyeY + ry * 0.42);
            ctx.strokeStyle = "#8A4A42";
            ctx.lineWidth = 5e-3;
            ctx.stroke();
          } else {
            ell(ctx, cx, eyeY + ry * 0.42, rx * 0.14, ry * 0.055, "#A85A50");
          }
        }
        function drawHairBack(ctx, kind, cx, cy, w, h, c, dir) {
          const rx = w * 0.5, ry = h * 0.5;
          if (kind === "longStraight" || kind === "longWavy" || kind === "braid") {
            const drop = kind === "braid" ? 0.55 : 0.78;
            fillPoly(ctx, [
              [cx - rx * 1.06, cy - ry * 0.1],
              [cx + rx * 1.06, cy - ry * 0.1],
              [cx + rx * 1.2, cy + ry * (1 + drop)],
              [cx - rx * 1.2, cy + ry * (1 + drop)]
            ], c);
          }
          if (kind === "bun" || kind === "wrapped") {
            ell(ctx, cx, cy - ry * 1.02, rx * 0.52, ry * 0.42, c);
          }
          if (kind === "twinTail") {
            ell(ctx, cx - rx * 1.16, cy + ry * 0.9, rx * 0.26, ry * 0.44, c);
            ell(ctx, cx + rx * 1.16, cy + ry * 0.9, rx * 0.26, ry * 0.44, c);
          }
          if (kind === "ponytail") {
            fillPoly(ctx, [
              [cx + rx * 0.55, cy - ry * 0.5],
              [cx + rx * 1.25, cy - ry * 0.2],
              [cx + rx * 1.05, cy + ry * 1.5],
              [cx + rx * 0.6, cy + ry * 1]
            ], c);
          }
        }
        function drawHairFront(ctx, kind, cx, cy, w, h, c, dir) {
          const rx = w * 0.5, ry = h * 0.5;
          const cap = function(dropY, extraW) {
            const side = rx * (1.04 + (extraW || 0));
            const fringe = cy - ry * (0.42 - dropY * 0.45);
            ctx.beginPath();
            ctx.moveTo(cx - side, cy + ry * 0.12);
            ctx.quadraticCurveTo(cx - side * 1.08, cy - ry * 1.12, cx, cy - ry * 1.1);
            ctx.quadraticCurveTo(cx + side * 1.08, cy - ry * 1.12, cx + side, cy + ry * 0.12);
            ctx.lineTo(cx + rx * 0.82, fringe);
            ctx.quadraticCurveTo(cx + rx * 0.3, fringe - ry * 0.15, cx - rx * 0.25, fringe);
            ctx.lineTo(cx - rx * 0.78, fringe + ry * 0.05);
            ctx.closePath();
            ctx.fillStyle = c;
            ctx.fill();
          };
          switch (kind) {
            case "buzz":
              cap(-0.16);
              break;
            case "shaved":
              break;
            case "short":
              cap(0.06);
              break;
            case "fringe":
              cap(-0.02, 0.04);
              break;
            case "bob":
              cap(0.18, 0.08);
              break;
            case "curly":
              for (let i = 0; i < 7; i++) {
                const a = Math.PI * (1.06 + i * 0.145);
                ell(ctx, cx + Math.cos(a) * rx * 0.85, cy + ry * 0.25 + Math.sin(a) * ry * 0.95, rx * 0.3, ry * 0.28, c);
              }
              break;
            case "topknot":
              cap(0.02);
              ell(ctx, cx, cy - ry * 1.18, rx * 0.28, ry * 0.26, c);
              break;
            default:
              cap(0.1);
          }
          if (kind === "longWavy") {
            for (let i = 0; i < 3; i++) {
              ell(ctx, cx - rx * (0.9 + i * 0.1), cy + ry * (0.2 + i * 0.5), rx * 0.3, ry * 0.3, c);
              ell(ctx, cx + rx * (0.9 + i * 0.1), cy + ry * (0.2 + i * 0.5), rx * 0.3, ry * 0.3, c);
            }
          }
        }
        function drawHeadwear(ctx, hw, cx, cy, w, h, hc, dir) {
          const rx = w * 0.5, ry = h * 0.5;
          const topY = cy - ry;
          switch (hw.kind) {
            case "towel":
              ell(ctx, cx, cy - ry * 0.75, rx * 1.18, ry * 0.5, "#EFEAE0");
              fillPoly(ctx, [
                [cx - rx * 1.15, cy - ry * 0.5],
                [cx + rx * 1.15, cy - ry * 0.5],
                [cx + rx * 1, cy - ry * 0.95],
                [cx - rx * 1, cy - ry * 0.95]
              ], "#F6F2EA");
              break;
            case "conical":
              fillPoly(ctx, [
                [cx - rx * 1.5, topY - ry * 0.05],
                [cx + rx * 1.5, topY - ry * 0.05],
                [cx, topY - ry * 1.35]
              ], "#C9A468");
              ctx.beginPath();
              ctx.moveTo(cx - rx * 1.5, topY - ry * 0.05);
              ctx.lineTo(cx, topY - ry * 0.05);
              ctx.strokeStyle = "#A98647";
              ctx.lineWidth = 6e-3;
              ctx.stroke();
              break;
            case "straw":
              fillPoly(ctx, [
                [cx - rx * 1.55, topY + ry * 0.02],
                [cx + rx * 1.55, topY + ry * 0.02],
                [cx, topY - ry * 1.05]
              ], "#D8BE84");
              break;
            case "wide":
              ell(ctx, cx, topY + ry * 0.1, rx * 1.85, ry * 0.55, "#DCC48E");
              ell(ctx, cx, topY - ry * 0.24, rx * 0.85, ry * 0.42, "#C8AE78");
              break;
            case "crown":
              fillPoly(ctx, [
                [cx - rx * 1.1, cy - ry * 0.62],
                [cx + rx * 1.1, cy - ry * 0.62],
                [cx + rx * 0.9, cy - ry * 1.35],
                [cx - rx * 0.9, cy - ry * 1.35]
              ], "#C9CBD0");
              for (let i = -2; i <= 2; i++) ell(ctx, cx + i * rx * 0.42, cy - ry * 0.9, rx * 0.09, ry * 0.09, "#F0F2F5");
              break;
            case "cap":
              ell(ctx, cx, topY - ry * 0.1, rx * 1.06, ry * 0.45, "#3A4A5E");
              fillPoly(ctx, [
                [cx - rx * 1.02, topY + ry * 0.1],
                [cx - rx * 1.85, topY + ry * 0.02],
                [cx - rx * 1.02, topY - ry * 0.25]
              ], "#2F3C4C");
              break;
            case "band":
              fillPoly(ctx, [
                [cx - rx * 1.05, cy - ry * 0.62],
                [cx + rx * 1.05, cy - ry * 0.62],
                [cx + rx * 1.05, cy - ry * 0.82],
                [cx - rx * 1.05, cy - ry * 0.82]
              ], "#B8402F");
              break;
            default:
              break;
          }
        }
        function drawAccHead(ctx, acc, cx, cy, w, h, dir) {
          const rx = w * 0.5, ry = h * 0.5;
          if (acc.kind === "ear") {
            ell(ctx, cx - rx * 1.02, cy - ry * 0.1, rx * 0.08, ry * 0.16, "#D8B24A");
            ell(ctx, cx + rx * 1.02, cy - ry * 0.1, rx * 0.08, ry * 0.16, "#D8B24A");
          }
          if (acc.kind === "glass") {
            ctx.strokeStyle = "rgba(60,60,66,0.8)";
            ctx.lineWidth = 6e-3;
            if (ctx.ellipse) {
              ctx.beginPath();
              ctx.ellipse(cx - rx * 0.4, cy - ry * 0.1, rx * 0.22, ry * 0.2, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.beginPath();
              ctx.ellipse(cx + rx * 0.4, cy - ry * 0.1, rx * 0.22, ry * 0.2, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(cx - rx * 0.18, cy - ry * 0.1);
            ctx.lineTo(cx + rx * 0.18, cy - ry * 0.1);
            ctx.stroke();
          }
        }
        function makeCanvas(w, h) {
          if (typeof wx !== "undefined" && typeof wx.createCanvas === "function") {
            const c = wx.createCanvas();
            c.width = w;
            c.height = h;
            return c;
          }
          if (typeof document !== "undefined") {
            const c = document.createElement("canvas");
            c.width = w;
            c.height = h;
            return c;
          }
          return null;
        }
        function createSpriteCache(options) {
          const opt = options || {};
          const max = opt.max || 160;
          const S = opt.size || 96;
          const createCanvas2 = opt.createCanvas || makeCanvas;
          const map = /* @__PURE__ */ new Map();
          function keyOf(d, pose, frame2, dir) {
            return packCode(d) + "|" + pose + "|" + (frame2 | 0) + "|" + dir;
          }
          function make(d, pose, frame2, dir) {
            const width = Math.ceil(S * 1.6), height = Math.ceil(S * 1.9);
            const cv = createCanvas2(width, height);
            if (!cv) return null;
            cv.width = width;
            cv.height = height;
            const cx2 = cv.getContext("2d");
            cx2.clearRect(0, 0, cv.width, cv.height);
            const ox = cv.width / 2, oy = cv.height - S * 0.18;
            drawAvatar(cx2, d, { x: ox, y: oy, s: S, pose, frame: frame2, dir });
            return { canvas: cv, ox, oy };
          }
          return {
            get: function(d, pose, frame2, dir) {
              const k = keyOf(d, pose, frame2, dir);
              let v = map.get(k);
              if (v) {
                map.delete(k);
                map.set(k, v);
                return v;
              }
              v = make(d, pose, frame2, dir);
              if (!v) return null;
              map.set(k, v);
              if (map.size > max) {
                const oldest = map.keys().next().value;
                const cached = map.get(oldest);
                cached.canvas.width = cached.canvas.height = 0;
                map.delete(oldest);
              }
              return v;
            },
            clear: function() {
              for (const { canvas: canvas2 } of map.values()) canvas2.width = canvas2.height = 0;
              map.clear();
            },
            stats: function() {
              return { size: map.size, max };
            }
          };
        }
        function catalog() {
          return {
            gender: GENDERS,
            age: AGES,
            build: BUILDS,
            skin: SKINS,
            face: FACES,
            hair: HAIRS,
            hairColor: HAIR_COLORS,
            top: TOPS,
            topColor: TOP_COLORS,
            pattern: PATTERNS,
            bottom: BOTTOMS,
            bottomColor: BOTTOM_COLORS,
            shoes: SHOES,
            shoeColor: SHOE_COLORS,
            head: HEADWEAR,
            acc: ACCS,
            height: HEIGHTS
          };
        }
        function stats() {
          let total = 1, visual = 1;
          FIELDS.forEach(function(f) {
            total *= f[1].length;
          });
          visual = HAIRS.length * TOPS.length * BOTTOMS.length * HEADWEAR.length * TOP_COLORS.length;
          return { totalCombos: total, visualBuckets: visual, fields: FIELDS.length };
        }
        return {
          catalog,
          stats,
          packCode,
          parseCode,
          normalizeDesc,
          randomDesc,
          applyPreset,
          PRESETS,
          compatible,
          drawAvatar,
          createSpriteCache,
          POSES
        };
      });
    }
  });

  // src/open-world/vendor/ruili-map-data.cjs
  var require_ruili_map_data = __commonJS({
    "src/open-world/vendor/ruili-map-data.cjs"(exports, module) {
      module.exports = {
        "bounds": {
          "height": 2700,
          "maxX": 4050,
          "maxZ": 750,
          "minX": -2650,
          "minZ": -1950,
          "width": 6700
        },
        "elements": [
          {
            "bounds": {
              "maxX": -545,
              "maxZ": 64,
              "minX": -575,
              "minZ": 32
            },
            "center": {
              "x": -560,
              "z": 48
            },
            "gate": {
              "side": "\u4E1C",
              "x": -545,
              "z": 48
            },
            "id": "mianmian-pasture",
            "inside": {
              "\u6C34\u69FD": {
                "x": -566,
                "z": 59
              },
              "\u7F8A\u68DA": {
                "d": 6,
                "w": 9,
                "x": -569,
                "z": 37
              },
              "\u8349\u579B": {
                "x": -550,
                "z": 38
              },
              "\u98DF\u69FD": {
                "x": -552,
                "z": 57
              }
            },
            "kind": "\u7EF5\u7EF5\u7267\u573A\u7F8A\u5708",
            "note": "\u5F04\u83AB\u6E56\u5317\u5CB8\u8349\u7538\uFF0C\u745E\u4E3D\u5927\u9053\u5317\u4FA7\uFF1B\u5357\u7F18\u8DDD\u6E56\u5CB8\u7EBF\u7EA6 16\u201317\uFF0C\u5357\u7F18\u8DDD\u5927\u9053\u4E2D\u5FC3\u7EBF\u7EA6 9\u201310\uFF1B\u4E1C\u95E8\u63A5\u7267\u573A\u8DEF"
          },
          {
            "bounds": {
              "maxX": -503,
              "maxZ": 64,
              "minX": -533,
              "minZ": 32
            },
            "center": {
              "x": -518,
              "z": 48
            },
            "id": "reserved-homestead",
            "kind": "\u9884\u7559\u5B85\u5730\uFF08\u7A7A\u5730\uFF09",
            "note": "\u7F8A\u5708\u4EE5\u4E1C\uFF0C\u9694 12 \u5BBD\u7267\u573A\u8DEF\uFF1B\u5357\u7F18\u8DDD\u745E\u4E3D\u5927\u9053\u4E2D\u5FC3\u7EBF\u7EA6 8\u20139\uFF1B\u7559\u7A7A\u5F85\u7528\u6237\u5EFA\u623F\uFF0830\xD732 \u2248 190\xD7200 \u7C73\uFF09"
          },
          {
            "gate": {
              "x": 282,
              "z": -303
            },
            "id": "shansi-temple",
            "inside": {
              "\u5927\u6BBF": {
                "d": 11,
                "w": 24,
                "x": 282,
                "z": -327
              },
              "\u91D1\u5854": {
                "x": 268,
                "z": -314
              },
              "\u949F\u4EAD": {
                "d": 6,
                "w": 6,
                "x": 295,
                "z": -311
              }
            },
            "kind": "\u5C71\u5BFA\uFF08\u59D0\u52D2\u91D1\u5854\u5904\uFF09",
            "landmark": {
              "x": 280,
              "z": -320
            },
            "note": "\u53F0\u5730 44\xD734 \u4EE5\u91D1\u5854\u70B9\u4E3A\u4E2D\u5FC3\uFF1B\u5357\u95E8\u63A5\u5854\u4E0B\u8DEF\u672B\u7AEF (282,\u2212303)",
            "precinct": {
              "bounds": {
                "maxX": 302,
                "maxZ": -303,
                "minX": 258,
                "minZ": -337
              },
              "center": {
                "x": 280,
                "z": -320
              }
            }
          },
          {
            "id": "lakeshore-path",
            "kind": "\u6E56\u5CB8\u5C0F\u5F84",
            "note": "\u7F8A\u5708\u897F\u5357\u89D2\u4E0B\u81F3\u5F04\u83AB\u6E56\u5317\u5CB8\u7684\u5C0F\u5F84\uFF08\u793A\u610F\uFF09",
            "points": [
              [
                -572,
                64
              ],
              [
                -573,
                72
              ],
              [
                -574,
                79
              ]
            ]
          }
        ],
        "meta": {
          "description": "\u6309\u771F\u5B9E\u5730\u7406\u6BD4\u4F8B\u91CD\u6392\uFF1A1 \u516C\u91CC \u2248 160 \u6E38\u620F\u5355\u4F4D\uFF0C\u52D0\u536F\u57CE\u533A\u4E3A\u539F\u70B9 (0,0)\uFF0Cx+ \u5411\u4E1C\u3001z+ \u5411\u5357\u3002\u5F04\u83AB\u6E56 144\xD780\uFF08\u7EA6 0.9\xD70.5 \u516C\u91CC\uFF09\uFF1B\u745E\u4E3D\u6C5F\u5BBD\u7EA6 55\uFF08\u7EA6 340 \u7C73\uFF09\u3002\u4EBA\u6587\u5C3A\u5EA6\u4E0D\u53D8\uFF1A\u7F8A\u5708/\u5B85\u5730 30\xD732\uFF08\u7EA6 190\xD7200 \u7C73\uFF09\uFF0C\u5BFA\u53F0 44\xD734\uFF0C\u5927\u9053\u5BBD\u7EA6 7\u3002\u4F4D\u7F6E\u4E3A\u5927\u6982\u5730\u7406\u843D\u4F4D\uFF0C\u975E\u6D4B\u7ED8\u5750\u6807\u3002",
          "generatedAt": "2026-11-17",
          "proportion": "1 km \u2248 160 units",
          "scaledAt": "2026-11-17\uFF08\u771F\u5B9E\u6BD4\u4F8B\u91CD\u6392\uFF0Csupersedes \xD74 \u653E\u5927\uFF09",
          "title": "\u745E\u4E3D\u7EAF\u5730\u56FE \xB7 \u5730\u7406\u5E95\u56FE\uFF08\u771F\u5B9E\u6BD4\u4F8B\u7248\uFF09"
        },
        "places": [
          {
            "name": "\u745E\u4E3D\uFF08\u52D0\u536F\uFF09",
            "tier": "\u4E3B\u8981",
            "x": 0,
            "z": 0
          },
          {
            "name": "\u59D0\u52D2\u91D1\u5854",
            "tier": "\u4E3B\u8981",
            "x": 280,
            "z": -320
          },
          {
            "name": "\u5F04\u83AB\u6E56",
            "tier": "\u4E3B\u8981",
            "x": -560,
            "z": 120
          },
          {
            "name": "\u59D0\u544A",
            "tier": "\u4E3B\u8981",
            "x": 60,
            "z": 340
          },
          {
            "name": "\u7579\u753A",
            "tier": "\u4E3B\u8981",
            "x": 3840,
            "z": 160
          },
          {
            "name": "\u5F04\u5C9B",
            "tier": "\u4E3B\u8981",
            "x": -2400,
            "z": 300
          },
          {
            "name": "\u83AB\u91CC\u7011\u5E03",
            "tier": "\u4E3B\u8981",
            "x": 1700,
            "z": -1500
          },
          {
            "name": "\u72EC\u6811\u6210\u6797",
            "tier": "\u4E3B\u8981",
            "x": 1300,
            "z": 420
          },
          {
            "name": "\u83AB\u91CC\u6E29\u6CC9",
            "tier": "\u6B21\u8981",
            "x": 1850,
            "z": -1380
          },
          {
            "name": "\u96E8\u6797\u7011\u5E03",
            "tier": "\u6B21\u8981",
            "x": -800,
            "z": -700
          },
          {
            "name": "\u59D0\u544A\u6865\xB7\u53E4\u6E21",
            "tier": "\u6B21\u8981",
            "x": 40,
            "z": 300
          },
          {
            "name": "\u558A\u6C99",
            "tier": "\u6B21\u8981",
            "x": -1280,
            "z": 220
          },
          {
            "name": "\u4E00\u5BE8\u4E24\u56FD",
            "tier": "\u6B21\u8981",
            "x": -1760,
            "z": 260
          },
          {
            "name": "\u5927\u7B49\u558A",
            "tier": "\u6B21\u8981",
            "x": -2080,
            "z": 280
          },
          {
            "name": "\u6E56\u7554",
            "tier": "\u6B21\u8981",
            "x": -500,
            "z": 84
          },
          {
            "name": "\u6E56\u5357",
            "tier": "\u6B21\u8981",
            "x": -560,
            "z": 178
          },
          {
            "name": "\u5854\u4E0B",
            "tier": "\u6B21\u8981",
            "x": 280,
            "z": -255
          },
          {
            "name": "\u5854\u9E93",
            "tier": "\u6B21\u8981",
            "x": 430,
            "z": -310
          },
          {
            "name": "\u6C5F\u7554",
            "tier": "\u6B21\u8981",
            "x": -900,
            "z": 205
          },
          {
            "name": "\u5F04\u5C9B\u6C5F\u7554",
            "tier": "\u6B21\u8981",
            "x": -2250,
            "z": 272
          },
          {
            "name": "\u6CB3\u8C37",
            "tier": "\u6B21\u8981",
            "x": 320,
            "z": -350
          },
          {
            "name": "\u4E0A\u6CB3\u8C37",
            "tier": "\u6B21\u8981",
            "x": 480,
            "z": -1100
          },
          {
            "name": "\u575D\u7530",
            "tier": "\u6B21\u8981",
            "x": 1100,
            "z": 60
          },
          {
            "name": "\u83AB\u91CC\u5C71\u9E93",
            "tier": "\u6B21\u8981",
            "x": 950,
            "z": -780
          },
          {
            "name": "\u8292\u4EE4",
            "tier": "\u6B21\u8981",
            "x": 450,
            "z": -55
          }
        ],
        "referenceAnchors": [
          {
            "name": "\u96C6\u5E02",
            "x": 0,
            "z": 10
          },
          {
            "name": "\u5927\u5385",
            "x": -30,
            "z": -10
          },
          {
            "name": "\u6C34\u6676",
            "x": 8,
            "z": 12
          },
          {
            "name": "\u59D0\u52D2\u91D1\u5854",
            "x": 280,
            "z": -320
          },
          {
            "name": "\u5F04\u83AB\u6E56",
            "x": -560,
            "z": 120
          },
          {
            "name": "\u72EC\u6811\u6210\u6797",
            "x": 1300,
            "z": 420
          },
          {
            "name": "\u6E56\u7554\u6751\u539F\u70B9",
            "x": -500,
            "z": 84
          },
          {
            "name": "\u745E\u4E3D\u6E21\u53E3",
            "x": 30,
            "z": 235
          }
        ],
        "rivers": [
          {
            "name": "\u745E\u4E3D\u6C5F",
            "points": [
              [
                4050,
                210
              ],
              [
                3200,
                195
              ],
              [
                2400,
                225
              ],
              [
                1600,
                255
              ],
              [
                1e3,
                268
              ],
              [
                700,
                278
              ],
              [
                300,
                272
              ],
              [
                0,
                275
              ],
              [
                -300,
                278
              ],
              [
                -700,
                282
              ],
              [
                -1280,
                270
              ],
              [
                -1760,
                285
              ],
              [
                -2080,
                300
              ],
              [
                -2400,
                325
              ],
              [
                -2650,
                345
              ]
            ],
            "width": 55
          },
          {
            "name": "\u5357\u5B9B\u6CB3",
            "points": [
              [
                520,
                -1950
              ],
              [
                500,
                -1600
              ],
              [
                480,
                -1100
              ],
              [
                520,
                -700
              ],
              [
                560,
                -300
              ],
              [
                620,
                50
              ],
              [
                700,
                278
              ]
            ],
            "width": 20
          },
          {
            "name": "\u56E2\u7ED3\u5927\u6C9F",
            "points": [
              [
                -495,
                152
              ],
              [
                -350,
                205
              ],
              [
                -150,
                245
              ],
              [
                0,
                272
              ]
            ],
            "width": 8
          },
          {
            "name": "\u83AB\u91CC\u6CB3",
            "points": [
              [
                1750,
                -1450
              ],
              [
                1600,
                -1e3
              ],
              [
                1450,
                -600
              ],
              [
                1300,
                -200
              ],
              [
                1150,
                100
              ],
              [
                1e3,
                262
              ]
            ],
            "width": 14
          }
        ],
        "roads": [
          {
            "ends": [
              "\u5F80\u7F05\u7538",
              "\u5F80\u8292\u5E02"
            ],
            "id": "ruili-avenue",
            "level": "trunk",
            "name": "\u745E\u4E3D\u5927\u9053",
            "note": "\u4E1C\u897F\u4E3B\u5E72\uFF08G320 \u8D70\u5ECA\uFF09\uFF1A\u897F\u7ECF\u5F04\u5C9B\u51FA\u5883\uFF0C\u4E1C\u7ECF\u7579\u753A\u5F80\u8292\u5E02\uFF1B\u57CE\u533A\u6BB5\u6CBF\u5F04\u83AB\u6E56\u5317\u5CB8\u64E6\u8FC7",
            "points": [
              [
                -2650,
                300
              ],
              [
                -2400,
                285
              ],
              [
                -2080,
                262
              ],
              [
                -1760,
                240
              ],
              [
                -1280,
                200
              ],
              [
                -900,
                150
              ],
              [
                -700,
                110
              ],
              [
                -640,
                80
              ],
              [
                -575,
                74
              ],
              [
                -500,
                72
              ],
              [
                -400,
                50
              ],
              [
                -150,
                18
              ],
              [
                0,
                8
              ],
              [
                300,
                20
              ],
              [
                700,
                40
              ],
              [
                1100,
                60
              ],
              [
                1600,
                90
              ],
              [
                2400,
                120
              ],
              [
                3200,
                145
              ],
              [
                3760,
                175
              ],
              [
                3840,
                160
              ],
              [
                4050,
                150
              ]
            ]
          },
          {
            "ends": [
              "",
              "\u5F80\u9647\u5DDD"
            ],
            "id": "north-road",
            "level": "trunk",
            "name": "\u5317\u7EBF\u53E4\u9053",
            "note": "\u6CBF\u5357\u5B9B\u6CB3\u897F\u5CB8\u5317\u4E0A\u9647\u5DDD\u65B9\u5411",
            "points": [
              [
                0,
                8
              ],
              [
                150,
                -150
              ],
              [
                320,
                -350
              ],
              [
                450,
                -700
              ],
              [
                480,
                -1100
              ],
              [
                500,
                -1600
              ],
              [
                520,
                -1950
              ]
            ]
          },
          {
            "ends": [
              "",
              "\u5F80\u83AB\u91CC"
            ],
            "id": "east-road",
            "level": "trunk",
            "name": "\u4E1C\u7EBF\u53E4\u9053",
            "note": "\u4E1C\u5317\u5411\uFF1A\u7ECF\u5854\u4E0B\u3001\u5854\u9E93\u3001\u83AB\u91CC\u5C71\u9E93\u4E0A\u83AB\u91CC\u7011\u5E03",
            "points": [
              [
                0,
                8
              ],
              [
                180,
                -180
              ],
              [
                280,
                -255
              ],
              [
                430,
                -310
              ],
              [
                700,
                -500
              ],
              [
                950,
                -750
              ],
              [
                1250,
                -1050
              ],
              [
                1500,
                -1280
              ],
              [
                1700,
                -1480
              ]
            ]
          },
          {
            "ends": [
              "",
              "\u5F80\u7F05\u7538"
            ],
            "id": "west-river-road",
            "level": "trunk",
            "name": "\u897F\u7EBF\u6C5F\u7554\u9053",
            "note": "\u6CBF\u745E\u4E3D\u6C5F\u5317\u5CB8\u897F\u884C\uFF0C\u7ECF\u6C5F\u7554\u3001\u558A\u6C99\u3001\u4E00\u5BE8\u4E24\u56FD\u3001\u5927\u7B49\u558A\u81F3\u5F04\u5C9B",
            "points": [
              [
                0,
                8
              ],
              [
                -200,
                120
              ],
              [
                -450,
                165
              ],
              [
                -700,
                200
              ],
              [
                -900,
                235
              ],
              [
                -1280,
                255
              ],
              [
                -1760,
                278
              ],
              [
                -2080,
                292
              ],
              [
                -2400,
                300
              ],
              [
                -2650,
                315
              ]
            ]
          },
          {
            "ends": [
              "",
              "\u5F80\u6728\u59D0"
            ],
            "id": "jiegan-road",
            "level": "trunk",
            "name": "\u59D0\u544A\u9053",
            "note": "\u5357\u4E0B\u7ECF\u59D0\u544A\u6865\xB7\u53E4\u6E21\u8DE8\u745E\u4E3D\u6C5F\u81F3\u59D0\u544A\uFF0C\u518D\u5F80\u6728\u59D0",
            "points": [
              [
                0,
                8
              ],
              [
                20,
                140
              ],
              [
                40,
                300
              ],
              [
                60,
                340
              ],
              [
                80,
                520
              ]
            ]
          },
          {
            "ends": [
              "",
              ""
            ],
            "id": "hupan-road",
            "level": "branch",
            "name": "\u6E56\u7554\u6751\u8DEF",
            "note": "\u6E56\u7554\u8D77\uFF0C\u6CBF\u5F04\u83AB\u6E56\u4E1C\u5CB8\u3001\u4E1C\u5357\u5CB8\u81F3\u6E56\u5357",
            "points": [
              [
                -640,
                80
              ],
              [
                -570,
                74
              ],
              [
                -500,
                84
              ],
              [
                -478,
                120
              ],
              [
                -500,
                160
              ],
              [
                -560,
                178
              ]
            ]
          },
          {
            "ends": [
              "",
              ""
            ],
            "id": "taxia-road",
            "level": "branch",
            "name": "\u5854\u4E0B\u8DEF",
            "note": "\u5854\u4E0B\u6751\u53E3\u5317\u4E0A\u5C71\u5BFA\u5357\u95E8",
            "points": [
              [
                280,
                -255
              ],
              [
                285,
                -280
              ],
              [
                282,
                -303
              ]
            ]
          },
          {
            "ends": [
              "",
              ""
            ],
            "id": "dukou-road",
            "level": "branch",
            "name": "\u6E21\u53E3\u8DEF",
            "note": "\u57CE\u533A\u5357\u4E0B\u745E\u4E3D\u6E21\u53E3\uFF08\u6C5F\u5317\u5CB8\uFF09",
            "points": [
              [
                10,
                60
              ],
              [
                20,
                150
              ],
              [
                30,
                235
              ]
            ]
          },
          {
            "ends": [
              "",
              ""
            ],
            "id": "mangling-road",
            "level": "branch",
            "name": "\u8292\u4EE4\u6751\u8DEF",
            "note": "\u745E\u4E3D\u5927\u9053\u5411\u4E1C\u5317\u81F3\u8292\u4EE4",
            "points": [
              [
                300,
                20
              ],
              [
                380,
                -20
              ],
              [
                450,
                -55
              ]
            ]
          },
          {
            "ends": [
              "",
              ""
            ],
            "id": "nongdao-river-road",
            "level": "branch",
            "name": "\u5F04\u5C9B\u6C5F\u7554\u6751\u8DEF",
            "note": "\u5F04\u5C9B\u4E1C\u81F3\u5F04\u5C9B\u6C5F\u7554",
            "points": [
              [
                -2400,
                300
              ],
              [
                -2320,
                285
              ],
              [
                -2250,
                272
              ]
            ]
          },
          {
            "ends": [
              "",
              ""
            ],
            "id": "pasture-lane",
            "level": "branch",
            "name": "\u7267\u573A\u8DEF",
            "note": "\u745E\u4E3D\u5927\u9053\u5317\u4E0A\uFF1A\u7F8A\u5708\u4E1C\u95E8\u4E0E\u9884\u7559\u5B85\u5730\u4E4B\u95F4\u7684\u6751\u9053",
            "points": [
              [
                -539,
                76
              ],
              [
                -539,
                64
              ],
              [
                -539,
                48
              ]
            ]
          },
          {
            "ends": [
              "",
              ""
            ],
            "id": "dushu-road",
            "level": "branch",
            "name": "\u72EC\u6811\u6751\u8DEF",
            "note": "\u575D\u7530\u5357\u4E0B\uFF0C\u6D89\u6E21\u745E\u4E3D\u6C5F\u81F3\u72EC\u6811\u6210\u6797",
            "points": [
              [
                1100,
                60
              ],
              [
                1180,
                220
              ],
              [
                1300,
                410
              ]
            ]
          }
        ],
        "terrainZones": [
          {
            "cx": 700,
            "cz": -30,
            "name": "\u52D0\u536F\u575D\u5B50",
            "points": [
              [
                -2650,
                -560
              ],
              [
                -900,
                -620
              ],
              [
                200,
                -560
              ],
              [
                1500,
                -350
              ],
              [
                2900,
                -300
              ],
              [
                4050,
                -260
              ],
              [
                4050,
                430
              ],
              [
                2900,
                560
              ],
              [
                1500,
                470
              ],
              [
                300,
                430
              ],
              [
                -900,
                470
              ],
              [
                -2e3,
                520
              ],
              [
                -2650,
                460
              ]
            ],
            "rx": 3350,
            "rz": 590,
            "shape": "polygon",
            "type": "\u575D\u5B50\u5E73\u539F"
          },
          {
            "cx": 700,
            "cz": -1295,
            "name": "\u5317\u90E8\u5C71\u5730",
            "points": [
              [
                -2650,
                -1950
              ],
              [
                4050,
                -1950
              ],
              [
                4050,
                -900
              ],
              [
                2400,
                -820
              ],
              [
                900,
                -700
              ],
              [
                -300,
                -640
              ],
              [
                -1500,
                -700
              ],
              [
                -2650,
                -900
              ]
            ],
            "rx": 3350,
            "rz": 655,
            "shape": "polygon",
            "type": "\u5C71\u5730"
          },
          {
            "cx": 1850,
            "cz": -1450,
            "name": "\u83AB\u91CC\u5C71",
            "points": [
              [
                1050,
                -1950
              ],
              [
                2650,
                -1950
              ],
              [
                2600,
                -1050
              ],
              [
                1950,
                -950
              ],
              [
                1500,
                -1150
              ],
              [
                1200,
                -1500
              ]
            ],
            "rx": 800,
            "rz": 500,
            "shape": "polygon",
            "type": "\u5C71\u5730"
          },
          {
            "cx": 1050,
            "cz": -850,
            "name": "\u83AB\u91CC\u96E8\u6797",
            "points": [
              [
                700,
                -1150
              ],
              [
                1250,
                -1250
              ],
              [
                1450,
                -800
              ],
              [
                1250,
                -450
              ],
              [
                850,
                -500
              ],
              [
                650,
                -800
              ]
            ],
            "rx": 400,
            "rz": 400,
            "shape": "polygon",
            "type": "\u6797\u5730"
          },
          {
            "cx": 285,
            "cz": -325,
            "name": "\u91D1\u5854\u5C71",
            "points": [
              [
                130,
                -440
              ],
              [
                280,
                -465
              ],
              [
                430,
                -430
              ],
              [
                455,
                -320
              ],
              [
                400,
                -215
              ],
              [
                280,
                -185
              ],
              [
                160,
                -215
              ],
              [
                115,
                -320
              ]
            ],
            "rx": 170,
            "rz": 140,
            "shape": "polygon",
            "type": "\u4E18\u9675"
          },
          {
            "cx": 700,
            "cz": 605,
            "name": "\u6C5F\u5357\u5C71\u5730\uFF08\u5BF9\u5CB8\uFF09",
            "points": [
              [
                -2650,
                470
              ],
              [
                -1200,
                500
              ],
              [
                200,
                460
              ],
              [
                1500,
                500
              ],
              [
                2900,
                590
              ],
              [
                4050,
                460
              ],
              [
                4050,
                750
              ],
              [
                -2650,
                750
              ]
            ],
            "rx": 3350,
            "rz": 145,
            "shape": "polygon",
            "type": "\u5C71\u5730"
          },
          {
            "cx": -1150,
            "cz": -110,
            "name": "\u897F\u90E8\u6797\u5730",
            "points": [
              [
                -1500,
                -350
              ],
              [
                -850,
                -300
              ],
              [
                -800,
                60
              ],
              [
                -1150,
                130
              ],
              [
                -1500,
                40
              ]
            ],
            "rx": 350,
            "rz": 240,
            "shape": "polygon",
            "type": "\u6797\u5730"
          },
          {
            "cx": 2100,
            "cz": -85,
            "name": "\u4E1C\u90E8\u6797\u5730",
            "points": [
              [
                1750,
                -250
              ],
              [
                2350,
                -280
              ],
              [
                2450,
                60
              ],
              [
                1850,
                110
              ]
            ],
            "rx": 350,
            "rz": 195,
            "shape": "polygon",
            "type": "\u6797\u5730"
          },
          {
            "cx": -835,
            "cz": -785,
            "name": "\u897F\u5317\u4E18\u9675",
            "points": [
              [
                -1250,
                -1050
              ],
              [
                -450,
                -1e3
              ],
              [
                -420,
                -600
              ],
              [
                -900,
                -520
              ],
              [
                -1250,
                -700
              ]
            ],
            "rx": 415,
            "rz": 265,
            "shape": "polygon",
            "type": "\u4E18\u9675"
          }
        ],
        "waterBodies": [
          {
            "cx": -560,
            "cz": 120,
            "name": "\u5F04\u83AB\u6E56",
            "rx": 72,
            "rz": 40
          }
        ]
      };
    }
  });

  // src/open-world/vendor/content-registry.cjs
  var require_content_registry = __commonJS({
    "src/open-world/vendor/content-registry.cjs"(exports, module) {
      (function(root, factory) {
        if (typeof module === "object" && module.exports) module.exports = factory();
        else root.NXContent = factory();
      })(typeof globalThis !== "undefined" ? globalThis : exports, function() {
        "use strict";
        const SCHEMA = 1;
        const packs = /* @__PURE__ */ Object.create(null);
        const namespaces = /* @__PURE__ */ Object.create(null);
        function fail2(msg) {
          throw new Error("[NXContent] " + msg);
        }
        function definePack(p) {
          if (!p || !p.id) fail2("\u7F3A\u5C11 id");
          if (packs[p.id]) fail2("\u91CD\u590D\u6CE8\u518C: " + p.id);
          if (!p.saveNs) p.saveNs = p.id;
          if (namespaces[p.saveNs]) fail2("\u5B58\u6863\u547D\u540D\u7A7A\u95F4\u51B2\u7A81: " + p.saveNs);
          p.version = p.version || 1;
          p.requires = p.requires || [];
          namespaces[p.saveNs] = p.id;
          packs[p.id] = p;
          return p;
        }
        function get(id) {
          return packs[id] || null;
        }
        function list() {
          return Object.keys(packs).map(function(k) {
            return packs[k];
          });
        }
        function resolve(opts) {
          const strict = !opts || opts.strict !== false;
          const missing = [];
          list().forEach(function(p) {
            p.requires.forEach(function(dep) {
              if (!packs[dep]) missing.push(p.id + " \u2192 " + dep);
            });
          });
          if (missing.length && strict) fail2("\u4F9D\u8D56\u7F3A\u5931: " + missing.join(", "));
          return missing;
        }
        function emptySave() {
          return { schema: SCHEMA, mods: {} };
        }
        function ensureSave(save) {
          const s = save || emptySave();
          if (!s.mods) s.mods = {};
          if (typeof s.schema !== "number") s.schema = SCHEMA;
          return s;
        }
        function ns(save, packId) {
          const p = packs[packId];
          if (!p) fail2("\u672A\u6CE8\u518C\u7684\u5305: " + packId);
          const s = ensureSave(save);
          if (!s.mods[p.saveNs]) {
            s.mods[p.saveNs] = p.defaults ? JSON.parse(JSON.stringify(p.defaults)) : {};
          }
          return s.mods[p.saveNs];
        }
        function migrate(save) {
          const s = ensureSave(save);
          list().forEach(function(p) {
            const cur = s.mods[p.saveNs];
            if (cur == null) {
              s.mods[p.saveNs] = JSON.parse(JSON.stringify(p.defaults || {}));
              return;
            }
            const from = cur.__v || 0;
            if (from < p.version) {
              if (typeof p.migrate === "function") p.migrate(cur, from, p.version);
              cur.__v = p.version;
            }
          });
          s.schema = SCHEMA;
          return s;
        }
        return {
          SCHEMA,
          definePack,
          get,
          list,
          resolve,
          emptySave,
          ensureSave,
          ns,
          migrate
        };
      });
    }
  });

  // src/open-world/vendor/content-flora.cjs
  var require_content_flora = __commonJS({
    "src/open-world/vendor/content-flora.cjs"(exports, module) {
      (function(root) {
        const C2 = root.NXContent;
        if (!C2) throw new Error("\u5148\u52A0\u8F7D content-registry.js");
        const KX = 0.62, KY = 0.34;
        const SPECIES = [
          /* id, 名, 画法, 高, 冠幅, 颜色, 生境, 用途 */
          { id: "banyan", name: "\u5927\u9752\u6811", kind: "banyan", h: 7, w: 6.5, c: "#3E5B34", c2: "#557545", biomes: ["\u5BE8\u5185", "\u5BFA\u9662", "\u8DEF\u8FB9"], note: "\u72EC\u6811\u6210\u6797\uFF0C\u6C14\u6839\u5782\u5730" },
          { id: "bamboo", name: "\u51E4\u5C3E\u7AF9", kind: "clump", h: 6, w: 3.2, c: "#4C6B36", c2: "#6C8C48", biomes: ["\u5BE8\u5185", "\u6C34\u8FB9", "\u8DEF\u8FB9"], note: "\u50A3\u5BB6\u7AF9\u697C\u7684\u6750\u6599" },
          { id: "rubber", name: "\u6A61\u80F6\u6811", kind: "rowTree", h: 8.5, w: 4, c: "#2E4A32", c2: "#436A46", biomes: ["\u5C71\u5730", "\u575D\u533A"], note: "\u6210\u6392\u5272\u80F6\uFF0C\u7834\u6653\u524D\u4F5C\u4E1A", row: true },
          { id: "banana", name: "\u82AD\u8549", kind: "banana", h: 3.2, w: 2.6, c: "#4E7A38", c2: "#79A24A", biomes: ["\u5BE8\u5185", "\u6C34\u8FB9"], crop: { item: "\u82AD\u8549", yield: 3, days: 40, season: ["\u96E8"] } },
          { id: "areca", name: "\u69DF\u6994", kind: "palm", h: 7.5, w: 2.2, c: "#5A6E38", c2: "#7A9048", biomes: ["\u5BE8\u5185"], note: "\u56BC\u69DF\u6994\u7684\u8001\u4E60\u60EF" },
          { id: "mango", name: "\u8292\u679C", kind: "canopy", h: 4.6, w: 4.4, c: "#3E6034", c2: "#5E8442", biomes: ["\u5BE8\u5185", "\u575D\u533A"], crop: { item: "\u8292\u679C", yield: 5, days: 90, season: ["\u5E72"] } },
          { id: "jackfruit", name: "\u83E0\u841D\u871C", kind: "canopy", h: 5.2, w: 4.8, c: "#33542E", c2: "#4E7439", biomes: ["\u5BE8\u5185"], crop: { item: "\u83E0\u841D\u871C", yield: 4, days: 120, season: ["\u96E8"] } },
          { id: "teak", name: "\u67DA\u6728", kind: "canopy", h: 9, w: 5, c: "#4A5E2E", c2: "#6C8440", biomes: ["\u5C71\u5730"], note: "\u843D\u53F6\uFF0C\u5E72\u5B63\u5149\u679D" },
          { id: "tea", name: "\u8336", kind: "shrub", h: 1.1, w: 1.6, c: "#37562E", c2: "#527A3C", biomes: ["\u5C71\u5730"], crop: { item: "\u8336\u53F6", yield: 2, days: 30, season: ["\u96E8", "\u5E72"] } },
          { id: "coffee", name: "\u5496\u5561", kind: "shrub", h: 1.9, w: 1.5, c: "#37562E", c2: "#A8402F", biomes: ["\u5C71\u5730"], crop: { item: "\u5496\u5561\u8C46", yield: 3, days: 60, season: ["\u5E72"] } },
          { id: "rice", name: "\u6C34\u7A3B", kind: "field", h: 0.9, w: 3, c: "#7E9A3A", c2: "#C0B24E", biomes: ["\u575D\u533A", "\u6C34\u8FB9"], crop: { item: "\u7A3B\u8C37", yield: 8, days: 110, season: ["\u96E8"] } },
          { id: "sugarcane", name: "\u7518\u8517", kind: "cane", h: 2.8, w: 3.4, c: "#6E8A3A", c2: "#93A84E", biomes: ["\u575D\u533A"], crop: { item: "\u7518\u8517", yield: 6, days: 240, season: ["\u5E72"] } },
          { id: "dragon", name: "\u706B\u9F99\u679C", kind: "post", h: 1.8, w: 0.9, c: "#4A6B3C", c2: "#C0403A", biomes: ["\u5C71\u5730", "\u575D\u533A"], crop: { item: "\u706B\u9F99\u679C", yield: 4, days: 45, season: ["\u96E8"] } },
          { id: "dendrobium", name: "\u77F3\u659B", kind: "epiphyte", h: 0.8, w: 0.7, c: "#5A7A3E", c2: "#C8B24E", biomes: ["\u5C71\u5730"], crop: { item: "\u77F3\u659B", yield: 1, days: 150, season: ["\u96E8", "\u5E72"] } },
          { id: "bougain", name: "\u4E09\u89D2\u6885", kind: "shrub", h: 2.2, w: 2.2, c: "#3E6034", c2: "#C0507A", biomes: ["\u5BE8\u5185", "\u8DEF\u8FB9"], note: "\u51E0\u4E4E\u5168\u5E74\u5F00" },
          { id: "lotus", name: "\u7761\u83B2", kind: "water", h: 0.35, w: 1.4, c: "#4E7A44", c2: "#E0A0B8", biomes: ["\u6C34\u8FB9"] },
          { id: "fern", name: "\u91CE\u8568", kind: "fern", h: 0.9, w: 1.3, c: "#3E6B34", c2: "#5E8C42", biomes: ["\u5C71\u5730", "\u6C34\u8FB9"] },
          { id: "bodhi", name: "\u83E9\u63D0\u6811", kind: "banyan", h: 8, w: 7, c: "#44603A", c2: "#5E7C4A", biomes: ["\u5BFA\u9662"], note: "\u5BFA\u9662\u5FC5\u6709" },
          { id: "talipot", name: "\u8D1D\u53F6\u68D5", kind: "palms", h: 9.5, w: 4.2, c: "#4E6B3A", c2: "#6E8C48", biomes: ["\u5BFA\u9662"], note: "\u8D1D\u53F6\u7ECF\u7684\u53F6\u5B50" },
          { id: "kapok", name: "\u6728\u68C9", kind: "canopy", h: 8, w: 4.6, c: "#4A4A30", c2: "#B8443A", biomes: ["\u8DEF\u8FB9", "\u575D\u533A"], note: "\u5E72\u5B63\u5148\u82B1\u540E\u53F6" }
        ];
        const MAP = {};
        SPECIES.forEach(function(s) {
          MAP[s.id] = s;
        });
        const BIOMES = ["\u5BE8\u5185", "\u575D\u533A", "\u5C71\u5730", "\u6C34\u8FB9", "\u8DEF\u8FB9", "\u5BFA\u9662"];
        function byBiome(b) {
          return SPECIES.filter(function(s) {
            return s.biomes.indexOf(b) >= 0;
          });
        }
        function crops() {
          return SPECIES.filter(function(s) {
            return !!s.crop;
          });
        }
        function hash32(s) {
          let h = 2166136261 >>> 0;
          for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
          }
          return h >>> 0;
        }
        function drawFlora(ctx, spec, o) {
          const sp = typeof spec === "string" ? MAP[spec] : spec;
          if (!sp) return;
          const s = o.s || 20;
          const wind = o.wind || 0;
          const sway = Math.sin((o.t || 0) * 1.6 + (o.x || 0) * 0.01) * wind * 0.06;
          const rnd = hash32(sp.id + (o.seed || "")) % 1e3 / 1e3;
          ctx.save();
          ctx.translate(o.x || 0, o.y || 0);
          ctx.scale(s, s);
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          const H = sp.h * (0.85 + rnd * 0.3);
          const W = sp.w * (0.9 + rnd * 0.2);
          ctx.save();
          ctx.globalAlpha *= 0.15;
          ctx.beginPath();
          ctx.ellipse ? ctx.ellipse(0, 0, W * 0.42, W * 0.16, 0, 0, Math.PI * 2) : ctx.arc(0, 0, W * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = "#2A2012";
          ctx.fill();
          ctx.restore();
          const K = sp.kind;
          if (K === "banyan") {
            ctx.strokeStyle = "#5A4A34";
            ctx.lineWidth = W * 0.13;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(sway * 8, -H * 0.5, sway * 16, -H * 0.72);
            ctx.stroke();
            for (let i = 0; i < 5; i++) {
              const a = Math.PI * (1.12 + i * 0.19), r = W * (0.34 + i % 2 * 0.1);
              ctx.beginPath();
              ctx.ellipse ? ctx.ellipse(Math.cos(a) * W * 0.3 + sway * 14, -H * 0.74 + Math.sin(a) * H * 0.1, r, H * 0.13, 0, 0, Math.PI * 2) : ctx.arc(Math.cos(a) * W * 0.3, -H * 0.74, r, 0, Math.PI * 2);
              ctx.fillStyle = i % 2 ? sp.c : sp.c2;
              ctx.fill();
            }
            ctx.strokeStyle = "rgba(120,98,70,0.55)";
            ctx.lineWidth = W * 0.018;
            for (let i = -3; i <= 3; i++) {
              ctx.beginPath();
              ctx.moveTo(i * W * 0.11, -H * 0.62);
              ctx.quadraticCurveTo(i * W * 0.13 + sway * 4, -H * 0.3, i * W * 0.14, 0);
              ctx.stroke();
            }
          } else if (K === "clump" || K === "cane" || K === "field") {
            const n = K === "field" ? 9 : 6;
            for (let i = 0; i < n; i++) {
              const x = (i / (n - 1) - 0.5) * W * 0.62;
              const hh = H * (0.72 + i * 7 % 5 / 12);
              ctx.strokeStyle = i % 2 ? sp.c : sp.c2;
              ctx.lineWidth = W * 0.035;
              ctx.beginPath();
              ctx.moveTo(x, 0);
              ctx.quadraticCurveTo(x + sway * 10, -hh * 0.55, x + sway * 22 + (i - n / 2) * W * 0.05, -hh);
              ctx.stroke();
            }
            if (K === "field") {
              for (let i = 0; i < 5; i++) {
                ctx.fillStyle = "rgba(200,186,88,0.5)";
                ctx.beginPath();
                ctx.ellipse ? ctx.ellipse((i - 2) * W * 0.16, -H * 0.2, W * 0.1, H * 0.05, 0, 0, Math.PI * 2) : ctx.arc((i - 2) * W * 0.16, -H * 0.2, W * 0.1, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          } else if (K === "canopy" || K === "rowTree" || K === "shrub") {
            const trunkH = K === "shrub" ? H * 0.28 : H * 0.55;
            ctx.strokeStyle = "#54432E";
            ctx.lineWidth = W * (K === "shrub" ? 0.04 : 0.075);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(sway * 10, -trunkH);
            ctx.stroke();
            const cy = -trunkH - (H - trunkH) * 0.45;
            for (let i = 0; i < 4; i++) {
              const a = Math.PI * (1.12 + i * 0.24);
              const r = (H - trunkH) * 0.46;
              ctx.beginPath();
              ctx.ellipse ? ctx.ellipse(Math.cos(a) * W * 0.22 + sway * 12, cy + Math.sin(a) * r * 0.4, r * 0.78, r * 0.62, 0, 0, Math.PI * 2) : ctx.arc(Math.cos(a) * W * 0.22, cy, r * 0.78, 0, Math.PI * 2);
              ctx.fillStyle = i % 2 ? sp.c : sp.c2;
              ctx.fill();
            }
            if (sp.crop && sp.crop.item) {
              ctx.fillStyle = "#C88A3A";
              for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.ellipse ? ctx.ellipse((i - 1) * W * 0.14, cy + 0.1, 0.06, 0.05, 0, 0, Math.PI * 2) : ctx.arc((i - 1) * W * 0.14, cy + 0.1, 0.06, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          } else if (K === "palm" || K === "palms") {
            ctx.strokeStyle = "#6E5E42";
            ctx.lineWidth = W * 0.06;
            ctx.beginPath();
            ctx.moveTo(sway * 2, 0);
            ctx.quadraticCurveTo(sway * 10, -H * 0.5, sway * 14, -H);
            ctx.stroke();
            const fronds = K === "palms" ? 9 : 6;
            for (let i = 0; i < fronds; i++) {
              const a = -Math.PI / 2 + (i - (fronds - 1) / 2) * 0.42;
              const len = W * (0.42 + i % 2 * 0.1);
              ctx.beginPath();
              ctx.moveTo(sway * 14, -H);
              ctx.quadraticCurveTo(
                sway * 14 + Math.cos(a) * len * 0.5,
                -H - H * 0.06,
                sway * 14 + Math.cos(a) * len,
                -H + Math.sin(a) * len * 0.55
              );
              ctx.strokeStyle = i % 2 ? sp.c : sp.c2;
              ctx.lineWidth = W * 0.045;
              ctx.stroke();
            }
          } else if (K === "banana") {
            for (let i = 0; i < 5; i++) {
              const a = -Math.PI / 2 + (i - 2) * 0.34;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(Math.cos(a) * W * 0.28, -H * 0.5, Math.cos(a) * W * 0.5 + sway * 8, -H * 0.9);
              ctx.strokeStyle = i % 2 ? sp.c : sp.c2;
              ctx.lineWidth = W * 0.11;
              ctx.stroke();
            }
          } else if (K === "post") {
            ctx.fillStyle = "#B8B0A2";
            ctx.fillRect(-W * 0.06, -H, W * 0.12, H);
            ctx.fillStyle = sp.c;
            for (let i = 0; i < 4; i++) {
              ctx.beginPath();
              ctx.ellipse ? ctx.ellipse((i % 2 ? 1 : -1) * W * 0.1, -H * (0.3 + i * 0.16), W * 0.09, H * 0.1, 0, 0, Math.PI * 2) : ctx.arc(0, -H * 0.5, W * 0.1, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = sp.c2;
            for (let i = 0; i < 2; i++) {
              ctx.beginPath();
              ctx.arc(W * 0.12 * (i ? 1 : -1), -H * 0.7, 0.07, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (K === "epiphyte") {
            ctx.strokeStyle = "#54432E";
            ctx.lineWidth = W * 0.1;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -H * 2.2);
            ctx.stroke();
            for (let i = 0; i < 4; i++) {
              ctx.fillStyle = i % 2 ? sp.c : sp.c2;
              ctx.beginPath();
              ctx.ellipse ? ctx.ellipse((i - 1.5) * W * 0.16, -H * (0.8 + i * 0.14), W * 0.14, H * 0.1, 0, 0, Math.PI * 2) : ctx.arc(0, -H * 0.9, W * 0.14, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (K === "water") {
            for (let i = 0; i < 6; i++) {
              const a = i / 6 * Math.PI * 2, r = W * (0.1 + i % 3 * 0.07);
              ctx.beginPath();
              ctx.ellipse ? ctx.ellipse(Math.cos(a) * W * 0.3, -H * 0.1 + Math.sin(a) * H * 0.16, r, r * 0.5, 0, 0, Math.PI * 2) : ctx.arc(0, 0, r, 0, Math.PI * 2);
              ctx.fillStyle = i % 3 === 0 ? sp.c2 : sp.c;
              ctx.fill();
            }
          } else if (K === "fern") {
            for (let i = 0; i < 7; i++) {
              const a = -Math.PI / 2 + (i - 3) * 0.32;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(Math.cos(a) * W * 0.2, -H * 0.7, Math.cos(a) * W * 0.42, -H * 0.85);
              ctx.strokeStyle = i % 2 ? sp.c : sp.c2;
              ctx.lineWidth = W * 0.06;
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        function createFloraCache(opts) {
          const o = opts || {}, max = o.max || 400, S = o.size || 48;
          const map = /* @__PURE__ */ new Map();
          function canvasOf(w, h) {
            if (typeof o.createCanvas !== "function") return null;
            const c = o.createCanvas();
            c.width = w;
            c.height = h;
            return c;
          }
          return {
            get: function(spec, seed, wind) {
              const id = typeof spec === "string" ? spec : spec.id;
              const sp = MAP[id];
              if (!sp) return null;
              const w = Math.ceil(sp.w * S * 0.9) + 8, h = Math.ceil(sp.h * S) + 8;
              const k = id + "|" + seed + "|" + Math.round(wind * 10);
              let v = map.get(k);
              if (v) {
                map.delete(k);
                map.set(k, v);
                return v;
              }
              const cv = canvasOf(w * 2, h + 16);
              if (!cv) return null;
              const cx2 = cv.getContext("2d");
              drawFlora(cx2, sp, { x: cv.width / 2, y: cv.height - 8, s: S, seed, wind: 0 });
              v = { canvas: cv, ox: cv.width / 2, oy: cv.height - 8 };
              map.set(k, v);
              if (map.size > max) map.delete(map.keys().next().value);
              return v;
            },
            clear: function() {
              map.clear();
            }
          };
        }
        root.NXFlora = {
          KX,
          KY,
          SPECIES,
          MAP,
          BIOMES,
          byBiome,
          crops,
          drawFlora,
          createFloraCache
        };
        if (C2) {
          C2.definePack({
            id: "flora",
            name: "\u690D\u88AB\u4E0E\u519C\u4F5C",
            version: 1,
            saveNs: "flora",
            defaults: { planted: [], harvested: 0 },
            data: { species: SPECIES, biomes: BIOMES }
          });
        }
      })(module.exports = { NXContent: require_content_registry() });
      module.exports = module.exports.NXFlora;
    }
  });

  // modules/ruili-map/data/ruili-map-data.json
  var ruili_map_data_default = {
    bounds: {
      height: 2700,
      maxX: 4050,
      maxZ: 750,
      minX: -2650,
      minZ: -1950,
      width: 6700
    },
    elements: [
      {
        bounds: {
          maxX: -545,
          maxZ: 64,
          minX: -575,
          minZ: 32
        },
        center: {
          x: -560,
          z: 48
        },
        gate: {
          side: "\u4E1C",
          x: -545,
          z: 48
        },
        id: "mianmian-pasture",
        inside: {
          \u6C34\u69FD: {
            x: -566,
            z: 59
          },
          \u7F8A\u68DA: {
            d: 6,
            w: 9,
            x: -569,
            z: 37
          },
          \u8349\u579B: {
            x: -550,
            z: 38
          },
          \u98DF\u69FD: {
            x: -552,
            z: 57
          }
        },
        kind: "\u7EF5\u7EF5\u7267\u573A\u7F8A\u5708",
        note: "\u5F04\u83AB\u6E56\u5317\u5CB8\u8349\u7538\uFF0C\u745E\u4E3D\u5927\u9053\u5317\u4FA7\uFF1B\u5357\u7F18\u8DDD\u6E56\u5CB8\u7EBF\u7EA6 16\u201317\uFF0C\u5357\u7F18\u8DDD\u5927\u9053\u4E2D\u5FC3\u7EBF\u7EA6 9\u201310\uFF1B\u4E1C\u95E8\u63A5\u7267\u573A\u8DEF"
      },
      {
        bounds: {
          maxX: -503,
          maxZ: 64,
          minX: -533,
          minZ: 32
        },
        center: {
          x: -518,
          z: 48
        },
        id: "reserved-homestead",
        kind: "\u9884\u7559\u5B85\u5730\uFF08\u7A7A\u5730\uFF09",
        note: "\u7F8A\u5708\u4EE5\u4E1C\uFF0C\u9694 12 \u5BBD\u7267\u573A\u8DEF\uFF1B\u5357\u7F18\u8DDD\u745E\u4E3D\u5927\u9053\u4E2D\u5FC3\u7EBF\u7EA6 8\u20139\uFF1B\u7559\u7A7A\u5F85\u7528\u6237\u5EFA\u623F\uFF0830\xD732 \u2248 190\xD7200 \u7C73\uFF09"
      },
      {
        gate: {
          x: 282,
          z: -303
        },
        id: "shansi-temple",
        inside: {
          \u5927\u6BBF: {
            d: 11,
            w: 24,
            x: 282,
            z: -327
          },
          \u91D1\u5854: {
            x: 268,
            z: -314
          },
          \u949F\u4EAD: {
            d: 6,
            w: 6,
            x: 295,
            z: -311
          }
        },
        kind: "\u5C71\u5BFA\uFF08\u59D0\u52D2\u91D1\u5854\u5904\uFF09",
        landmark: {
          x: 280,
          z: -320
        },
        note: "\u53F0\u5730 44\xD734 \u4EE5\u91D1\u5854\u70B9\u4E3A\u4E2D\u5FC3\uFF1B\u5357\u95E8\u63A5\u5854\u4E0B\u8DEF\u672B\u7AEF (282,\u2212303)",
        precinct: {
          bounds: {
            maxX: 302,
            maxZ: -303,
            minX: 258,
            minZ: -337
          },
          center: {
            x: 280,
            z: -320
          }
        }
      },
      {
        id: "lakeshore-path",
        kind: "\u6E56\u5CB8\u5C0F\u5F84",
        note: "\u7F8A\u5708\u897F\u5357\u89D2\u4E0B\u81F3\u5F04\u83AB\u6E56\u5317\u5CB8\u7684\u5C0F\u5F84\uFF08\u793A\u610F\uFF09",
        points: [
          [
            -572,
            64
          ],
          [
            -573,
            72
          ],
          [
            -574,
            79
          ]
        ]
      }
    ],
    meta: {
      description: "\u6309\u771F\u5B9E\u5730\u7406\u6BD4\u4F8B\u91CD\u6392\uFF1A1 \u516C\u91CC \u2248 160 \u6E38\u620F\u5355\u4F4D\uFF0C\u52D0\u536F\u57CE\u533A\u4E3A\u539F\u70B9 (0,0)\uFF0Cx+ \u5411\u4E1C\u3001z+ \u5411\u5357\u3002\u5F04\u83AB\u6E56 144\xD780\uFF08\u7EA6 0.9\xD70.5 \u516C\u91CC\uFF09\uFF1B\u745E\u4E3D\u6C5F\u5BBD\u7EA6 55\uFF08\u7EA6 340 \u7C73\uFF09\u3002\u4EBA\u6587\u5C3A\u5EA6\u4E0D\u53D8\uFF1A\u7F8A\u5708/\u5B85\u5730 30\xD732\uFF08\u7EA6 190\xD7200 \u7C73\uFF09\uFF0C\u5BFA\u53F0 44\xD734\uFF0C\u5927\u9053\u5BBD\u7EA6 7\u3002\u4F4D\u7F6E\u4E3A\u5927\u6982\u5730\u7406\u843D\u4F4D\uFF0C\u975E\u6D4B\u7ED8\u5750\u6807\u3002",
      generatedAt: "2026-11-17",
      proportion: "1 km \u2248 160 units",
      scaledAt: "2026-11-17\uFF08\u771F\u5B9E\u6BD4\u4F8B\u91CD\u6392\uFF0Csupersedes \xD74 \u653E\u5927\uFF09",
      title: "\u745E\u4E3D\u7EAF\u5730\u56FE \xB7 \u5730\u7406\u5E95\u56FE\uFF08\u771F\u5B9E\u6BD4\u4F8B\u7248\uFF09"
    },
    places: [
      {
        name: "\u745E\u4E3D\uFF08\u52D0\u536F\uFF09",
        tier: "\u4E3B\u8981",
        x: 0,
        z: 0
      },
      {
        name: "\u59D0\u52D2\u91D1\u5854",
        tier: "\u4E3B\u8981",
        x: 280,
        z: -320
      },
      {
        name: "\u5F04\u83AB\u6E56",
        tier: "\u4E3B\u8981",
        x: -560,
        z: 120
      },
      {
        name: "\u59D0\u544A",
        tier: "\u4E3B\u8981",
        x: 60,
        z: 340
      },
      {
        name: "\u7579\u753A",
        tier: "\u4E3B\u8981",
        x: 3840,
        z: 160
      },
      {
        name: "\u5F04\u5C9B",
        tier: "\u4E3B\u8981",
        x: -2400,
        z: 300
      },
      {
        name: "\u83AB\u91CC\u7011\u5E03",
        tier: "\u4E3B\u8981",
        x: 1700,
        z: -1500
      },
      {
        name: "\u72EC\u6811\u6210\u6797",
        tier: "\u4E3B\u8981",
        x: 1300,
        z: 420
      },
      {
        name: "\u83AB\u91CC\u6E29\u6CC9",
        tier: "\u6B21\u8981",
        x: 1850,
        z: -1380
      },
      {
        name: "\u96E8\u6797\u7011\u5E03",
        tier: "\u6B21\u8981",
        x: -800,
        z: -700
      },
      {
        name: "\u59D0\u544A\u6865\xB7\u53E4\u6E21",
        tier: "\u6B21\u8981",
        x: 40,
        z: 300
      },
      {
        name: "\u558A\u6C99",
        tier: "\u6B21\u8981",
        x: -1280,
        z: 220
      },
      {
        name: "\u4E00\u5BE8\u4E24\u56FD",
        tier: "\u6B21\u8981",
        x: -1760,
        z: 260
      },
      {
        name: "\u5927\u7B49\u558A",
        tier: "\u6B21\u8981",
        x: -2080,
        z: 280
      },
      {
        name: "\u6E56\u7554",
        tier: "\u6B21\u8981",
        x: -500,
        z: 84
      },
      {
        name: "\u6E56\u5357",
        tier: "\u6B21\u8981",
        x: -560,
        z: 178
      },
      {
        name: "\u5854\u4E0B",
        tier: "\u6B21\u8981",
        x: 280,
        z: -255
      },
      {
        name: "\u5854\u9E93",
        tier: "\u6B21\u8981",
        x: 430,
        z: -310
      },
      {
        name: "\u6C5F\u7554",
        tier: "\u6B21\u8981",
        x: -900,
        z: 205
      },
      {
        name: "\u5F04\u5C9B\u6C5F\u7554",
        tier: "\u6B21\u8981",
        x: -2250,
        z: 272
      },
      {
        name: "\u6CB3\u8C37",
        tier: "\u6B21\u8981",
        x: 320,
        z: -350
      },
      {
        name: "\u4E0A\u6CB3\u8C37",
        tier: "\u6B21\u8981",
        x: 480,
        z: -1100
      },
      {
        name: "\u575D\u7530",
        tier: "\u6B21\u8981",
        x: 1100,
        z: 60
      },
      {
        name: "\u83AB\u91CC\u5C71\u9E93",
        tier: "\u6B21\u8981",
        x: 950,
        z: -780
      },
      {
        name: "\u8292\u4EE4",
        tier: "\u6B21\u8981",
        x: 450,
        z: -55
      }
    ],
    referenceAnchors: [
      {
        name: "\u96C6\u5E02",
        x: 0,
        z: 10
      },
      {
        name: "\u5927\u5385",
        x: -30,
        z: -10
      },
      {
        name: "\u6C34\u6676",
        x: 8,
        z: 12
      },
      {
        name: "\u59D0\u52D2\u91D1\u5854",
        x: 280,
        z: -320
      },
      {
        name: "\u5F04\u83AB\u6E56",
        x: -560,
        z: 120
      },
      {
        name: "\u72EC\u6811\u6210\u6797",
        x: 1300,
        z: 420
      },
      {
        name: "\u6E56\u7554\u6751\u539F\u70B9",
        x: -500,
        z: 84
      },
      {
        name: "\u745E\u4E3D\u6E21\u53E3",
        x: 30,
        z: 235
      }
    ],
    rivers: [
      {
        name: "\u745E\u4E3D\u6C5F",
        points: [
          [
            4050,
            210
          ],
          [
            3200,
            195
          ],
          [
            2400,
            225
          ],
          [
            1600,
            255
          ],
          [
            1e3,
            268
          ],
          [
            700,
            278
          ],
          [
            300,
            272
          ],
          [
            0,
            275
          ],
          [
            -300,
            278
          ],
          [
            -700,
            282
          ],
          [
            -1280,
            270
          ],
          [
            -1760,
            285
          ],
          [
            -2080,
            300
          ],
          [
            -2400,
            325
          ],
          [
            -2650,
            345
          ]
        ],
        width: 55
      },
      {
        name: "\u5357\u5B9B\u6CB3",
        points: [
          [
            520,
            -1950
          ],
          [
            500,
            -1600
          ],
          [
            480,
            -1100
          ],
          [
            520,
            -700
          ],
          [
            560,
            -300
          ],
          [
            620,
            50
          ],
          [
            700,
            278
          ]
        ],
        width: 20
      },
      {
        name: "\u56E2\u7ED3\u5927\u6C9F",
        points: [
          [
            -495,
            152
          ],
          [
            -350,
            205
          ],
          [
            -150,
            245
          ],
          [
            0,
            272
          ]
        ],
        width: 8
      },
      {
        name: "\u83AB\u91CC\u6CB3",
        points: [
          [
            1750,
            -1450
          ],
          [
            1600,
            -1e3
          ],
          [
            1450,
            -600
          ],
          [
            1300,
            -200
          ],
          [
            1150,
            100
          ],
          [
            1e3,
            262
          ]
        ],
        width: 14
      }
    ],
    roads: [
      {
        ends: [
          "\u5F80\u7F05\u7538",
          "\u5F80\u8292\u5E02"
        ],
        id: "ruili-avenue",
        level: "trunk",
        name: "\u745E\u4E3D\u5927\u9053",
        note: "\u4E1C\u897F\u4E3B\u5E72\uFF08G320 \u8D70\u5ECA\uFF09\uFF1A\u897F\u7ECF\u5F04\u5C9B\u51FA\u5883\uFF0C\u4E1C\u7ECF\u7579\u753A\u5F80\u8292\u5E02\uFF1B\u57CE\u533A\u6BB5\u6CBF\u5F04\u83AB\u6E56\u5317\u5CB8\u64E6\u8FC7",
        points: [
          [
            -2650,
            300
          ],
          [
            -2400,
            285
          ],
          [
            -2080,
            262
          ],
          [
            -1760,
            240
          ],
          [
            -1280,
            200
          ],
          [
            -900,
            150
          ],
          [
            -700,
            110
          ],
          [
            -640,
            80
          ],
          [
            -575,
            74
          ],
          [
            -500,
            72
          ],
          [
            -400,
            50
          ],
          [
            -150,
            18
          ],
          [
            0,
            8
          ],
          [
            300,
            20
          ],
          [
            700,
            40
          ],
          [
            1100,
            60
          ],
          [
            1600,
            90
          ],
          [
            2400,
            120
          ],
          [
            3200,
            145
          ],
          [
            3760,
            175
          ],
          [
            3840,
            160
          ],
          [
            4050,
            150
          ]
        ]
      },
      {
        ends: [
          "",
          "\u5F80\u9647\u5DDD"
        ],
        id: "north-road",
        level: "trunk",
        name: "\u5317\u7EBF\u53E4\u9053",
        note: "\u6CBF\u5357\u5B9B\u6CB3\u897F\u5CB8\u5317\u4E0A\u9647\u5DDD\u65B9\u5411",
        points: [
          [
            0,
            8
          ],
          [
            150,
            -150
          ],
          [
            320,
            -350
          ],
          [
            450,
            -700
          ],
          [
            480,
            -1100
          ],
          [
            500,
            -1600
          ],
          [
            520,
            -1950
          ]
        ]
      },
      {
        ends: [
          "",
          "\u5F80\u83AB\u91CC"
        ],
        id: "east-road",
        level: "trunk",
        name: "\u4E1C\u7EBF\u53E4\u9053",
        note: "\u4E1C\u5317\u5411\uFF1A\u7ECF\u5854\u4E0B\u3001\u5854\u9E93\u3001\u83AB\u91CC\u5C71\u9E93\u4E0A\u83AB\u91CC\u7011\u5E03",
        points: [
          [
            0,
            8
          ],
          [
            180,
            -180
          ],
          [
            280,
            -255
          ],
          [
            430,
            -310
          ],
          [
            700,
            -500
          ],
          [
            950,
            -750
          ],
          [
            1250,
            -1050
          ],
          [
            1500,
            -1280
          ],
          [
            1700,
            -1480
          ]
        ]
      },
      {
        ends: [
          "",
          "\u5F80\u7F05\u7538"
        ],
        id: "west-river-road",
        level: "trunk",
        name: "\u897F\u7EBF\u6C5F\u7554\u9053",
        note: "\u6CBF\u745E\u4E3D\u6C5F\u5317\u5CB8\u897F\u884C\uFF0C\u7ECF\u6C5F\u7554\u3001\u558A\u6C99\u3001\u4E00\u5BE8\u4E24\u56FD\u3001\u5927\u7B49\u558A\u81F3\u5F04\u5C9B",
        points: [
          [
            0,
            8
          ],
          [
            -200,
            120
          ],
          [
            -450,
            165
          ],
          [
            -700,
            200
          ],
          [
            -900,
            235
          ],
          [
            -1280,
            255
          ],
          [
            -1760,
            278
          ],
          [
            -2080,
            292
          ],
          [
            -2400,
            300
          ],
          [
            -2650,
            315
          ]
        ]
      },
      {
        ends: [
          "",
          "\u5F80\u6728\u59D0"
        ],
        id: "jiegan-road",
        level: "trunk",
        name: "\u59D0\u544A\u9053",
        note: "\u5357\u4E0B\u7ECF\u59D0\u544A\u6865\xB7\u53E4\u6E21\u8DE8\u745E\u4E3D\u6C5F\u81F3\u59D0\u544A\uFF0C\u518D\u5F80\u6728\u59D0",
        points: [
          [
            0,
            8
          ],
          [
            20,
            140
          ],
          [
            40,
            300
          ],
          [
            60,
            340
          ],
          [
            80,
            520
          ]
        ]
      },
      {
        ends: [
          "",
          ""
        ],
        id: "hupan-road",
        level: "branch",
        name: "\u6E56\u7554\u6751\u8DEF",
        note: "\u6E56\u7554\u8D77\uFF0C\u6CBF\u5F04\u83AB\u6E56\u4E1C\u5CB8\u3001\u4E1C\u5357\u5CB8\u81F3\u6E56\u5357",
        points: [
          [
            -640,
            80
          ],
          [
            -570,
            74
          ],
          [
            -500,
            84
          ],
          [
            -478,
            120
          ],
          [
            -500,
            160
          ],
          [
            -560,
            178
          ]
        ]
      },
      {
        ends: [
          "",
          ""
        ],
        id: "taxia-road",
        level: "branch",
        name: "\u5854\u4E0B\u8DEF",
        note: "\u5854\u4E0B\u6751\u53E3\u5317\u4E0A\u5C71\u5BFA\u5357\u95E8",
        points: [
          [
            280,
            -255
          ],
          [
            285,
            -280
          ],
          [
            282,
            -303
          ]
        ]
      },
      {
        ends: [
          "",
          ""
        ],
        id: "dukou-road",
        level: "branch",
        name: "\u6E21\u53E3\u8DEF",
        note: "\u57CE\u533A\u5357\u4E0B\u745E\u4E3D\u6E21\u53E3\uFF08\u6C5F\u5317\u5CB8\uFF09",
        points: [
          [
            10,
            60
          ],
          [
            20,
            150
          ],
          [
            30,
            235
          ]
        ]
      },
      {
        ends: [
          "",
          ""
        ],
        id: "mangling-road",
        level: "branch",
        name: "\u8292\u4EE4\u6751\u8DEF",
        note: "\u745E\u4E3D\u5927\u9053\u5411\u4E1C\u5317\u81F3\u8292\u4EE4",
        points: [
          [
            300,
            20
          ],
          [
            380,
            -20
          ],
          [
            450,
            -55
          ]
        ]
      },
      {
        ends: [
          "",
          ""
        ],
        id: "nongdao-river-road",
        level: "branch",
        name: "\u5F04\u5C9B\u6C5F\u7554\u6751\u8DEF",
        note: "\u5F04\u5C9B\u4E1C\u81F3\u5F04\u5C9B\u6C5F\u7554",
        points: [
          [
            -2400,
            300
          ],
          [
            -2320,
            285
          ],
          [
            -2250,
            272
          ]
        ]
      },
      {
        ends: [
          "",
          ""
        ],
        id: "pasture-lane",
        level: "branch",
        name: "\u7267\u573A\u8DEF",
        note: "\u745E\u4E3D\u5927\u9053\u5317\u4E0A\uFF1A\u7F8A\u5708\u4E1C\u95E8\u4E0E\u9884\u7559\u5B85\u5730\u4E4B\u95F4\u7684\u6751\u9053",
        points: [
          [
            -539,
            76
          ],
          [
            -539,
            64
          ],
          [
            -539,
            48
          ]
        ]
      },
      {
        ends: [
          "",
          ""
        ],
        id: "dushu-road",
        level: "branch",
        name: "\u72EC\u6811\u6751\u8DEF",
        note: "\u575D\u7530\u5357\u4E0B\uFF0C\u6D89\u6E21\u745E\u4E3D\u6C5F\u81F3\u72EC\u6811\u6210\u6797",
        points: [
          [
            1100,
            60
          ],
          [
            1180,
            220
          ],
          [
            1300,
            410
          ]
        ]
      }
    ],
    terrainZones: [
      {
        cx: 700,
        cz: -30,
        name: "\u52D0\u536F\u575D\u5B50",
        points: [
          [
            -2650,
            -560
          ],
          [
            -900,
            -620
          ],
          [
            200,
            -560
          ],
          [
            1500,
            -350
          ],
          [
            2900,
            -300
          ],
          [
            4050,
            -260
          ],
          [
            4050,
            430
          ],
          [
            2900,
            560
          ],
          [
            1500,
            470
          ],
          [
            300,
            430
          ],
          [
            -900,
            470
          ],
          [
            -2e3,
            520
          ],
          [
            -2650,
            460
          ]
        ],
        rx: 3350,
        rz: 590,
        shape: "polygon",
        type: "\u575D\u5B50\u5E73\u539F"
      },
      {
        cx: 700,
        cz: -1295,
        name: "\u5317\u90E8\u5C71\u5730",
        points: [
          [
            -2650,
            -1950
          ],
          [
            4050,
            -1950
          ],
          [
            4050,
            -900
          ],
          [
            2400,
            -820
          ],
          [
            900,
            -700
          ],
          [
            -300,
            -640
          ],
          [
            -1500,
            -700
          ],
          [
            -2650,
            -900
          ]
        ],
        rx: 3350,
        rz: 655,
        shape: "polygon",
        type: "\u5C71\u5730"
      },
      {
        cx: 1850,
        cz: -1450,
        name: "\u83AB\u91CC\u5C71",
        points: [
          [
            1050,
            -1950
          ],
          [
            2650,
            -1950
          ],
          [
            2600,
            -1050
          ],
          [
            1950,
            -950
          ],
          [
            1500,
            -1150
          ],
          [
            1200,
            -1500
          ]
        ],
        rx: 800,
        rz: 500,
        shape: "polygon",
        type: "\u5C71\u5730"
      },
      {
        cx: 1050,
        cz: -850,
        name: "\u83AB\u91CC\u96E8\u6797",
        points: [
          [
            700,
            -1150
          ],
          [
            1250,
            -1250
          ],
          [
            1450,
            -800
          ],
          [
            1250,
            -450
          ],
          [
            850,
            -500
          ],
          [
            650,
            -800
          ]
        ],
        rx: 400,
        rz: 400,
        shape: "polygon",
        type: "\u6797\u5730"
      },
      {
        cx: 285,
        cz: -325,
        name: "\u91D1\u5854\u5C71",
        points: [
          [
            130,
            -440
          ],
          [
            280,
            -465
          ],
          [
            430,
            -430
          ],
          [
            455,
            -320
          ],
          [
            400,
            -215
          ],
          [
            280,
            -185
          ],
          [
            160,
            -215
          ],
          [
            115,
            -320
          ]
        ],
        rx: 170,
        rz: 140,
        shape: "polygon",
        type: "\u4E18\u9675"
      },
      {
        cx: 700,
        cz: 605,
        name: "\u6C5F\u5357\u5C71\u5730\uFF08\u5BF9\u5CB8\uFF09",
        points: [
          [
            -2650,
            470
          ],
          [
            -1200,
            500
          ],
          [
            200,
            460
          ],
          [
            1500,
            500
          ],
          [
            2900,
            590
          ],
          [
            4050,
            460
          ],
          [
            4050,
            750
          ],
          [
            -2650,
            750
          ]
        ],
        rx: 3350,
        rz: 145,
        shape: "polygon",
        type: "\u5C71\u5730"
      },
      {
        cx: -1150,
        cz: -110,
        name: "\u897F\u90E8\u6797\u5730",
        points: [
          [
            -1500,
            -350
          ],
          [
            -850,
            -300
          ],
          [
            -800,
            60
          ],
          [
            -1150,
            130
          ],
          [
            -1500,
            40
          ]
        ],
        rx: 350,
        rz: 240,
        shape: "polygon",
        type: "\u6797\u5730"
      },
      {
        cx: 2100,
        cz: -85,
        name: "\u4E1C\u90E8\u6797\u5730",
        points: [
          [
            1750,
            -250
          ],
          [
            2350,
            -280
          ],
          [
            2450,
            60
          ],
          [
            1850,
            110
          ]
        ],
        rx: 350,
        rz: 195,
        shape: "polygon",
        type: "\u6797\u5730"
      },
      {
        cx: -835,
        cz: -785,
        name: "\u897F\u5317\u4E18\u9675",
        points: [
          [
            -1250,
            -1050
          ],
          [
            -450,
            -1e3
          ],
          [
            -420,
            -600
          ],
          [
            -900,
            -520
          ],
          [
            -1250,
            -700
          ]
        ],
        rx: 415,
        rz: 265,
        shape: "polygon",
        type: "\u4E18\u9675"
      }
    ],
    waterBodies: [
      {
        cx: -560,
        cz: 120,
        name: "\u5F04\u83AB\u6E56",
        rx: 72,
        rz: 40
      }
    ]
  };

  // demos/ruili-street/app.js
  var import_preview_economy2 = __toESM(require_preview_economy(), 1);

  // src/open-world/fusion-progress.js
  var import_preview_economy = __toESM(require_preview_economy(), 1);

  // wechat/platform/save-repository.js
  var MAX_LOCAL_SAVE_BYTES = 1024 * 1024;
  var FORMAT_VERSION = 1;
  var ERROR_MESSAGES = Object.freeze({
    SAVE_READ_FAILED: "Local progress could not be read.",
    SAVE_WRITE_FAILED: "Local progress could not be saved.",
    SAVE_CORRUPT: "Existing local progress is invalid and was preserved.",
    SAVE_UNSUPPORTED: "Existing local progress requires a different save version.",
    SAVE_TOO_LARGE: "Local progress exceeds the supported size.",
    SAVE_CONFLICT: "Local progress changed. Reload before saving.",
    SAVE_INVALID_STATE: "Progress must contain valid JSON data matching the game schema.",
    SAVE_INVALID_REVISION: "Saving requires the revision returned by load.",
    SAVE_INVALID_TIME: "A valid save timestamp is required."
  });
  var fail = (code) => ({ ok: false, error: { code, message: ERROR_MESSAGES[code] } });
  var plain = (value) => value !== null && typeof value === "object" && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
  function jsonData(value, ancestors = /* @__PURE__ */ new Set(), depth = 0) {
    if (depth > 64) return false;
    if (value === null || typeof value === "string" || typeof value === "boolean") return true;
    if (typeof value === "number") return Number.isFinite(value);
    if (!Array.isArray(value) && !plain(value)) return false;
    if (ancestors.has(value)) return false;
    ancestors.add(value);
    const keys = Reflect.ownKeys(value);
    if (keys.some((key) => typeof key !== "string")) return false;
    const entries = Array.isArray(value) ? keys.filter((key) => key !== "length") : keys;
    if (Array.isArray(value) && (entries.length !== value.length || entries.some((key, i) => key !== String(i)))) return false;
    const valid = entries.every((key) => {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      return descriptor.enumerable && Object.hasOwn(descriptor, "value") && jsonData(descriptor.value, ancestors, depth + 1);
    });
    ancestors.delete(value);
    return valid;
  }
  function utf8Size(value) {
    let size = 0;
    for (const character of value) {
      const code = character.codePointAt(0);
      size += code <= 127 ? 1 : code <= 2047 ? 2 : code <= 65535 ? 3 : 4;
      if (size > MAX_LOCAL_SAVE_BYTES) return size;
    }
    return size;
  }
  function createLocalSaveRepository(storage2, {
    namespace = "anheli-game",
    schemaVersion = 1,
    validate = () => true,
    now = Date.now
  } = {}) {
    if (!storage2 || typeof storage2.getItem !== "function" || typeof storage2.setItem !== "function" || typeof namespace !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(namespace) || !Number.isSafeInteger(schemaVersion) || schemaVersion < 1 || typeof validate !== "function" || typeof now !== "function") throw new TypeError("Invalid local save repository options");
    const key = `${namespace}:save`;
    const receipt = (envelope) => ({
      ok: true,
      state: envelope.state,
      revision: envelope.revision,
      savedAt: envelope.savedAt,
      source: "local",
      cloudSynced: false
    });
    function load() {
      let raw;
      try {
        raw = storage2.getItem(key);
      } catch {
        return fail("SAVE_READ_FAILED");
      }
      if (raw === null || raw === void 0) return { ok: true, state: null, revision: 0, savedAt: null, source: "empty", cloudSynced: false };
      if (typeof raw !== "string") return fail("SAVE_CORRUPT");
      if (utf8Size(raw) > MAX_LOCAL_SAVE_BYTES) return fail("SAVE_TOO_LARGE");
      try {
        const envelope = JSON.parse(raw);
        if (!plain(envelope) || !Number.isSafeInteger(envelope.formatVersion) || envelope.formatVersion < 1 || !Number.isSafeInteger(envelope.schemaVersion) || envelope.schemaVersion < 1) return fail("SAVE_CORRUPT");
        if (envelope.formatVersion !== FORMAT_VERSION || envelope.schemaVersion !== schemaVersion) return fail("SAVE_UNSUPPORTED");
        if (Object.keys(envelope).length !== 5 || !Object.hasOwn(envelope, "state") || !Number.isSafeInteger(envelope.revision) || envelope.revision < 1 || !Number.isSafeInteger(envelope.savedAt) || envelope.savedAt < 0 || !jsonData(envelope.state) || validate(envelope.state) !== true) return fail("SAVE_CORRUPT");
        return receipt(envelope);
      } catch {
        return fail("SAVE_CORRUPT");
      }
    }
    function save(state, { expectedRevision } = {}) {
      if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= Number.MAX_SAFE_INTEGER) return fail("SAVE_INVALID_REVISION");
      const existing = load();
      if (!existing.ok) return existing;
      if (existing.revision !== expectedRevision) return fail("SAVE_CONFLICT");
      let snapshot2;
      try {
        if (!jsonData(state)) return fail("SAVE_INVALID_STATE");
        snapshot2 = JSON.parse(JSON.stringify(state));
        if (validate(snapshot2) !== true || !jsonData(snapshot2)) return fail("SAVE_INVALID_STATE");
      } catch {
        return fail("SAVE_INVALID_STATE");
      }
      let savedAt;
      try {
        savedAt = now();
      } catch {
        return fail("SAVE_INVALID_TIME");
      }
      if (!Number.isSafeInteger(savedAt) || savedAt < 0) return fail("SAVE_INVALID_TIME");
      const envelope = { formatVersion: FORMAT_VERSION, schemaVersion, revision: existing.revision + 1, savedAt, state: snapshot2 };
      const serialized = JSON.stringify(envelope);
      if (utf8Size(serialized) > MAX_LOCAL_SAVE_BYTES) return fail("SAVE_TOO_LARGE");
      try {
        storage2.setItem(key, serialized);
      } catch {
        return fail("SAVE_WRITE_FAILED");
      }
      return receipt(envelope);
    }
    return Object.freeze({ load, save });
  }

  // src/open-world/fusion-progress.js
  var import_houses = __toESM(require_houses(), 1);
  var import_avatar = __toESM(require_avatar(), 1);

  // src/open-world/fusion-map-layout.js
  var import_ruili_map_data = __toESM(require_ruili_map_data(), 1);
  var FUSION_MAP_VERSION = "ruili-20261117-160u";
  var clone = (value) => JSON.parse(JSON.stringify(value));
  var finitePoint = (point2) => point2 && Number.isFinite(point2.x) && Number.isFinite(point2.z);
  var compact = (name) => String(name || "").replace(/\s/g, "");
  var PLACE_IDS = {
    "\u745E\u4E3D\uFF08\u52D0\u536F\uFF09": "mengmao",
    "\u59D0\u52D2\u91D1\u5854": "jiele-pagoda",
    "\u5F04\u83AB\u6E56": "nongmo-lake",
    "\u59D0\u544A": "jiegao",
    "\u7579\u753A": "wanding",
    "\u5F04\u5C9B": "nongdao",
    "\u83AB\u91CC\u7011\u5E03": "moli-waterfall",
    "\u72EC\u6811\u6210\u6797": "single-tree-forest",
    "\u83AB\u91CC\u6E29\u6CC9": "moli-hot-spring",
    "\u96E8\u6797\u7011\u5E03": "rainforest-waterfall",
    "\u59D0\u544A\u6865\xB7\u53E4\u6E21": "jiegao-crossing",
    "\u558A\u6C99": "hansha",
    "\u4E00\u5BE8\u4E24\u56FD": "one-village-two-countries",
    "\u5927\u7B49\u558A": "dadenghan",
    "\u6E56\u7554": "hupan",
    "\u6E56\u5357": "hunan",
    "\u5854\u4E0B": "taxia",
    "\u5854\u9E93": "talu",
    "\u6C5F\u7554": "jiangpan",
    "\u5F04\u5C9B\u6C5F\u7554": "nongdao-jiangpan",
    "\u6CB3\u8C37": "hegu",
    "\u4E0A\u6CB3\u8C37": "shanghegu",
    "\u575D\u7530": "batian",
    "\u83AB\u91CC\u5C71\u9E93": "moli-foothill",
    "\u8292\u4EE4": "mangling"
  };
  var RIVER_IDS = { "\u745E\u4E3D\u6C5F": "ruili-river", "\u5357\u5B9B\u6CB3": "nanwan-river", "\u56E2\u7ED3\u5927\u6C9F": "tuanjie-ditch", "\u83AB\u91CC\u6CB3": "moli-river" };
  var ZONE_IDS = {
    "\u52D0\u536F\u575D\u5B50": "mengmao-basin",
    "\u5317\u90E8\u5C71\u5730": "north-mountains",
    "\u83AB\u91CC\u5C71": "moli-mountain",
    "\u83AB\u91CC\u96E8\u6797": "moli-rainforest",
    "\u91D1\u5854\u5C71": "jiele-hill",
    "\u6C5F\u5357\u5C71\u5730\uFF08\u5BF9\u5CB8\uFF09": "south-bank-mountains",
    "\u897F\u90E8\u6797\u5730": "west-forest",
    "\u4E1C\u90E8\u6797\u5730": "east-forest",
    "\u897F\u5317\u4E18\u9675": "northwest-hills"
  };
  var ROAD_IDS = {
    "east-road": "east-trail",
    "west-river-road": "west-riverside",
    "jiegan-road": "jie-gao-road",
    "hupan-road": "hupan-village-road",
    "mangling-road": "mangling-village-road",
    "nongdao-river-road": "nongdao-jiangpan-road"
  };
  var REFERENCE_IDS = {
    "\u96C6\u5E02": "market",
    "\u5927\u5385": "hall",
    "\u6C34\u6676": "crystal",
    "\u59D0\u52D2\u91D1\u5854": "jiele-pagoda",
    "\u5F04\u83AB\u6E56": "nongmo-lake",
    "\u72EC\u6811\u6210\u6797": "single-tree-forest",
    "\u6E56\u7554\u6751\u539F\u70B9": "hupan-origin",
    "\u745E\u4E3D\u6E21\u53E3": "ruili-ferry"
  };
  function createFusionMapLayout(source2 = import_ruili_map_data.default) {
    const map = clone(source2);
    const assignIds = (items, names, prefix) => items.map((item) => {
      const id = names[compact(item.name)] || item.id;
      if (!id) throw new Error(`Unmapped ${prefix}: ${item.name}`);
      return { ...item, id };
    });
    map.places = assignIds(map.places, PLACE_IDS, "place");
    map.rivers = assignIds(map.rivers, RIVER_IDS, "river");
    map.terrainZones = assignIds(map.terrainZones, ZONE_IDS, "terrain");
    map.referenceAnchors = assignIds(map.referenceAnchors, REFERENCE_IDS, "reference");
    map.waterBodies = map.waterBodies.map((water) => ({ ...water, id: PLACE_IDS[compact(water.name)] || water.id, shape: water.shape || "ellipse" }));
    map.roads = map.roads.map((road) => ({
      ...road,
      sourceId: road.id,
      id: ROAD_IDS[road.id] || road.id,
      ends: (road.ends || []).map((end, i) => typeof end === "string" ? { at: clone(road.points[i === 0 ? 0 : road.points.length - 1]), label: end } : end)
    }));
    map.meta = { ...map.meta, id: FUSION_MAP_VERSION, name: map.meta.name || map.meta.title, unitsPerKilometre: 160 };
    const elements = Object.fromEntries(map.elements.map((element) => [element.id, element]));
    for (const id of ["mianmian-pasture", "reserved-homestead", "shansi-temple"]) {
      if (!elements[id]) throw new Error(`Missing RuiLi anchor: ${id}`);
    }
    const pen = clone(elements["mianmian-pasture"].center);
    const home = clone(elements["reserved-homestead"].center);
    const jiele = clone(elements["shansi-temple"].landmark);
    const temple = { x: -470, z: -35 };
    const spawn = { x: (elements["mianmian-pasture"].bounds.maxX + elements["reserved-homestead"].bounds.minX) / 2, z: 76 };
    return { id: FUSION_MAP_VERSION, map, elements, anchors: { pen, home, jiele, temple, spawn } };
  }
  var FUSION_MAP_LAYOUT = createFusionMapLayout();
  var LEGACY_ANCHORS = [
    ["home", -76, -8, -518, 48],
    ["pen", -118, -2, -560, 48],
    ["temple", -50, -65, -470, -35],
    ["jiele", 152, -118, 280, -320],
    ["mengmao", 0, 2, 0, 0],
    ["lake", -144, 60, -560, 120],
    ["jiegao", 16, 246, 60, 340],
    ["wanding", 648, 58, 3840, 160],
    ["nongdao", -560, 150, -2400, 300],
    ["moli", 430, -260, 1700, -1500],
    ["single-tree", 128, 26, 1300, 420],
    ["hot-spring", 452, -238, 1850, -1380],
    ["rainforest", -158, -118, -800, -700],
    ["hansha", -280, 118, -1280, 220],
    ["one-village", -380, 132, -1760, 260],
    ["dadenghan", -470, 140, -2080, 280],
    ["hupan", -64, 66, -500, 84],
    ["hunan", -210, 130, -560, 178],
    ["taxia", 66, -52, 280, -255],
    ["talu", 196, -72, 430, -310],
    ["jiangpan", -336, 92, -900, 205],
    ["nongdao-jiangpan", -500, 108, -2250, 272],
    ["hegu", -48, -140, 320, -350],
    ["shanghegu", 120, -300, 480, -1100],
    ["batian", 300, 60, 1100, 60],
    ["moli-foothill", 300, -190, 950, -780],
    ["mangling", 190, 92, 450, -55]
  ];
  function mapLegacyFusionPoint(point2) {
    if (!finitePoint(point2)) throw new TypeError("Legacy map point must be finite");
    const nearest = LEGACY_ANCHORS.map((anchor) => ({ anchor, distance: Math.hypot(point2.x - anchor[1], point2.z - anchor[2]) })).sort((a, b) => a.distance - b.distance).slice(0, 4);
    if (nearest[0].distance < 12) {
      const a = nearest[0].anchor;
      return { x: point2.x + a[3] - a[1], z: point2.z + a[4] - a[2] };
    }
    let dx = 0, dz = 0, total = 0;
    for (const { anchor: a, distance } of nearest) {
      const weight = 1 / (distance * distance);
      dx += (a[3] - a[1]) * weight;
      dz += (a[4] - a[2]) * weight;
      total += weight;
    }
    return { x: point2.x + dx / total, z: point2.z + dz / total };
  }
  function migrationError(code) {
    const error = new Error(code);
    error.code = code;
    return error;
  }
  function accepted(result2) {
    return result2 === true || result2?.ok === true;
  }
  function translate(point2, delta) {
    return { ...point2, x: point2.x + delta.x, z: point2.z + delta.z };
  }
  function migrateFusionMapState(state, { isSafePoint, checkPlacement } = {}) {
    if (!state || state.version !== 1) throw migrationError("FUSION_MAP_UNSUPPORTED_STATE");
    const next = clone(state);
    if (state.mapVersion === FUSION_MAP_VERSION) return next;
    if (state.mapVersion != null) throw migrationError("FUSION_MAP_UNSUPPORTED_VERSION");
    if (!finitePoint(state.player) || state.home && !finitePoint(state.home)) throw migrationError("FUSION_MAP_INVALID_POSITION");
    let homeDelta = null;
    if (state.home) {
      const inReserved = state.home.x >= -91 && state.home.x <= -61 && state.home.z >= -24 && state.home.z <= 8;
      const home = inReserved ? { x: state.home.x - 442, z: state.home.z + 56 } : mapLegacyFusionPoint(state.home);
      if (checkPlacement && !accepted(checkPlacement(home))) throw migrationError("FUSION_MAP_HOME_BLOCKED");
      homeDelta = { x: home.x - state.home.x, z: home.z - state.home.z };
      next.home = translate(state.home, homeDelta);
    }
    const p = state.player;
    let mappedPlayer;
    if (homeDelta && Math.hypot(p.x - state.home.x, p.z - state.home.z) <= 38) mappedPlayer = translate(p, homeDelta);
    else {
      const local = LEGACY_ANCHORS.slice(1, 4).find((a) => Math.hypot(p.x - a[1], p.z - a[2]) <= (a[0] === "pen" ? 30 : a[0] === "jiele" ? 35 : 24));
      mappedPlayer = local ? translate(p, { x: local[3] - local[1], z: local[4] - local[2] }) : { ...p, ...mapLegacyFusionPoint(p) };
    }
    if (isSafePoint && !accepted(isSafePoint(mappedPlayer))) throw migrationError("FUSION_MAP_POSITION_BLOCKED");
    next.player = mappedPlayer;
    next.sheep = (state.sheep || []).map((sheep) => {
      if (!finitePoint(sheep)) throw migrationError("FUSION_MAP_INVALID_POSITION");
      const numeric = typeof sheep.id === "number" ? sheep.id : /^sheep-\d+$/.test(sheep.id) ? Number(sheep.id.slice(6)) : NaN;
      if (numeric >= 0 && numeric < 11) return translate(sheep, { x: -442, z: 50 });
      if (numeric >= 11 && homeDelta) return translate(sheep, homeDelta);
      return { ...sheep, ...mapLegacyFusionPoint(sheep) };
    });
    next.mapVersion = FUSION_MAP_VERSION;
    return next;
  }

  // src/open-world/fusion-progress.js
  var FUSION_SAVE_NAMESPACE = "anheli-ruili-fusion-v1";
  var FUSION_SAVE_KEY = `${FUSION_SAVE_NAMESPACE}:save`;
  var HOME = import_preview_economy.default.HOME;
  var MAP_BOUNDS = Object.freeze(FUSION_MAP_LAYOUT.map.bounds);
  var HATS = /* @__PURE__ */ new Set(["none", "straw", "knit", "flower", "party", "shell", "scarf", "bell"]);
  var HOUSE_STYLE_IDS = new Set(import_houses.default.STYLES.map((style2) => style2.id));
  var STATE_KEYS = ["version", "name", "coins", "supplyClaimed", "player", "home", "sheep", "temple"];
  var OPTIONAL_STATE_KEYS = ["houseAppearance", "avatarAppearance", "mapVersion"];
  var AVATAR_OPTIONS = Object.fromEntries(Object.entries(import_avatar.default.catalog()).map(([key, options]) => [key, new Set(options.map((option) => option.id))]));
  var AVATAR_KEYS = Object.keys(AVATAR_OPTIONS);
  var clone2 = (value) => JSON.parse(JSON.stringify(value));
  var plain2 = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
  var exact = (value, keys) => plain2(value) && Reflect.ownKeys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
  var count = (value) => Number.isSafeInteger(value) && value >= 0;
  var time = (value) => count(value);
  var text = (value, length, required = false) => typeof value === "string" && Array.from(value).length <= length && (!required || value.trim().length > 0) && !/[\x00-\x1f\x7f]/.test(value);
  var point = (value) => plain2(value) && Number.isFinite(value.x) && Number.isFinite(value.z) && value.x >= MAP_BOUNDS.minX && value.x <= MAP_BOUNDS.maxX && value.z >= MAP_BOUNDS.minZ && value.z <= MAP_BOUNDS.maxZ;
  var sheepId = (value) => Number.isSafeInteger(value) && value >= 0 && value < 64 || typeof value === "string" && /^sheep-\d{4}$/.test(value);
  var failure = (code, message) => ({ ok: false, error: { code, message } });
  var reject = (message) => failure("FUSION_ACTION_BLOCKED", message);
  function defaultState() {
    return {
      version: 1,
      name: "",
      coins: import_preview_economy.default.initialCoins,
      supplyClaimed: false,
      player: { x: -97, z: 20, heading: 0 },
      home: null,
      sheep: [],
      temple: { bow: 0, beads: 0, fishCount: 0, knots: 0 },
      houseAppearance: null,
      avatarAppearance: null
    };
  }
  function validAvatarAppearance(value) {
    return exact(value, AVATAR_KEYS) && AVATAR_KEYS.every((key) => AVATAR_OPTIONS[key].has(value[key]));
  }
  function validHouseAppearance(value) {
    return exact(value, ["styleId", "tier", "seed"]) && HOUSE_STYLE_IDS.has(value.styleId) && Number.isInteger(value.tier) && value.tier >= 0 && value.tier <= 2 && text(value.seed, 80) && !/\p{Cc}/u.test(value.seed);
  }
  function validSheep(value) {
    return exact(value, ["id", "name", "color", "hat", "mood", "story", "x", "z"]) && sheepId(value.id) && text(value.name, 6, true) && text(value.story, 80) && Number.isInteger(value.color) && value.color >= 0 && value.color <= 6 && HATS.has(value.hat) && Number.isInteger(value.mood) && value.mood >= 0 && value.mood <= 5 && point(value);
  }
  function validTemple(value) {
    return exact(value, ["bow", "beads", "fishCount", "knots"]) && Object.values(value).every(count);
  }
  function validHome(value) {
    return exact(value, ["x", "z", "hut", "bamboo", "field", "crop", "plantedAt", "readyAt", "animals", "produceAt", "basket"]) && point(value) && typeof value.hut === "boolean" && typeof value.bamboo === "boolean" && typeof value.field === "boolean" && (!value.bamboo || value.hut) && (!value.field || value.hut) && [null, "carrot"].includes(value.crop) && time(value.plantedAt) && time(value.readyAt) && (value.crop === null ? value.plantedAt === 0 && value.readyAt === 0 : value.field && value.readyAt - value.plantedAt === HOME.CARROT_GROW_SEC * 1e3) && Number.isInteger(value.animals) && value.animals >= 0 && value.animals <= 16 && (!value.animals || value.hut) && time(value.produceAt) && (!value.animals ? value.produceAt === 0 : true) && exact(value.basket, ["carrot", "wool"]) && count(value.basket.carrot) && count(value.basket.wool);
  }
  function validateState(value) {
    return plain2(value) && exact(value, [...STATE_KEYS, ...OPTIONAL_STATE_KEYS.filter((key) => Object.hasOwn(value, key))]) && value.version === 1 && text(value.name, 12) && count(value.coins) && (!Object.hasOwn(value, "mapVersion") || value.mapVersion === FUSION_MAP_VERSION) && typeof value.supplyClaimed === "boolean" && exact(value.player, ["x", "z", "heading"]) && point(value.player) && Number.isFinite(value.player.heading) && (value.home === null || validHome(value.home)) && Array.isArray(value.sheep) && value.sheep.length <= 64 && value.sheep.every(validSheep) && new Set(value.sheep.map((s) => `${typeof s.id}:${s.id}`)).size === value.sheep.length && validTemple(value.temple) && (!Object.hasOwn(value, "houseAppearance") || value.houseAppearance === null || value.home?.hut === true && validHouseAppearance(value.houseAppearance)) && (!Object.hasOwn(value, "avatarAppearance") || value.avatarAppearance === null || text(value.name, 12, true) && validAvatarAppearance(value.avatarAppearance));
  }
  function emptyHome(position) {
    return {
      x: position.x,
      z: position.z,
      hut: false,
      bamboo: false,
      field: false,
      crop: null,
      plantedAt: 0,
      readyAt: 0,
      animals: 0,
      produceAt: 0,
      basket: { carrot: 0, wool: 0 }
    };
  }
  function errorMessage(error) {
    const messages = {
      SAVE_READ_FAILED: "\u8BD5\u73A9\u5B58\u6863\u65E0\u6CD5\u8BFB\u53D6\uFF0C\u539F\u6570\u636E\u5DF2\u4FDD\u7559\u3002",
      SAVE_WRITE_FAILED: "\u8FDB\u5EA6\u672A\u80FD\u4FDD\u5B58\uFF0C\u672C\u6B21\u64CD\u4F5C\u5DF2\u64A4\u56DE\uFF0C\u8BF7\u91CD\u8BD5\u3002",
      SAVE_CORRUPT: "\u8BD5\u73A9\u5B58\u6863\u5DF2\u635F\u574F\uFF0C\u539F\u6570\u636E\u5DF2\u4FDD\u7559\uFF0C\u5F53\u524D\u7981\u6B62\u8986\u76D6\u3002",
      SAVE_UNSUPPORTED: "\u8FD9\u4E2A\u8BD5\u73A9\u5B58\u6863\u6765\u81EA\u5176\u4ED6\u7248\u672C\uFF0C\u539F\u6570\u636E\u5DF2\u4FDD\u7559\u3002",
      SAVE_CONFLICT: "\u5176\u4ED6\u9875\u9762\u5DF2\u66F4\u65B0\u8BD5\u73A9\u8FDB\u5EA6\uFF0C\u8BF7\u5237\u65B0\u540E\u518D\u64CD\u4F5C\u3002",
      SAVE_INVALID_STATE: "\u8FDB\u5EA6\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u672C\u6B21\u64CD\u4F5C\u5DF2\u64A4\u56DE\u3002",
      SAVE_INVALID_TIME: "\u8BBE\u5907\u65F6\u95F4\u65E0\u6548\uFF0C\u672C\u6B21\u64CD\u4F5C\u672A\u4FDD\u5B58\u3002"
    };
    return { ...error, message: messages[error.code] || error.message || "\u672C\u6B21\u8FDB\u5EA6\u672A\u4FDD\u5B58\u3002" };
  }
  function createFusionProgress(storage2, { now = Date.now, checkPlacement = () => ({ ok: true }), mapLayout = false } = {}) {
    const repository = createLocalSaveRepository(storage2, { namespace: FUSION_SAVE_NAMESPACE, validate: validateState, now });
    const loaded = repository.load();
    let state = loaded.ok && loaded.state !== null ? clone2(loaded.state) : defaultState();
    for (const key of ["houseAppearance", "avatarAppearance"]) if (!Object.hasOwn(state, key)) state[key] = null;
    let revision = loaded.ok ? loaded.revision : 0;
    let blocked = loaded.ok ? null : errorMessage(loaded.error);
    if (mapLayout && !blocked) {
      try {
        if (loaded.state) state = migrateFusionMapState(state, { checkPlacement });
        else {
          state.mapVersion = FUSION_MAP_VERSION;
          state.player = { ...FUSION_MAP_LAYOUT.anchors.spawn, heading: 0 };
        }
      } catch (error) {
        blocked = { code: error.code || "FUSION_MAP_MIGRATION_FAILED", message: "\u65E7\u5BB6\u56ED\u5728\u65B0\u5730\u56FE\u4E2D\u9700\u8981\u91CD\u65B0\u6838\u5BF9\u4F4D\u7F6E\uFF0C\u539F\u5B58\u6863\u5DF2\u4FDD\u7559\uFF0C\u6682\u4E0D\u8986\u76D6\u3002" };
      }
    }
    let lastError = blocked, busy = false;
    function transact(mutator) {
      if (blocked) return { ok: false, error: blocked };
      if (busy) return failure("FUSION_BUSY", "\u4E0A\u4E00\u9879\u8FDB\u5EA6\u6B63\u5728\u4FDD\u5B58\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002");
      busy = true;
      const next = clone2(state);
      try {
        const result2 = mutator(next);
        if (result2?.ok === false) return result2;
        if (result2?.then) return failure("FUSION_ASYNC_MUTATION", "\u8BD5\u73A9\u8FDB\u5EA6\u64CD\u4F5C\u5FC5\u987B\u540C\u6B65\u5B8C\u6210\u3002");
        const saved = repository.save(next, { expectedRevision: revision });
        if (!saved.ok) {
          lastError = errorMessage(saved.error);
          return { ok: false, error: lastError };
        }
        for (const key of Object.keys(state)) delete state[key];
        Object.assign(state, clone2(saved.state));
        revision = saved.revision;
        lastError = null;
        return { ok: true, ...result2 };
      } catch {
        lastError = { code: "FUSION_UPDATE_FAILED", message: "\u672C\u6B21\u8FDB\u5EA6\u672A\u4FDD\u5B58\uFF0C\u5DF2\u6709\u8FDB\u5EA6\u6CA1\u6709\u6539\u53D8\u3002" };
        return { ok: false, error: lastError };
      } finally {
        busy = false;
      }
    }
    function readNow() {
      const value = now();
      if (!time(value)) throw new TypeError("Invalid game clock");
      return value;
    }
    function collectWool(home, at) {
      if (!home.animals) return 0;
      const interval = HOME.PRODUCE_INTERVAL.sheep * 1e3;
      const cycles = Math.max(0, Math.floor((at - home.produceAt) / interval));
      const wool = Math.min(cycles, HOME.PRODUCE_CAP) * home.animals;
      if (wool) {
        home.basket.wool += wool;
        home.produceAt = cycles >= HOME.PRODUCE_CAP ? at : home.produceAt + cycles * interval;
      }
      return wool;
    }
    return {
      get state() {
        return state;
      },
      get error() {
        return lastError;
      },
      get revision() {
        return revision;
      },
      register(name) {
        if (typeof name !== "string" || !text(name.trim(), 12, true)) return reject("\u540D\u5B57\u8BF7\u586B\u5199 1\u201312 \u4E2A\u5B57\u3002");
        return transact((next) => {
          next.name = name.trim();
          return { msg: "\u6B22\u8FCE\u6765\u5230\u5B89\u548C\u91CC\uFF0C" + next.name };
        });
      },
      settle(position) {
        if (!exact(position, ["x", "z"]) || !point(position)) return reject("\u8BF7\u9009\u62E9\u745E\u4E3D\u5730\u56FE\u8303\u56F4\u5185\u7684\u7A7A\u5730\u3002");
        let legal;
        try {
          legal = checkPlacement({ x: position.x, z: position.z });
        } catch {
          return reject("\u8FD9\u5757\u5730\u6682\u65F6\u65E0\u6CD5\u786E\u8BA4\uFF0C\u8BF7\u91CD\u65B0\u9009\u5740\u3002");
        }
        if (legal?.ok !== true) return reject(legal?.reason || "\u8FD9\u91CC\u6682\u65F6\u4E0D\u80FD\u5B89\u5BB6\u3002");
        return transact((next) => {
          if (!next.name) return reject("\u5148\u7ED9\u81EA\u5DF1\u53D6\u4E2A\u540D\u5B57\uFF0C\u518D\u5B89\u5BB6\u5427\u3002");
          const moving = next.home !== null;
          if (!moving && next.coins < HOME.CUSTOM_PLOT_PRICE) return reject("\u5B89\u5E01\u4E0D\u591F\uFF0C\u9996\u6B21\u5B89\u5BB6\u9700\u8981 " + HOME.CUSTOM_PLOT_PRICE + " \u5B89\u5E01\u3002");
          if (moving) {
            next.home.x = position.x;
            next.home.z = position.z;
          } else {
            next.coins -= HOME.CUSTOM_PLOT_PRICE;
            next.home = emptyHome(position);
          }
          return { msg: moving ? "\u5BB6\u642C\u597D\u4E86\uFF0C\u5BB6\u5F53\u90FD\u5728\u3002" : "\u8FD9\u7247\u8349\u5730\uFF0C\u4ECA\u540E\u5C31\u662F\u4F60\u7684\u5BB6\u4E86\u3002" };
        });
      },
      chooseHouse(styleId, tier, seed = state.name) {
        const appearance = { styleId, tier, seed };
        if (!validHouseAppearance(appearance)) return reject("\u623F\u578B\u3001\u5C42\u7EA7\u6216\u5916\u89C2\u79CD\u5B50\u6CA1\u6709\u901A\u8FC7\u6821\u9A8C\u3002");
        return transact((next) => {
          if (next.home?.hut !== true) return reject("\u5148\u5B89\u5BB6\u5E76\u642D\u597D\u8349\u68DA\uFF0C\u518D\u8BD5\u88C5\u623F\u578B\u5427\u3002");
          next.houseAppearance = appearance;
          return { msg: "\u623F\u578B\u5DF2\u6362\u597D\uFF0C\u672C\u6B21\u514D\u8D39\u8BD5\u88C5\u3002" };
        });
      },
      chooseAvatar(desc) {
        if (!validAvatarAppearance(desc)) return reject("\u4EBA\u7269\u5916\u89C2\u5B57\u6BB5\u6216\u9009\u9879\u6CA1\u6709\u901A\u8FC7\u6821\u9A8C\u3002");
        return transact((next) => {
          if (!text(next.name, 12, true)) return reject("\u5148\u7ED9\u81EA\u5DF1\u53D6\u4E2A\u540D\u5B57\uFF0C\u518D\u9009\u62E9\u4EBA\u7269\u5916\u89C2\u5427\u3002");
          next.avatarAppearance = clone2(desc);
          return { msg: "\u4EBA\u7269\u5916\u89C2\u5DF2\u6362\u597D\uFF0C\u672C\u6B21\u514D\u8D39\u8BD5\u88C5\u3002" };
        });
      },
      action(id) {
        return transact((next) => {
          if (id === "supply") {
            if (next.supplyClaimed) return reject("\u8FD9\u4EFD\u8BD5\u73A9\u8865\u7ED9\u5DF2\u7ECF\u9886\u8FC7\u4E86\u3002");
            next.coins += import_preview_economy.default.trialSupplyCoins;
            next.supplyClaimed = true;
            return { msg: "\u5DF2\u9886\u53D6\u4E00\u6B21\u514D\u8D39\u8BD5\u73A9\u8865\u7ED9\uFF0C+" + import_preview_economy.default.trialSupplyCoins + " \u5B89\u5E01\u3002" };
          }
          const home = next.home;
          if (!home) return reject("\u5148\u5728\u559C\u6B22\u7684\u7A7A\u5730\u5B89\u5BB6\u5427\u3002");
          if (id === "hut") {
            if (home.hut) return reject("\u8349\u68DA\u5DF2\u7ECF\u642D\u597D\u4E86\u3002");
            home.hut = true;
            return { msg: "\u8349\u68DA\u642D\u597D\u4E86\uFF0C\u4ECA\u665A\u6709\u4E86\u843D\u811A\u5904\u3002" };
          }
          if (!home.hut) return reject("\u5148\u514D\u8D39\u642D\u4E00\u5EA7\u8349\u68DA\u5427\u3002");
          if (id === "field") {
            if (home.field) return reject("\u83DC\u5730\u5DF2\u7ECF\u5F00\u597D\u4E86\u3002");
            home.field = true;
            return { msg: "\u56DB\u7566\u83DC\u5730\u5F00\u597D\u4E86\u3002" };
          }
          if (id === "plant") {
            if (!home.field) return reject("\u5148\u5F00\u597D\u83DC\u5730\u518D\u64AD\u79CD\u3002");
            if (home.crop) return reject("\u5730\u91CC\u7684\u841D\u535C\u8FD8\u5728\uFF0C\u5148\u6536\u83B7\u8FD9\u4E00\u5B63\u5427\u3002");
            const price = HOME.CARROT_SEED_PER_BED * HOME.BEDS;
            if (next.coins < price) return reject("\u79CD\u5B50\u9700\u8981 " + price + " \u5B89\u5E01\u3002");
            const at = readNow();
            next.coins -= price;
            home.crop = "carrot";
            home.plantedAt = at;
            home.readyAt = at + HOME.CARROT_GROW_SEC * 1e3;
            return { msg: "\u79CD\u4E0B\u841D\u535C\uFF0C" + HOME.CARROT_GROW_SEC + " \u79D2\u540E\u56DE\u6765\u770B\u770B\u3002" };
          }
          if (id === "harvest") {
            if (!home.crop) return reject("\u5730\u91CC\u8FD8\u6CA1\u6709\u6210\u719F\u7684\u4F5C\u7269\u3002");
            if (readNow() < home.readyAt) return reject("\u841D\u535C\u8FD8\u5728\u957F\uFF0C\u6162\u6162\u6765\u3002");
            const amount = HOME.BEDS * HOME.CARROT_YIELD_PER_BED;
            home.basket.carrot += amount;
            home.crop = null;
            home.plantedAt = 0;
            home.readyAt = 0;
            return { msg: "\u6536\u597D\u4E86 " + amount + " \u6839\u841D\u535C\u3002" };
          }
          if (id === "sheep") {
            if (home.animals >= 16) return reject("\u9662\u5B50\u91CC\u7684\u5C0F\u7F8A\u5DF2\u7ECF\u5F88\u591A\u4E86\uFF0C\u5148\u966A\u966A\u5B83\u4EEC\u5427\u3002");
            if (next.coins < HOME.ANIMAL_PRICE.sheep) return reject("\u9886\u517B\u5C0F\u7F8A\u9700\u8981 " + HOME.ANIMAL_PRICE.sheep + " \u5B89\u5E01\u3002");
            const at = readNow();
            collectWool(home, at);
            home.animals += 1;
            home.produceAt = at;
            next.coins -= HOME.ANIMAL_PRICE.sheep;
            return { msg: "\u5C0F\u7F8A\u6765\u5BB6\u91CC\u4E86\uFF0C\u8BB0\u5F97\u5E38\u6765\u966A\u5B83\u3002" };
          }
          if (id === "collect") {
            const amount = collectWool(home, readNow());
            return amount ? { msg: "\u628A " + amount + " \u4EFD\u7F8A\u6BDB\u6536\u8FDB\u4E86\u80CC\u7BD3\u3002" } : reject("\u8FD8\u6CA1\u6709\u65B0\u7F8A\u6BDB\uFF0C\u6162\u6162\u7B49\u4E00\u4F1A\u513F\u3002");
          }
          if (id === "sell") {
            const amount = home.basket.carrot * HOME.CARROT_SELL + home.basket.wool * HOME.PRODUCE_SELL.wool;
            if (!amount) return reject("\u80CC\u7BD3\u8FD8\u662F\u7A7A\u7684\uFF0C\u5148\u53BB\u6536\u83B7\u5427\u3002");
            next.coins += amount;
            home.basket.carrot = 0;
            home.basket.wool = 0;
            return { msg: "\u5356\u51FA\u4E86\u80CC\u7BD3\u91CC\u7684\u6536\u83B7\uFF0C+" + amount + " \u5B89\u5E01\u3002", earned: amount };
          }
          if (id === "bamboo") {
            if (home.bamboo) return reject("\u7AF9\u697C\u5DF2\u7ECF\u5EFA\u597D\u4E86\u3002");
            if (next.coins < HOME.BAMBOO_PRICE) return reject("\u7AF9\u697C\u9700\u8981 " + HOME.BAMBOO_PRICE + " \u5B89\u5E01\u3002");
            next.coins -= HOME.BAMBOO_PRICE;
            home.bamboo = true;
            return { msg: "\u7AF9\u697C\u5EFA\u597D\u4E86\uFF0C\u6162\u6162\u628A\u5B83\u4F4F\u6210\u5BB6\u3002" };
          }
          return reject("\u6682\u65F6\u6CA1\u6709\u8FD9\u9879\u64CD\u4F5C\u3002");
        });
      },
      saveLocation(position, heading = state.player.heading) {
        if (!exact(position, ["x", "z"]) || !point(position) || !Number.isFinite(heading)) return reject("\u4EBA\u7269\u4F4D\u7F6E\u6CA1\u6709\u901A\u8FC7\u6821\u9A8C\u3002");
        return transact((next) => {
          next.player = { x: position.x, z: position.z, heading };
          return {};
        });
      },
      saveSheep(array) {
        if (!Array.isArray(array) || array.length > 64) return reject("\u5C0F\u7F8A\u8D44\u6599\u6CA1\u6709\u901A\u8FC7\u6821\u9A8C\u3002");
        const normalized = array.map((s) => plain2(s) ? { id: s.id, name: s.name, color: s.color ?? s.ci, hat: s.hat, mood: s.mood, story: s.story, x: s.x, z: s.z } : null);
        if (!normalized.every(validSheep) || new Set(normalized.map((s) => `${typeof s.id}:${s.id}`)).size !== normalized.length) return reject("\u5C0F\u7F8A\u540D\u5B57\u3001\u5916\u89C2\u6216\u4F4D\u7F6E\u6CA1\u6709\u901A\u8FC7\u6821\u9A8C\u3002");
        const identities = new Set(normalized.map((s) => `${typeof s.id}:${s.id}`));
        if (state.sheep.length) {
          const previous = new Set(state.sheep.map((s) => `${typeof s.id}:${s.id}`));
          if (state.sheep.some((s) => !identities.has(`${typeof s.id}:${s.id}`))) return reject("\u5DF2\u6709\u5C0F\u7F8A\u8EAB\u4EFD\u4E0D\u80FD\u5728\u4FDD\u5B58\u65F6\u5220\u9664\u6216\u66FF\u6362\u3002");
          const added = normalized.filter((s) => !previous.has(`${typeof s.id}:${s.id}`));
          if (added.some((s) => !Number.isInteger(s.id) || s.id < 11 || s.id > 26)) return reject("\u53EA\u80FD\u8865\u5165\u9884\u7559\u7684\u81EA\u5BB6\u5C0F\u7F8A\u8D44\u6599\u4F4D\u3002");
        }
        return transact((next) => {
          next.sheep = clone2(normalized);
          return {};
        });
      },
      saveTemple(value) {
        if (!validTemple(value)) return reject("\u5BFA\u9662\u8BB0\u5F55\u6CA1\u6709\u901A\u8FC7\u6821\u9A8C\u3002");
        return transact((next) => {
          next.temple = clone2(value);
          return {};
        });
      }
    };
  }

  // src/economy-telemetry.js
  var ECONOMY_TELEMETRY_KEY = "anheli-economy-telemetry-v1";
  var FAUCET_SOURCES = Object.freeze(["login", "online", "business", "hunt", "activity"]);
  var SINK_DESTINATIONS = Object.freeze(["land", "animal", "seed", "horse", "other"]);
  var MAX_DAYS = 180;
  var MAX_EVENTS = 5e3;
  var MAX_OUTBOX = 1e3;
  var MAX_HEARTBEAT_MS = 3e4;
  var DAY_MS = 864e5;
  var CHINA_OFFSET_MS = 8 * 60 * 60 * 1e3;
  var emptyTotals = (keys) => Object.fromEntries(keys.map((key) => [key, 0]));
  var validCoins = (value) => Number.isSafeInteger(value) && value >= 0;
  var identifier = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  function telemetryDay(time2) {
    return new Date(time2 + CHINA_OFFSET_MS).toISOString().slice(0, 10);
  }
  function readEconomyTelemetry(storage2) {
    try {
      const data = JSON.parse(storage2?.getItem(ECONOMY_TELEMETRY_KEY) || "null");
      if (data?.version === 1 && typeof data.playerId === "string" && data.days && typeof data.days === "object" && Array.isArray(data.events)) return data;
    } catch {
    }
    return null;
  }
  function dayRecord(data, now) {
    const key = telemetryDay(now);
    if (!Object.hasOwn(data.days, key)) data.days[key] = {
      date: key,
      faucets: emptyTotals(FAUCET_SOURCES),
      sinks: emptyTotals(SINK_DESTINATIONS),
      logins: 0,
      foregroundMs: 0,
      openingBalance: null,
      closingBalance: null,
      lastBalanceAt: null,
      committedActions: 0,
      huntAttempts: 0,
      huntSuccesses: 0
    };
    return data.days[key];
  }
  function snapshot(day, balance, now) {
    if (!validCoins(balance)) return;
    if (day.openingBalance === null) day.openingBalance = balance;
    day.closingBalance = balance;
    day.lastBalanceAt = now;
  }
  function actionCategory(action, delta) {
    if (delta > 0) {
      if (action.type === "dailyGift") return ["faucet", "login"];
      if (action.type === "sell") return ["faucet", action.item === "game" ? "hunt" : "business"];
      return ["faucet", "activity"];
    }
    return ["sink", { buyPlot: "land", buyAnimal: "animal", plant: "seed", buyHorse: "horse" }[action.type] || "other"];
  }
  function createEconomyTelemetry(storage2, { now = Date.now, makeId = identifier } = {}) {
    let playerId = readEconomyTelemetry(storage2)?.playerId || makeId();
    let sequence = 0;
    let failedWrites = 0;
    let droppedEvents = 0;
    const outbox = [];
    const sessionId = makeId();
    let lastPulse = null;
    let visible = false;
    function writeEntry({ eventId, mutate, time: time2 }) {
      try {
        const data = readEconomyTelemetry(storage2) || { version: 1, playerId, timezone: "Asia/Shanghai", days: {}, events: [], failedWrites: 0, droppedEvents: 0 };
        playerId = data.playerId;
        if (data.events.some((event2) => event2.id === eventId)) return true;
        const event = mutate(data, time2);
        data.failedWrites = (data.failedWrites || 0) + failedWrites;
        data.droppedEvents = (data.droppedEvents || 0) + droppedEvents;
        data.events.push({ id: eventId, at: time2, sessionId, ...event });
        data.events = data.events.slice(-MAX_EVENTS);
        const dates = Object.keys(data.days).sort();
        dates.slice(0, Math.max(0, dates.length - MAX_DAYS)).forEach((date) => delete data.days[date]);
        storage2.setItem(ECONOMY_TELEMETRY_KEY, JSON.stringify(data));
        failedWrites = 0;
        droppedEvents = 0;
        return true;
      } catch {
        failedWrites += 1;
        return false;
      }
    }
    function flush() {
      while (outbox.length) {
        if (!writeEntry(outbox[0])) return false;
        outbox.shift();
      }
      return true;
    }
    function commit(eventId, mutate, time2 = now(), kind = "action") {
      if (typeof eventId !== "string" || !eventId || eventId.length > 200 || !Number.isFinite(time2)) return false;
      if (!outbox.some((entry) => entry.eventId === eventId)) {
        if (outbox.length >= MAX_OUTBOX) {
          const pulseIndex = outbox.findIndex((entry) => entry.kind === "pulse");
          outbox.splice(pulseIndex < 0 ? 0 : pulseIndex, 1);
          droppedEvents += 1;
        }
        outbox.push({ eventId, mutate, time: time2, kind });
      }
      return flush();
    }
    const nextEventId = () => `${sessionId}:${++sequence}`;
    function startSession(balance, isVisible = true) {
      const time2 = now();
      lastPulse = time2;
      visible = isVisible;
      return commit(`${sessionId}:login:${telemetryDay(time2)}`, (data, timestamp) => {
        const day = dayRecord(data, timestamp);
        day.logins += 1;
        snapshot(day, balance, timestamp);
        return { type: "session_start", balance: validCoins(balance) ? balance : null };
      });
    }
    function pulse2(balance, isVisible = visible) {
      const time2 = now();
      const elapsed2 = lastPulse === null || !visible ? 0 : Math.max(0, Math.min(MAX_HEARTBEAT_MS, time2 - lastPulse));
      lastPulse = time2;
      visible = isVisible;
      return commit(nextEventId(), (data, timestamp) => {
        const start = time2 - elapsed2;
        const nextMidnight = Math.floor((start + CHINA_OFFSET_MS) / DAY_MS) * DAY_MS + DAY_MS - CHINA_OFFSET_MS;
        if (elapsed2 && nextMidnight <= time2) {
          dayRecord(data, start).foregroundMs += nextMidnight - start;
          dayRecord(data, time2).foregroundMs += time2 - nextMidnight;
        } else dayRecord(data, time2).foregroundMs += elapsed2;
        snapshot(dayRecord(data, timestamp), balance, timestamp);
        return { type: "session_pulse", foregroundMs: elapsed2, balance: validCoins(balance) ? balance : null };
      }, time2, "pulse");
    }
    function recordAction({ eventId, action, before, after, ok, saved, at = now() }) {
      if (ok !== true || saved !== true || !validCoins(before?.coins) || !validCoins(after?.coins) || typeof action?.type !== "string") return false;
      const delta = after.coins - before.coins;
      return commit(eventId, (data, time2) => {
        const day = dayRecord(data, time2);
        snapshot(day, before.coins, time2);
        const [direction, category] = actionCategory(action, delta);
        if (delta > 0) day.faucets[category] += delta;
        if (delta < 0) day.sinks[category] -= delta;
        day.committedActions += 1;
        if (action.type === "hunt") {
          day.huntAttempts += 1;
          if (action.success === true) day.huntSuccesses += 1;
        }
        snapshot(day, after.coins, time2);
        return { type: "farm_action", action: action.type, direction: delta === 0 ? "none" : direction, category: delta === 0 ? null : category, delta, balanceBefore: before.coins, balanceAfter: after.coins };
      }, at);
    }
    return { nextEventId, startSession, pulse: pulse2, recordAction, flush, read: () => readEconomyTelemetry(storage2) };
  }

  // src/open-world/street/assembly-data.js
  var STREET_HOUSES = [];
  var HOUSE_FOOTPRINT = Object.freeze({
    cottage: Object.freeze({ w: 4.75, d: 3.95 }),
    twostorey: Object.freeze({ w: 4.6, d: 4.2 }),
    terrace: Object.freeze({ w: 7.3, d: 3.7 }),
    barn: Object.freeze({ w: 6.8, d: 4.9 }),
    shed: Object.freeze({ w: 2.7, d: 2.3 })
  });
  var streetSignature = "";
  function frontageRng(seed) {
    let a = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      a ^= seed.charCodeAt(i);
      a = Math.imul(a, 16777619) >>> 0;
    }
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function frontageAllowed(map, h, out) {
    const polygon = housePolygon(h), b = map.bounds;
    if (polygonsTouch(polygon, rectPolygon(-480, 70, 1.5, 1.5))) return false;
    if (b && polygon.some(([x, z]) => x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return false;
    if ((map.rivers || []).some((r) => pathNearPolygon(r.points, polygon, r.width / 2 + 0.5))) return false;
    if ((map.waterBodies || []).some((w) => polygon.some(([x, z]) => ((x - w.cx) / w.rx) ** 2 + ((z - w.cz) / w.rz) ** 2 < 1.03))) return false;
    if ((map.roads || []).some((r) => pathNearPolygon(r.points, polygon, getRoadWidth(r) / 2 + 0.12))) return false;
    for (const e of map.elements || []) {
      const box2 = e.bounds || e.precinct?.bounds;
      if (box2 && polygonsTouch(polygon, rectPolygon((box2.minX + box2.maxX) / 2, (box2.minZ + box2.maxZ) / 2, (box2.maxX - box2.minX) / 2 + 1, (box2.maxZ - box2.minZ) / 2 + 1))) return false;
    }
    if (polygonsTouch(polygon, rectPolygon(-470, -35, 20, 15))) return false;
    return !out.some((other) => polygonsTouch(polygon, housePolygon(other)));
  }
  function buildFrontage(road, side, R, out, map) {
    const total = routeLength(road.points), half = getRoadWidth(road) / 2;
    let s = 1.5 + R() * 4, run = 0, tall = false, index = 0;
    while (s < total - 4) {
      if (run-- <= 0) {
        tall = R() < 0.45;
        run = 1 + Math.floor(R() * 3);
      }
      const roll = R(), kind = tall ? roll < 0.42 ? "terrace" : "twostorey" : roll < 0.22 ? "shed" : roll < 0.4 ? "barn" : "cottage", fp = HOUSE_FOOTPRINT[kind];
      if (s + fp.w > total - 2.5) break;
      const p = routeSample(road.points, s + fp.w / 2), nx = -p.dz * side, nz = p.dx * side;
      const setback = 0.32 + R() * R() * 1.15, off = half + setback + fp.d / 2;
      const h = {
        id: `${road.id}-${side > 0 ? "L" : "R"}-${index++}`,
        seed: Math.floor(R() * 2147483646) + 1,
        roadId: road.id,
        side,
        kind,
        x: p.x + nx * off,
        z: p.z + nz * off,
        ry: Math.atan2(-nx, -nz),
        width: fp.w,
        depth: fp.d,
        frontageDistance: s + fp.w / 2,
        setback
      };
      if (Math.hypot(h.x + 460, h.z - 56) < 430 && (!map || frontageAllowed(map, h, out))) out.push(Object.freeze(h));
      s += fp.w + (R() < 0.55 ? 0.9 : 2.6 + R() * 1.2);
    }
    return out;
  }
  function ensureStreet(map) {
    if (!map || !Array.isArray(map.roads)) return STREET_HOUSES;
    const roads = map.roads.filter((r) => ["ruili-avenue", "pasture-lane"].includes(r.id));
    const signature = JSON.stringify([roads, map.bounds, map.rivers, map.waterBodies, map.elements]);
    if (signature === streetSignature) return STREET_HOUSES;
    const out = [];
    for (const road of roads) for (const side of [1, -1]) buildFrontage(road, side, frontageRng(`${road.id}-${side > 0 ? "L" : "R"}`), out, map);
    STREET_HOUSES.splice(0, STREET_HOUSES.length, ...out);
    streetSignature = signature;
    return STREET_HOUSES;
  }
  var getRoadWidth = (road) => road.id === "pasture-lane" ? 7 : road.level === "trunk" ? 7 : 4.4;
  function routeLength(points) {
    let n = 0;
    for (let i = 1; i < points.length; i++) n += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    return n;
  }
  function routeSample(points, distance) {
    let remaining = Math.max(0, Math.min(routeLength(points), distance));
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], dx = points[i][0] - x, dz = points[i][1] - z, L = Math.hypot(dx, dz);
      if (remaining <= L || i === points.length - 1) {
        const t = L ? remaining / L : 0;
        return { x: x + dx * t, z: z + dz * t, dx: L ? dx / L : 1, dz: L ? dz / L : 0 };
      }
      remaining -= L;
    }
    return { x: points[0][0], z: points[0][1], dx: 1, dz: 0 };
  }
  function pointSegmentDistance(x, z, a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0;
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  }
  function pathDistance(x, z, points) {
    let d = Infinity;
    for (let i = 1; i < points.length; i++) d = Math.min(d, pointSegmentDistance(x, z, points[i - 1], points[i]));
    return d;
  }
  function pointInPolygon(x, z, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [a, b] = points[i], [c, d] = points[j];
      if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) inside = !inside;
    }
    return inside;
  }
  function orient(a, b, c) {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }
  function segmentsTouch(a, b, c, d) {
    const eps = 1e-9, o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
    if ((o1 > eps && o2 < -eps || o1 < -eps && o2 > eps) && (o3 > eps && o4 < -eps || o3 < -eps && o4 > eps)) return true;
    return Math.min(pointSegmentDistance(...a, c, d), pointSegmentDistance(...b, c, d), pointSegmentDistance(...c, a, b), pointSegmentDistance(...d, a, b)) < eps;
  }
  function rectPolygon(x, z, hx, hz) {
    return [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]];
  }
  function polygonsTouch(a, b) {
    if (a.some((p) => pointInPolygon(...p, b)) || b.some((p) => pointInPolygon(...p, a))) return true;
    return a.some((p, i) => b.some((q, j) => segmentsTouch(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length])));
  }
  function pathNearPolygon(points, polygon, radius) {
    return points.some((p) => pointInPolygon(...p, polygon)) || points.slice(1).some((p, i) => polygon.some((q, j) => {
      const r = polygon[(j + 1) % polygon.length], a = points[i];
      return segmentsTouch(a, p, q, r) || Math.min(pointSegmentDistance(...q, a, p), pointSegmentDistance(...r, a, p), pointSegmentDistance(...a, q, r), pointSegmentDistance(...p, q, r)) <= radius;
    }));
  }
  function housePolygon(h) {
    const C2 = Math.cos(h.ry), S = Math.sin(h.ry);
    return rectPolygon(0, 0, h.width / 2, h.depth / 2).map(([x, z]) => [h.x + x * C2 + z * S, h.z - x * S + z * C2]);
  }
  function streetHousesForHome(map, home, player) {
    const list = ensureStreet(map), finite = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z);
    const homePlot = finite(home) ? rectPolygon(home.x, home.z, 10, 10) : null;
    const spawn = finite(player) ? rectPolygon(player.x, player.z, 0.75, 0.75) : null;
    return list.filter((h) => {
      const p = housePolygon(h);
      return (!homePlot || !polygonsTouch(p, homePlot)) && (!spawn || !polygonsTouch(p, spawn));
    });
  }
  function checkStreetPlacement(map, position) {
    ensureStreet(map);
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return { ok: false, reason: "\u8BF7\u9009\u62E9\u4E00\u5757\u8349\u5730\u3002" };
    const { x, z } = position, p = rectPolygon(x, z, 9, 9), b = map.bounds;
    if (p.some(([px, pz]) => px < b.minX || px > b.maxX || pz < b.minZ || pz > b.maxZ)) return { ok: false, reason: "\u5BB6\u56ED\u9700\u8981\u5B8C\u6574\u843D\u5728\u745E\u4E3D\u5730\u56FE\u8303\u56F4\u5185\u3002" };
    const plains = map.terrainZones.filter((a) => a.type === "\u575D\u5B50\u5E73\u539F");
    if (!p.every(([px, pz]) => plains.some((a) => pointInPolygon(px, pz, a.points)))) return { ok: false, reason: "\u5148\u5728\u575D\u533A\u5E73\u5730\u5B89\u5BB6\uFF0C\u907F\u5F00\u5C71\u5730\u4E0E\u9661\u5761\u3002" };
    if (map.rivers.some((r) => pathNearPolygon(r.points, p, r.width / 2 + 1))) return { ok: false, reason: "\u8FD9\u91CC\u9760\u8FD1\u6CB3\u9053\uFF0C\u8BF7\u7ED9\u6CB3\u5CB8\u7559\u4E00\u4E9B\u7A7A\u95F4\u3002" };
    if (map.waterBodies.some((w) => {
      const qx = Math.max(x - 9, Math.min(w.cx, x + 9)), qz = Math.max(z - 9, Math.min(w.cz, z + 9));
      return ((qx - w.cx) / w.rx) ** 2 + ((qz - w.cz) / w.rz) ** 2 <= 1.04;
    })) return { ok: false, reason: "\u8FD9\u91CC\u78B0\u5230\u6E56\u9762\u4E86\uFF0C\u8BF7\u5F80\u8349\u5730\u91CC\u632A\u4E00\u70B9\u3002" };
    if (map.roads.some((r) => pathNearPolygon(r.points, p, getRoadWidth(r) / 2 + 1))) return { ok: false, reason: "\u8BF7\u907F\u5F00\u73B0\u6709\u9053\u8DEF\uFF0C\u8DEF\u8FB9\u7A7A\u5730\u53EF\u4EE5\u5B89\u5BB6\u3002" };
    if (STREET_HOUSES.some((h) => polygonsTouch(p, housePolygon(h)))) return { ok: false, reason: "\u8FD9\u91CC\u5DF2\u6709\u8857\u5C4B\uFF0C\u6362\u4E00\u5757\u7A7A\u5730\u5427\u3002" };
    for (const e of map.elements) {
      if (e.id === "reserved-homestead") continue;
      const box2 = e.bounds || e.precinct?.bounds;
      if (box2 && polygonsTouch(p, rectPolygon((box2.minX + box2.maxX) / 2, (box2.minZ + box2.maxZ) / 2, (box2.maxX - box2.minX) / 2 + 1, (box2.maxZ - box2.minZ) / 2 + 1))) return { ok: false, reason: "\u8FD9\u91CC\u662F\u516C\u5171\u573A\u5730\uFF0C\u8BF7\u7559\u7ED9\u5927\u5BB6\u4F7F\u7528\u3002" };
    }
    if (polygonsTouch(p, rectPolygon(-470, -35, 20, 15))) return { ok: false, reason: "\u8FD9\u91CC\u9884\u7559\u7ED9\u745E\u4E3D\u603B\u4F5B\u5BFA\uFF0C\u65C1\u8FB9\u7684\u8349\u5730\u53EF\u4EE5\u5B89\u5BB6\u3002" };
    return { ok: true };
  }

  // src/open-world/street/economy-session.js
  var STREET_SAVE_PREFIX = "anheli-ruili-street-v1";
  function createStreetEconomy(storage2, { map, now = Date.now } = {}) {
    const isolated = { getItem: (key) => storage2.getItem(`${STREET_SAVE_PREFIX}:${key}`), setItem: (key, value) => storage2.setItem(`${STREET_SAVE_PREFIX}:${key}`, value) };
    const base = createFusionProgress(isolated, { now, mapLayout: true, checkPlacement: (point2) => checkStreetPlacement(map, point2) });
    const tracker2 = createEconomyTelemetry(isolated, { now });
    const types = { supply: "trialSupply", plant: "plant", sheep: "buyAnimal", sell: "sell" };
    const progress2 = { get state() {
      return base.state;
    }, get error() {
      return base.error;
    }, get revision() {
      return base.revision;
    } };
    for (const key of ["register", "settle", "action", "saveLocation"]) {
      progress2[key] = (...args) => {
        const before = { coins: base.state.coins }, result2 = base[key](...args);
        if (result2.ok && key !== "saveLocation") tracker2.recordAction({
          eventId: tracker2.nextEventId(),
          action: { type: key === "settle" ? "buyPlot" : key === "action" ? types[args[0]] || args[0] : key },
          before,
          after: { coins: base.state.coins },
          ok: true,
          saved: true
        });
        return result2;
      };
    }
    return { progress: progress2, tracker: tracker2 };
  }

  // demos/ruili-street/economy-ui.js
  function createEconomyPanel({ root, progress: progress2, economy: economy2, onChange = () => {
  }, onLocateHome = () => {
  }, onChooseSpot = () => {
  }, initiallyExpanded }) {
    if (!root?.ownerDocument || !progress2?.action || !progress2?.settle || !economy2?.HOME) throw new TypeError("Missing economy panel host.");
    const doc = root.ownerDocument, view = doc.defaultView, HOME2 = economy2.HOME;
    let disposed = false, pending = false;
    let expanded = initiallyExpanded ?? !view?.matchMedia?.("(max-width: 640px)").matches;
    let message = "\u6BCF\u6B21\u64CD\u4F5C\u6210\u529F\u540E\u81EA\u52A8\u4FDD\u5B58\u5230\u8FD9\u53F0\u8BBE\u5907\u3002", error = false;
    const style2 = doc.createElement("style");
    style2.textContent = `
    .ruili-economy{position:fixed;z-index:30;left:14px;bottom:14px;width:310px;max-width:calc(100vw - 28px);color:#514536;font:12px/1.5 -apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;pointer-events:auto}
    .ruili-economy *{box-sizing:border-box}.ruili-economy button,.ruili-economy input{font:inherit}
    .ruili-economy button{cursor:pointer;border:1px solid #d6c8b2;border-radius:9px;background:#fffaf0;color:#5c4b37;padding:8px 9px;min-height:37px}
    .ruili-economy button:hover{background:#f2e7d3}.ruili-economy button:disabled{opacity:.5;cursor:default}
    .ruili-economy button:focus-visible,.ruili-economy input:focus-visible{outline:2px solid #b17d50;outline-offset:2px}
    .ruili-economy__head{display:flex!important;align-items:center;gap:9px;width:100%;text-align:left;background:rgba(255,250,239,.96)!important;border-radius:13px!important;box-shadow:0 5px 22px #46332220}
    .ruili-economy__title{font-weight:650;flex:1}.ruili-economy__coins{font-weight:700;color:#976329;font-variant-numeric:tabular-nums}.ruili-economy__chevron{font-size:10px;color:#95816b}
    .ruili-economy__body{margin-top:6px;background:rgba(255,251,242,.97);border:1px solid #d9cdb9;border-radius:13px;padding:12px;max-height:61vh;overflow:auto;overscroll-behavior:contain;box-shadow:0 7px 24px #4633221b}
    .ruili-economy__body[hidden]{display:none}.ruili-economy__intro{margin:0 0 9px;color:#84715a;font-size:11px}
    .ruili-economy__register{display:flex;gap:6px;margin-bottom:10px}.ruili-economy__register[hidden]{display:none}
    .ruili-economy input{width:0;flex:1;min-width:0;border:1px solid #d6c8b2;background:#fffdf7;border-radius:8px;color:#514536;padding:8px}
    .ruili-economy__name{font-weight:600;margin-bottom:7px}.ruili-economy__stats{padding:8px 9px;background:#f2eedf;border-radius:9px;margin:7px 0;color:#72624e;white-space:pre-line;font-variant-numeric:tabular-nums}
    .ruili-economy__section{font-size:11px;color:#948068;margin:11px 0 5px}.ruili-economy__grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ruili-economy__wide{grid-column:1/-1}
    .ruili-economy__help{font-size:10px;color:#94816a;margin:6px 0 0}.ruili-economy__status{font-size:11px;margin:10px 0 0;padding-top:8px;border-top:1px solid #e6ddce;white-space:pre-line}
    .ruili-economy__status[data-error="true"]{color:#a14537}.ruili-economy__save{font-size:10px;color:#94816a;margin-top:4px}
    @media(max-width:640px){.ruili-economy{left:10px;bottom:max(10px,env(safe-area-inset-bottom));width:calc(100vw - 144px);max-width:390px}.ruili-economy[data-expanded="true"]{width:calc(100vw - 20px)}.ruili-economy__body{max-height:51vh;padding:10px}.ruili-economy__head{min-height:44px!important}}
  `;
    (doc.head || root).append(style2);
    const panel2 = doc.createElement("section");
    panel2.className = "ruili-economy";
    panel2.setAttribute("aria-label", "\u5B89\u5BB6\u4E0E\u7ECF\u8425");
    const stop = (event) => event.stopPropagation();
    for (const type of ["pointerdown", "keydown", "keyup"]) panel2.addEventListener(type, stop);
    function node(tag, className, text2, parent = panel2) {
      const el = doc.createElement(tag);
      if (className) el.className = className;
      if (text2 !== void 0) el.textContent = text2;
      parent.append(el);
      return el;
    }
    const header = node("button", "ruili-economy__head");
    header.type = "button";
    node("span", "ruili-economy__title", "\u5B89\u5BB6\u4E0E\u7ECF\u8425", header);
    const coins = node("span", "ruili-economy__coins", "", header), chevron = node("span", "ruili-economy__chevron", "", header);
    const body = node("div", "ruili-economy__body");
    node("p", "ruili-economy__intro", "\u514D\u8D39\u8BD5\u73A9 \xB7 \u5B89\u5E01\u4EC5\u7528\u4E8E\u6E38\u620F\u5185\u7ECF\u8425", body);
    const nameLabel = node("div", "ruili-economy__name", "", body);
    const form = node("form", "ruili-economy__register", void 0, body);
    const nameInput = node("input", "", void 0, form);
    nameInput.type = "text";
    nameInput.placeholder = "\u5148\u7ED9\u81EA\u5DF1\u53D6\u4E2A\u540D\u5B57";
    nameInput.autocomplete = "off";
    nameInput.setAttribute("aria-label", "\u73A9\u5BB6\u540D\u5B57\uFF0C1\u81F312\u4E2A\u5B57");
    const registerButton = node("button", "", "\u5F00\u59CB\u5B89\u5BB6", form);
    registerButton.type = "submit";
    const stats = node("div", "ruili-economy__stats", "", body), buttons = [];
    const setMessage = (text2, failed = false) => {
      message = String(text2 || "");
      error = failed;
    };
    function result2(value) {
      if (value?.ok === true) {
        setMessage(value.msg || "\u8FDB\u5EA6\u5DF2\u4FDD\u5B58\u3002");
        try {
          onChange(value);
        } catch {
          setMessage("\u7ECF\u8425\u8FDB\u5EA6\u5DF2\u4FDD\u5B58\uFF0C\u753B\u9762\u5237\u65B0\u9047\u5230\u95EE\u9898\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u67E5\u770B\u3002", true);
        }
      } else if (value?.ok === false) setMessage(value.error?.message || "\u8FD9\u6B21\u64CD\u4F5C\u6CA1\u6709\u5B8C\u6210\uFF0C\u5DF2\u6709\u8FDB\u5EA6\u672A\u6539\u53D8\u3002", true);
      refresh2();
      return value;
    }
    function perform(operation) {
      if (pending || disposed) return;
      pending = true;
      try {
        const value = operation();
        if (value?.then) {
          refresh2();
          Promise.resolve(value).then(result2, () => setMessage("\u8FD9\u6B21\u64CD\u4F5C\u6CA1\u6709\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", true)).finally(() => {
            pending = false;
            refresh2();
          });
          return;
        }
        result2(value);
      } catch {
        setMessage("\u8FD9\u6B21\u64CD\u4F5C\u6CA1\u6709\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", true);
      }
      pending = false;
      refresh2();
    }
    function section(title) {
      node("div", "ruili-economy__section", title, body);
      return node("div", "ruili-economy__grid", void 0, body);
    }
    function button(parent, label, operation, wide = false, isDisabled = () => false) {
      const el = node("button", wide ? "ruili-economy__wide" : "", label, parent);
      el.type = "button";
      el.addEventListener("click", () => perform(operation));
      buttons.push({ el, isDisabled });
      return el;
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      perform(() => progress2.register(nameInput.value));
    });
    const homes = section("1 \xB7 \u9009\u5740\u4E0E\u623F\u5C4B");
    button(homes, `\u7F8A\u5708\u65C1\u5B89\u5BB6 \xB7 ${HOME2.CUSTOM_PLOT_PRICE}\u5B89\u5E01`, () => progress2.settle({ x: -518, z: 48 }), true);
    button(homes, "\u5730\u56FE\u4E0A\u53E6\u9009\u7A7A\u5730", () => {
      setMessage("\u8BF7\u5728\u5730\u56FE\u4E0A\u9009\u62E9\u559C\u6B22\u7684\u7A7A\u5730\uFF1B\u786E\u8BA4\u6210\u529F\u540E\u624D\u4F1A\u6263\u9664\u5B89\u5E01\u3002");
      return onChooseSpot();
    });
    button(homes, "\u524D\u5F80\u5BB6\u56ED\u65C1", () => {
      if (!progress2.state.home) return { ok: false, error: { message: "\u5148\u9009\u4E00\u5757\u7A7A\u5730\u5B89\u5BB6\u5427\u3002" } };
      onLocateHome(progress2.state.home);
      setMessage("\u5DF2\u56DE\u5230\u5BB6\u56ED\u65C1\u3002");
    });
    const hutButton = button(homes, "\u514D\u8D39\u642D\u5EFA\u623F\u5C4B", () => progress2.action("hut"));
    const fieldButton = button(homes, "\u514D\u8D39\u5F00\u83DC\u5730", () => progress2.action("field"));
    const upgradeButton = button(homes, `\u4F4F\u5B85\u5347\u7EA7 \xB7 ${HOME2.BAMBOO_PRICE}\u5B89\u5E01`, () => progress2.action("bamboo"), true);
    node("p", "ruili-economy__help", `\u9996\u6B21\u5B89\u5BB6${HOME2.CUSTOM_PLOT_PRICE}\u5B89\u5E01\uFF1B\u5DF2\u6709\u5BB6\u56ED\u642C\u5BB6\u514D\u8D39\uFF0C\u4FDD\u7559\u5BB6\u5F53\u3002`, body);
    const farm = section("2 \xB7 \u79CD\u690D\u4E0E\u517B\u6B96");
    button(farm, `\u64AD\u79CD\u841D\u535C \xB7 ${HOME2.CARROT_SEED_PER_BED * HOME2.BEDS}\u5B89\u5E01`, () => progress2.action("plant"));
    button(farm, "\u6536\u83B7\u841D\u535C", () => progress2.action("harvest"));
    button(farm, `\u9886\u517B\u5C0F\u7F8A \xB7 ${HOME2.ANIMAL_PRICE.sheep}\u5B89\u5E01`, () => progress2.action("sheep"));
    button(farm, "\u6536\u53D6\u7F8A\u6BDB", () => progress2.action("collect"));
    node("p", "ruili-economy__help", `\u841D\u535C${HOME2.CARROT_GROW_SEC}\u79D2\u6210\u719F\uFF1B\u5C0F\u7F8A\u6BCF${HOME2.PRODUCE_INTERVAL.sheep}\u79D2\u4EA7\u6BDB\uFF0C\u6700\u591A\u79EF\u6512${HOME2.PRODUCE_CAP}\u8F6E\u3002`, body);
    const market = section("3 \xB7 \u80CC\u7BD3\u4E0E\u96C6\u5E02");
    const sellButton = button(market, "\u51FA\u552E\u80CC\u7BD3\u6536\u83B7", () => progress2.action("sell"), true);
    node("p", "ruili-economy__help", `\u841D\u535C\u6BCF\u6839${HOME2.CARROT_SELL}\u5B89\u5E01\uFF0C\u7F8A\u6BDB\u6BCF\u4EFD${HOME2.PRODUCE_SELL.wool}\u5B89\u5E01\u3002`, body);
    const trial = section("\u8BD5\u73A9\u8865\u7ED9");
    const supplyButton = button(trial, `\u9886\u53D6${economy2.trialSupplyCoins}\u5B89\u5E01 \xB7 \u514D\u8D39\u4E00\u6B21`, () => progress2.action("supply"), true, () => progress2.state.supplyClaimed);
    const status = node("p", "ruili-economy__status", "", body);
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const saveLabel = node("div", "ruili-economy__save", "", body);
    function remaining(end) {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1e3));
      return seconds ? `${seconds}\u79D2` : "\u53EF\u6536\u83B7";
    }
    function refresh2() {
      if (disposed) return;
      const state = progress2.state, home = state.home;
      const blocked = Boolean(progress2.error && ["SAVE_READ_FAILED", "SAVE_CORRUPT", "SAVE_UNSUPPORTED", "SAVE_TOO_LARGE", "SAVE_CONFLICT", "FUSION_MAP_MIGRATION_FAILED", "FUSION_MAP_HOME_BLOCKED", "FUSION_MAP_POSITION_BLOCKED", "FUSION_MAP_UNSUPPORTED_STATE", "FUSION_MAP_UNSUPPORTED_VERSION", "FUSION_MAP_INVALID_POSITION"].includes(progress2.error.code));
      coins.textContent = `${state.coins.toLocaleString("zh-CN")} \u5B89\u5E01`;
      panel2.dataset.expanded = String(expanded);
      header.setAttribute("aria-expanded", String(expanded));
      body.hidden = !expanded;
      chevron.textContent = expanded ? "\u6536\u8D77 \u25BE" : "\u5C55\u5F00 \u25B4";
      form.hidden = Boolean(state.name);
      nameLabel.textContent = state.name ? `${state.name}\u7684\u745E\u4E3D\u751F\u6D3B` : "\u6B22\u8FCE\uFF0C\u5148\u53D6\u540D\u518D\u5B89\u5BB6";
      if (!home) stats.textContent = "\u5BB6\u56ED\uFF1A\u5C1A\u672A\u9009\u5740\n\u7F8A\u5708\u65C1\u5DF2\u6709\u4E00\u5757\u9884\u7559\u7A7A\u5730\uFF0C\u4E5F\u53EF\u4EE5\u5728\u5730\u56FE\u53E6\u9009\u4F4D\u7F6E\u3002";
      else {
        const value = home.basket.carrot * HOME2.CARROT_SELL + home.basket.wool * HOME2.PRODUCE_SELL.wool;
        const crop = home.crop ? `\u841D\u535C\uFF1A${remaining(home.readyAt)}` : home.field ? "\u83DC\u5730\uFF1A\u7B49\u5F85\u64AD\u79CD" : "\u83DC\u5730\uFF1A\u5C1A\u672A\u5F00\u57A6";
        let wool = "\u7F8A\u6BDB\uFF1A\u8FD8\u6CA1\u6709\u5C0F\u7F8A";
        if (home.animals) {
          const cycles = Math.min(HOME2.PRODUCE_CAP, Math.max(0, Math.floor((Date.now() - home.produceAt) / (HOME2.PRODUCE_INTERVAL.sheep * 1e3))));
          wool = cycles ? `\u5F85\u6536\u7F8A\u6BDB\uFF1A${cycles * home.animals}\u4EFD` : `\u4E0B\u4E00\u8F6E\u7F8A\u6BDB\uFF1A${remaining(home.produceAt + HOME2.PRODUCE_INTERVAL.sheep * 1e3)}`;
        }
        stats.textContent = `\u5BB6\u56ED\uFF1A(${Math.round(home.x)}, ${Math.round(home.z)}) \xB7 \u5C0F\u7F8A${home.animals}\u53EA
${crop} \xB7 ${wool}
\u80CC\u7BD3\uFF1A\u841D\u535C${home.basket.carrot}\u6839 / \u7F8A\u6BDB${home.basket.wool}\u4EFD \xB7 \u53EF\u552E${value}\u5B89\u5E01`;
        sellButton.textContent = value ? `\u51FA\u552E\u80CC\u7BD3\u6536\u83B7 \xB7 +${value}\u5B89\u5E01` : "\u51FA\u552E\u80CC\u7BD3\u6536\u83B7";
      }
      hutButton.textContent = home?.hut ? "\u623F\u5C4B\u5DF2\u642D\u597D" : "\u514D\u8D39\u642D\u5EFA\u623F\u5C4B";
      fieldButton.textContent = home?.field ? "\u83DC\u5730\u5DF2\u5F00\u597D" : "\u514D\u8D39\u5F00\u83DC\u5730";
      upgradeButton.textContent = home?.bamboo ? "\u4F4F\u5B85\u5DF2\u5347\u7EA7" : `\u4F4F\u5B85\u5347\u7EA7 \xB7 ${HOME2.BAMBOO_PRICE}\u5B89\u5E01`;
      supplyButton.textContent = state.supplyClaimed ? "\u514D\u8D39\u8BD5\u73A9\u8865\u7ED9\u5DF2\u9886\u53D6" : `\u9886\u53D6${economy2.trialSupplyCoins}\u5B89\u5E01 \xB7 \u514D\u8D39\u4E00\u6B21`;
      status.textContent = progress2.error?.message || message;
      status.dataset.error = String(Boolean(progress2.error) || error);
      saveLabel.textContent = progress2.error ? "\u4FDD\u5B58\u9047\u5230\u95EE\u9898\uFF0C\u539F\u6709\u8FDB\u5EA6\u5DF2\u4FDD\u7559\u3002" : pending ? "\u6B63\u5728\u5904\u7406\u2026" : progress2.revision > 0 ? "\u672C\u673A\u5B58\u6863\u5DF2\u4FDD\u5B58 \xB7 \u5237\u65B0\u540E\u53EF\u7EE7\u7EED" : "\u9996\u6B21\u6210\u529F\u64CD\u4F5C\u540E\u4FDD\u5B58\u5230\u672C\u673A";
      registerButton.disabled = pending || blocked;
      for (const item of buttons) item.el.disabled = pending || blocked || item.isDisabled();
    }
    header.addEventListener("click", () => {
      expanded = !expanded;
      refresh2();
    });
    root.append(panel2);
    const interval = view?.setInterval(() => {
      if (expanded) refresh2();
    }, 1e3);
    refresh2();
    return { refresh: refresh2, dispose() {
      if (disposed) return;
      disposed = true;
      if (interval !== void 0) view.clearInterval(interval);
      for (const type of ["pointerdown", "keydown", "keyup"]) panel2.removeEventListener(type, stop);
      panel2.remove();
      style2.remove();
    } };
  }

  // demos/ruili-street/minimap.js
  function createRuiliMinimap({ root, map, getPlayer, getHome, getHouses, landmark, onLocate }) {
    if (!root || !map?.bounds) throw new TypeError("RuiLi minimap needs root and map bounds");
    const doc = root.ownerDocument || document;
    const win = doc.defaultView || window;
    const style2 = doc.createElement("style");
    style2.textContent = `
    .nx-ruili-minimap{position:fixed;z-index:40;display:flex;flex-direction:column;overflow:hidden;
      border:1px solid rgba(122,111,80,.32);border-radius:15px;background:#faf8eefe;color:#655d47;
      box-shadow:0 5px 20px #424a2b24;font:11px/1.35 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
      user-select:none;touch-action:none;box-sizing:border-box}
    .nx-ruili-minimap *{box-sizing:border-box}
    .nx-ruili-minimap .nx-mm-head{height:29px;flex:none;display:flex;align-items:center;justify-content:space-between;
      padding:0 10px;background:#f4efdf;cursor:move;touch-action:none;font-weight:600}
    .nx-ruili-minimap .nx-mm-head span:last-child{font-size:9px;font-weight:400;color:#92866a}
    .nx-ruili-minimap canvas{position:static;display:block;width:100%;min-height:72px;flex:1;touch-action:none;cursor:default}
    .nx-ruili-minimap .nx-mm-controls{height:29px;flex:none;display:flex;gap:3px;align-items:center;padding:3px 18px 3px 5px;
      border-top:1px solid #e6dfcc;background:#faf7ed}
    .nx-ruili-minimap button{appearance:none;border:1px solid #dcd4bf;border-radius:6px;background:#fffdf5;color:#756344;
      padding:2px 5px;margin:0;min-width:20px;height:22px;line-height:16px;font:inherit;font-size:10px;cursor:pointer;flex:0 0 auto}
    .nx-ruili-minimap button:hover{background:#eee8d6}
    .nx-ruili-minimap button:focus-visible{outline:2px solid #698976;outline-offset:1px}
    .nx-ruili-minimap .nx-mm-grow{position:absolute;right:0;bottom:0;width:22px;height:24px;cursor:nwse-resize;touch-action:none}
    .nx-ruili-minimap .nx-mm-grow::after{content:'';position:absolute;inset:4px 0 0 4px;pointer-events:none;
      background:repeating-linear-gradient(135deg,transparent 0 4px,#a89b7b 4px 5px,transparent 5px 8px);
      clip-path:polygon(100% 0,100% 100%,0 100%)}
  `;
    const panel2 = doc.createElement("section");
    panel2.className = "nx-ruili-minimap";
    panel2.setAttribute("aria-label", "\u745E\u4E3D\u5C0F\u5730\u56FE\uFF0C\u53EF\u62D6\u52A8\u548C\u8C03\u6574\u5927\u5C0F");
    const header = doc.createElement("div");
    header.className = "nx-mm-head";
    header.innerHTML = "<span>\u745E\u4E3D\u5C0F\u5730\u56FE</span><span>\u62D6\u52A8</span>";
    const canvas2 = doc.createElement("canvas");
    canvas2.setAttribute("aria-label", "\u745E\u4E3D\u9053\u8DEF\u3001\u6E56\u6CCA\u3001\u8857\u5C4B\u4E0E\u6211\u7684\u4F4D\u7F6E");
    const controls = doc.createElement("div");
    controls.className = "nx-mm-controls";
    const zoomIn = button("+", "\u653E\u5927\u5C0F\u5730\u56FE");
    const zoomOut = button("\u2212", "\u7F29\u5C0F\u5C0F\u5730\u56FE");
    const toggle = button("\u5168\u745E\u4E3D", "\u5207\u6362\u5168\u745E\u4E3D\u548C\u8FD1\u5904");
    const locate = button("\u56DE\u5230\u6211", "\u89C2\u5BDF\u955C\u5934\u56DE\u5230\u6211\u7684\u4F4D\u7F6E");
    controls.append(zoomIn, zoomOut, toggle, locate);
    const grow = doc.createElement("div");
    grow.className = "nx-mm-grow";
    grow.setAttribute("aria-label", "\u62D6\u52A8\u8C03\u6574\u5C0F\u5730\u56FE\u5927\u5C0F");
    panel2.append(header, canvas2, controls, grow);
    root.append(style2, panel2);
    const ctx = canvas2.getContext("2d");
    if (!ctx) {
      panel2.remove();
      style2.remove();
      throw new Error("RuiLi minimap canvas unavailable");
    }
    const mobile = () => win.innerWidth < 600;
    const minimumTop = () => mobile() ? 82 : 14;
    let width = mobile() ? 166 : 180;
    let height = mobile() ? 190 : 222;
    let left = Math.max(8, win.innerWidth - width - 14);
    let top = minimumTop();
    let full = false, span = 150, disposed = false, lastDraw = -Infinity;
    let gesture = null, placedManually = false;
    const listeners = [];
    function button(text2, title) {
      const el = doc.createElement("button");
      el.type = "button";
      el.textContent = text2;
      el.title = title;
      el.setAttribute("aria-label", title);
      return el;
    }
    function listen(target, name, fn, opts) {
      target.addEventListener(name, fn, opts);
      listeners.push(() => target.removeEventListener(name, fn, opts));
    }
    function finitePoint3(p) {
      return p && Number.isFinite(p.x) && Number.isFinite(p.z);
    }
    function clamp3(v, a, b) {
      return Math.min(Math.max(v, a), Math.max(a, b));
    }
    function fitPanel() {
      const maxW = Math.max(100, Math.min(420, win.innerWidth - 16));
      const maxH = Math.max(120, Math.min(430, win.innerHeight - minimumTop() - 12));
      width = clamp3(width, Math.min(166, maxW), maxW);
      height = clamp3(height, Math.min(166, maxH), maxH);
      left = clamp3(left, 8, win.innerWidth - width - 8);
      top = clamp3(top, minimumTop(), win.innerHeight - height - 8);
      Object.assign(panel2.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
      lastDraw = -Infinity;
      draw();
    }
    function begin(event, mode) {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      gesture = { id: event.pointerId, mode, x: event.clientX, y: event.clientY, left, top, width, height };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    function move(event) {
      if (!gesture || gesture.id !== event.pointerId) return;
      event.preventDefault();
      event.stopPropagation();
      const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
      if (gesture.mode === "move") {
        placedManually = true;
        left = gesture.left + dx;
        top = gesture.top + dy;
      } else {
        width = gesture.width + dx;
        height = gesture.height + dy;
      }
      fitPanel();
    }
    function finish(event) {
      if (gesture && (event.pointerId == null || event.pointerId === gesture.id)) gesture = null;
      event.stopPropagation();
    }
    for (const eventName of ["pointerdown", "pointermove", "pointerup", "pointercancel", "click", "dblclick", "wheel"]) {
      listen(panel2, eventName, (event) => event.stopPropagation());
    }
    listen(header, "pointerdown", (event) => begin(event, "move"));
    listen(grow, "pointerdown", (event) => begin(event, "size"));
    for (const target of [header, grow]) {
      listen(target, "pointermove", move);
      listen(target, "pointerup", finish);
      listen(target, "pointercancel", finish);
      listen(target, "lostpointercapture", finish);
    }
    listen(win, "resize", () => {
      if (!placedManually) {
        left = win.innerWidth - width - 14;
        top = minimumTop();
      }
      fitPanel();
    });
    listen(zoomIn, "click", () => {
      full = false;
      span = clamp3(span / 1.4, 35, 900);
      refresh2();
    });
    listen(zoomOut, "click", () => {
      full = false;
      span = clamp3(span * 1.4, 35, 900);
      refresh2();
    });
    listen(toggle, "click", () => {
      full = !full;
      refresh2();
    });
    listen(locate, "click", () => {
      const p = getPlayer?.();
      if (finitePoint3(p)) onLocate?.({ x: p.x, z: p.z });
      full = false;
      refresh2();
    });
    function refresh2() {
      toggle.textContent = full ? "\u8FD1\u5904" : "\u5168\u745E\u4E3D";
      lastDraw = -Infinity;
      draw();
    }
    function draw() {
      if (disposed) return;
      const now = win.performance?.now() ?? Date.now();
      if (now - lastDraw < 90) return;
      lastDraw = now;
      const cw = Math.max(1, panel2.clientWidth - 2), ch = Math.max(1, panel2.clientHeight - 60);
      const dpr = Math.min(2, win.devicePixelRatio || 1);
      if (canvas2.width !== Math.round(cw * dpr) || canvas2.height !== Math.round(ch * dpr)) {
        canvas2.width = Math.round(cw * dpr);
        canvas2.height = Math.round(ch * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = "#eaf1d9";
      ctx.fillRect(0, 0, cw, ch);
      const player = getPlayer?.(), home = getHome?.(), houses = getHouses?.() || [];
      const fallback = finitePoint3(player) ? player : finitePoint3(home) ? home : { x: -460, z: 56 };
      const bounds = map.bounds;
      const center = full ? { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 } : fallback;
      const scale = full ? Math.min((cw - 12) / (bounds.maxX - bounds.minX), (ch - 12) / (bounds.maxZ - bounds.minZ)) : cw / span;
      const X = (x) => cw / 2 + (x - center.x) * scale;
      const Z = (z) => ch / 2 + (z - center.z) * scale;
      const visible = (p) => X(p.x) > -20 && X(p.x) < cw + 20 && Z(p.z) > -16 && Z(p.z) < ch + 16;
      const colors = { "\u575D\u5B50\u5E73\u539F": "#e7efcf", "\u4E18\u9675": "#cadfb0", "\u5C71\u5730": "#abc994", "\u6797\u5730": "#bbd3a6" };
      function path(points, close = false) {
        ctx.beginPath();
        points.forEach((p, i) => {
          const x = Array.isArray(p) ? p[0] : p.x, z = Array.isArray(p) ? p[1] : p.z;
          i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z));
        });
        if (close) ctx.closePath();
      }
      for (const zone of map.terrainZones || []) {
        ctx.fillStyle = colors[zone.type] || "#dce7bf";
        if (zone.points) {
          path(zone.points, true);
          ctx.fill();
        } else if (Number.isFinite(zone.rx) && Number.isFinite(zone.rz)) {
          ctx.beginPath();
          ctx.ellipse(X(zone.cx), Z(zone.cz), zone.rx * scale, zone.rz * scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      for (const river of map.rivers || []) {
        path(river.points);
        ctx.strokeStyle = "#98c7d8";
        ctx.lineWidth = Math.max(0.8, (river.width || 8) * scale);
        ctx.stroke();
      }
      for (const lake2 of map.waterBodies || []) {
        ctx.fillStyle = "#a6d2e2";
        ctx.beginPath();
        ctx.ellipse(X(lake2.cx), Z(lake2.cz), lake2.rx * scale, lake2.rz * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const road of map.roads || []) {
        path(road.points);
        ctx.strokeStyle = road.id === "ruili-avenue" || road.sourceId === "ruili-avenue" ? "#bd9c69" : "#d0bd93";
        ctx.lineWidth = Math.max(full ? 0.8 : 1.1, (road.level === "trunk" ? 7 : 4.4) * scale);
        ctx.stroke();
        path(road.points);
        ctx.strokeStyle = "#faf0cf";
        ctx.lineWidth = Math.max(0.3, ctx.lineWidth * 0.57);
        ctx.stroke();
      }
      for (const house of houses) {
        if (!finitePoint3(house) || !visible(house)) continue;
        const fw = Number(house.width || house.w || house.footprint?.width || 5);
        const fd = Number(house.depth || house.d || house.footprint?.depth || 4);
        ctx.save();
        ctx.translate(X(house.x), Z(house.z));
        ctx.rotate(-(house.ry || house.rotation || 0));
        ctx.fillStyle = "#bd886e";
        ctx.fillRect(-Math.max(2.5, fw * scale) / 2, -Math.max(2.5, fd * scale) / 2, Math.max(2.5, fw * scale), Math.max(2.5, fd * scale));
        ctx.restore();
      }
      const pen = (map.elements || []).find((el) => el.id === "mianmian-pasture");
      if (pen?.bounds) {
        ctx.strokeStyle = "#997e51";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(X(pen.bounds.minX), Z(pen.bounds.minZ), (pen.bounds.maxX - pen.bounds.minX) * scale, (pen.bounds.maxZ - pen.bounds.minZ) * scale);
      }
      function dot(point2, color, r) {
        if (!finitePoint3(point2)) return;
        ctx.beginPath();
        ctx.arc(X(point2.x), Z(point2.z), r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#fffdf4";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      function label(text2, point2, color = "#6c6b4e", dy = -7) {
        if (!finitePoint3(point2) || !visible(point2)) return;
        ctx.font = `${full ? 8 : 9}px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif`;
        const measured = ctx.measureText(text2).width;
        const x = clamp3(X(point2.x), measured / 2 + 3, cw - measured / 2 - 3);
        const y = clamp3(Z(point2.z) + dy, 10, ch - 4);
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#f8f6e9";
        ctx.strokeText(text2, x, y);
        ctx.fillStyle = color;
        ctx.fillText(text2, x, y);
      }
      const lake = (map.waterBodies || []).find((el) => el.name === "\u5F04\u83AB\u6E56");
      if (lake) label("\u5F04\u83AB\u6E56", { x: lake.cx, z: lake.cz }, "#5b8a9b", 3);
      if (pen?.center) label("\u7F8A\u5708", pen.center);
      const avenue2 = (map.roads || []).find((el) => el.id === "ruili-avenue" || el.sourceId === "ruili-avenue");
      if (avenue2) {
        let best = avenue2.points[0], distance = Infinity;
        for (let i = 0; i < avenue2.points.length - 1; i++) {
          const a = avenue2.points[i], b = avenue2.points[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
          const t = clamp3(((center.x - a[0]) * dx + (center.z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
          const p = [a[0] + t * dx, a[1] + t * dz], d = Math.hypot(p[0] - center.x, p[1] - center.z);
          if (d < distance) {
            distance = d;
            best = p;
          }
        }
        label("\u745E\u4E3D\u5927\u9053", { x: best[0], z: best[1] }, "#8f754a", 13);
      }
      if (full) {
        for (const place of map.places || []) if (["\u745E\u4E3D\uFF08\u52D0\u536F\uFF09", "\u7579\u753A", "\u5F04\u5C9B"].includes(place.name)) label(place.name.replace("\uFF08\u52D0\u536F\uFF09", ""), place);
      }
      if (landmark) {
        dot(landmark, "#43744d", 3);
        label(landmark.name, landmark, "#365740", -8);
      }
      dot(home, "#b9805f", 3);
      if (finitePoint3(home)) label("\u6211\u7684\u5BB6", home, "#9f684e", -8);
      dot(player, "#587f83", 3.4);
      if (finitePoint3(player)) label("\u6211", player, "#426c74", 15);
      ctx.fillStyle = "#7a8869";
      ctx.font = "9px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("\u5317 \u2191", 6, 13);
    }
    fitPanel();
    return {
      draw,
      dispose() {
        if (disposed) return;
        disposed = true;
        gesture = null;
        for (const remove of listeners) remove();
        panel2.remove();
        style2.remove();
      }
    };
  }

  // src/open-world/street/vendor-claude.js
  function createClaudeGeometry({ groundHeight = () => 0 } = {}) {
    const TAU3 = Math.PI * 2;
    const gh = (x, z) => groundHeight(x, z);
    const cl = (v, a, b) => v < a ? a : v > b ? b : v;
    const lerp2 = (a, b, t) => a + (b - a) * t;
    const ss = (a, b, x) => {
      const t = cl((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
    const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    const crs = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
    const nrm = (a) => {
      const l = Math.hypot(a.x, a.y, a.z) || 1;
      return { x: a.x / l, y: a.y / l, z: a.z / l };
    };
    const hexc = (h) => {
      const n = parseInt(h.slice(1), 16);
      return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    };
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    function h32(x) {
      x = x | 0;
      x = Math.imul(x ^ x >>> 16, 73244475);
      x = Math.imul(x ^ x >>> 16, 73244475);
      x = x ^ x >>> 16;
      return x >>> 0;
    }
    function h2(a, b, s) {
      return h32(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(s, 83492791)) / 4294967296;
    }
    function rng(s) {
      return () => {
        s = s + 1831565813 | 0;
        let t = Math.imul(s ^ s >>> 15, 1 | s);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    const THEMES = {
      dawn: {
        sky: ["#8fb3c9", "#cfd9d2", "#f2e7cf"],
        sun: nrm({ x: 0.55, y: 0.42, z: 0.72 }),
        amb: [0.54, 0.59, 0.68],
        sunc: [1.02, 0.93, 0.78],
        sunI: 0.62,
        fog: "#dfe5dd",
        fogX: 0,
        win: 0.18,
        cloud: "#dde5e4"
      },
      noon: {
        sky: ["#79b8dd", "#b6d9e8", "#e7f1ee"],
        sun: nrm({ x: 0.34, y: 0.86, z: 0.38 }),
        amb: [0.56, 0.61, 0.66],
        sunc: [1, 0.99, 0.94],
        sunI: 0.74,
        fog: "#dcebe6",
        fogX: 0,
        win: 0,
        cloud: "#fff"
      },
      dusk: {
        sky: ["#5f5b88", "#c9857a", "#f7c48d"],
        sun: nrm({ x: -0.72, y: 0.24, z: 0.4 }),
        amb: [0.44, 0.4, 0.48],
        sunc: [1.18, 0.72, 0.42],
        sunI: 0.82,
        fog: "#e3b193",
        fogX: 0.12,
        win: 0.62,
        cloud: "#eeae98"
      },
      night: {
        sky: ["#0a1022", "#182440", "#3a4866"],
        sun: nrm({ x: -0.4, y: 0.52, z: 0.52 }),
        amb: [0.17, 0.21, 0.33],
        sunc: [0.52, 0.62, 0.98],
        sunI: 0.3,
        fog: "#28324c",
        fogX: 0.45,
        win: 1,
        cloud: "#2b3450"
      }
    };
    const SEASONS = {
      spring: {
        g: ["#8ec075", "#a6ce86"],
        g2: "#9fc87e",
        leaf: ["#9ccb70", "#7fb45e", "#b6da8d"],
        trunk: "#8b6750",
        stone: "#f1e8d5",
        ston2: "#ded1b8",
        roofA: "#cd7f5e",
        roofB: "#8e9fb6",
        path: "#e2d5b8",
        rock: "#bab4a6",
        wood: "#6d4c3a",
        snow: false
      },
      summer: {
        g: ["#79b060", "#8fc274"],
        g2: "#86bb6a",
        leaf: ["#6fa758", "#58924a", "#8bbf66"],
        trunk: "#7d5c46",
        stone: "#f3ebd9",
        ston2: "#e2d6be",
        roofA: "#c86f50",
        roofB: "#8697b0",
        path: "#dccfae",
        rock: "#b2ac9f",
        wood: "#64452f",
        snow: false
      },
      autumn: {
        g: ["#9caa62", "#b5b678"],
        g2: "#a8ad68",
        leaf: ["#d99a4e", "#c96b3f", "#e2b95f"],
        trunk: "#7a5741",
        stone: "#eee2ca",
        ston2: "#dbc9ab",
        roofA: "#b3603f",
        roofB: "#8a8fa0",
        path: "#dcc9a4",
        rock: "#b0a696",
        wood: "#5f4030",
        snow: false
      },
      winter: {
        g: ["#e6eef1", "#d8e4e9"],
        g2: "#dfe8ec",
        leaf: ["#c3d3da", "#b2c6d1", "#dbe7ec"],
        trunk: "#6e5a4c",
        stone: "#f5f2eb",
        ston2: "#e4dfd4",
        roofA: "#c2c2c0",
        roofB: "#a9b2bd",
        path: "#e8edee",
        rock: "#c3c6c4",
        wood: "#5a4a3e",
        snow: true
      }
    };
    const state = {
      time: "noon",
      season: "summer",
      fog: 0.46,
      den: 0.78,
      seed: 20261117,
      walk: true,
      people: true
    };
    let TH = THEMES.noon, SE = SEASONS.summer, PA = null;
    function palette() {
      const s = SEASONS[state.season];
      return {
        stone: hexc(s.stone),
        ston2: hexc(s.ston2),
        roofA: hexc(s.roofA),
        roofB: hexc(s.roofB),
        wood: hexc(s.wood),
        path: hexc(s.path),
        rock: hexc(s.rock),
        g2: hexc(s.g2),
        win: mix(hexc("#4d3d34"), hexc("#ffcf86"), TH.win),
        water: hexc("#8fb7b5"),
        skin: hexc("#e8cdb4"),
        leather: hexc("#8a6547"),
        metal: hexc("#9aa3ab"),
        pants: hexc("#5b5347"),
        hay: hexc("#d9bd7c"),
        cloth: [
          hexc("#b8735a"),
          hexc("#6d7f9c"),
          hexc("#7e9468"),
          hexc("#d0a856"),
          hexc("#8a6a8f"),
          hexc("#94a07a")
        ]
      };
    }
    let OUT = [], OCC = [];
    let SXA, SYA, RA, GA, BA;
    function shade2(n, c) {
      let col = c;
      if (SE.snow) {
        const s = ss(0.42, 0.9, n.y);
        if (s > 1e-3) col = mix(c, [0.95, 0.97, 1], s * 0.85);
      }
      const d = Math.max(0, dot(n, TH.sun));
      const k = TH.sunI * (0.2 + 0.62 * Math.pow(d, 0.85));
      return [
        col[0] * (TH.amb[0] + TH.sunc[0] * k),
        col[1] * (TH.amb[1] + TH.sunc[1] * k),
        col[2] * (TH.amb[2] + TH.sunc[2] * k)
      ];
    }
    function tri(a, b, c, col, hint, dbl, emis, ac, bo) {
      const n0 = crs(sub(b, a), sub(c, a));
      const L = Math.hypot(n0.x, n0.y, n0.z);
      if (L < 1e-7) return null;
      let n = { x: n0.x / L, y: n0.y / L, z: n0.z / L };
      const X = (a.x + b.x + c.x) / 3, Y = (a.y + b.y + c.y) / 3, Z = (a.z + b.z + c.z) / 3;
      if (hint && n.x * (X - hint.x) + n.y * (Y - hint.y) + n.z * (Z - hint.z) < 0) {
        const t = b;
        b = c;
        c = t;
        n = { x: -n.x, y: -n.y, z: -n.z };
      }
      const T = {
        ax: a.x,
        ay: a.y,
        az: a.z,
        bx: b.x,
        by: b.y,
        bz: b.z,
        cx: c.x,
        cy: c.y,
        cz: c.z,
        nx: n.x,
        ny: n.y,
        nz: n.z,
        X,
        Y,
        Z,
        c: emis ? col : shade2(n, col),
        dbl: dbl ? 1 : 0,
        off: 0
      };
      if (ac) {
        T.ac = ac;
        T.bo = bo;
      }
      OUT.push(T);
      return T;
    }
    function quad2(a, b, c, d, col, hint, dbl, emis, ac, bo) {
      tri(a, b, c, col, hint, dbl, emis, ac, bo);
      tri(a, c, d, col, hint, dbl, emis, ac, bo);
    }
    function box2(cx, cy, cz, sx, sy, sz, ry, col) {
      const C2 = Math.cos(ry), S = Math.sin(ry);
      const P = (x, y, z) => ({ x: cx + x * C2 + z * S, y: cy + y, z: cz - x * S + z * C2 });
      const hx = sx / 2, hy = sy / 2, hz = sz / 2, o = { x: cx, y: cy, z: cz };
      const A = P(-hx, -hy, -hz), B = P(hx, -hy, -hz), Cc = P(hx, hy, -hz), D = P(-hx, hy, -hz);
      const E = P(-hx, -hy, hz), F = P(hx, -hy, hz), G = P(hx, hy, hz), Hp = P(-hx, hy, hz);
      quad2(A, B, Cc, D, col, o);
      quad2(F, E, Hp, G, col, o);
      quad2(E, A, D, Hp, col, o);
      quad2(B, F, G, Cc, col, o);
      quad2(D, Cc, G, Hp, col, o);
      quad2(E, F, B, A, col, o);
    }
    function cyl(cx, cz, y0, y1, r0, r1, seg, col, cap) {
      const o = { x: cx, y: (y0 + y1) / 2, z: cz };
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * TAU3, a1 = (i + 1) / seg * TAU3;
        quad2(
          { x: cx + Math.cos(a0) * r0, y: y0, z: cz + Math.sin(a0) * r0 },
          { x: cx + Math.cos(a1) * r0, y: y0, z: cz + Math.sin(a1) * r0 },
          { x: cx + Math.cos(a1) * r1, y: y1, z: cz + Math.sin(a1) * r1 },
          { x: cx + Math.cos(a0) * r1, y: y1, z: cz + Math.sin(a0) * r1 },
          col,
          o
        );
      }
      if (cap) {
        const tp = { x: cx, y: y1, z: cz }, dn = { x: cx, y: y1 - 1, z: cz };
        for (let i = 0; i < seg; i++) {
          const a0 = i / seg * TAU3, a1 = (i + 1) / seg * TAU3;
          tri(
            tp,
            { x: cx + Math.cos(a0) * r1, y: y1, z: cz + Math.sin(a0) * r1 },
            { x: cx + Math.cos(a1) * r1, y: y1, z: cz + Math.sin(a1) * r1 },
            col,
            dn
          );
        }
      }
    }
    function cone(cx, cz, y0, y1, r, seg, col, off) {
      off = off || 0;
      const o = { x: cx, y: (y0 + y1) / 2, z: cz }, ap = { x: cx, y: y1, z: cz };
      for (let i = 0; i < seg; i++) {
        const a0 = off + i / seg * TAU3, a1 = off + (i + 1) / seg * TAU3;
        tri(
          { x: cx + Math.cos(a0) * r, y: y0, z: cz + Math.sin(a0) * r },
          { x: cx + Math.cos(a1) * r, y: y0, z: cz + Math.sin(a1) * r },
          ap,
          col,
          o
        );
      }
    }
    function pyramid(cx, cy, cz, hw, hd, h, ry, col) {
      const C2 = Math.cos(ry), S = Math.sin(ry);
      const P = (x, y, z) => ({ x: cx + x * C2 + z * S, y: cy + y, z: cz - x * S + z * C2 });
      const o = P(0, h * 0.3, 0), ap = P(0, h, 0);
      const b = [P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, 0, hd), P(-hw, 0, hd)];
      for (let i = 0; i < 4; i++) tri(b[i], b[(i + 1) % 4], ap, col, o);
    }
    function gable(cx, cy, cz, w, d, h, ry, col) {
      const C2 = Math.cos(ry), S = Math.sin(ry);
      const P = (x, y, z) => ({ x: cx + x * C2 + z * S, y: cy + y, z: cz - x * S + z * C2 });
      const hw = w / 2, hd = d / 2, o = P(0, h * 0.32, 0);
      const b1 = P(-hw, 0, -hd), b2 = P(hw, 0, -hd), b3 = P(hw, 0, hd), b4 = P(-hw, 0, hd);
      const r1 = P(0, h, -hd), r2 = P(0, h, hd);
      quad2(b1, b4, r2, r1, col, o);
      quad2(b3, b2, r1, r2, col, o);
      tri(b1, b2, r1, col, o);
      tri(b4, b3, r2, col, o);
    }
    function blob(cx, cy, cz, r, col, seg, ring, jit, R, sy) {
      sy = sy || 1;
      const rows = [];
      for (let i = 0; i <= ring; i++) {
        const phi = i / ring * Math.PI, row = [];
        for (let j = 0; j < seg; j++) {
          const t = j / seg * TAU3, rr = r * (1 + (R() - 0.5) * jit);
          row.push({
            x: cx + Math.sin(phi) * Math.cos(t) * rr,
            y: cy + Math.cos(phi) * rr * sy,
            z: cz + Math.sin(phi) * Math.sin(t) * rr
          });
        }
        rows.push(row);
      }
      const o = { x: cx, y: cy, z: cz };
      for (let i = 0; i < ring; i++) for (let j = 0; j < seg; j++) {
        const j2 = (j + 1) % seg;
        tri(rows[i][j], rows[i][j2], rows[i + 1][j2], col, o);
        tri(rows[i][j], rows[i + 1][j2], rows[i + 1][j], col, o);
      }
    }
    function stick(p0, p1, r0, r1, seg, col) {
      const dx = p1.x - p0.x, dy = p1.y - p0.y, dz = p1.z - p0.z;
      const L = Math.hypot(dx, dy, dz) || 1;
      const d = { x: dx / L, y: dy / L, z: dz / L };
      let ux = 0, uy = 1, uz = 0;
      if (Math.abs(d.y) > 0.9) {
        ux = 1;
        uy = 0;
        uz = 0;
      }
      let ax = d.y * uz - d.z * uy, ay = d.z * ux - d.x * uz, az = d.x * uy - d.y * ux;
      const al = Math.hypot(ax, ay, az) || 1;
      ax /= al;
      ay /= al;
      az /= al;
      const vx = d.y * az - d.z * ay, vy = d.z * ax - d.x * az, vz = d.x * ay - d.y * ax;
      const o = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2, z: (p0.z + p1.z) / 2 };
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * TAU3, a1 = (i + 1) / seg * TAU3;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const A = { x: p0.x + (ax * c0 + vx * s0) * r0, y: p0.y + (ay * c0 + vy * s0) * r0, z: p0.z + (az * c0 + vz * s0) * r0 };
        const B = { x: p0.x + (ax * c1 + vx * s1) * r0, y: p0.y + (ay * c1 + vy * s1) * r0, z: p0.z + (az * c1 + vz * s1) * r0 };
        const C2 = { x: p1.x + (ax * c1 + vx * s1) * r1, y: p1.y + (ay * c1 + vy * s1) * r1, z: p1.z + (az * c1 + vz * s1) * r1 };
        const D = { x: p1.x + (ax * c0 + vx * s0) * r1, y: p1.y + (ay * c0 + vy * s0) * r1, z: p1.z + (az * c0 + vz * s0) * r1 };
        quad2(A, B, C2, D, col, o);
      }
    }
    function frm(x, z, ry) {
      const C2 = Math.cos(ry), S = Math.sin(ry), y0 = gh(x, z);
      const P = (lx, ly, lz) => ({ x: x + lx * C2 + lz * S, y: y0 + ly, z: z - lx * S + lz * C2 });
      P.y0 = y0;
      P.ry = ry;
      P.C = C2;
      P.S = S;
      P.x = x;
      P.z = z;
      return P;
    }
    const lb = (F, lx, ly, lz, w, h, d, col) => {
      const p = F(lx, ly, lz);
      box2(p.x, p.y, p.z, w, h, d, F.ry, col);
    };
    const gb = (F, lx, ly, lz, w, d, h, col) => {
      const p = F(lx, ly, lz);
      gable(p.x, p.y, p.z, w, d, h, F.ry, col);
    };
    const gbX = (F, lx, ly, lz, spanX, spanZ, h, col) => {
      const p = F(lx, ly, lz);
      gable(p.x, p.y, p.z, spanZ, spanX, h, F.ry + Math.PI / 2, col);
    };
    function plinth(F, w, d, col) {
      const p = F(0, -0.45, 0);
      box2(p.x, p.y, p.z, w, 1.5, d, F.ry, col);
    }
    function faceQ(F, lx, ly, lz, w, h, col, emis) {
      quad2(
        F(lx - w / 2, ly, lz),
        F(lx + w / 2, ly, lz),
        F(lx + w / 2, ly + h, lz),
        F(lx - w / 2, ly + h, lz),
        col,
        F(0, ly + h * 0.5, 0),
        1,
        emis
      );
    }
    function faceQX(F, lx, ly, lz, w, h, col, emis) {
      quad2(
        F(lx, ly, lz - w / 2),
        F(lx, ly, lz + w / 2),
        F(lx, ly + h, lz + w / 2),
        F(lx, ly + h, lz - w / 2),
        col,
        F(0, ly + h * 0.5, 0),
        1,
        emis
      );
    }
    function shrink(F, w, d, col) {
      quad2(F(-w / 2, 0.36, d), F(w / 2, 0.36, d), F(w / 2, 0.36 + 1.62, d), F(-w / 2, 0.36 + 1.62, d), col, F(0, 1, 0), 1, 0);
    }
    function canopy(F, w, z0, z1, y, col, drop) {
      quad2(F(-w / 2, y, z0), F(w / 2, y, z0), F(w / 2, y - drop, z1), F(-w / 2, y - drop, z1), col, F(0, y + 0.4, (z0 + z1) / 2));
    }
    function posts(F, w, z, y, col) {
      for (const s of [-1, 1]) stick(F(s * w * 0.44, y, z), F(s * w * 0.44, 0.3, z), 0.072, 0.086, 5, col);
    }
    function chimney(F, x, z, y, col) {
      lb(F, x, y, z, 0.42, 1.5, 0.42, col);
      lb(F, x, y + 0.76, z, 0.54, 0.15, 0.54, col);
    }
    function modCottage(R, x, z, ry, V) {
      const F = frm(x, z, ry), w = 4.2, d = 3.4, h = 2.5, rh = 1.9;
      plinth(F, w + 0.55, d + 0.55, PA.ston2);
      lb(F, 0, 0.3 + h / 2, 0, w, h, d, mix(PA.stone, PA.ston2, V?.tint || 0));
      lb(F, 0, 0.3 + h - 0.09, 0, w + 0.12, 0.18, d + 0.12, PA.wood);
      gb(F, 0, 0.3 + h, 0, w + 0.62, d + 0.55, rh, PA.roofA);
      if (!V || V.chimney) chimney(F, w * 0.3, -d * 0.1, 0.3 + h + rh * 0.5, PA.ston2);
      faceQ(F, 0, 0.36, d / 2 + 0.02, 0.78, 1.72, PA.wood, 0);
      shrink(F, 0.44, d / 2 + 0.03, mix(PA.wood, [1, 1, 1], 0.2));
      faceQ(F, -w * 0.28, 0.36 + 1.42, d / 2 + 0.02, 0.58, 0.6, PA.win, 1);
      faceQ(F, w * 0.28, 0.36 + 1.42, d / 2 + 0.02, 0.58, 0.6, PA.win, 1);
      faceQX(F, -w / 2 - 0.02, 0.36 + 1.42, -d * 0.18, 0.52, 0.58, PA.win, 1);
      faceQX(F, w / 2 + 0.02, 0.36 + 1.42, -d * 0.18, 0.52, 0.58, PA.win, 1);
      const yT = 0.3 + 2.22;
      canopy(F, 2.1, 0.62, 1.62, yT, PA.roofB, 0.4);
      posts(F, 2.1, 1.52, yT - 0.36, PA.wood);
      OCC.push({ x, z, r: 2.6, s: 0.55 });
    }
    function modTerrace(R, x, z, ry) {
      const F = frm(x, z, ry), d = 3.2;
      const bun = [
        { ox: -2.42, w: 2.3, h: 2.55, rh: 1.55, roof: PA.roofA },
        { ox: 0, w: 2.2, h: 3.3, rh: 1.85, roof: PA.roofB },
        { ox: 2.44, w: 2.4, h: 2.8, rh: 1.7, roof: PA.roofA }
      ];
      plinth(F, 7.3, d + 0.5, PA.ston2);
      for (const b of bun) {
        lb(F, b.ox, 0.3 + b.h / 2, 0, b.w, b.h, d, PA.stone);
        lb(F, b.ox, 0.3 + b.h - 0.08, 0, b.w + 0.1, 0.16, d + 0.08, PA.wood);
        gb(F, b.ox, 0.3 + b.h, 0, b.w + 0.3, d + 0.42, b.rh, b.roof);
        faceQ(F, b.ox, 0.3 + 1.35, d / 2 + 0.02, 0.5, 0.58, PA.win, 1);
        if (b.h > 3) faceQ(F, b.ox, 0.3 + 2.35, d / 2 + 0.02, 0.5, 0.58, PA.win, 1);
        chimney(F, b.ox, -d * 0.06, 0.3 + b.h + b.rh * 0.42, PA.ston2);
        faceQ(F, b.ox, 0.36, d / 2 + 0.02, 0.68, 1.58, PA.wood, 0);
      }
      OCC.push({ x, z, r: 3.6, s: 0.58 });
    }
    function modLonghouse(R, x, z, ry) {
      const F = frm(x, z, ry), w = 6.6, d = 2.9, h = 2.35, rh = 1.7;
      plinth(F, w + 0.5, d + 0.5, PA.ston2);
      lb(F, 0, 0.3 + h / 2, 0, w, h, d, PA.stone);
      lb(F, 0, 0.3 + h - 0.08, 0, w + 0.12, 0.16, d + 0.12, PA.wood);
      gbX(F, 0, 0.3 + h, 0, w + 0.6, d + 0.5, rh, PA.roofA);
      const wx2 = -2.4, wz = -3, ww = 2.6, wd = 3, wh = 2.15;
      plinth(F, ww + 0.4, wd + 0.4, PA.ston2);
      lb(F, wx2, 0.3 + wh / 2, wz, ww, wh, wd, PA.stone);
      gb(F, wx2, 0.3 + wh, wz, ww + 0.4, wd + 0.4, 1.5, PA.roofA);
      faceQ(F, -w * 0.28, 0.3 + 1.3, d / 2 + 0.02, 0.58, 0.6, PA.win, 1);
      faceQ(F, w * 0.1, 0.3 + 1.3, d / 2 + 0.02, 0.58, 0.6, PA.win, 1);
      faceQ(F, w * 0.42, 0.36, d / 2 + 0.02, 0.78, 1.72, PA.wood, 0);
      faceQ(F, wx2, 0.36, wd / 2 + 0.02 - 0, 0.66, 1.6, PA.wood, 0);
      chimney(F, w * 0.3, -d * 0.08, 0.3 + h + rh * 0.5, PA.ston2);
      OCC.push({ x, z, r: 3.8, s: 0.52 });
    }
    function modTower(R, x, z, ry) {
      const F = frm(x, z, ry);
      plinth(F, 3.5, 3.5, PA.ston2);
      lb(F, 0, 0.3 + 2.1, 0, 3.2, 4.2, 3.2, PA.stone);
      lb(F, 0, 0.3 + 4.2 + 0.75, 0, 3.95, 1.5, 3.95, PA.wood);
      lb(F, 0, 0.3 + 4.2 + 0.02, 0, 4.05, 0.16, 4.05, PA.wood);
      const p = F(0, 0.3 + 5.7, 0);
      pyramid(p.x, p.y, p.z, 2.45, 2.45, 2.3, ry, PA.roofB);
      faceQ(F, 0, 0.36, 1.62, 0.8, 1.78, PA.wood, 0);
      faceQ(F, 0, 0.36 + 2.55, 1.62, 0.55, 0.66, PA.win, 1);
      faceQX(F, -1.62, 0.36 + 2.55, 0, 0.55, 0.66, PA.win, 1);
      faceQX(F, 1.62, 0.36 + 2.55, 0, 0.55, 0.66, PA.win, 1);
      faceQ(F, 0, 0.3 + 4.2 + 0.75, 2, 0.52, 0.6, PA.win, 1);
      for (let i = 0; i < 3; i++) {
        const u = (i + 0.5) / 3 - 0.5;
        for (const s of [-1, 1]) {
          lb(F, u * 3.9, 0.3 + 4.2 + 0.75, 1.95 * s, 0.13, 1.5, 0.13, PA.wood);
          lb(F, 1.95 * s, 0.3 + 4.2 + 0.75, u * 3.9, 0.13, 1.5, 0.13, PA.wood);
        }
      }
      plinth(F, 2.5, 2.3, PA.ston2);
      lb(F, -2.35, 0.3 + 1.25, 0, 2.2, 2.5, 2, PA.stone);
      gb(F, -2.35, 0.3 + 2.5, 0, 2.6, 2.4, 1.15, PA.roofA);
      faceQ(F, -2.35, 0.36, 1.02, 0.62, 1.55, PA.wood, 0);
      OCC.push({ x, z, r: 2.9, s: 0.58 });
    }
    function modRound(R, x, z, ry) {
      const F = frm(x, z, ry), y0 = F.y0, r = 2.15, h = 2.95, rh = 2.35;
      cyl(x, z, y0 - 1.1, y0 + 0.16, r + 0.3, r + 0.3, 12, PA.ston2, 0);
      cyl(x, z, y0 + 0.16, y0 + 0.52, r + 0.55, r + 0.55, 12, PA.ston2, 1);
      cyl(x, z, y0 + 0.16, y0 + 0.16 + h, r, r * 0.98, 12, PA.stone, 0);
      cone(x, z, y0 + 0.16 + h, y0 + 0.16 + h + rh, r * 1.3, 12, PA.roofA, 0.26);
      cyl(x, z, y0 + 0.16 + h - 0.1, y0 + 0.16 + h + 0.1, r * 1.16, r * 1.16, 12, PA.wood, 1);
      for (let i = 0; i < 6; i++) {
        const a = -0.9 + i / 5 * 1.8;
        const px = x + Math.sin(a) * (r + 0.3), pz = z + Math.cos(a) * (r + 0.3);
        stick({ x: px, y: y0 + 0.16, z: pz }, { x: px, y: y0 + 2.1, z: pz }, 0.075, 0.09, 5, PA.wood);
      }
      for (let i = 0; i < 5; i++) {
        const a0 = -0.9 + i / 5 * 1.8, a1 = -0.9 + (i + 1) / 5 * 1.8;
        const A = { x: x + Math.sin(a0) * (r + 0.34), y: y0 + 2.2, z: z + Math.cos(a0) * (r + 0.34) };
        const B = { x: x + Math.sin(a1) * (r + 0.34), y: y0 + 2.2, z: z + Math.cos(a1) * (r + 0.34) };
        const Cc = { x: x + Math.sin(a1) * (r + 0.1), y: y0 + 2.52, z: z + Math.cos(a1) * (r + 0.1) };
        const D = { x: x + Math.sin(a0) * (r + 0.1), y: y0 + 2.52, z: z + Math.cos(a0) * (r + 0.1) };
        quad2(A, B, Cc, D, PA.roofB, { x, y: y0 + 2.3, z });
      }
      faceQ(F, 0, 0.2, r + 0.02, 0.8, 1.8, PA.wood, 0);
      for (const a of [-0.62, 0.62]) {
        const nx = Math.sin(a), nz = Math.cos(a);
        const px = x + nx * (r + 0.03), pz = z + nz * (r + 0.03), tx = nz, tz = -nx;
        quad2(
          { x: px + tx * 0.3, y: y0 + 1.45, z: pz + tz * 0.3 },
          { x: px - tx * 0.3, y: y0 + 1.45, z: pz - tz * 0.3 },
          { x: px - tx * 0.3, y: y0 + 2.06, z: pz - tz * 0.3 },
          { x: px + tx * 0.3, y: y0 + 2.06, z: pz + tz * 0.3 },
          PA.win,
          { x, y: y0 + 1.7, z }
        );
      }
      OCC.push({ x, z, r: 2.8, s: 0.6 });
    }
    function modTwostorey(R, x, z, ry, V) {
      const F = frm(x, z, ry), w = 4, d = 3.6, h = 4.8, rh = 2.2;
      plinth(F, w + 0.6, d + 0.6, PA.ston2);
      lb(F, 0, 0.3 + h / 2, 0, w, h, d, mix(PA.stone, PA.ston2, V?.tint || 0));
      lb(F, 0, 0.3 + h - 0.1, 0, w + 0.14, 0.2, d + 0.14, PA.wood);
      lb(F, 0, 0.3 + 2.3, 0, w + 0.1, 0.14, d + 0.1, PA.wood);
      gb(F, 0, 0.3 + h, 0, w + 0.64, d + 0.56, rh, PA.roofA);
      const dy = 0.3 + h + rh * 0.34, dz = d * 0.34;
      lb(F, 0, dy + 0.55, dz, 1.15, 1.15, 1.05, PA.stone);
      gb(F, 0, dy + 1.12, dz, 1.32, 1.15, 0.55, PA.roofA);
      faceQ(F, 0, dy + 0.62, dz + 0.55, 0.52, 0.52, PA.win, 1);
      faceQ(F, 0, 0.36, d / 2 + 0.02, 0.8, 1.82, PA.wood, 0);
      faceQ(F, 0, 0.3 + 1.32, d / 2 + 0.02, 0.58, 0.62, PA.win, 1);
      faceQ(F, -w * 0.3, 0.3 + 2.72, d / 2 + 0.02, 0.6, 0.62, PA.win, 1);
      faceQ(F, w * 0.3, 0.3 + 2.72, d / 2 + 0.02, 0.6, 0.62, PA.win, 1);
      for (const s of [-1, 1]) {
        faceQX(F, s * (w / 2 + 0.02), 0.3 + 1.32, 0, 0.58, 0.62, PA.win, 1);
        faceQX(F, s * (w / 2 + 0.02), 0.3 + 2.72, 0, 0.58, 0.62, PA.win, 1);
      }
      chimney(F, w * 0.32, -d * 0.12, 0.3 + h + rh * 0.52, PA.ston2);
      stick(F(-w * 0.42, 0.3 + 2.55, d * 0.55), F(-w * 0.42, 0.36, d * 0.55), 0.07, 0.085, 5, PA.wood);
      OCC.push({ x, z, r: 3, s: 0.58 });
    }
    function modBarn(R, x, z, ry) {
      const F = frm(x, z, ry), w = 6.2, d = 4.3, h = 3.4, rh = 2.3;
      plinth(F, w + 0.6, d + 0.6, PA.ston2);
      lb(F, 0, 0.3 + h / 2, 0, w, h, d, PA.wood);
      lb(F, 0, 0.3 + h - 0.1, 0, w + 0.12, 0.2, d + 0.12, mix(PA.wood, [1, 1, 1], 0.25));
      gb(F, 0, 0.3 + h, 0, w + 0.7, d + 0.6, rh, PA.roofA);
      faceQ(F, 0, 0.36, d / 2 + 0.02, 1.9, 2.5, mix(PA.wood, [0, 0, 0], 0.16), 0);
      faceQ(F, -0.48, 0.36, d / 2 + 0.03, 0.07, 2.5, mix(PA.wood, [1, 1, 1], 0.18), 0);
      faceQ(F, 0.48, 0.36, d / 2 + 0.03, 0.07, 2.5, mix(PA.wood, [1, 1, 1], 0.18), 0);
      faceQ(F, 0, 0.3 + h + rh * 0.42, d / 2 + 0.02, 0.55, 0.55, PA.win, 1);
      chimney(F, w * 0.34, -d * 0.1, 0.3 + h + rh * 0.45, PA.ston2);
      OCC.push({ x, z, r: 3.6, s: 0.5 });
    }
    function modShed(R, x, z, ry) {
      const F = frm(x, z, ry), w = 2.4, d = 2, h = 1.85;
      plinth(F, w + 0.3, d + 0.3, PA.ston2);
      lb(F, 0, 0.3 + h / 2, 0, w, h, d, PA.wood);
      const p = F(0, 0.3 + h, 0);
      quad2(
        F(-w / 2 - 0.2, 0.3 + h, -d / 2 - 0.2),
        F(w / 2 + 0.2, 0.3 + h, -d / 2 - 0.2),
        F(w / 2 + 0.2, 0.3 + h + 0.62, d / 2 + 0.2),
        F(-w / 2 - 0.2, 0.3 + h + 0.62, d / 2 + 0.2),
        PA.roofA,
        { x, y: p.y - 0.6, z }
      );
      faceQ(F, 0, 0.36, d / 2 + 0.02, 0.62, 1.35, mix(PA.wood, [0, 0, 0], 0.14), 0);
      OCC.push({ x, z, r: 1.6, s: 0.48 });
    }
    function modChapel(R, x, z, ry) {
      const F = frm(x, z, ry), w = 3.4, d = 6, h = 3.4, rh = 2;
      plinth(F, w + 0.6, d + 0.8, PA.ston2);
      lb(F, 0, 0.3 + h / 2, 0, w, h, d, PA.stone);
      lb(F, 0, 0.3 + h - 0.1, 0, w + 0.1, 0.18, d + 0.1, PA.wood);
      gb(F, 0, 0.3 + h, 0, w + 0.65, d + 0.5, rh, PA.roofB);
      const tw = 2, th = 5.4;
      plinth(F, tw + 0.5, tw + 0.5, PA.ston2);
      lb(F, 0, 0.3 + th / 2, -d / 2, 0.2 + 0, -0, 0, PA.stone);
      const p = F(0, 0.3 + th / 2, -d / 2 - 0.55);
      box2(p.x, p.y, p.z, tw, th, tw, F.ry, PA.stone);
      const q = F(0, 0.3 + th, -d / 2 - 0.55);
      pyramid(q.x, q.y, q.z, tw * 0.78, tw * 0.78, 1.8, ry, PA.roofA);
      faceQ(F, 0, 0.3 + th * 0.55, -d / 2 - 0.55 - tw / 2 - 0.02, 0.5, 0.62, PA.win, 1);
      faceQ(F, 0, 0.36, d / 2 + 0.02, 0.9, 1.95, PA.wood, 0);
      for (let i = 0; i < 3; i++) {
        const zz = -d * 0.3 + i * d * 0.26;
        faceQX(F, -w / 2 - 0.02, 0.3 + 1.5, zz, 0.5, 0.62, PA.win, 1);
        faceQX(F, w / 2 + 0.02, 0.3 + 1.5, zz, 0.5, 0.62, PA.win, 1);
      }
      OCC.push({ x, z, r: 3.4, s: 0.6 });
    }
    function modStall(R, x, z, ry) {
      const F = frm(x, z, ry), w = 2.6, d = 1.9;
      const cloth = PA.cloth[Math.floor(R() * PA.cloth.length)];
      for (const sx of [-1, 1]) for (const sz of [-1, 1])
        stick(F(sx * w * 0.44, 0, sz * d * 0.4), F(sx * w * 0.44, 2, sz * d * 0.4), 0.05, 0.045, 4, PA.wood);
      lb(F, 0, 0.95, d * 0.36, w * 0.92, 0.1, 0.62, PA.wood);
      lb(F, 0, 0.52, d * 0.36, w * 0.8, 0.86, 0.5, mix(PA.wood, [1, 1, 1], 0.18));
      quad2(
        F(-w * 0.52, 2.05, -d * 0.52),
        F(w * 0.52, 2.05, -d * 0.52),
        F(w * 0.52, 2.05, d * 0.52),
        F(-w * 0.52, 2.05, d * 0.52),
        cloth,
        { x, y: 1.4, z }
      );
      quad2(
        F(-w * 0.52, 2.35, -d * 0.1),
        F(w * 0.52, 2.35, -d * 0.1),
        F(w * 0.52, 2.05, d * 0.52),
        F(-w * 0.52, 2.05, d * 0.52),
        mix(cloth, [1, 1, 1], 0.2),
        { x, y: 1.4, z }
      );
      OCC.push({ x, z, r: 1.7, s: 0.42 });
    }
    function modWell(R, x, z) {
      const y = gh(x, z);
      cyl(x, z, y - 1, y + 0.7, 1.05, 0.95, 12, PA.stone, 0);
      cyl(x, z, y + 0.7, y + 0.82, 1.14, 1.14, 12, PA.ston2, 1);
      for (const s of [-1, 1]) stick({ x: x + s * 0.9, y, z }, { x: x + s * 0.9, y: y + 2.1, z }, 0.07, 0.06, 4, PA.wood);
      gable(x, y + 2.05, z, 2.2, 1.5, 0.62, 0, PA.roofA);
      OCC.push({ x, z, r: 1.6, s: 0.48 });
    }
    function smallTree(R, x, z, s, leaf) {
      const y = gh(x, z), th = 0.9 * s;
      cyl(x, z, y - 0.2, y + th, 0.14 * s, 0.09 * s, 5, hexc(SE.trunk));
      const nb = 1 + Math.floor(R() * 2);
      for (let k = 0; k < nb; k++) {
        blob(
          x + (R() - 0.5) * 0.4 * s,
          y + th + s * 0.55 + k * s * 0.5,
          z + (R() - 0.5) * 0.4 * s,
          s * (0.62 + R() * 0.3),
          mul(leaf[Math.floor(R() * leaf.length)], 0.94 + R() * 0.14),
          6,
          3,
          0.24,
          R,
          0.9
        );
      }
      OCC.push({ x, z, r: s * 0.8, s: 0.18 });
    }
    function tuft(R, x, z, col, h) {
      const y = gh(x, z), lit = shade2({ x: 0, y: 1, z: 0 }, col);
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * TAU3 + R() * 0.9, w = 0.075 + R() * 0.05, dx = Math.cos(a), dz = Math.sin(a);
        const px = x + (R() - 0.5) * 0.22, pz = z + (R() - 0.5) * 0.22;
        const t = tri(
          { x: px - dx * w, y, z: pz - dz * w },
          { x: px + dx * w, y, z: pz + dz * w },
          { x: px + (R() - 0.5) * 0.3, y: y + h * (0.7 + R() * 0.6), z: pz + (R() - 0.5) * 0.3 },
          lit,
          null,
          1,
          1
        );
        if (t) t.off = -0.9;
      }
    }
    const ACTORS = [];
    function makeActor() {
      const A = {
        x: 0,
        y: 0,
        z: 0,
        ry: 0,
        ryC: 1,
        ryS: 0,
        b: [{ p: [0.105, 0.6, 0], co: 1, si: 0 }, { p: [-0.105, 0.6, 0], co: 1, si: 0 }, { p: [0, 0, 0], co: 1, si: 0 }],
        loop: null
      };
      return A;
    }
    function mark(A, bo, from) {
      for (let k = from; k < OUT.length; k++) {
        const T = OUT[k];
        T.ac = A;
        T.bo = bo;
        T.dbl = 1;
        T.off = -2.6;
      }
    }
    function F0() {
      const f = (lx, ly, lz) => ({ x: lx, y: ly, z: lz });
      f.y0 = 0;
      f.ry = 0;
      return f;
    }
    function buildPerson(R, A, cfg) {
      const cloth = PA.cloth[cfg.cloth % PA.cloth.length];
      const trim = mix(cloth, [1, 1, 1], 0.45), skin = PA.skin, met = PA.metal;
      const sc = cfg.type === "child" ? 0.72 : 1;
      const base = OUT.length;
      mark(A, 0, OUT.length);
      stick({ x: 0, y: 0, z: 0 }, { x: 0, y: -0.58, z: 0 }, 0.062, 0.055, 5, PA.pants);
      box2(0, -0.585, 0.04, 0.1, 0.07, 0.19, 0, PA.leather);
      mark(A, 0, base + 0);
      const s1 = OUT.length;
      stick({ x: 0, y: 0, z: 0 }, { x: 0, y: -0.58, z: 0 }, 0.062, 0.055, 5, PA.pants);
      box2(0, -0.585, 0.04, 0.1, 0.07, 0.19, 0, PA.leather);
      mark(A, 1, s1);
      const s2 = OUT.length;
      cyl(0, 0, 0.16, 1.02, 0.27, 0.2, 7, cloth, 0);
      cyl(0, 0, 0.95, 1.05, 0.225, 0.225, 7, trim, 1);
      blob(0, 1.1, 0, 0.225, cloth, 7, 3, 0.08, R, 0.62);
      cyl(0, 0, 1.02, 1.18, 0.075, 0.075, 5, skin, 0);
      blob(0, 1.34, 0, 0.178, skin, 8, 4, 0.04, R, 1);
      blob(0, 1.3, -0.05, 0.185, mix(skin, [0.35, 0.28, 0.24], 0.55), 8, 4, 0.06, R, 0.92);
      stick({ x: -0.2, y: 1.07, z: 0.02 }, { x: -0.245, y: 0.62, z: 0.06 }, 0.062, 0.052, 5, cloth);
      stick({ x: 0.2, y: 1.07, z: 0.02 }, { x: 0.245, y: 0.62, z: 0.06 }, 0.062, 0.052, 5, cloth);
      blob(-0.245, 0.6, 0.06, 0.055, skin, 5, 3, 0.05, R, 1);
      blob(0.245, 0.6, 0.06, 0.055, skin, 5, 3, 0.05, R, 1);
      if (cfg.type === "villager") {
        cyl(0, 0, 1.43, 1.56, 0.185, 0.155, 8, trim, 1);
        quad2(
          { x: -0.17, y: 0.18, z: 0.2 },
          { x: 0.17, y: 0.18, z: 0.2 },
          { x: 0.17, y: 0.6, z: 0.2 },
          { x: -0.17, y: 0.6, z: 0.2 },
          mix(cloth, [1, 1, 1], 0.6),
          { x: 0, y: 0.4, z: 0 }
        );
      }
      if (cfg.type === "guard") {
        blob(0, 1.4, 0, 0.205, met, 8, 4, 0.05, R, 0.78);
        cyl(0, 0, 1.34, 1.42, 0.215, 0.215, 8, met, 0);
        stick({ x: 0.3, y: 1.62, z: 0.04 }, { x: 0.32, y: 0.02, z: 0.1 }, 0.024, 0.021, 4, PA.wood);
        cone(0.32, 0.1, 0.02, 0.3, 0.055, 4, met, 0.79);
        quad2(
          { x: -0.21, y: 0.95, z: 0.24 },
          { x: 0.21, y: 0.95, z: 0.24 },
          { x: 0.21, y: 1.31, z: 0.24 },
          { x: -0.21, y: 1.31, z: 0.24 },
          trim,
          { x: 0, y: 1.1, z: 0 }
        );
      }
      if (cfg.type === "traveler") {
        cone(0, 0, 1.4, 1.63, 0.36, 9, trim, 0);
        blob(0, 1.02, -0.3, 0.2, PA.leather, 6, 3, 0.12, R, 0.82);
        stick({ x: 0.26, y: 0.96, z: 0.12 }, { x: 0.3, y: 0.02, z: 0.24 }, 0.026, 0.023, 4, PA.wood);
      }
      if (cfg.type === "child") {
        blob(0, 1.3, 0, 0.185, mix(skin, [0.42, 0.3, 0.24], 0.5), 8, 4, 0.05, R, 0.95);
      }
      if (cfg.type === "merchant") {
        blob(0, 1.42, 0, 0.195, trim, 7, 4, 0.08, R, 0.85);
        blob(0, 1.02, -0.34, 0.26, PA.leather, 7, 4, 0.1, R, 0.86);
      }
      if (cfg.type === "shepherd") {
        cyl(0, 0, 1.4, 1.68, 0.165, 0.145, 8, trim, 1);
        cyl(0, 0, 1.38, 1.44, 0.27, 0.27, 10, mix(trim, [1, 1, 1], 0.2), 0);
        stick({ x: 0.3, y: 1.7, z: 0.04 }, { x: 0.34, y: 0.02, z: 0.1 }, 0.024, 0.021, 4, PA.wood);
      }
      mark(A, 2, s2);
      if (sc !== 1) {
        for (let k = base; k < OUT.length; k++) {
          const T = OUT[k];
          T.ax *= sc;
          T.ay *= sc;
          T.az *= sc;
          T.bx *= sc;
          T.by *= sc;
          T.bz *= sc;
          T.cx *= sc;
          T.cy *= sc;
          T.cz *= sc;
        }
        for (const b of A.b) {
          b.p[0] *= sc;
          b.p[1] *= sc;
          b.p[2] *= sc;
        }
      }
    }
    const LQ = { x: 0, z: 0, dx: 0, dz: 0 };
    function loopPoint(x0, z0, x1, z1, s) {
      const w = x1 - x0, h = z1 - z0, per = 2 * (w + h);
      s = (s % per + per) % per;
      if (s < w) {
        LQ.x = x0 + s;
        LQ.z = z0;
        LQ.dx = 1;
        LQ.dz = 0;
      } else if (s < w + h) {
        LQ.x = x1;
        LQ.z = z0 + (s - w);
        LQ.dx = 0;
        LQ.dz = 1;
      } else if (s < 2 * w + h) {
        LQ.x = x1 - (s - w - h);
        LQ.z = z1;
        LQ.dx = -1;
        LQ.dz = 0;
      } else {
        LQ.x = x0;
        LQ.z = z1 - (s - 2 * w - h);
        LQ.dx = 0;
        LQ.dz = -1;
      }
    }
    function updateActor(A, t, dt) {
      if (!A.loop) return;
      const L = A.loop;
      loopPoint(L.x0, L.z0, L.x1, L.z1, L.phase + t * L.speed * L.dir);
      A.x = LQ.x;
      A.z = LQ.z;
      A.y = gh(LQ.x, LQ.z);
      A.ry = Math.atan2(LQ.dx * L.dir, LQ.dz * L.dir);
      A.ryC = Math.cos(A.ry);
      A.ryS = Math.sin(A.ry);
      const lp = t * 6.2 * L.speed + L.phase;
      const amp = 0.44;
      A.b[0].r = Math.sin(lp) * amp;
      A.b[1].r = -Math.sin(lp) * amp;
      A.b[0].co = Math.cos(A.b[0].r);
      A.b[0].si = Math.sin(A.b[0].r);
      A.b[1].co = Math.cos(A.b[1].r);
      A.b[1].si = Math.sin(A.b[1].r);
      A.b[2].co = 1;
      A.b[2].si = 0;
      A.y += Math.abs(Math.sin(lp)) * 0.02;
    }
    function toWorld(x, y, z, A, b, out) {
      const y1 = y * b.co - z * b.si, z1 = y * b.si + z * b.co;
      const X = x + b.p[0], Y = y1 + b.p[1], Z = z1 + b.p[2];
      out[0] = A.x + X * A.ryC + Z * A.ryS;
      out[1] = A.y + Y;
      out[2] = A.z - X * A.ryS + Z * A.ryC;
    }
    PA = palette();
    return {
      get triangles() {
        return OUT;
      },
      get occupancy() {
        return OCC;
      },
      get theme() {
        return TH;
      },
      get season() {
        return SE;
      },
      get palette() {
        return PA;
      },
      setTime(key) {
        if (!THEMES[key]) return false;
        state.time = key;
        TH = THEMES[key];
        PA = palette();
        return true;
      },
      clear() {
        OUT = [];
        OCC = [];
      },
      house(kind, seed, x, z, ry) {
        const fn = { cottage: modCottage, twostorey: modTwostorey, terrace: modTerrace, barn: modBarn, shed: modShed }[kind];
        if (!fn) throw new Error("Unsupported delivered house kind");
        const R = rng(seed);
        fn(R, x, z, ry, { chimney: R() < 0.68, tint: R() * 0.26 });
      },
      person(seed, type = "villager", cloth = 0) {
        const A = makeActor();
        buildPerson(rng(seed), A, { type, cloth });
        return A;
      },
      tree(seed, x, z, size = 1) {
        smallTree(rng(seed), x, z, size, SE.leaf.map(hexc));
      },
      tuft(seed, x, z, size = 0.4) {
        tuft(rng(seed), x, z, hexc(SE.g[0]), size);
      },
      quad: quad2,
      tri,
      box: box2,
      toWorld,
      shade: shade2,
      hexc,
      mix,
      rng
    };
  }

  // src/open-world/street/landscape.js
  var TAU = Math.PI * 2;
  var NEAR = 0.62;
  var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  var lerp = (a, b, t) => a + (b - a) * t;
  var DAY = {
    sky: ["#9dbec4", "#d8ded0", "#f4e6be"],
    hills: ["#a3b6a8", "#8ea991", "#769981"],
    field: ["#a6b79b", "#a7ba83", "#c0c888", "#a5b577"],
    shade: "#526f46",
    sun: "#f6e5ba",
    lightGrass: "#d8dc9e",
    soil: ["#8a935f", "#b9a477", "#dfbf93", "#e9cca0"],
    bank: ["#99a573", "#d2cb97"],
    water: ["#9ab69b", "#8eb19e", "#7ba69c"],
    ripples: "#e8ead0",
    cloud: "#fff4dc",
    stems: ["#677f4d", "#829050", "#5d7950"],
    flowers: ["#fff2c5", "#e7b892", "#ddabae", "#e8dbc1"]
  };
  var DUSK = {
    sky: ["#8b92aa", "#d5b8aa", "#ffdb9f"],
    hills: ["#b7aea0", "#9eaa8e", "#889b81"],
    field: ["#b4ae90", "#a7ad7e", "#c2b780", "#9da675"],
    shade: "#67644d",
    sun: "#ffc387",
    lightGrass: "#e3ca87",
    soil: ["#8e8f59", "#ad8e68", "#d4aa7e", "#e8c58e"],
    bank: ["#9ba270", "#d8c095"],
    water: ["#9eaf92", "#92ab9a", "#829f97"],
    ripples: "#f4d5af",
    cloud: "#fee9cb",
    stems: ["#777d51", "#8b8a58", "#627d58"],
    flowers: ["#f8e5b5", "#eebd96", "#e2aca9", "#e2d0bd"]
  };
  var NIGHT = {
    sky: ["#26374e", "#4f6774", "#84958f"],
    hills: ["#75858b", "#687e80", "#5f7777"],
    field: ["#647875", "#698471", "#82957c", "#687e69"],
    shade: "#3f5c54",
    sun: "#d7d5b3",
    lightGrass: "#a0aa88",
    soil: ["#576c5f", "#7f856e", "#a19a7b", "#b5ae89"],
    bank: ["#728777", "#a3a38b"],
    water: ["#799893", "#70928f", "#65868b"],
    ripples: "#bdd3c5",
    cloud: "#c5c8b9",
    stems: ["#4e6755", "#637b5c", "#526d5a"],
    flowers: ["#dcd4aa", "#bb9e87", "#b59b9e", "#c8c1ad"]
  };
  function hash(x, z, seed = 0) {
    let n = Math.imul(x, 73856093) ^ Math.imul(z, 19349663) ^ Math.imul(seed, 83492791);
    n = Math.imul(n ^ n >>> 16, 73244475);
    n = Math.imul(n ^ n >>> 16, 73244475);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  }
  function smoothNoise(x, z, seed) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const dx = x - ix, dz = z - iz;
    const a = dx * dx * (3 - 2 * dx), b = dz * dz * (3 - 2 * dz);
    return lerp(
      lerp(hash(ix, iz, seed), hash(ix + 1, iz, seed), a),
      lerp(hash(ix, iz + 1, seed), hash(ix + 1, iz + 1, seed), a),
      b
    );
  }
  function cameraDepth(view, x, z) {
    return (x - view.cam.x) * view.fwd.x - view.cam.y * view.fwd.y + (z - view.cam.z) * view.fwd.z;
  }
  function project(view, x, z, depth = cameraDepth(view, x, z)) {
    if (depth < NEAR) return null;
    const dx = x - view.cam.x, dz = z - view.cam.z, dy = -view.cam.y;
    const scale = view.focal / depth;
    return {
      x: view.width / 2 + (dx * view.right.x + dy * view.right.y + dz * view.right.z) * scale,
      y: view.height / 2 - (dx * view.upv.x + dy * view.upv.y + dz * view.upv.z) * scale,
      scale,
      depth
    };
  }
  function nearCrossing(a, b, aDepth, bDepth) {
    const t = (NEAR - aDepth) / (bDepth - aDepth);
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  }
  function worldPolygon(ctx, view, points) {
    let previous = points.at(-1), previousDepth = cameraDepth(view, ...previous);
    let started = false;
    ctx.beginPath();
    for (const point2 of points) {
      const depth = cameraDepth(view, ...point2);
      if (depth >= NEAR !== previousDepth >= NEAR) {
        const crossing = project(view, ...nearCrossing(previous, point2, previousDepth, depth), NEAR);
        if (started) ctx.lineTo(crossing.x, crossing.y);
        else {
          ctx.moveTo(crossing.x, crossing.y);
          started = true;
        }
      }
      if (depth >= NEAR) {
        const p = project(view, ...point2, depth);
        if (started) ctx.lineTo(p.x, p.y);
        else {
          ctx.moveTo(p.x, p.y);
          started = true;
        }
      }
      previous = point2;
      previousDepth = depth;
    }
    if (started) ctx.closePath();
    return started;
  }
  function ellipse(cx, cz, rx, rz, scale = 1, count2 = 72) {
    return Array.from({ length: count2 }, (_, i) => {
      const angle = i * TAU / count2;
      const rim = 1 + 7e-3 * Math.sin(angle * 11 + 0.7) + 9e-3 * Math.sin(angle * 7);
      return [cx + rx * Math.cos(angle) * scale * rim, cz + rz * Math.sin(angle) * scale * rim];
    });
  }
  function normalize(x, z) {
    const magnitude = Math.hypot(x, z) || 1;
    return [x / magnitude, z / magnitude];
  }
  function ribbon(points, width) {
    const edge = (side) => points.map(([x, z], i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const before = i === 0 ? normalize(b[0] - x, b[1] - z) : normalize(x - a[0], z - a[1]);
      const after = i === points.length - 1 ? before : normalize(b[0] - x, b[1] - z);
      const normal = normalize(-before[1] - after[1], before[0] + after[0]);
      const length = width * side / 2 / Math.max(0.55, normal[0] * -before[1] + normal[1] * before[0]);
      return [x + normal[0] * length, z + normal[1] * length];
    });
    return [...edge(1), ...edge(-1).reverse()];
  }
  function minDistanceSq(points, x, z) {
    let best = Infinity;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i];
      const dx = bx - ax, dz = bz - az;
      const amount = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      best = Math.min(best, (ax + dx * amount - x) ** 2 + (az + dz * amount - z) ** 2);
    }
    return best;
  }
  function routeLayers(points, width, kind) {
    const expansion = kind === "road" ? [0.78, 0.15, -0.26, -width * 0.55] : [3.6, 1.7, 0.75, 0];
    return expansion.map((extra) => ribbon(points, width + extra));
  }
  function routeTexture(points, width, center) {
    const flecks = [];
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [bx, bz] = points[i];
      const dx = bx - x, dz = bz - z;
      const magnitude = Math.hypot(dx, dz) || 1;
      const cut = clamp(((center.x - x) * dx + (center.z - z) * dz) / (magnitude * magnitude), 0, 1);
      if (Math.hypot(x + dx * cut - center.x, z + dz * cut - center.z) > 155) continue;
      const limit = 145 / magnitude;
      const first = Math.ceil(Math.max(0, cut - limit) * magnitude / 1.15);
      const end = Math.floor(Math.min(1, cut + limit) * magnitude / 1.15);
      for (let j = first; j <= end; j++) {
        const a = (j + hash(i, j, 38) * 0.6) * 1.15 / magnitude;
        const lateral = (hash(i, j, 17) - 0.5) * width * 0.86;
        flecks.push({
          x: x + dx * a - dz / magnitude * lateral,
          z: z + dz * a + dx / magnitude * lateral,
          shade: hash(i, j, 107) > 0.44,
          length: 0.045 + hash(i, j, 61) * 0.16
        });
      }
    }
    return flecks;
  }
  function drawBackdrop(ctx, view, palette, time2, elapsed2, groundY) {
    const { width, height } = view;
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    palette.sky.forEach((color, i) => sky.addColorStop(i / 2, color));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, groundY + 2);
    const rotation = Math.atan2(view.fwd.x, view.fwd.z);
    const focus = (0.43 + 0.22 * Math.sin(rotation - 0.6)) * width;
    const moon = time2 === "night";
    const diskRadius = Math.min(width, height) * (moon ? 0.044 : 0.055);
    const diskY = groundY - Math.min(groundY * 0.64, height * 0.15);
    if (diskY > -diskRadius * 2) {
      const halo = ctx.createRadialGradient(focus, diskY, diskRadius * 0.5, focus, diskY, diskRadius * 3.25);
      halo.addColorStop(0, palette.sun + "9b");
      halo.addColorStop(1, palette.sun + "00");
      ctx.fillStyle = halo;
      ctx.fillRect(focus - diskRadius * 3.3, diskY - diskRadius * 3.3, diskRadius * 6.6, diskRadius * 6.6);
      ctx.beginPath();
      ctx.arc(focus, diskY, diskRadius, 0, TAU);
      ctx.fillStyle = palette.sun;
      ctx.fill();
    }
    for (let layer = 0; layer < 3; layer++) {
      const base = groundY + (layer - 2) * height * 0.025;
      const amplitude = height * (0.12 - layer * 0.021);
      const step = Math.max(20, width / 24);
      const ridges = [];
      for (let x = -step; x <= width + step * 2; x += step) {
        const angle = rotation + x / width * 2.1;
        const crest = 0.22 + 0.47 * smoothNoise(Math.cos(angle) * (3 + layer), Math.sin(angle) * (3 + layer), 27 + layer) + 0.23 * Math.sin(2.9 * angle + layer * 3) ** 2;
        ridges.push([x, base - amplitude * crest]);
      }
      ctx.beginPath();
      ctx.moveTo(ridges[0][0], base + 1);
      ctx.lineTo(...ridges[0]);
      for (let i = 1; i < ridges.length - 1; i++) {
        const a = ridges[i], b = ridges[i + 1];
        ctx.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
      ctx.lineTo(width + step * 2, base + 1);
      ctx.closePath();
      ctx.fillStyle = palette.hills[layer];
      ctx.fill();
    }
    ctx.fillStyle = palette.cloud + "63";
    for (let i = 0; i < 5; i++) {
      const offset = (i * 0.224 + 0.104 + rotation * 0.013 + elapsed2 * 35e-5) % 1;
      const x = (offset < 0 ? offset + 1 : offset) * width;
      const y = groundY * (0.21 + i % 3 * 0.16) - height * 0.04;
      if (y < 0) continue;
      const length = Math.min(width * 0.1, height * 0.19) * (1 + i % 2 * 0.3);
      ctx.beginPath();
      ctx.ellipse(x, y, length, height * 55e-4, 0, 0, TAU);
      ctx.ellipse(x - length * 0.16, y - height * 35e-4, length * 0.63, height * 7e-3, 0, 0, TAU);
      ctx.fill();
    }
  }
  function drawField(ctx, view, palette, groundY) {
    const ground = ctx.createLinearGradient(0, groundY, view.width * 0.18, view.height);
    palette.field.forEach((color, i) => ground.addColorStop(i / 3, color));
    ctx.fillStyle = ground;
    ctx.fillRect(0, groundY, view.width, view.height - groundY + 1);
    const wash = ctx.createRadialGradient(
      view.width * 0.32,
      groundY + (view.height - groundY) * 0.49,
      0,
      view.width * 0.32,
      groundY + (view.height - groundY) * 0.49,
      Math.max(view.width, view.height) * 0.61
    );
    wash.addColorStop(0, palette.lightGrass + "53");
    wash.addColorStop(0.54, palette.lightGrass + "17");
    wash.addColorStop(1, palette.shade + "20");
    ctx.fillStyle = wash;
    ctx.fillRect(0, groundY, view.width, view.height - groundY);
  }
  function drawPatch(ctx, view, palette, point2) {
    const p = project(view, point2.x, point2.z);
    if (!p || p.depth > 180 || p.y < 0 || p.y > view.height + 100) return;
    const w = point2.radius * p.scale;
    const h = w * clamp(view.cam.y / p.depth, 0.13, 0.75) * point2.stretch;
    if (p.x < -w || p.x > view.width + w || p.y + h < 0 || p.y - h > view.height) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(w, h);
    const tint = point2.light ? palette.lightGrass : palette.shade;
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, tint + (point2.light ? "55" : "30"));
    gradient.addColorStop(0.48, tint + (point2.light ? "31" : "19"));
    gradient.addColorStop(1, tint + "00");
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function drawTuft(ctx, view, palette, plant, elapsed2) {
    const p = project(view, plant.x, plant.z);
    if (!p || p.depth > 83 || p.x < -10 || p.x > view.width + 10 || p.y < 0 || p.y > view.height + 12) return;
    const s = plant.size * p.scale;
    if (s < 1) return;
    const sway = Math.sin(elapsed2 * 1.45 + plant.phase) * s * 0.18;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + s * 0.35, p.y - s * 0.76, p.x + s * 0.9 + sway, p.y - s * 0.84);
    ctx.moveTo(p.x - 1, p.y - 0.25);
    ctx.quadraticCurveTo(p.x - s * 0.24, p.y - s * 0.55, p.x - s * 0.61 + sway, p.y - s * 0.66);
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x - s * 0.08, p.y - s * 0.54, p.x + s * 0.12 + sway, p.y - s * 1.14);
    ctx.strokeStyle = palette.stems[plant.color];
    ctx.lineWidth = clamp(s * 0.12, 0.55, 1.8);
    ctx.lineCap = "round";
    ctx.stroke();
    if (plant.flower && s > 1.6) {
      const r = clamp(s * 0.22, 0.7, 2.4);
      const fx = p.x + s * 0.12 + sway, fy = p.y - s * 1.14;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const angle = i * TAU / 4;
        const x = fx + Math.cos(angle) * r * 0.77, y = fy + Math.sin(angle) * r * 0.77;
        ctx.moveTo(x + r * 0.68, y);
        ctx.arc(x, y, r * 0.68, 0, TAU);
      }
      ctx.fillStyle = palette.flowers[plant.petal];
      ctx.fill();
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.43, 0, TAU);
      ctx.fillStyle = "#f2c777";
      ctx.fill();
    }
  }
  function createStreetLandscape({ map, getRoadWidth: getRoadWidth2, extraPath } = {}) {
    const roads = (map.roads || []).map((road) => ({
      points: road.points,
      width: getRoadWidth2(road),
      layers: routeLayers(road.points, getRoadWidth2(road), "road")
    }));
    const shorePath = map.elements?.find((item) => item.id === "lakeshore-path")?.points;
    if (shorePath?.length > 1) roads.push({ points: shorePath, width: 1.2, layers: routeLayers(shorePath, 1.2, "road") });
    if (extraPath?.length > 1) roads.push({ points: extraPath, width: 1.65, layers: routeLayers(extraPath, 1.65, "road") });
    const rivers = (map.rivers || []).map((river) => ({
      ...river,
      layers: routeLayers(river.points, river.width, "river")
    }));
    const lakes = (map.waterBodies || []).map((lake) => {
      const { cx, cz, rx, rz } = lake;
      const ripples = Array.from({ length: 126 }, (_, i) => {
        const angle = hash(i, 71, 17) * TAU, distance = Math.sqrt(hash(i, 71, 19)) * 0.95;
        return {
          x: cx + rx * distance * Math.cos(angle),
          z: cz + rz * distance * Math.sin(angle),
          length: 0.3 + hash(i, 9, 20) * 1.55,
          phase: hash(i, 9, 25) * TAU
        };
      });
      return { ...lake, ripples, edges: [1.075, 1.035, 1, 0.93, 0.76].map((scale) => ellipse(cx, cz, rx, rz, scale)) };
    });
    const terrain = (map.terrainZones || []).filter((zone) => zone.points?.length && zone.type !== "\u575D\u5B50\u5E73\u539F");
    let patches = [], plants = [], reeds = [], flecks = [], activeLakes = [], activeRoads = [], activeRivers = [];
    function rebuild(center) {
      patches = [];
      plants = [];
      reeds = [];
      const near = (route, radius) => minDistanceSq(route.points, center.x, center.z) < (radius + route.width / 2) ** 2;
      activeLakes = lakes.filter((lake) => Math.hypot(lake.cx - center.x, lake.cz - center.z) < Math.max(lake.rx, lake.rz) + 186);
      activeRoads = roads.filter((road) => near(road, 184));
      activeRivers = rivers.filter((river) => near(river, 184));
      flecks = activeRoads.flatMap((road) => routeTexture(road.points, road.width, center));
      const dry = (x, z) => !activeLakes.some((lake) => ((x - lake.cx) / lake.rx) ** 2 + ((z - lake.cz) / lake.rz) ** 2 < 1.06) && !activeRivers.some((river) => minDistanceSq(river.points, x, z) < (river.width / 2 + 0.9) ** 2);
      const verge = (x, z) => activeRoads.every((road) => minDistanceSq(road.points, x, z) > (road.width / 2 + 0.32) ** 2);
      const zone = (grid, extent, callback) => {
        const minX = Math.floor((center.x - extent) / grid), maxX = Math.ceil((center.x + extent) / grid);
        const minZ = Math.floor((center.z - extent) / grid), maxZ = Math.ceil((center.z + extent) / grid);
        for (let i = minX; i <= maxX; i++) for (let j = minZ; j <= maxZ; j++) {
          const x = (i + 0.1 + hash(i, j, 89) * 0.8) * grid, z = (j + 0.1 + hash(i, j, 90) * 0.8) * grid;
          callback(i, j, x, z);
        }
      };
      zone(12, 125, (i, j, x, z) => {
        if (hash(i, j, 3) > 0.74 || !dry(x, z)) return;
        patches.push({ x, z, radius: 3 + hash(i, j, 67) * 9, stretch: 0.7 + hash(i, j, 21) * 0.4, light: hash(i, j, 54) > 0.44 });
      });
      for (const [lakeIndex, lake] of activeLakes.entries()) {
        for (let i = 0; i < 126; i++) {
          const angle = (i + hash(i, lakeIndex, 44) * 0.7) * TAU / 126;
          if (hash(i, lakeIndex, 13) > 0.2 + 0.57 * Math.sin(angle * 6 + 0.6) ** 4) continue;
          for (let j = 0; j < 4; j++) {
            const offset = angle + (hash(i, j, 85) - 0.5) * 0.025;
            const shore = 1.008 + hash(i, j, 24) * 0.045;
            const x = lake.cx + Math.cos(offset) * lake.rx * shore, z = lake.cz + Math.sin(offset) * lake.rz * shore;
            if (!verge(x, z)) continue;
            reeds.push({ x, z, size: 0.27 + hash(i, j, 55) * 0.33, phase: hash(i, j, 54) * TAU, color: 2, flower: false });
          }
        }
      }
      zone(2.3, 77, (i, j, x, z) => {
        const density = 0.27 + smoothNoise(i * 0.13, j * 0.13, 61) * 0.32;
        if (hash(i, j, 2) > density || !dry(x, z) || !verge(x, z)) return;
        plants.push({
          x,
          z,
          size: 0.12 + hash(i, j, 32) * 0.27,
          phase: hash(i, j, 77) * TAU,
          color: Math.floor(hash(i, j, 44) * 3),
          flower: hash(i, j, 36) > 0.73,
          petal: Math.floor(hash(i, j, 75) * 4)
        });
      });
    }
    function draw(ctx, view, time2, elapsed2 = 0) {
      const palette = time2 === "night" ? NIGHT : time2 === "dusk" || time2 === "dawn" ? DUSK : DAY;
      const horizon = view.height / 2 + view.focal * view.fwd.y / Math.hypot(view.fwd.x, view.fwd.z);
      const groundY = clamp(horizon + view.height * 0.107, 0, view.height * 0.53);
      ctx.save();
      if (groundY > 1) drawBackdrop(ctx, view, palette, time2, elapsed2, groundY);
      drawField(ctx, view, palette, groundY);
      if (groundY > 1) {
        const mist = ctx.createLinearGradient(0, groundY - 15, 0, groundY + 20);
        mist.addColorStop(0, palette.field[0] + "00");
        mist.addColorStop(0.44, palette.field[0] + "83");
        mist.addColorStop(1, palette.field[0] + "00");
        ctx.fillStyle = mist;
        ctx.fillRect(0, groundY - 15, view.width, 35);
      }
      ctx.beginPath();
      ctx.rect(0, groundY, view.width, view.height - groundY);
      ctx.clip();
      for (const zone of terrain) if (worldPolygon(ctx, view, zone.points)) {
        ctx.fillStyle = palette.shade + (zone.type.includes("\u5C71") ? "1e" : "13");
        ctx.fill();
      }
      for (const patch of patches) drawPatch(ctx, view, palette, patch);
      const paint = (points, color) => {
        if (!worldPolygon(ctx, view, points)) return false;
        ctx.fillStyle = color;
        ctx.fill();
        return true;
      };
      const waterColors = [...palette.bank, ...palette.water];
      for (const river of activeRivers) river.layers.forEach((points, i) => paint(points, waterColors[i]));
      for (const lake of activeLakes) {
        lake.edges.forEach((points, i) => paint(points, waterColors[i]));
        if (!worldPolygon(ctx, view, lake.edges[2])) continue;
        ctx.save();
        ctx.clip();
        for (const ripple of lake.ripples) {
          const beat = Math.sin(elapsed2 * 0.75 + ripple.phase);
          const p = project(view, ripple.x + beat * 0.25, ripple.z);
          if (!p || p.depth > 125 || p.x < -70 || p.x > view.width + 70 || p.y < groundY || p.y > view.height) continue;
          const length = ripple.length * p.scale;
          ctx.globalAlpha = 0.21 + 0.16 * beat;
          ctx.fillStyle = palette.ripples;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, length, clamp(length * 0.036, 0.32, 1.2), -0.025, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
      palette.soil.forEach((color, i) => {
        for (const road of activeRoads) paint(road.layers[i], i === 3 ? color + "9a" : color);
      });
      for (const fleck of flecks) {
        const p = project(view, fleck.x, fleck.z);
        if (!p || p.depth > 70 || p.x < -10 || p.x > view.width + 10 || p.y < groundY || p.y > view.height) continue;
        const s = clamp(p.scale * fleck.length, 0.6, 3.5);
        ctx.fillStyle = fleck.shade ? palette.soil[1] + "6e" : palette.soil[3] + "99";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, s, s * 0.26, -0.12, 0, TAU);
        ctx.fill();
      }
      for (const plant of plants) drawTuft(ctx, view, palette, plant, elapsed2);
      for (const reed of reeds) drawTuft(ctx, view, palette, reed, elapsed2);
      ctx.restore();
    }
    return { rebuild, draw };
  }

  // src/open-world/street/cozy-buildings.js
  var import_houses2 = __toESM(require_houses(), 1);
  var STORY_HEIGHT = 2.55;
  var wallColors = {
    bamboo: ["#e3c793", "#c3a372", "#fae9c0", "#8b6a49"],
    plank: ["#c6976b", "#ac7c56", "#efd0a3", "#75543b"],
    lumber: ["#ae805b", "#91694c", "#dab288", "#634b3a"],
    plaster: ["#eee3cf", "#cfbea4", "#fff1d4", "#91694f"],
    tileFace: ["#ead5ba", "#cdb79c", "#fff0d4", "#9a6c4c"]
  };
  var roofColors = {
    thatch: ["#c7975e", "#b0804f", "#ddae70", "#856449"],
    tin: ["#88989b", "#73858b", "#afbbb3", "#5f7076"],
    tileDark: ["#626576", "#55596b", "#848490", "#454552"],
    tileRed: ["#af6c58", "#9a594a", "#cc8c71", "#784a42"],
    shingle: ["#927454", "#806347", "#b09166", "#654c40"]
  };
  var colorSets = {
    cottage: ["lumber_cabin", "thatch_bamboo", "veranda_wood"],
    twostorey: ["dai_stilt", "brick_dai", "veranda_wood"],
    terrace: ["veranda_wood", "brick_dai", "dai_stilt"],
    barn: ["thatch_bamboo", "lumber_cabin"],
    shed: ["lumber_cabin", "thatch_bamboo"]
  };
  function styleForStreetHouse(house) {
    const palette = colorSets[house.kind] || colorSets.cottage;
    const index = import_houses2.default.variantFor("frontage", 0, house.seed ?? house.id) % palette.length;
    return palette[index];
  }
  function styleForOwnedHouse(home) {
    return home?.bamboo ? "dai_stilt" : "lumber_cabin";
  }
  function createCozyBuildings({ geometry }) {
    const { hexc, mix, quad: quad2, tri } = geometry;
    const colors = /* @__PURE__ */ new Map();
    function color(hex) {
      if (!colors.has(hex)) colors.set(hex, hexc(hex));
      return colors.get(hex);
    }
    function draw(house, { styleId = styleForStreetHouse(house), tier = 0, time: time2 = "noon", detail = true } = {}) {
      const style2 = import_houses2.default.STYLE_MAP[styleId] || import_houses2.default.STYLE_MAP.dai_stilt;
      const spec = import_houses2.default.resolveParams(style2, tier);
      const explicitModel = Boolean(house.styleId);
      const seed = import_houses2.default.variantFor(style2.id, tier, house.seed ?? house.id);
      const random = geometry.rng(seed);
      const night = time2 === "dusk" || time2 === "night";
      const material = (hex) => night ? mix(color(hex), color("#59647c"), time2 === "night" ? 0.43 : 0.26) : color(hex);
      const [wall, wallEnd, trim, timber] = (wallColors[spec.wall] || wallColors.bamboo).map(material);
      const [roof, roofShade, roofLight, ridge] = (roofColors[spec.roof] || roofColors.tileDark).map(material);
      const tint = 0.05 + random() * 0.12;
      const upperWall = mix(wall, trim, tint);
      const lowerWall = mix(wall, timber, tint * 0.6);
      const warmWood = mix(timber, trim, 0.19);
      const plankLight = mix(warmWood, trim, 0.26);
      const windowColor = color(night ? "#f4ce8b" : "#585e55");
      const windowShade = color(night ? "#c6925d" : "#797b68");
      const doorColor = material("#795941");
      const gutter = mix(ridge, roof, 0.25);
      const width = house.width ?? style2.footprint.w;
      const depth = house.depth ?? style2.footprint.d;
      const ax = width / 2, az = depth / 2;
      const angle = house.ry ?? 0, c = Math.cos(angle), s = Math.sin(angle);
      const smallShed = house.kind === "shed";
      const storeys = Math.max(spec.storeys ?? 1, house.kind === "twostorey" ? 2 : 1);
      const stilt = smallShed ? 0.13 : spec.stilt;
      const floor = stilt + storeys * (smallShed ? 1.92 : STORY_HEIGHT);
      const overhang = smallShed ? 0.26 : explicitModel ? 0.72 : 0.36;
      const peak = floor + Math.min(smallShed ? 1.55 : 3.45, az * (spec.pitch || 0.9) * 0.94);
      const skirt = smallShed ? 0.13 : 0.23;
      const porch = !smallShed && (spec.deck || spec.balcony || spec.courtyard);
      const porchDepth = house.setback ? Math.min(0.85, house.setback * 0.8) : 1.1;
      const pillar = smallShed ? 0.12 : 0.16;
      function point2(x, y, z) {
        return { x: house.x + x * c + z * s, y, z: house.z - x * s + z * c };
      }
      function face(vertices, paint, hint) {
        const p = vertices.map((vertex) => point2(...vertex));
        const normalFrom = hint ? point2(...hint) : void 0;
        if (p.length === 3) tri(p[0], p[1], p[2], paint, normalFrom, !hint, true);
        else quad2(p[0], p[1], p[2], p[3], paint, normalFrom, !hint, true);
      }
      function pier(x, z, xSize, zSize, bottom, top, paint) {
        if (top <= bottom) return;
        const l = x - xSize / 2, r = x + xSize / 2, b = z - zSize / 2, f = z + zSize / 2;
        const side = mix(paint, timber, 0.22);
        const inside = [x, (top + bottom) * 0.5, z];
        face([[l, bottom, f], [r, bottom, f], [r, top, f], [l, top, f]], paint, inside);
        face([[r, bottom, b], [l, bottom, b], [l, top, b], [r, top, b]], side, inside);
        face([[l, bottom, b], [l, bottom, f], [l, top, f], [l, top, b]], side, inside);
        face([[r, bottom, f], [r, bottom, b], [r, top, b], [r, top, f]], side, inside);
        face([[l, top, b], [r, top, b], [r, top, f], [l, top, f]], mix(paint, trim, 0.14), inside);
      }
      function facade(half, depthAt, positive, sideWall = false) {
        const sign = positive ? 1 : -1;
        const inside = [0, stilt + 0.7, 0];
        const p = (v, y) => sideWall ? [depthAt * sign, y, v] : [v, y, depthAt * sign];
        const main = positive && !sideWall;
        const wallShade = sideWall ? wallEnd : main ? upperWall : lowerWall;
        const darkWall = mix(wallShade, timber, 0.2);
        function rect2(left, right, low, high, paint) {
          if (right - left < 4e-3 || high - low < 4e-3) return;
          face([p(left, low), p(right, low), p(right, high), p(left, high)], paint, inside);
        }
        function boards(left, right, low, high) {
          if (low >= high) return;
          if (!detail || high - low < 0.62 || spec.wall === "plaster" || spec.wall === "tileFace") {
            rect2(left, right, low, high, wallShade);
            return;
          }
          const count2 = Math.max(2, Math.round((high - low) / 0.49));
          const layer = (high - low) / count2;
          for (let row = 0; row < count2; row++) {
            const y = low + row * layer;
            rect2(left, right, y, y + layer, mix(wallShade, darkWall, row % 2 ? 0.3 : 0.1));
          }
        }
        function opening(left, right, low, high, isDoor) {
          const frame2 = Math.min(0.13, (right - left) * 0.14);
          const jamb = main ? trim : mix(trim, wallEnd, 0.24);
          rect2(left, right, low, low + frame2, jamb);
          rect2(left, right, high - frame2, high, jamb);
          rect2(left, left + frame2, low + frame2, high - frame2, jamb);
          rect2(right - frame2, right, low + frame2, high - frame2, jamb);
          const mid = (left + right) * 0.5;
          if (isDoor) {
            rect2(left + frame2, mid, low + frame2, high - frame2, doorColor);
            rect2(mid, right - frame2, low + frame2, high - frame2, mix(doorColor, warmWood, 0.35));
            return;
          }
          rect2(left + frame2, mid - 0.027, low + frame2, high - frame2, windowColor);
          rect2(mid + 0.027, right - frame2, low + frame2, high - frame2, windowShade);
          rect2(mid - 0.027, mid + 0.027, low + frame2, high - frame2, jamb);
        }
        const levelHeight = (floor - stilt) / storeys;
        const bays = smallShed ? 1 : main ? 3 : 2;
        const bandWidth = 2 * half / bays;
        for (let level = 0; level < storeys; level++) {
          const baseY = stilt + level * levelHeight;
          const topY = baseY + levelHeight;
          for (let bay = 0; bay < bays; bay++) {
            const x = -half + bay * bandWidth;
            const x2 = x + bandWidth;
            const centre = (x + x2) * 0.5;
            const door = main && level === 0 && bay === Math.floor(bays / 2);
            const blank = !door && (smallShed || !detail && !main || !main && bay === 0);
            if (blank) {
              boards(x, x2, baseY, topY);
              continue;
            }
            const ww = Math.min(door ? 0.96 : 1.12, bandWidth * (door ? 0.72 : 0.66));
            const offset = detail && !door && bay === 0 ? bandWidth * 0.04 : 0;
            const left = centre - ww / 2 + offset, right = centre + ww / 2 + offset;
            const low = baseY + (door ? 0.02 : 0.86);
            const high = baseY + (door ? 1.82 : 1.68);
            boards(x, left, baseY, topY);
            boards(right, x2, baseY, topY);
            boards(left, right, baseY, low);
            boards(left, right, high, topY);
            opening(left, right, low, high, door);
          }
        }
      }
      if (stilt > 0.42) {
        const supports = ax > 2.8 ? [-ax + 0.21, 0, ax - 0.21] : [-ax + 0.2, ax - 0.2];
        for (const x of supports) {
          for (const z of [-az + 0.19, az - 0.18]) pier(x, z, pillar, pillar, 0, stilt, warmWood);
        }
        pier(0, 0, width + 0.16, depth + 0.12, stilt - 0.2, stilt, warmWood);
        if (detail && porch && (!house.setback || house.setback > 0.86)) {
          const steps = Math.min(5, Math.ceil(stilt / 0.32));
          const stairDepth = house.setback ? Math.min(0.55, house.setback - porchDepth + 0.25) : 1.2;
          const stairX = width > 0.5 ? width / 6 : 0;
          for (let i = 0; i < steps; i++) {
            const step = (i + 0.5) * stairDepth / steps;
            pier(
              stairX,
              az + porchDepth + step,
              0.98,
              stairDepth / steps + 0.03,
              0,
              stilt * (steps - i) / steps,
              plankLight
            );
          }
        }
      } else {
        pier(0, 0, width + 0.09, depth + 0.08, 0, Math.max(0.1, stilt), mix(timber, trim, 0.44));
      }
      facade(ax, az, true);
      facade(ax, az, false);
      facade(az, ax, true, true);
      facade(az, ax, false, true);
      if (detail && !smallShed) {
        for (const side of [-1, 1]) {
          for (const x of [-ax + 0.06, ax - 0.06]) pier(x, side * az, 0.11, 0.12, stilt, floor, warmWood);
          if (storeys > 1) pier(0, side * az, width + 0.1, 0.11, stilt + STORY_HEIGHT - 0.055, stilt + STORY_HEIGHT + 0.06, plankLight);
        }
      }
      if (porch) {
        pier(0, az + porchDepth / 2, width + 0.23, porchDepth, stilt - 0.18, stilt, plankLight);
        if (detail && spec.railing) {
          for (const sign of [-1, 1]) {
            const end = sign * ax;
            const start = sign * ax * 0.41;
            const midpoint = (end + start) * 0.5;
            pier(midpoint, az + porchDepth, Math.abs(end - start), 0.085, stilt + 0.56, stilt + 0.66, plankLight);
            for (const x of [end, start, midpoint]) pier(x, az + porchDepth, 0.082, 0.085, stilt, stilt + 0.64, warmWood);
          }
        }
      }
      const eave = ax + overhang, reach = az + overhang;
      const shape = spec.roof === "thatch" ? 0.93 : 0.87;
      const roofHeight = (fraction) => floor + (peak - floor) * fraction ** shape;
      for (const sign of [-1, 1]) {
        const gableX = sign * ax;
        face([[gableX, floor, -az], [gableX, floor, az], [gableX, roofHeight(1) - 0.1, 0]], wallEnd, [0, floor, 0]);
        if (detail && !smallShed) {
          const frameX = sign * (ax + 0.02);
          face([
            [frameX, floor + 0.44, -0.27],
            [frameX, floor + 0.44, 0.27],
            [frameX, floor + 0.91, 0.19],
            [frameX, floor + 0.91, -0.19]
          ], warmWood, [0, floor, 0]);
        }
      }
      const roofStart = geometry.triangles.length;
      const rows = detail ? smallShed ? 5 : 7 : 3;
      for (const sign of [-1, 1]) {
        for (let row = 0; row < rows; row++) {
          const t0 = row / rows, t1 = (row + 1) / rows;
          const z0 = sign * reach * (1 - t0), z1 = sign * reach * (1 - t1);
          const surface = mix(sign > 0 ? roof : roofShade, roofLight, 0.07 + row / rows * 0.22 + random() * 0.08);
          const split = detail && !smallShed ? row % 2 ? 0.29 : -0.26 : 0;
          const across = detail && !smallShed ? [-eave, split, eave] : [-eave, eave];
          const top = roofHeight(t1), bottom = roofHeight(t0);
          for (const edge of [-eave, eave]) {
            face([[edge, bottom - 0.14, z0], [edge, bottom, z0], [edge, top, z1], [edge, top - 0.14, z1]], gutter, [0, floor, 0]);
          }
          for (let tile = 0; tile < across.length - 1; tile++) {
            const left = across[tile], right = across[tile + 1];
            const paint = mix(surface, tile % 2 === 0 ? roofShade : roofLight, random() * 0.2);
            const lipZ = z0 + (z1 - z0) * 0.18;
            if (detail) {
              const lipY = bottom + (top - bottom) * 0.18;
              face(
                [[left, bottom, z0], [right, bottom, z0], [right, lipY, lipZ], [left, lipY, lipZ]],
                mix(paint, ridge, 0.37),
                [0, floor - 0.3, 0]
              );
              face([[left, lipY, lipZ], [right, lipY, lipZ], [right, top, z1], [left, top, z1]], paint, [0, floor - 0.3, 0]);
            } else {
              face([[left, bottom, z0], [right, bottom, z0], [right, top, z1], [left, top, z1]], paint, [0, floor - 0.3, 0]);
            }
          }
        }
        const pieces = detail ? Math.ceil(eave * 2 / 1.1) : 1;
        for (let piece = 0; piece < pieces; piece++) {
          const left = -eave + eave * 2 * piece / pieces, right = -eave + eave * 2 * (piece + 1) / pieces;
          face([
            [left, floor - skirt, sign * reach],
            [right, floor - skirt, sign * reach],
            [right, floor + 0.012, sign * reach],
            [left, floor + 0.012, sign * reach]
          ], gutter, [0, floor - 0.3, 0]);
        }
      }
      pier(0, 0, eave * 2 + 0.12, 0.13, peak - 0.06, peak + 0.12, ridge);
      if ((spec.ridgeOrnament || house.kind === "twostorey") && !smallShed) {
        for (const sign of [-1, 1]) {
          const x = sign * (eave - 0.03);
          const tip = sign * (eave + 0.14);
          const paint = mix(ridge, roofLight, 0.34);
          face([
            [x, peak - 0.03, 0.068],
            [tip, peak + 0.48, 0.035],
            [sign * (eave + 0.35), peak + 0.55, 0.02],
            [tip, peak + 0.17, 0.063]
          ], paint);
          face([
            [x, peak - 0.03, -0.068],
            [tip, peak + 0.48, -0.035],
            [sign * (eave + 0.35), peak + 0.55, -0.02],
            [tip, peak + 0.17, -0.063]
          ], paint);
        }
      }
      for (let index = roofStart; index < geometry.triangles.length; index++) geometry.triangles[index].roofBias = 0.7;
      if (detail && spec.courtyard) {
        const landing = az + porchDepth;
        for (const sign of [-1, 1]) {
          const x = sign * (ax * 0.74);
          pier(x, landing, ax * 0.48, 0.13, 0, 0.79, wallEnd);
          pier(x, landing, ax * 0.5, 0.2, 0.78, 0.89, trim);
        }
        const posts = [-ax * 0.43, ax * 0.43];
        for (const x of posts) pier(x, landing, 0.24, 0.24, 0, 1.63, warmWood);
        const west = posts[0] - 0.23, east = posts[1] + 0.23;
        face([
          [west, 1.62, landing + 0.34],
          [east, 1.62, landing + 0.34],
          [east, 1.98, landing - 0.37],
          [west, 1.98, landing - 0.37]
        ], roof, [0, 1.35, 0]);
      }
      if (detail && spec.chimney && seed % 3 !== 0) {
        const x = seed % 2 ? -ax * 0.62 : ax * 0.56;
        const z = -az * 0.38;
        const y = roofHeight(1 - Math.abs(z) / reach) - 0.16;
        const stone = material("#a58a76");
        pier(x, z, 0.52, 0.52, y, y + 0.98, stone);
        pier(x, z, 0.65, 0.62, y + 0.85, y + 1.04, ridge);
      }
      if (detail && spec.lowerEave && porch) {
        const outer = az + porchDepth + 0.12;
        const outerY = stilt + 2.22;
        const pieces = Math.ceil((width + 0.44) / 1.1);
        for (let piece = 0; piece < pieces; piece++) {
          const left = -ax - 0.22 + (width + 0.44) * piece / pieces, right = left + (width + 0.44) / pieces;
          face([
            [left, outerY, outer],
            [right, outerY, outer],
            [right, outerY + 0.34, az + 0.035],
            [left, outerY + 0.34, az + 0.035]
          ], mix(roof, roofLight, piece % 2 ? 0.09 : 0.04), [0, stilt, 0]);
          face([
            [left, outerY - 0.085, outer],
            [right, outerY - 0.085, outer],
            [right, outerY, outer],
            [left, outerY, outer]
          ], ridge, [0, stilt, 0]);
        }
      }
    }
    return { draw };
  }

  // src/open-world/street/cozy-planting.js
  var import_content_flora = __toESM(require_content_flora(), 1);

  // src/open-world/sheep-sprites.js
  var SHEEP_COLORS = [
    { n: "\u5976\u6CB9", base: "#F6EDDB", deep: "#8C7860" },
    { n: "\u71D5\u9EA6", base: "#E6D5B8", deep: "#7E6A52" },
    { n: "\u96FE\u84DD", base: "#CBD8DA", deep: "#5F7276" },
    { n: "\u6D45\u7C89", base: "#F4D1C9", deep: "#8E655E" },
    { n: "\u82D4\u7EFF", base: "#CBD8B3", deep: "#68794F" },
    { n: "\u4E91\u767D", base: "#FBF7EF", deep: "#7C6B58" },
    { n: "\u53EF\u53EF", base: "#B79C87", deep: "#4F3E32" }
  ];
  var SHEEP_HATS = [
    { key: "none", label: "\u65E0" },
    { key: "straw", label: "\u8349\u5E3D" },
    { key: "knit", label: "\u9488\u7EC7\u5E3D" },
    { key: "flower", label: "\u5C0F\u82B1\u51A0" },
    { key: "party", label: "\u6D3E\u5BF9\u5E3D" },
    { key: "shell", label: "\u8D1D\u58F3\u5E3D" },
    { key: "scarf", label: "\u56F4\u5DFE" },
    { key: "bell", label: "\u94C3\u94DB" }
  ];
  function createSheepSpriteFactory(createCanvas2) {
    if (typeof createCanvas2 !== "function") throw new TypeError("A Canvas factory is required");
    const COLORS = SHEEP_COLORS, HATS2 = SHEEP_HATS;
    var spriteCache = {}, sheepSpriteKeys = [], disposed = false;
    var TAU3 = Math.PI * 2;
    function clamp3(v, a, b) {
      return v < a ? a : v > b ? b : v;
    }
    function lerp2(a, b, t) {
      return a + (b - a) * t;
    }
    function smooth(t) {
      return t * t * (3 - 2 * t);
    }
    function rnd(seed) {
      var s = seed >>> 0;
      return function() {
        s = s * 1664525 + 1013904223 >>> 0;
        return s / 4294967296;
      };
    }
    function rr(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }
    function drawHat(g, hat, hx, hy) {
      var i, a;
      switch (hat) {
        case "straw":
          g.fillStyle = "#CBA96F";
          g.beginPath();
          g.ellipse(hx, hy + 12, 54, 16, 0, 0, TAU3);
          g.fill();
          g.fillStyle = "#E4C98F";
          g.beginPath();
          g.ellipse(hx, hy + 9, 54, 15, 0, 0, TAU3);
          g.fill();
          g.fillStyle = "#D7B474";
          g.beginPath();
          g.ellipse(hx, hy - 4, 30, 27, 0, Math.PI, TAU3);
          g.fill();
          g.fillStyle = "rgba(150,110,60,.30)";
          g.fillRect(hx - 30, hy - 7, 60, 7);
          break;
        case "knit":
          g.fillStyle = "#C98E8E";
          g.beginPath();
          g.ellipse(hx, hy + 2, 33, 22, 0, Math.PI, TAU3);
          g.fill();
          g.fillStyle = "#D9A0A0";
          g.fillRect(hx - 33, hy - 4, 66, 10);
          g.strokeStyle = "rgba(255,255,255,.35)";
          g.lineWidth = 1.6;
          for (i = -2; i <= 2; i++) {
            g.beginPath();
            g.moveTo(hx + i * 11, hy - 4);
            g.lineTo(hx + i * 11, hy - 26);
            g.stroke();
          }
          g.fillStyle = "#EBD3D3";
          g.beginPath();
          g.arc(hx, hy - 30, 9, 0, TAU3);
          g.fill();
          break;
        case "flower":
          g.strokeStyle = "#B7C68F";
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(hx, hy + 6, 36, 12, 0, 0, TAU3);
          g.stroke();
          var fc = ["#F7E2A0", "#F3C3C3", "#FBF7EC", "#D9C7E8", "#F7D2AC"];
          for (i = 0; i < 5; i++) {
            a = i / 5 * TAU3 - 0.5;
            var fx = hx + Math.cos(a) * 34, fy = hy + 6 + Math.sin(a) * 12;
            g.fillStyle = fc[i];
            for (var p = 0; p < 5; p++) {
              var pa = p / 5 * TAU3;
              g.beginPath();
              g.arc(fx + Math.cos(pa) * 4, fy + Math.sin(pa) * 4, 3.4, 0, TAU3);
              g.fill();
            }
            g.fillStyle = "#E8B85E";
            g.beginPath();
            g.arc(fx, fy, 2.4, 0, TAU3);
            g.fill();
          }
          break;
        case "party":
          g.fillStyle = "#D9A6B0";
          g.beginPath();
          g.moveTo(hx - 26, hy + 8);
          g.lineTo(hx, hy - 48);
          g.lineTo(hx + 26, hy + 8);
          g.closePath();
          g.fill();
          g.save();
          g.clip();
          g.fillStyle = "#F6E7E9";
          for (i = -3; i <= 3; i++) {
            g.beginPath();
            g.moveTo(hx + i * 16 - 6, hy + 10);
            g.lineTo(hx + i * 16 + 2, hy - 50);
            g.lineTo(hx + i * 16 + 10, hy - 50);
            g.lineTo(hx + i * 16 + 2, hy + 10);
            g.closePath();
            g.fill();
          }
          g.restore();
          g.fillStyle = "#F2D9A0";
          g.beginPath();
          g.arc(hx, hy - 50, 7, 0, TAU3);
          g.fill();
          break;
        case "shell":
          g.fillStyle = "#EFCDC4";
          g.beginPath();
          g.ellipse(hx, hy + 10, 38, 16, 0, Math.PI, TAU3);
          g.fill();
          g.strokeStyle = "rgba(190,140,130,.55)";
          g.lineWidth = 2;
          for (i = 1; i < 6; i++) {
            var t = i / 6;
            g.beginPath();
            g.moveTo(hx, hy + 10);
            g.lineTo(hx - 38 + 76 * t, hy + 10 - Math.sin(t * Math.PI) * 32);
            g.stroke();
          }
          break;
        case "scarf":
          g.fillStyle = "#C7D3B0";
          g.beginPath();
          g.ellipse(hx - 4, hy + 22, 36, 12, 0.1, 0, TAU3);
          g.fill();
          g.fillStyle = "#B3C29B";
          g.beginPath();
          g.moveTo(hx - 34, hy + 20);
          g.lineTo(hx - 44, hy + 56);
          g.lineTo(hx - 26, hy + 52);
          g.lineTo(hx - 18, hy + 22);
          g.closePath();
          g.fill();
          break;
        case "bell":
          g.fillStyle = "#B9873F";
          g.beginPath();
          g.ellipse(hx - 4, hy + 24, 32, 8, 0, 0, TAU3);
          g.fill();
          g.fillStyle = "#E7B85C";
          g.beginPath();
          g.moveTo(hx + 30, hy + 6);
          g.bezierCurveTo(hx + 44, hy + 8, hx + 46, hy + 26, hx + 46, hy + 30);
          g.lineTo(hx + 14, hy + 30);
          g.bezierCurveTo(hx + 16, hy + 18, hx + 22, hy + 8, hx + 30, hy + 6);
          g.fill();
          g.fillStyle = "#C99A44";
          g.beginPath();
          g.arc(hx + 30, hy + 33, 3.6, 0, TAU3);
          g.fill();
          break;
      }
    }
    function makeSheepSprite(ci, hat, flip, variant) {
      var key = ci + "|" + hat + "|" + (flip ? 1 : 0) + "|" + variant;
      if (spriteCache[key]) {
        sheepSpriteKeys.splice(sheepSpriteKeys.indexOf(key), 1);
        sheepSpriteKeys.push(key);
        return spriteCache[key];
      }
      var S = 320, cv = createCanvas2();
      cv.width = S;
      cv.height = S;
      var g = cv.getContext("2d"), col = COLORS[ci];
      var hi0 = HATS2.findIndex(function(h) {
        return h.key === hat;
      });
      var R = rnd(917 + variant * 131 + ci * 17 + hi0 * 71);
      g.save();
      if (flip) {
        g.translate(S, 0);
        g.scale(-1, 1);
      }
      var bx = 172, by = 198, brx = 84, bry = 56;
      g.fillStyle = col.deep;
      g.globalAlpha = 0.92;
      var legs = [[bx - 46, 244], [bx - 12, 254], [bx + 24, 252], [bx + 54, 242]];
      for (var li = 0; li < legs.length; li++) {
        rr(g, legs[li][0] - 8, legs[li][1], 16, 316 - legs[li][1], 8);
        g.fill();
      }
      g.globalAlpha = 1;
      var fl = [], i, a, r2;
      for (i = 0; i < 12; i++) {
        a = i / 12 * TAU3 + 0.22;
        fl.push([bx + Math.cos(a) * brx * 0.74, by + Math.sin(a) * bry * 0.72, 42]);
      }
      for (i = 0; i < 7; i++) {
        a = R() * TAU3;
        r2 = Math.sqrt(R());
        fl.push([bx + Math.cos(a) * brx * 0.58 * r2, by + Math.sin(a) * bry * 0.55 * r2, 40]);
      }
      g.fillStyle = col.base;
      for (i = 0; i < fl.length; i++) {
        g.beginPath();
        g.arc(fl[i][0], fl[i][1], fl[i][2], 0, TAU3);
        g.fill();
      }
      g.globalCompositeOperation = "source-atop";
      var grd = g.createLinearGradient(bx - 110, by - 120, bx + 110, by + 100);
      grd.addColorStop(0, "rgba(255,253,246,.75)");
      grd.addColorStop(0.34, "rgba(255,253,246,.10)");
      grd.addColorStop(0.72, "rgba(120,95,70,.06)");
      grd.addColorStop(1, "rgba(105,82,60,.26)");
      g.fillStyle = grd;
      g.fillRect(0, 0, S, S);
      var hi = g.createRadialGradient(bx - 40, by - 46, 4, bx - 40, by - 46, 78);
      hi.addColorStop(0, "rgba(255,255,250,.55)");
      hi.addColorStop(1, "rgba(255,255,250,0)");
      g.fillStyle = hi;
      g.fillRect(0, 0, S, S);
      g.fillStyle = "rgba(120,98,74,.10)";
      for (i = 0; i < 5; i++) {
        var pa = R() * TAU3, pr = R() * 44;
        g.beginPath();
        g.ellipse(bx + Math.cos(pa) * 50, by + Math.sin(pa) * 30 + pr * 0.2, 18 + R() * 12, 12 + R() * 8, R() * 3, 0, TAU3);
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
      var hx = 268, hy = 172;
      g.fillStyle = col.deep;
      g.beginPath();
      g.ellipse(hx - 26, hy - 16, 15, 10, -0.5, 0, TAU3);
      g.fill();
      g.beginPath();
      g.ellipse(hx, hy, 31, 27, 0.06, 0, TAU3);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.14)";
      g.beginPath();
      g.ellipse(hx - 8, hy - 10, 16, 12, 0.2, 0, TAU3);
      g.fill();
      g.fillStyle = "#F3E6D8";
      g.beginPath();
      g.ellipse(hx + 16, hy + 8, 18, 14, 0.14, 0, TAU3);
      g.fill();
      g.fillStyle = "rgba(90,70,58,.55)";
      g.beginPath();
      g.ellipse(hx + 27, hy + 4, 4.4, 3.2, 0.3, 0, TAU3);
      g.fill();
      g.fillStyle = "#3C3128";
      g.beginPath();
      g.ellipse(hx - 6, hy - 2, 4.6, 5.4, 0, 0, TAU3);
      g.fill();
      g.beginPath();
      g.ellipse(hx + 16, hy - 1, 4.2, 5, 0, 0, TAU3);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.85)";
      g.beginPath();
      g.arc(hx - 7.6, hy - 4, 1.5, 0, TAU3);
      g.fill();
      g.beginPath();
      g.arc(hx + 14.6, hy - 3, 1.4, 0, TAU3);
      g.fill();
      g.fillStyle = "rgba(226,148,136,.30)";
      g.beginPath();
      g.ellipse(hx + 4, hy + 15, 8, 5, 0.1, 0, TAU3);
      g.fill();
      if (hat !== "scarf" && hat !== "bell") drawHat(g, hat, hx + 2, hy - 26);
      if (hat === "scarf" || hat === "bell") drawHat(g, hat, hx - 6, hy - 4);
      g.restore();
      spriteCache[key] = cv;
      sheepSpriteKeys.push(key);
      if (sheepSpriteKeys.length > 48) {
        var oldest = sheepSpriteKeys.shift();
        spriteCache[oldest].width = 0;
        spriteCache[oldest].height = 0;
        delete spriteCache[oldest];
      }
      return cv;
    }
    return {
      get(options = {}) {
        if (disposed) throw new Error("Sheep sprite factory has been disposed");
        const color = Number.isInteger(options.color) ? clamp3(options.color, 0, COLORS.length - 1) : 0;
        const hat = HATS2.some((h) => h.key === options.hat) ? options.hat : "none";
        const variant = Number.isInteger(options.variant) ? clamp3(options.variant, 0, 2) : 0;
        return makeSheepSprite(color, hat, !!options.flip, variant);
      },
      get cacheSize() {
        return sheepSpriteKeys.length;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const key of sheepSpriteKeys) {
          spriteCache[key].width = 0;
          spriteCache[key].height = 0;
        }
        spriteCache = {};
        sheepSpriteKeys = [];
      }
    };
  }

  // src/ruili-home/layout.js
  var import_houses3 = __toESM(require_houses(), 1);
  var clone3 = (value) => JSON.parse(JSON.stringify(value));
  var finitePoint2 = (point2) => point2 && Number.isFinite(point2.x) && Number.isFinite(point2.z);
  function freeze(value) {
    if (value && typeof value === "object") {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }
  var source = FUSION_MAP_LAYOUT.elements["reserved-homestead"];
  if (!source?.center || !source?.bounds) throw new Error("Reserved RuiLi homestead anchor is required");
  var origin = clone3(source.center);
  var style = import_houses3.default.STYLE_MAP.dai_stilt;
  var localBounds = { minX: source.bounds.minX - origin.x, maxX: source.bounds.maxX - origin.x, minZ: source.bounds.minZ - origin.z, maxZ: source.bounds.maxZ - origin.z };
  var rect = (id, kind, x, z, width, depth, extra = {}) => ({ id, kind, x, z, width, depth, ...extra });
  var HOME_COMPONENT_LAYOUT = freeze({
    id: "ruili-personal-home-environment-v1",
    mapVersion: FUSION_MAP_LAYOUT.id,
    sourceElementId: source.id,
    origin,
    bounds: localBounds,
    sourceBounds: clone3(source.bounds),
    coordinates: { space: "homestead-local", axes: { x: "east", z: "south", y: "up" }, rotation: 0 },
    house: rect("home-house", "house", -1, -4, style.footprint.w, style.footprint.d, {
      styleId: "dai_stilt",
      tier: 1,
      seed: "ruili-first-home",
      footprint: { w: style.footprint.w, d: style.footprint.d, width: style.footprint.w, depth: style.footprint.d },
      anchor: "ground-center",
      rotation: 0,
      enterable: false,
      // drawHouse uses source front-left on the ground, not its painted bbox.
      // Source depth goes north (world -z); source elevation is screen -y.
      drawing: {
        source: "src/open-world/vendor/houses.cjs",
        projection: { kx: 0.62, ky: 0.34 },
        sourceAnchor: "front-left-ground",
        frontLeftOffset: { x: -style.footprint.w / 2, z: style.footprint.d / 2 },
        centerFromSource: { screenX: style.footprint.w / 2 + style.footprint.d * 0.31, screenY: -style.footprint.d * 0.17 },
        unitsPerWorldUnit: 1
      },
      approach: { x: -1, z: -0.3 }
    }),
    yard: rect("home-yard", "yard", -0.5, 1.4, 14, 5.4, { surfaceRef: "packed-earth", walkable: true }),
    beds: [
      rect("home-bed-01", "bed", -6.2, 5, 2.8, 1.3, { cropRef: "existing-home-crop", slot: 0 }),
      rect("home-bed-02", "bed", -2.5, 5, 2.8, 1.3, { cropRef: "existing-home-crop", slot: 1 }),
      rect("home-bed-03", "bed", -6.2, 8.1, 2.8, 1.3, { cropRef: "existing-home-crop", slot: 2 }),
      rect("home-bed-04", "bed", -2.5, 8.1, 2.8, 1.3, { cropRef: "existing-home-crop", slot: 3 })
    ],
    animalZone: rect("home-animal-zone", "animal-zone", 7.5, 3.6, 7, 8, {
      speciesRef: "sheep",
      gate: { x: 4, z: 3.6 },
      walkingRadius: 0.45,
      feedAnchor: { x: 7.5, z: 0.6 },
      waterAnchor: { x: 9.6, z: 5.8 }
    }),
    paths: [
      { id: "home-entry-path", kind: "path", width: 1.5, points: [{ x: -15, z: 0 }, { x: -10, z: 0 }, { x: -7.5, z: 1.4 }, { x: -1, z: 1.4 }, { x: -1, z: -0.3 }], surfaceRef: "existing-footpath" },
      { id: "home-garden-path", kind: "path", width: 1.1, points: [{ x: -4.3, z: 2 }, { x: -4.3, z: 9.7 }], surfaceRef: "existing-footpath" },
      { id: "home-animal-path", kind: "path", width: 1.1, points: [{ x: 0, z: 2 }, { x: 4, z: 3.6 }], surfaceRef: "existing-footpath" }
    ],
    flora: [
      { id: "home-flora-mango", kind: "flora", speciesId: "mango", x: -10.8, z: -11, seed: "home-mango" },
      { id: "home-flora-bamboo", kind: "flora", speciesId: "bamboo", x: 9.5, z: -10.5, seed: "home-bamboo" },
      { id: "home-flora-banana", kind: "flora", speciesId: "banana", x: -8, z: -6.7, seed: "home-banana" },
      { id: "home-flora-bougain-west", kind: "flora", speciesId: "bougain", x: -6.5, z: -3.5, seed: "home-bougain-west" },
      { id: "home-flora-bougain-east", kind: "flora", speciesId: "bougain", x: 4.8, z: -5, seed: "home-bougain-east" },
      { id: "home-flora-fern", kind: "flora", speciesId: "fern", x: -11.8, z: 10.3, seed: "home-fern" },
      { id: "home-flora-tea", kind: "flora", speciesId: "tea", x: 1.8, z: 11, seed: "home-tea" }
    ],
    freeSpace: rect("home-free-space", "reserved-space", 4.5, 12, 12, 5, { walkable: true, editable: false, note: "Preview breathing room; no build rules or prices are added." }),
    entrance: { id: "home-entrance", kind: "entrance", x: -15, z: 0, width: 2.4, facing: "west", connectsTo: "pasture-lane" },
    sceneAnchors: {
      home: { id: "home-camera-home", kind: "camera-anchor", x: -0.5, z: 2, lookAt: { x: -1, z: -3 }, suggestedExtent: 19 },
      neighbor: { id: "home-camera-neighbor", kind: "camera-anchor", x: -15, z: 0, lookAt: { x: -29, z: 0 }, suggestedExtent: 30 },
      garden: { id: "home-camera-garden", kind: "camera-anchor", x: -4.3, z: 6.7, lookAt: { x: -4.3, z: 6.7 }, suggestedExtent: 13 },
      animals: { id: "home-camera-animals", kind: "camera-anchor", x: 7.5, z: 3.6, lookAt: { x: 7.5, z: 3.6 }, suggestedExtent: 13 }
    }
  });
  function createHomeEnvironmentModel({ origin: at = HOME_COMPONENT_LAYOUT.origin } = {}) {
    if (!finitePoint2(at)) throw new TypeError("Home origin must contain finite x/z coordinates");
    const instanceOrigin = { x: at.x, z: at.z };
    const localToWorld = (point2) => {
      if (!finitePoint2(point2)) throw new TypeError("Local point must contain finite x/z coordinates");
      return { ...point2, x: point2.x + instanceOrigin.x, z: point2.z + instanceOrigin.z };
    };
    const worldToLocal = (point2) => {
      if (!finitePoint2(point2)) throw new TypeError("World point must contain finite x/z coordinates");
      return { ...point2, x: point2.x - instanceOrigin.x, z: point2.z - instanceOrigin.z };
    };
    const transform = (value) => {
      if (Array.isArray(value)) return value.map(transform);
      if (!value || typeof value !== "object") return value;
      const out = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, transform(item)]));
      return finitePoint2(value) ? { ...out, x: value.x + instanceOrigin.x, z: value.z + instanceOrigin.z } : out;
    };
    function instance(local) {
      const world = transform(local);
      if (local.drawing) world.drawing = clone3(local.drawing);
      world.local = clone3(local);
      world.world = { x: world.x, z: world.z };
      return world;
    }
    const house = instance(HOME_COMPONENT_LAYOUT.house), yard = instance(HOME_COMPONENT_LAYOUT.yard), beds = HOME_COMPONENT_LAYOUT.beds.map(instance), animalZone = instance(HOME_COMPONENT_LAYOUT.animalZone);
    const paths = HOME_COMPONENT_LAYOUT.paths.map((path) => ({ ...clone3(path), points: path.points.map(localToWorld), local: clone3(path) }));
    const flora = HOME_COMPONENT_LAYOUT.flora.map(instance), freeSpace = instance(HOME_COMPONENT_LAYOUT.freeSpace), entrance3 = instance(HOME_COMPONENT_LAYOUT.entrance);
    const sceneAnchors = Object.fromEntries(Object.entries(HOME_COMPONENT_LAYOUT.sceneAnchors).map(([key, value]) => [key, instance(value)]));
    const b = HOME_COMPONENT_LAYOUT.bounds;
    const bounds = { minX: b.minX + at.x, maxX: b.maxX + at.x, minZ: b.minZ + at.z, maxZ: b.maxZ + at.z };
    return {
      id: HOME_COMPONENT_LAYOUT.id,
      mapVersion: HOME_COMPONENT_LAYOUT.mapVersion,
      sourceElementId: HOME_COMPONENT_LAYOUT.sourceElementId,
      origin: instanceOrigin,
      bounds,
      localBounds: clone3(b),
      localLayout: HOME_COMPONENT_LAYOUT,
      house,
      yard,
      beds,
      animalZone,
      paths,
      flora,
      freeSpace,
      entrance: entrance3,
      sceneAnchors,
      components: [house, yard, ...beds, animalZone, ...paths, ...flora, freeSpace, entrance3],
      localToWorld,
      worldToLocal
    };
  }

  // src/open-world/street/cozy-planting.js
  var TAU2 = Math.PI * 2;
  var SPRITE_SCALE = 58;
  var MEADOW = ["mango", "banana", "bamboo", "areca", "banyan", "jackfruit"];
  var WOODLAND = ["teak", "banyan", "rubber", "mango", "bamboo", "areca"];
  var WATER_EDGE = ["rice", "fern", "banana", "bamboo"];
  var ROAD_EDGE = ["bougain", "fern", "tea", "banana"];
  var FLOWER_PALETTE = [
    ["#fff5d8", "#dba356"],
    ["#f9c5bb", "#d99461"],
    ["#ebc5d8", "#d3a053"],
    ["#f5d58c", "#c17d4a"],
    ["#faf1c5", "#d2a050"]
  ];
  var SHEEP = [
    { name: "\u94C3\u94C3", dx: -4.8, dz: -3.4, color: 2, hat: "bell", phase: 2 },
    { name: "\u6D0B\u6D0B", dx: -8.7, dz: 3.5, color: 0, hat: "none", phase: 0.4 },
    { name: "\u56E2\u56E2", dx: -11, dz: -6.8, color: 1, hat: "none", phase: 4 }
  ];
  function randomAt(x, z, salt = 0) {
    let k = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(salt, 1013904223);
    k = Math.imul(k ^ k >>> 13, 1274126177);
    return ((k ^ k >>> 16) >>> 0) / 2 ** 32;
  }
  function containsRect(x, z, box2, margin = 0) {
    return x > box2.minX - margin && x < box2.maxX + margin && z > box2.minZ - margin && z < box2.maxZ + margin;
  }
  function houseContains(x, z, house, margin) {
    const angle = house.ry || 0;
    const dx = x - house.x, dz = z - house.z;
    const lx = dx * Math.cos(angle) - dz * Math.sin(angle);
    const lz = dx * Math.sin(angle) + dz * Math.cos(angle);
    return Math.abs(lx) < (house.width || 5) / 2 + margin && Math.abs(lz) < (house.depth || 4) / 2 + margin;
  }
  function drawTreeBranchwork(ctx, flora, variant) {
    const height = flora.h * 0.92;
    const spread = flora.w;
    const midX = (randomAt(variant, 2, 14) - 0.5) * spread * 0.12;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#66513b";
    ctx.lineWidth = spread * 0.056;
    ctx.beginPath();
    ctx.moveTo(0, -height * 0.42);
    ctx.quadraticCurveTo(midX, -height * 0.56, midX, -height * 0.8);
    ctx.stroke();
    ctx.lineWidth = spread * 0.033;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(midX * 0.85, -height * 0.52);
      ctx.quadraticCurveTo(midX + side * spread * 0.09, -height * 0.57, midX + side * spread * 0.21, -height * 0.69);
      ctx.stroke();
    }
  }
  function drawLeafLight(ctx, flora, variant) {
    const height = flora.h;
    const isBanyan = flora.kind === "banyan";
    const top = isBanyan ? 0.78 : 0.83;
    const light = ["#b2bd78", "#b9c77c", "#92b064", "#c3bc77"][variant];
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = 0.23;
    for (let i = 0; i < 7; i++) {
      const x = (randomAt(i, variant, 10) - 0.5) * flora.w * 0.68;
      const y = -height * (top - 0.09 * randomAt(i, variant, 11));
      const size = flora.w * (0.028 + 0.017 * randomAt(i, variant, 12));
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(x, y, size, size * 0.59, -0.42 + randomAt(i, variant, 12) * 0.68, 0, TAU2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawFlowerClump(ctx, variant) {
    const blossoms = [
      [-0.5, -0.38, 0.094],
      [-0.28, -0.56, 0.12],
      [-0.066, -0.41, 0.083],
      [0.2, -0.64, 0.12],
      [0.47, -0.43, 0.088],
      [0.57, -0.25, 0.071]
    ];
    ctx.lineCap = "round";
    for (let index = 0; index < blossoms.length; index++) {
      const [x, baseY, size] = blossoms[index];
      const y = baseY - (randomAt(index, variant, 10) - 0.5) * 0.14;
      ctx.strokeStyle = index % 2 ? "#879451" : "#6d884e";
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      ctx.moveTo(x * 0.69, 0.015);
      ctx.quadraticCurveTo(x + 0.045, y * 0.42, x, y);
      ctx.stroke();
      ctx.fillStyle = index % 2 ? "#9ca05d" : "#718e54";
      ctx.beginPath();
      ctx.ellipse(x * 0.76 - 0.043, y * 0.48, 0.11, 0.027, -0.68, 0, TAU2);
      ctx.fill();
      const [petal, center] = FLOWER_PALETTE[(variant + index % 3) % FLOWER_PALETTE.length];
      ctx.fillStyle = petal;
      ctx.beginPath();
      for (let j = 0; j < 5; j++) {
        const angle = j * TAU2 / 5;
        const px = x + Math.cos(angle) * size * 0.55, py = y + Math.sin(angle) * size * 0.49;
        ctx.moveTo(px + size * 0.52, py);
        ctx.ellipse(px, py, size * 0.52, size * 0.44, angle, 0, TAU2);
      }
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = center;
      ctx.arc(x, y, size * 0.31, 0, TAU2);
      ctx.fill();
    }
  }
  function drawCarrot(ctx, variant, mature) {
    if (mature) {
      ctx.fillStyle = "#d59058";
      ctx.beginPath();
      ctx.ellipse(0, -0.018, 0.17, 0.15, 0, 0, TAU2);
      ctx.fill();
    }
    for (let i = -1; i <= 1; i++) {
      const reach = 0.24 + 0.17 * randomAt(i, variant, 26);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(i * 0.29, -reach * 0.79, i * 0.25, -reach);
      ctx.strokeStyle = i === 0 ? "#7d9d50" : "#5c8749";
      ctx.lineWidth = i === 0 ? 0.064 : 0.051;
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }
  function drawGrassClump(ctx, variant) {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.4) * 0.151;
      const y = -0.19 - randomAt(i, variant, 21) * 0.28;
      ctx.beginPath();
      ctx.moveTo(x * 0.46, 0.015);
      ctx.quadraticCurveTo(x * 0.67, y * 0.63, x, y);
      ctx.quadraticCurveTo(x * 0.91, y * 0.27, x * 0.55, 0.013);
      ctx.closePath();
      ctx.fillStyle = ["#779456", "#96aa67", "#a5b576"][i % 3];
      ctx.fill();
    }
  }
  function createCozyPlanting({ map, createCanvas: createCanvas2 }) {
    const plantSprites = /* @__PURE__ */ new Map();
    const sheepSprites = createSheepSpriteFactory(createCanvas2);
    const knownYard = createHomeEnvironmentModel();
    const pasture2 = map.elements?.find((element) => element.id === "mianmian-pasture");
    const protectedAreas = (map.elements || []).flatMap((element) => {
      const area = element.bounds || element.precinct?.bounds;
      return area ? [area] : [];
    });
    const lakes = map.waterBodies || [];
    const rivers = map.rivers || [];
    const roads = map.roads || [];
    const shorePath = map.elements?.find((element) => element.id === "lakeshore-path")?.points;
    const wooded = (map.terrainZones || []).filter((zone) => zone.points && /山地|丘陵|林地/.test(zone.type));
    let plants = [];
    let plantedCrops = [];
    let sheepVisible = false;
    function spriteFor(species, variant) {
      const key = species + "|" + variant;
      if (plantSprites.has(key)) return plantSprites.get(key);
      const flora = import_content_flora.default.MAP[species];
      const w = flora ? Math.max(flora.w * 1.4, flora.h * 1.25) + 0.48 : 1.67;
      const h = flora ? flora.h * 1.34 + 0.54 : 1.05;
      const sprite = createCanvas2();
      sprite.width = Math.ceil(w * SPRITE_SCALE);
      sprite.height = Math.ceil(h * SPRITE_SCALE);
      const ctx = sprite.getContext("2d");
      const origin3 = 1 - 0.39 * SPRITE_SCALE / sprite.height;
      if (flora) {
        const x = sprite.width / 2, y = origin3 * sprite.height;
        const branches = flora.kind === "canopy" || flora.kind === "rowTree";
        if (branches) {
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(SPRITE_SCALE, SPRITE_SCALE);
          drawTreeBranchwork(ctx, flora, variant);
          ctx.restore();
        }
        import_content_flora.default.drawFlora(ctx, flora, { x, y, s: SPRITE_SCALE, seed: "ruili" + variant });
        if (branches || flora.kind === "banyan") {
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(SPRITE_SCALE, SPRITE_SCALE);
          drawLeafLight(ctx, flora, variant);
          ctx.restore();
        }
      } else {
        ctx.translate(sprite.width / 2, origin3 * sprite.height);
        ctx.scale(SPRITE_SCALE, SPRITE_SCALE);
        if (species === "flowers") drawFlowerClump(ctx, variant);
        else if (species === "carrot-leaves" || species === "carrot-ripe") drawCarrot(ctx, variant, species === "carrot-ripe");
        else drawGrassClump(ctx, variant);
      }
      const result2 = { canvas: sprite, anchorX: 0.5, anchorY: origin3, height: sprite.height / SPRITE_SCALE };
      plantSprites.set(key, result2);
      return result2;
    }
    function rebuild({ center, houses = [], home, extraPath, landmarkFootprint }) {
      const allowed = map.bounds;
      const near = (x, z) => Math.abs(center.x - x) < 149 && Math.abs(center.z - z) < 149;
      const forest = (x, z) => wooded.some((area) => pointInPolygon(x, z, area.points));
      const occupiedHouses = houses.filter((house) => near(house.x, house.z));
      if (landmarkFootprint) occupiedHouses.push(landmarkFootprint);
      const onWater = (x, z, pad) => lakes.some((w) => ((x - w.cx) / (w.rx + pad)) ** 2 + ((z - w.cz) / (w.rz + pad)) ** 2 < 1) || rivers.some((r) => pathDistance(x, z, r.points) < r.width / 2 + pad);
      const distanceToRoad = (x, z) => {
        let min = extraPath ? pathDistance(x, z, extraPath) - 0.88 : Infinity;
        if (shorePath) min = Math.min(min, pathDistance(x, z, shorePath) - 0.72);
        for (const road of roads) min = Math.min(min, pathDistance(x, z, road.points) - getRoadWidth(road) / 2);
        return min;
      };
      const occupied = (x, z, pad) => occupiedHouses.some((h) => houseContains(x, z, h, pad)) || protectedAreas.some((area) => containsRect(x, z, area, pad)) || home && Math.abs(x - home.x) < 8 + pad && Math.abs(z - home.z) < 8 + pad;
      const next = [];
      const plant = (x, z, species, scale, variant, y = 0) => {
        const sp = spriteFor(species, variant % 4);
        next.push({
          x,
          y,
          z,
          canvas: sp.canvas,
          anchorX: sp.anchorX,
          anchorY: sp.anchorY,
          height: sp.height * scale,
          kind: "flora"
        });
      };
      const step = 10;
      for (let gx = Math.floor((center.x - 140) / step); gx <= Math.floor((center.x + 140) / step); gx++) {
        for (let gz = Math.floor((center.z - 140) / step); gz <= Math.floor((center.z + 140) / step); gz++) {
          const x = (gx + 0.12 + 0.77 * randomAt(gx, gz, 3)) * step;
          const z = (gz + 0.11 + 0.78 * randomAt(gx, gz, 4)) * step;
          if (!containsRect(x, z, allowed) || occupied(x, z, 0.55) || onWater(x, z, 0.52)) continue;
          const roadside = distanceToRoad(x, z);
          if (roadside < 1) continue;
          const r = randomAt(gx, gz, 5);
          const variant = Math.floor(randomAt(gx, gz, 6) * 4);
          const forested = forest(x, z);
          const grassland = Math.sin(x * 0.012 + z * 0.019) + Math.cos(x * 0.038 - z * 0.018);
          if (roadside > 5 && r < (forested ? 0.73 : 0.5 + grassland * 0.14)) {
            const list = forested ? WOODLAND : MEADOW;
            const species = list[Math.floor(randomAt(gx, gz, 7) * list.length)];
            const scale = 0.72 + randomAt(gx, gz, 8) * 0.5;
            if (occupied(x, z, 1) || onWater(x, z, 1.3)) continue;
            plant(x, z, species, scale, variant);
            const offset = 1.15 + randomAt(gx, gz, 18) * 1.5;
            const companionX = x - offset, companionZ = z + offset * 0.32;
            if (!occupied(companionX, companionZ, 0.55) && !onWater(companionX, companionZ, 0.5) && distanceToRoad(companionX, companionZ) > 0.8) {
              plant(companionX, companionZ, r > 0.28 ? "fern" : "bamboo", r > 0.28 ? 1.18 : 0.62, variant);
            }
          } else if (r < 0.79) {
            const species = roadside < 6 ? ROAD_EDGE[Math.floor(randomAt(gx, gz, 9) * ROAD_EDGE.length)] : r > 0.59 ? "flowers" : "grass";
            plant(x, z, species, 0.6 + randomAt(gx, gz, 11) * 0.64, variant);
          }
        }
      }
      const flowerGrid = 5.5;
      for (let gx = Math.floor((center.x - 81) / flowerGrid); gx <= Math.floor((center.x + 81) / flowerGrid); gx++) {
        for (let gz = Math.floor((center.z - 81) / flowerGrid); gz <= Math.floor((center.z + 81) / flowerGrid); gz++) {
          const r = randomAt(gx, gz, 12);
          const x = (gx + 0.1 + randomAt(gx, gz, 13) * 0.8) * flowerGrid, z = (gz + 0.1 + randomAt(gx, gz, 14) * 0.8) * flowerGrid;
          if (r > 0.49 || !containsRect(x, z, allowed) || occupied(x, z, 0.34) || onWater(x, z, 0.33)) continue;
          const roadside = distanceToRoad(x, z);
          if (roadside < 0.7 || roadside > 14 && r > 0.27) continue;
          plant(x, z, r > 0.19 || roadside < 3.4 ? "flowers" : "grass", 0.62 + randomAt(gx, gz, 15) * 0.6, Math.floor(r * 8));
        }
      }
      for (const house of occupiedHouses) {
        const angle = house.ry || 0;
        const r = randomAt(Math.round(house.x), Math.round(house.z), 16);
        for (const sign of r < 0.47 ? [-1, 1] : [r < 0.74 ? -1 : 1]) {
          const lx = house.width * 0.4 * sign, lz = house.depth / 2 + 0.37;
          const x = house.x + Math.cos(angle) * lx + Math.sin(angle) * lz;
          const z = house.z - Math.sin(angle) * lx + Math.cos(angle) * lz;
          if (distanceToRoad(x, z) < 0.19 || onWater(x, z, 0.2) || occupiedHouses.some((other) => other !== house && houseContains(x, z, other, 0.15))) continue;
          plant(x, z, r < 0.24 ? "bougain" : "flowers", r < 0.24 ? 0.47 : 0.74, Math.floor(r * 12));
        }
      }
      for (const p of knownYard.flora) {
        if (near(p.x, p.z) && (!home?.hut || Math.hypot(home.x - knownYard.origin.x, home.z - knownYard.origin.z) > 9)) {
          plant(p.x, p.z, p.speciesId, 1, 0);
        }
      }
      plantedCrops = [];
      if (home?.field && near(home.x, home.z) && home.crop) {
        for (let bed = 0; bed < 4; bed++) {
          for (let sprout = 0; sprout < 3; sprout++) {
            const x = home.x - 4.5 + bed % 2 * 3.2 + (sprout - 1) * 0.68;
            const z = home.z + 2.6 + Math.floor(bed / 2) * 1.6;
            plantedCrops.push({ x, z, variant: (bed + sprout) % 4, plantedAt: home.plantedAt, readyAt: home.readyAt });
          }
        }
      }
      for (const lake of lakes) {
        if (Math.abs(lake.cx - center.x) > lake.rx + 148 || Math.abs(lake.cz - center.z) > lake.rz + 148) continue;
        const samples = Math.ceil(TAU2 * Math.sqrt((lake.rx ** 2 + lake.rz ** 2) / 2) / 4.45);
        for (let i = 0; i < samples; i++) {
          const angle = (i + randomAt(i, 1, 25) * 0.75) * TAU2 / samples;
          const t = 1.025 + randomAt(i, 2, 26) * 0.085;
          const x = lake.cx + Math.cos(angle) * lake.rx * t;
          const z = lake.cz + Math.sin(angle) * lake.rz * t;
          if (near(x, z) && !occupied(x, z, 0.4) && distanceToRoad(x, z) > 0.55) {
            const type = WATER_EDGE[i % WATER_EDGE.length];
            plant(x, z, type, type === "bamboo" ? 0.72 : 0.88, i % 4);
            if (i % 5 !== 3) {
              const wetX = lake.cx + Math.cos(angle) * lake.rx * 0.941;
              const wetZ = lake.cz + Math.sin(angle) * lake.rz * 0.941;
              plant(wetX, wetZ, "lotus", 0.82 + randomAt(i, 3, 28) * 0.52, i % 4, 0.068);
            }
          }
        }
      }
      if (pasture2?.gate && near(pasture2.gate.x, pasture2.gate.z)) {
        const { x, z } = pasture2.gate;
        for (const [dx, dz, species, scale] of [
          [-0.2, -3, "bougain", 0.73],
          [-0.1, 3.1, "bougain", 0.65],
          [-0.8, -8, "banana", 0.9],
          [-0.7, 9, "fern", 1.2],
          [-3, -11, "mango", 1],
          [-6, 13, "fern", 0.94]
        ]) {
          plant(x + dx, z + dz, species, scale, (Math.abs(Math.round(dz)) + 1) % 4);
        }
      }
      plants = next;
      sheepVisible = !!pasture2?.gate && near(pasture2.gate.x, pasture2.gate.z);
    }
    function billboards2(elapsed2 = 0) {
      const output = [...plants];
      const now = Date.now();
      for (const crop of plantedCrops) {
        const ripe = now >= crop.readyAt;
        const sp = spriteFor(ripe ? "carrot-ripe" : "carrot-leaves", crop.variant);
        const growth = Math.max(0, Math.min(1, (now - crop.plantedAt) / (crop.readyAt - crop.plantedAt || 1)));
        output.push({ ...sp, x: crop.x, y: 0.37, z: crop.z, height: sp.height * (0.45 + growth * 0.4), kind: "garden-crop" });
      }
      if (!sheepVisible) return output;
      const { x, z } = pasture2.gate;
      return output.concat(SHEEP.map((sheep, index) => {
        const t = elapsed2 * 0.29 + sheep.phase;
        return {
          kind: "pasture-sheep",
          id: "pasture-sheep-" + index,
          x: x + sheep.dx + Math.sin(t) * 1.4,
          z: z + sheep.dz + Math.cos(t) * 1.25,
          canvas: sheepSprites.get({ color: sheep.color, hat: sheep.hat, flip: Math.cos(t) < 0, variant: index }),
          height: 1.73,
          anchorY: 0.983
        };
      }));
    }
    function dispose() {
      plants = [];
      plantedCrops = [];
      sheepVisible = false;
      for (const { canvas: canvas2 } of plantSprites.values()) canvas2.width = canvas2.height = 0;
      plantSprites.clear();
      sheepSprites.dispose();
    }
    return { rebuild, billboards: billboards2, dispose };
  }

  // src/open-world/temple-architecture.js
  var clamp2 = (value, low, high) => Math.min(high, Math.max(low, value));
  function shade(c, f) {
    return "rgb(" + (clamp2(c[0] * f, 0, 255) | 0) + "," + (clamp2(c[1] * f, 0, 255) | 0) + "," + (clamp2(c[2] * f, 0, 255) | 0) + ")";
  }
  function box(x0, x1, y0, y1, z0, z1, cTop, cSide, cFront) {
    return [
      { p: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], c: cTop },
      { p: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], c: cFront },
      { p: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], c: cSide },
      { p: [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], c: cSide },
      { p: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c: cFront }
    ];
  }
  function quad(p, c, extra) {
    var f = { p, c };
    if (extra) for (var k in extra) f[k] = extra[k];
    return f;
  }
  var C = {
    stone: [178, 173, 160],
    stoneDark: [150, 146, 134],
    stoneLight: [198, 193, 180],
    wood: [120, 84, 58],
    woodDark: [88, 60, 42],
    col: [150, 62, 48],
    colDark: [118, 46, 36],
    green: [84, 102, 72],
    roof: [60, 66, 68],
    roofD: [46, 51, 53],
    roofL: [78, 86, 88]
  };
  function buildTemple() {
    var f = [];
    f = f.concat(box(-6.6, 6.6, 0, 1.05, -13.8, -9, shade(C.stone, 1.02), shade(C.stone, 0.86), shade(C.stoneDark, 0.96)));
    f.push(quad([[-6.6, 1.05, -9], [6.6, 1.05, -9], [6.6, 1.02, -9], [-6.6, 1.02, -9]], shade(C.stoneLight, 1)));
    for (var s = 0; s < 3; s++) {
      var y = 0.78 - s * 0.26, z0 = -9 + s * 0.34, z1 = z0 + 0.34, w = 3.4 + s * 0.28;
      f = f.concat(box(-w, w, y, y + 0.26, z0, z1, shade(C.stone, 1), shade(C.stone, 0.88), shade(C.stone, 0.94)));
    }
    f = f.concat(box(-5.2, 5.2, 1.05, 3.7, -13.4, -9.6, shade(C.wood, 0.55), shade(C.woodDark, 1), shade(C.woodDark, 0.92)));
    f.push(quad([[-3.6, 3.36, -9.585], [3.6, 3.36, -9.585], [3.6, 1.06, -9.585], [-3.6, 1.06, -9.585]], "rgba(150,62,48,0.18)"));
    f.push(quad([[-3.3, 3.32, -9.58], [3.3, 3.32, -9.58], [3.3, 1.06, -9.58], [-3.3, 1.06, -9.58]], "rgba(22,18,14,0.94)"));
    var cxs = [-5.05, -3.1, 0, 3.1, 5.05];
    for (var i = 0; i < cxs.length; i++) {
      var x = cxs[i];
      f = f.concat(box(x - 0.19, x + 0.19, 1.05, 3.62, -9.3, -8.92, shade(C.col, 1.12), shade(C.colDark, 0.86), shade(C.col, 1)));
      f = f.concat(box(x - 0.3, x + 0.3, 0.92, 1.14, -9.42, -8.82, shade(C.stone, 1.05), shade(C.stoneDark, 0.9), shade(C.stone, 1)));
    }
    f = f.concat(box(-5.75, 5.75, 3.62, 4.02, -13.6, -9.1, shade(C.green, 1.1), shade(C.green, 0.9), shade(C.green, 1)));
    f.push(quad([[-5.78, 3.72, -9.08], [5.78, 3.72, -9.08], [5.78, 3.62, -9.08], [-5.78, 3.62, -9.08]], shade(C.col, 1)));
    f.push(quad([[-6.4, 4, -8.6], [6.4, 4, -8.6], [6.4, 3.72, -9.1], [-6.4, 3.72, -9.1]], "rgba(30,26,22,0.55)"));
    var ry = 6.25, rz = -11.5, ex = 7.2, ey = 4.06, ezf = -8.05, ezb = -14.95;
    f.push(quad(
      [[-6.05, ry, rz], [6.05, ry, rz], [ex, ey, ezf], [-ex, ey, ezf]],
      shade(C.roof, 1),
      { strips: { n: 26, col: "rgba(255,255,255,0.055)", w: 1 }, edge: "rgba(120,120,118,0.35)" }
    ));
    f.push(quad(
      [[-6.05, ry, rz], [-ex, ey, ezb], [ex, ey, ezb], [6.05, ry, rz]],
      shade(C.roofD, 1),
      { strips: { n: 26, col: "rgba(255,255,255,0.03)", w: 1 } }
    ));
    f.push(quad([[-6.05, ry, rz], [-ex, ey, ezf], [-ex, ey, ezb]], shade(C.roofD, 1.08)));
    f.push(quad([[6.05, ry, rz], [ex, ey, ezb], [ex, ey, ezf]], shade(C.roofD, 1.02)));
    f = f.concat(box(-6.15, 6.15, ry - 0.1, ry + 0.14, rz - 0.16, rz + 0.16, shade(C.roofL, 1.25), shade(C.roofL, 1.05), shade(C.roofL, 1.15)));
    f.push(quad([[-ex, ey, ezf], [ex, ey, ezf], [ex, ey + 0.1, ezf - 0.06], [-ex, ey + 0.1, ezf - 0.06]], shade(C.roofL, 1.1)));
    f.push(quad([[-ex, ey, ezf], [-ex - 0.5, ey + 0.42, ezf + 0.16], [-ex + 0.55, ey + 0.06, ezf + 0.05]], shade(C.roofL, 1.2)));
    f.push(quad([[ex, ey, ezf], [ex + 0.5, ey + 0.42, ezf + 0.16], [ex - 0.55, ey + 0.06, ezf + 0.05]], shade(C.roofL, 1.2)));
    return { faces: f, cx: 0, cy: 2.5, cz: -11.4 };
  }
  function buildPagoda() {
    var f = [], x = -8, z = -5.2, i;
    f = f.concat(box(x - 1, x + 1, 0, 0.45, z - 1, z + 1, shade(C.stoneDark, 1.06), shade(C.stoneDark, 0.84), shade(C.stoneDark, 0.94)));
    var w = 0.86, y = 0.45;
    for (i = 0; i < 5; i++) {
      f = f.concat(box(
        x - w * 0.6,
        x + w * 0.6,
        y,
        y + 0.42,
        z - w * 0.6,
        z + w * 0.6,
        shade(C.stone, 1.08),
        shade(C.stone, 0.9),
        shade(C.stone, 1)
      ));
      var r0 = w;
      f.push(quad([
        [x - r0, y + 0.46, z - r0],
        [x + r0, y + 0.46, z - r0],
        [x + r0 * 0.55, y + 0.72, z - r0 * 0.55],
        [x - r0 * 0.55, y + 0.72, z - r0 * 0.55]
      ], shade(C.stoneDark, 1.02)));
      f.push(quad([
        [x - r0, y + 0.46, z + r0],
        [x + r0, y + 0.46, z + r0],
        [x + r0 * 0.55, y + 0.72, z + r0 * 0.55],
        [x - r0 * 0.55, y + 0.72, z + r0 * 0.55]
      ], shade(C.stoneDark, 0.92)));
      f.push(quad([
        [x - r0, y + 0.46, z - r0],
        [x - r0, y + 0.46, z + r0],
        [x - r0 * 0.55, y + 0.72, z + r0 * 0.55],
        [x - r0 * 0.55, y + 0.72, z - r0 * 0.55]
      ], shade(C.stoneDark, 0.96)));
      f.push(quad([
        [x + r0, y + 0.46, z - r0],
        [x + r0, y + 0.46, z + r0],
        [x + r0 * 0.55, y + 0.72, z + r0 * 0.55],
        [x + r0 * 0.55, y + 0.72, z - r0 * 0.55]
      ], shade(C.stoneDark, 0.88)));
      y += 0.52;
      w *= 0.84;
    }
    return { faces: f, cx: x, cy: 2, cz: z };
  }

  // src/open-world/street/cozy-landmarks.js
  function createCozyLandmarks({ geometry, map, houseArt }) {
    const pasture2 = map.elements?.find((item) => item.id === "mianmian-pasture");
    const jiele = map.elements?.find((item) => item.id === "shansi-temple");
    const hall = buildTemple();
    const pagoda = buildPagoda();
    const colors = Object.fromEntries(Object.entries({
      turf: "#b6c487",
      wood: "#a27855",
      cap: "#cda57b",
      hay: "#d1b665",
      water: "#81aa98",
      court: "#d8c9a2"
    }).map(([name, value]) => [name, geometry.hexc(value)]));
    function ground(x, z, width, depth, color) {
      const first = geometry.triangles.length;
      const y = 0.026, x0 = x - width / 2, x1 = x + width / 2, z0 = z - depth / 2, z1 = z + depth / 2;
      geometry.quad({ x: x0, y, z: z0 }, { x: x1, y, z: z0 }, { x: x1, y, z: z1 }, { x: x0, y, z: z1 }, color, null, true, true);
      for (const face of geometry.triangles.slice(first)) face.hostLayer = 0.45;
    }
    function rail(x0, z0, x1, z1) {
      const distance = Math.hypot(x1 - x0, z1 - z0);
      const length = Math.ceil(distance / 1.8);
      const angle = Math.atan2(x1 - x0, z1 - z0);
      for (let i = 0; i <= length; i++) {
        const x = x0 + (x1 - x0) * i / length, z = z0 + (z1 - z0) * i / length;
        geometry.box(x, 0.46, z, 0.13, 0.92, 0.13, 0, colors.wood);
        geometry.box(x, 0.92, z, 0.16, 0.06, 0.16, 0, colors.cap);
      }
      for (const height of [0.31, 0.63]) geometry.box((x0 + x1) / 2, height, (z0 + z1) / 2, 0.088, 0.09, distance, angle, colors.cap);
    }
    function fixture(point2, width, color) {
      geometry.box(point2.x, 0.16, point2.z, width, 0.32, 0.66, 0, colors.wood);
      geometry.box(point2.x, 0.32, point2.z, width - 0.12, 0.016, 0.48, 0, color);
      for (const side of [-1, 1]) geometry.box(point2.x, 0.33, point2.z + side * 0.29, width, 0.06, 0.09, 0, colors.cap);
    }
    function drawPasture(time2) {
      const { bounds, center, gate: gate2, inside } = pasture2;
      const { minX, maxX, minZ, maxZ } = bounds;
      ground(center.x, center.z, maxX - minX, maxZ - minZ, colors.turf);
      rail(minX, minZ, maxX, minZ);
      rail(minX, maxZ, maxX, maxZ);
      rail(minX, minZ, minX, maxZ);
      rail(maxX, minZ, maxX, gate2.z - 1.2);
      rail(maxX, gate2.z + 1.2, maxX, maxZ);
      const shed = inside["\u7F8A\u68DA"];
      houseArt.draw({ x: shed.x, z: shed.z, width: shed.w, depth: shed.d, kind: "barn", seed: "mianmian-shelter", ry: 0 }, { styleId: "thatch_bamboo", time: time2 });
      fixture(inside["\u6C34\u69FD"], 1.45, colors.water);
      fixture(inside["\u98DF\u69FD"], 1.75, colors.hay);
    }
    function drawArchitecture(asset, position, scaleX, scaleZ, scaleY, golden = false) {
      for (const face of asset.faces) {
        const rgb = face.c.match(/[\d.]+/g)?.map(Number);
        if (!rgb || rgb.length < 3) continue;
        const color = rgb.slice(0, 3).map((n) => n / 255);
        if (golden) for (const [i, tint] of [0.96, 0.7, 0.26].entries()) color[i] = color[i] * 0.38 + tint * 0.62;
        const points = face.p.map(([x, y, z]) => ({
          x: position.x + (x - asset.cx) * scaleX,
          y: y * scaleY,
          z: position.z + (z - asset.cz) * scaleZ
        }));
        const first = geometry.triangles.length;
        if (points.length === 4) geometry.quad(...points, color, null, true, true);
        else geometry.tri(...points, color, null, true, true);
        if (rgb.length === 4) for (const part of geometry.triangles.slice(first)) part.hostAlpha = rgb[3];
      }
    }
    function drawTemple(position, withTower) {
      ground(position.x, position.z + 5, 30, 19, colors.court);
      drawArchitecture(hall, position, 1.56, 1.58, 1.34);
      if (withTower) drawArchitecture(pagoda, withTower, 2.05, 2.05, 2.45, true);
    }
    return {
      draw(center, time2) {
        const near = (at) => at && Math.hypot(center.x - at.x, center.z - at.z) < 215;
        if (near(pasture2?.center)) drawPasture(time2);
        if (near(jiele?.landmark)) drawTemple(jiele.inside["\u5927\u6BBF"], jiele.inside["\u91D1\u5854"]);
        const ruiliTemple = { x: -470, z: -35 };
        if (near(ruiliTemple)) drawTemple(ruiliTemple);
      }
    };
  }

  // src/open-world/street/renderer.js
  function createStreetRenderer({
    canvas: canvas2,
    map,
    getState,
    onSelectSpot,
    onMove,
    onNotice,
    getBillboards = () => [],
    extraPath,
    landmark,
    getLandmarkFootprint,
    getPlayerBillboard,
    createCanvas: createCanvas2,
    eventWindow = typeof window === "undefined" ? null : window,
    eventDocument = typeof document === "undefined" ? null : document,
    interactive = true
  } = {}) {
    const ctx = canvas2.getContext("2d");
    const geometry = createClaudeGeometry();
    const cozy = typeof createCanvas2 === "function";
    const landscape = cozy ? createStreetLandscape({ map, getRoadWidth, extraPath }) : null;
    const houseArt = cozy ? createCozyBuildings({ geometry }) : null;
    const plants = cozy ? createCozyPlanting({ map, createCanvas: createCanvas2 }) : null;
    const landmarks = cozy ? createCozyLandmarks({ geometry, map, houseArt }) : null;
    const defaultPitch = cozy ? 0.4 : 0.57;
    const TAU3 = Math.PI * 2;
    const clamp3 = (v, a, b) => Math.max(a, Math.min(b, v));
    const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
    const normal = (a) => {
      const n = Math.hypot(a.x, a.y, a.z) || 1;
      return { x: a.x / n, y: a.y / n, z: a.z / n };
    };
    const initial = getState().player || { x: -539, z: 76, heading: 0 };
    const player = { x: initial.x, z: initial.z, heading: initial.heading || 0 };
    let width = 1, height = 1, dpr = 1, yaw = 0.55, pitch = defaultPitch, dist = 27, time2 = "noon", disposed = false;
    let triangles = [], actors = [], playerActor = null, projection = null, placement = false, dragged = false;
    let center = { x: NaN, z: NaN }, lastSave = 0, lastElapsed = 0, frameCount = 0, frameTime = 0, fps = 0;
    let input = { x: 0, z: 0 }, dirty = true, snapshot2 = "", lastNotice = 0, wasMoving = false;
    const keys = /* @__PURE__ */ new Set(), pointers = /* @__PURE__ */ new Map(), listeners = [];
    let gesture = null, playerSpeed = 0;
    const savedPlayer = { x: player.x, z: player.z };
    let streetHouses = streetHousesForHome(map, getState().home, savedPlayer);
    const avenue2 = map.roads.find((r) => r.id === "ruili-avenue");
    const walkingRoute = [[-503, 72.6], [-400, 50], [-345, 42.96]];
    const walkingLength = routeLength(walkingRoute);
    const stats = { housesCount: streetHouses.length, npcCount: 6, fps: 0, triangles: 0, animals: 0 };
    const hasPoint = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z);
    function listen(target, name, fn, options) {
      if (!target?.addEventListener) return;
      target.addEventListener(name, fn, options);
      listeners.push(() => target.removeEventListener?.(name, fn, options));
    }
    function distanceToLine(x, z, points) {
      let best = Infinity;
      for (let i = 0; i < points.length - 1; i++) {
        const [ax, az] = points[i], [bx, bz] = points[i + 1], dx = bx - ax, dz = bz - az;
        const t = clamp3(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
      }
      return best;
    }
    function inPolygon(x, z, points) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const a = points[i], b = points[j];
        if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      }
      return inside;
    }
    function isWater(x, z, pad = 0.34) {
      if ((map.waterBodies || []).some((w) => Math.pow((x - w.cx) / (w.rx + pad), 2) + Math.pow((z - w.cz) / (w.rz + pad), 2) < 1)) return true;
      return map.rivers.some((r) => distanceToLine(x, z, r.points) < r.width / 2 + pad);
    }
    function inHouse(x, z, h, pad = 0.36) {
      const C2 = Math.cos(h.ry || 0), S = Math.sin(h.ry || 0), dx = x - h.x, dz = z - h.z;
      const lx = dx * C2 - dz * S, lz = dx * S + dz * C2;
      return Math.abs(lx) < (h.width || 5) / 2 + pad && Math.abs(lz) < (h.depth || 4) / 2 + pad;
    }
    function canWalk(x, z) {
      const b = map.bounds;
      if (x < b.minX + 0.5 || x > b.maxX - 0.5 || z < b.minZ + 0.5 || z > b.maxZ - 0.5 || isWater(x, z)) return false;
      const landmarkHouse = getLandmarkFootprint?.();
      if (landmarkHouse && inHouse(x, z, landmarkHouse) || streetHouses.some((h) => inHouse(x, z, h))) return false;
      const home = getState().home;
      const fp = HOUSE_FOOTPRINT[home?.bamboo ? "twostorey" : "cottage"];
      return !(home?.hut && inHouse(x, z, { x: home.x, z: home.z - 3, ry: 0, width: fp.w, depth: fp.d }));
    }
    function clippedSegment(a, b, minX, minZ, maxX, maxZ) {
      const dx = b[0] - a[0], dz = b[1] - a[1];
      let t0 = 0, t1 = 1;
      for (const [p, q] of [[-dx, a[0] - minX], [dx, maxX - a[0]], [-dz, a[1] - minZ], [dz, maxZ - a[1]]]) {
        if (Math.abs(p) < 1e-9) {
          if (q < 0) return null;
          continue;
        }
        const t = q / p;
        if (p < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
        if (t0 > t1) return null;
      }
      return [[a[0] + dx * t0, a[1] + dz * t0], [a[0] + dx * t1, a[1] + dz * t1]];
    }
    function markLayer(from, layer) {
      const list = geometry.triangles;
      for (let i = from; i < list.length; i++) list[i].hostLayer = layer;
    }
    function clipBuildingGround(T) {
      const input2 = [{ x: T.ax, y: T.ay, z: T.az }, { x: T.bx, y: T.by, z: T.bz }, { x: T.cx, y: T.cy, z: T.cz }], out = [];
      for (let i = 0; i < input2.length; i++) {
        const a = input2[i], b = input2[(i + 1) % input2.length], insideA = a.y >= -1e-7, insideB = b.y >= -1e-7;
        if (insideA) out.push(a);
        if (insideA !== insideB) {
          const t = -a.y / (b.y - a.y);
          out.push({ x: a.x + (b.x - a.x) * t, y: 0, z: a.z + (b.z - a.z) * t });
        }
      }
      if (out.length < 3) return [];
      const result2 = [];
      for (let i = 1; i < out.length - 1; i++) {
        const a = out[0], b = out[i], c = out[i + 1];
        result2.push({
          ...T,
          ax: a.x,
          ay: a.y,
          az: a.z,
          bx: b.x,
          by: b.y,
          bz: b.z,
          cx: c.x,
          cy: c.y,
          cz: c.z,
          X: (a.x + b.x + c.x) / 3,
          Y: (a.y + b.y + c.y) / 3,
          Z: (a.z + b.z + c.z) / 3
        });
      }
      return result2;
    }
    function surface(points, lineWidth, y, color, layer = 2) {
      const from = geometry.triangles.length;
      const r = 155, minX = center.x - r, minZ = center.z - r, maxX = center.x + r, maxZ = center.z + r;
      for (let i = 0; i < points.length - 1; i++) {
        const clipped = clippedSegment(points[i], points[i + 1], minX, minZ, maxX, maxZ);
        if (!clipped) continue;
        const [a, b] = clipped, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len * lineWidth / 2, nz = dx / len * lineWidth / 2;
        const count2 = Math.ceil(len / 5);
        for (let j = 0; j < count2; j++) {
          const t0 = j / count2, t1 = (j + 1) / count2;
          const x0 = a[0] + dx * t0, z0 = a[1] + dz * t0, x1 = a[0] + dx * t1, z1 = a[1] + dz * t1;
          geometry.quad(
            { x: x0 + nx, y, z: z0 + nz },
            { x: x1 + nx, y, z: z1 + nz },
            { x: x1 - nx, y, z: z1 - nz },
            { x: x0 - nx, y, z: z0 - nz },
            color,
            { x: x0, y: -2, z: z0 },
            1,
            1
          );
        }
      }
      markLayer(from, layer);
    }
    function foundationAO(h) {
      const C2 = Math.cos(h.ry), S = Math.sin(h.ry);
      const corner = (x, z) => ({ x: h.x + x * C2 + z * S, y: 5e-3, z: h.z - x * S + z * C2 });
      const ring = (pad) => [
        corner(-h.width / 2 - pad, -h.depth / 2 - pad),
        corner(h.width / 2 + pad, -h.depth / 2 - pad),
        corner(h.width / 2 + pad, h.depth / 2 + pad),
        corner(-h.width / 2 - pad, h.depth / 2 + pad)
      ];
      const bands = cozy ? 2 : 6;
      for (let i = 0; i < bands; i++) {
        const outer = ring((i + 1) * 3.2 / bands), inner = ring(i * 3.2 / bands), from = geometry.triangles.length;
        for (let j = 0; j < 4; j++) geometry.quad(inner[j], inner[(j + 1) % 4], outer[(j + 1) % 4], outer[j], [0.4, 0.45, 0.38], { x: h.x, y: -2, z: h.z }, 1, 1);
        for (let j = from; j < geometry.triangles.length; j++) {
          geometry.triangles[j].hostLayer = 0.5;
          geometry.triangles[j].hostAlpha = (cozy ? 0.22 : 0.46) * (1 - (i + 0.5) / bands);
        }
      }
    }
    function setCozyScene(nearHouses, home) {
      const homestead = getLandmarkFootprint?.();
      landscape.rebuild(center);
      plants.rebuild({ center, houses: nearHouses, home, extraPath, landmarkFootprint: homestead });
      for (const house of nearHouses) {
        const options = house.owned ? { styleId: styleForOwnedHouse(home), tier: home.bamboo ? 1 : 0 } : {};
        houseArt.draw(house, { ...options, time: time2, detail: Math.hypot(house.x - center.x - 18, house.z - center.z - 18) < 33 });
      }
      if (homestead && Math.hypot(homestead.x - center.x, homestead.z - center.z) < 180) {
        foundationAO({ ...homestead, ry: 0 });
        houseArt.draw(homestead, { styleId: homestead.styleId, tier: 1, time: time2 });
      }
      landmarks.draw(center, time2);
    }
    function rebuild() {
      dirty = false;
      geometry.clear();
      actors = [];
      geometry.setTime(time2);
      streetHouses = streetHousesForHome(map, getState().home, savedPlayer);
      stats.housesCount = streetHouses.length;
      center = { x: Math.floor(player.x / 36) * 36, z: Math.floor(player.z / 36) * 36 };
      const nearHouses = streetHouses.filter((h) => Math.hypot(h.x - center.x, h.z - center.z) < 190);
      const home = getState().home;
      if (home?.hut) {
        const kind = home.bamboo ? "twostorey" : "cottage", fp = HOUSE_FOOTPRINT[kind];
        nearHouses.push({ x: home.x, z: home.z - 3, ry: 0, width: fp.w, depth: fp.d, kind, seed: 7201, owned: true });
      }
      const P = geometry.palette, SE = geometry.season;
      if (cozy) {
        setCozyScene(nearHouses, home);
        for (const house of nearHouses) foundationAO(house);
      } else {
        const R = geometry.rng(20261117), step = 6, r = 156;
        const gA = geometry.hexc(SE.g[0]), gB = geometry.hexc(SE.g[1]);
        const zones = (map.terrainZones || []).filter((z) => z.type !== "\u575D\u5B50\u5E73\u539F");
        for (let x = center.x - r; x < center.x + r; x += step) for (let z = center.z - r; z < center.z + r; z += step) {
          let color = geometry.mix(gA, gB, R() * 0.65);
          const zone = zones.find((zone2) => zone2.points && inPolygon(x + 3, z + 3, zone2.points));
          if (zone) color = geometry.mix(color, geometry.hexc(zone.type.includes("\u5C71") ? "#8fae91" : "#78a779"), 0.32);
          geometry.quad({ x, y: 0, z }, { x: x + step, y: 0, z }, { x: x + step, y: 0, z: z + step }, { x, y: 0, z: z + step }, color, { x, y: -2, z }, 1, 1);
        }
        markLayer(0, 0);
        for (const h of nearHouses) foundationAO(h);
        for (const river of map.rivers) surface(river.points, river.width, 0.018, P.water, 1);
        for (const lake of map.waterBodies || []) {
          if (Math.hypot(lake.cx - center.x, lake.cz - center.z) > r + Math.max(lake.rx, lake.rz)) continue;
          const from = geometry.triangles.length;
          for (let i = 0; i < 64; i++) {
            const a = i / 64 * TAU3, b = (i + 1) / 64 * TAU3;
            geometry.tri(
              { x: lake.cx, y: 0.023, z: lake.cz },
              { x: lake.cx + Math.cos(a) * lake.rx, y: 0.023, z: lake.cz + Math.sin(a) * lake.rz },
              { x: lake.cx + Math.cos(b) * lake.rx, y: 0.023, z: lake.cz + Math.sin(b) * lake.rz },
              P.water,
              { x: lake.cx, y: -2, z: lake.cz },
              1,
              1
            );
          }
          markLayer(from, 1);
        }
        for (const road of map.roads) surface(road.points, getRoadWidth(road), 0.04, P.path);
        if (extraPath) surface(extraPath, 1.65, 0.045, P.path);
        for (let x = Math.floor((center.x - r) / 15) * 15; x < center.x + r; x += 15) for (let z = Math.floor((center.z - r) / 15) * 15; z < center.z + r; z += 15) {
          const seed = Math.imul(Math.round(x), 73856093) ^ Math.imul(Math.round(z), 19349663);
          const rand = geometry.rng(seed), px = x + rand() * 10, pz = z + rand() * 10;
          if (rand() > 0.25 || isWater(px, pz, 2) || map.roads.some((road) => distanceToLine(px, pz, road.points) < getRoadWidth(road) / 2 + 3)) continue;
          if (streetHouses.some((h2) => inHouse(px, pz, h2, 2))) continue;
          const h = getState().home;
          if (h && Math.hypot(px - h.x, pz - h.z) < 15) continue;
          const protectedArea = (map.elements || []).some((e) => e.bounds && px > e.bounds.minX - 2 && px < e.bounds.maxX + 2 && pz > e.bounds.minZ - 2 && pz < e.bounds.maxZ + 2);
          if (protectedArea) continue;
          geometry.tree(seed, px, pz, 0.85 + rand() * 0.55);
        }
        for (const h of streetHouses) {
          if (Math.hypot(h.x - center.x, h.z - center.z) < r + 20) geometry.house(h.kind, h.seed || 1, h.x, h.z, h.ry);
        }
        if (home?.hut) geometry.house(home.bamboo ? "twostorey" : "cottage", 7201, home.x, home.z - 3, 0);
      }
      if (home?.field) {
        for (let i = 0; i < 4; i++) {
          const x = home.x - 4.5 + i % 2 * 3.2, z = home.z + 2.6 + Math.floor(i / 2) * 1.6;
          geometry.box(x, 0.2, z, 2.5, 0.34, 0.58, 0, cozy ? geometry.hexc(home.crop ? "#956d4c" : "#ae8c65") : geometry.mix(P.g2, P.wood, home.crop ? 0.2 : 0.48));
        }
      }
      for (let i = 0; i < 6; i++) {
        const actor = cozy && getPlayerBillboard ? { index: i } : geometry.person(800 + i, ["villager", "traveler", "merchant", "child", "villager", "shepherd"][i], i);
        actor.pathPhase = i * walkingLength / 6;
        actor.pathSpeed = 0.7 + i % 3 * 0.12;
        actors.push(actor);
      }
      playerActor = getPlayerBillboard ? null : geometry.person(9128, "traveler", 1);
      triangles = cozy ? geometry.triangles : geometry.triangles.flatMap((T) => T.hostLayer === void 0 && !T.ac ? clipBuildingGround(T) : [T]);
      snapshot2 = JSON.stringify([home?.x, home?.z, home?.hut, home?.bamboo, home?.field, home?.crop]);
      stats.animals = home?.animals || 0;
      stats.triangles = triangles.length;
    }
    function pose(actor, x, z, heading, elapsed2, speed = 0, phase = 0) {
      actor.x = x;
      actor.z = z;
      actor.y = 0.02;
      actor.ry = heading;
      actor.ryC = Math.cos(heading);
      actor.ryS = Math.sin(heading);
      const lp = elapsed2 * 6.2 * Math.max(0.7, speed) + phase, amp = speed > 0.01 ? 0.44 : 0;
      for (let i = 0; i < 2; i++) {
        const angle = Math.sin(lp) * amp * (i === 0 ? 1 : -1);
        actor.b[i].co = Math.cos(angle);
        actor.b[i].si = Math.sin(angle);
      }
      actor.b[2].co = 1;
      actor.b[2].si = 0;
      if (speed > 0.01) actor.y += Math.abs(Math.sin(lp)) * 0.02;
    }
    function update(dt, elapsed2) {
      if (disposed) return;
      const frameDt = lastElapsed > 0 ? Math.max(0, elapsed2 - lastElapsed) : dt;
      lastElapsed = elapsed2;
      dt = clamp3(dt, 0, 0.05);
      let x = input.x + (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
      let z = input.z + (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      const length = Math.hypot(x, z);
      let speed = 0;
      if (length > 0.05) {
        x /= Math.max(1, length);
        z /= Math.max(1, length);
        const dx = (x * Math.cos(yaw) - z * Math.sin(yaw)) * 3.3 * dt, dz = (-x * Math.sin(yaw) - z * Math.cos(yaw)) * 3.3 * dt;
        const oldX = player.x, oldZ = player.z;
        if (canWalk(player.x + dx, player.z)) player.x += dx;
        if (canWalk(player.x, player.z + dz)) player.z += dz;
        speed = dt > 0 ? Math.hypot(player.x - oldX, player.z - oldZ) / dt : 0;
        if (speed > 0.01) player.heading = Math.atan2(player.x - oldX, player.z - oldZ);
        else if (elapsed2 - lastNotice > 4) {
          onNotice?.("\u524D\u9762\u662F\u6C34\u9762\u6216\u5EFA\u7B51\uFF0C\u8BF7\u6CBF\u7A7A\u5730\u884C\u8D70\u3002");
          lastNotice = elapsed2;
        }
        if (speed > 0.01 && elapsed2 - lastSave >= 8) {
          onMove?.({ x: player.x, z: player.z }, player.heading);
          lastSave = elapsed2;
        }
      }
      if (wasMoving && length <= 0.05) {
        onMove?.({ x: player.x, z: player.z }, player.heading);
        lastSave = elapsed2;
      }
      wasMoving = length > 0.05;
      const h = getState().home;
      if (snapshot2 !== JSON.stringify([h?.x, h?.z, h?.hut, h?.bamboo, h?.field, h?.crop])) dirty = true;
      if (Math.abs(player.x - center.x) > 36 || Math.abs(player.z - center.z) > 36) dirty = true;
      if (dirty) rebuild();
      playerSpeed = speed;
      if (playerActor) pose(playerActor, player.x, player.z, player.heading, elapsed2, speed);
      for (const actor of actors) {
        const q = (actor.pathPhase + elapsed2 * actor.pathSpeed) % (walkingLength * 2), dir = q <= walkingLength ? 1 : -1;
        const p = routeSample(walkingRoute, q <= walkingLength ? q : walkingLength * 2 - q);
        const norm = Math.hypot(p.dx, p.dz) || 1, side = actors.indexOf(actor) % 2 ? -0.9 : 0.9;
        const x2 = p.x - p.dz / norm * side, z2 = p.z + p.dx / norm * side, heading = Math.atan2(p.dx * dir, p.dz * dir);
        if (cozy && getPlayerBillboard) Object.assign(actor, { x: x2, z: z2, heading });
        else pose(actor, x2, z2, heading, elapsed2, actor.pathSpeed, actor.pathPhase);
      }
      stats.animals = h?.animals || 0;
      frameCount++;
      frameTime += frameDt;
      if (frameTime > 0.7) {
        fps = Math.round(frameCount / frameTime);
        frameCount = 0;
        frameTime = 0;
        stats.fps = fps;
      }
    }
    function camera() {
      const tgt = { x: player.x, y: 1.1, z: player.z };
      const cam = { x: tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, y: tgt.y + Math.sin(pitch) * dist, z: tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist };
      const fwd = normal({ x: tgt.x - cam.x, y: tgt.y - cam.y, z: tgt.z - cam.z });
      const right = normal(cross(fwd, { x: 0, y: 1, z: 0 })), upv = cross(right, fwd), focal = Math.min(width * 1.15, height * 0.95);
      return { cam, fwd, right, upv, focal, width, height, yaw, pitch };
    }
    function projectWith(p, view) {
      const d = { x: p.x - view.cam.x, y: p.y - view.cam.y, z: p.z - view.cam.z }, depth = dot(d, view.fwd);
      if (depth < 0.4) return null;
      return { x: width / 2 + view.focal * dot(d, view.right) / depth, y: height / 2 - view.focal * dot(d, view.upv) / depth, depth, scale: view.focal / depth };
    }
    function projectPoint(x, y, z) {
      return projectWith(typeof x === "object" ? x : { x, y, z }, projection || camera());
    }
    function render(elapsed2) {
      if (disposed) return;
      projection = camera();
      const v = projection, TH = geometry.theme, fog = geometry.hexc(TH.fog);
      if (landscape) landscape.draw(ctx, v, time2, elapsed2);
      else {
        const sky = ctx.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, TH.sky[0]);
        sky.addColorStop(0.55, TH.sky[1]);
        sky.addColorStop(1, TH.sky[2]);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);
      }
      const visible = [], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
      const fogColor = cozy ? [0.75, 0.8, 0.68] : fog;
      const fogStrength = cozy ? 49e-4 : 7e-3 + (time2 === "night" ? 3e-3 : 0) + (TH.fogX || 0) * 0.011;
      const localFogColors = /* @__PURE__ */ new Map();
      for (const T of triangles) {
        if (cozy && (Math.abs(T.X - player.x) > 125 || Math.abs(T.Z - player.z) > 125)) continue;
        let A, B, C2;
        if (T.ac) {
          const bone = T.ac.b[T.bo];
          geometry.toWorld(T.ax, T.ay, T.az, T.ac, bone, a);
          geometry.toWorld(T.bx, T.by, T.bz, T.ac, bone, b);
          geometry.toWorld(T.cx, T.cy, T.cz, T.ac, bone, c);
          A = { x: a[0], y: a[1], z: a[2] };
          B = { x: b[0], y: b[1], z: b[2] };
          C2 = { x: c[0], y: c[1], z: c[2] };
        } else {
          if (!T.dbl && T.nx * (v.cam.x - T.X) + T.ny * (v.cam.y - T.Y) + T.nz * (v.cam.z - T.Z) <= 0) continue;
          A = { x: T.ax, y: T.ay, z: T.az };
          B = { x: T.bx, y: T.by, z: T.bz };
          C2 = { x: T.cx, y: T.cy, z: T.cz };
        }
        const pa = projectWith(A, v), pb = projectWith(B, v), pc = projectWith(C2, v);
        if (!pa || !pb || !pc) continue;
        if (Math.max(pa.x, pb.x, pc.x) < 0 || Math.min(pa.x, pb.x, pc.x) > width || Math.max(pa.y, pb.y, pc.y) < 0 || Math.min(pa.y, pb.y, pc.y) > height) continue;
        const depth = (pa.depth + pb.depth + pc.depth) / 3;
        if (cozy && depth > 150) continue;
        const distance = cozy ? Math.round(depth / 6) * 6 : depth;
        let blend = localFogColors.get(distance);
        if (blend === void 0) {
          blend = 1 - Math.exp(-Math.pow(distance * fogStrength, 2.15));
          localFogColors.set(distance, blend);
        }
        if (blend > 0.995) continue;
        const color = T.c.map((channel, i) => clamp3(Math.round((channel * (1 - blend) + fogColor[i] * blend) * 255), 0, 255));
        visible.push({ pa, pb, pc, depth: depth + (T.off || 0) * 0.08 - (T.roofBias || 0), color, layer: T.hostLayer ?? 3, alpha: T.hostAlpha ?? 1 });
      }
      const sprites = [...getBillboards() || [], ...plants?.billboards(elapsed2) || []];
      if (cozy && getPlayerBillboard) for (const actor of actors) {
        if (Number.isFinite(actor.x)) sprites.push(getPlayerBillboard({ player: actor, yaw, elapsed: elapsed2 + actor.index * 0.3, walking: true, npc: actor.index }));
      }
      const actorSprite = getPlayerBillboard?.({ player, yaw, elapsed: elapsed2, walking: playerSpeed > 0.01 });
      if (actorSprite) sprites.push(actorSprite);
      for (const sprite of sprites) {
        if (!sprite.canvas || !Number.isFinite(sprite.x) || !Number.isFinite(sprite.z)) continue;
        const foot = projectWith({ x: sprite.x, y: sprite.y ?? 0.04, z: sprite.z }, v);
        if (!foot || cozy && foot.depth > 140) continue;
        const h = Math.max(0.01, Number(sprite.height) || 1.2) * foot.scale, w = h * sprite.canvas.width / sprite.canvas.height;
        const x = foot.x - w * (sprite.anchorX ?? 0.5), y = foot.y - h * (sprite.anchorY ?? 1);
        if (x + w < 0 || x > width || y + h < 0 || y > height) continue;
        const alpha = cozy ? Math.max(0.12, 1 - Math.max(0, foot.depth - 36) * 8e-3) * (time2 === "night" ? 0.78 : 1) : 1;
        visible.push({ sprite, x, y, w, h, depth: foot.depth, layer: 3, alpha });
      }
      visible.sort((a2, b2) => a2.layer - b2.layer || b2.depth - a2.depth);
      ctx.lineJoin = "round";
      ctx.lineWidth = 0.55;
      for (const t of visible) {
        ctx.globalAlpha = t.alpha ?? 1;
        if (t.sprite) {
          ctx.drawImage(t.sprite.canvas, t.x, t.y, t.w, t.h);
          continue;
        }
        ctx.fillStyle = ctx.strokeStyle = `rgb(${t.color.join(",")})`;
        ctx.beginPath();
        ctx.moveTo(t.pa.x, t.pa.y);
        ctx.lineTo(t.pb.x, t.pb.y);
        ctx.lineTo(t.pc.x, t.pc.y);
        ctx.closePath();
        ctx.fill();
        if (ctx.globalAlpha === 1) ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (cozy && time2 === "night") {
        ctx.fillStyle = "rgba(36,46,71,.14)";
        ctx.fillRect(0, 0, width, height);
      }
      const labels = [{ x: -463, y: 0.18, z: 64, name: "\u745E\u4E3D\u5927\u9053" }];
      if (landmark) labels.push({ ...landmark, y: 1.5 });
      const home = getState().home;
      if (home?.hut) labels.push({ x: home.x, y: home.bamboo ? 7.6 : 5.2, z: home.z - 3, name: "\u6211\u7684\u5BB6" });
      ctx.save();
      ctx.font = "600 12px sans-serif";
      ctx.textAlign = "center";
      for (const label of labels) {
        const p = projectWith(label, v);
        if (!p || p.x < 40 || p.x > width - 40 || p.y < 20 || p.y > height - 20) continue;
        const w = ctx.measureText(label.name).width + 16;
        ctx.fillStyle = "rgba(249,247,234,.86)";
        ctx.fillRect(p.x - w / 2, p.y - 16, w, 22);
        ctx.fillStyle = "#655944";
        ctx.fillText(label.name, p.x, p.y);
      }
      ctx.restore();
      if (placement) {
        ctx.fillStyle = "rgba(49,75,60,.78)";
        ctx.fillRect(width / 2 - 105, 14, 210, 30);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.font = "13px sans-serif";
        ctx.fillText("\u70B9\u51FB\u5730\u9762\u9009\u62E9\u5B89\u5BB6\u4F4D\u7F6E", width / 2, 34);
      }
    }
    function pickGround(sx, sy) {
      if (!Number.isFinite(sx) || !Number.isFinite(sy)) return null;
      const v = projection || camera(), px = (sx - width / 2) / v.focal, py = (height / 2 - sy) / v.focal;
      const dir = { x: v.fwd.x + v.right.x * px + v.upv.x * py, y: v.fwd.y + v.right.y * px + v.upv.y * py, z: v.fwd.z + v.right.z * px + v.upv.z * py };
      if (dir.y >= -1e-4) return null;
      const t = -v.cam.y / dir.y;
      return { x: v.cam.x + dir.x * t, z: v.cam.z + dir.z * t };
    }
    function groundPoint(clientX, clientY) {
      const rect2 = canvas2.getBoundingClientRect?.() || { left: 0, top: 0, width, height };
      return pickGround((clientX - rect2.left) * width / rect2.width, (clientY - rect2.top) * height / rect2.height);
    }
    function orbit(dx, dy) {
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return false;
      yaw -= dx * 68e-4;
      pitch = clamp3(pitch + dy * 45e-4, 0.25, 1.18);
      projection = null;
      return true;
    }
    function zoom(factor) {
      if (!Number.isFinite(factor) || factor <= 0) return false;
      dist = clamp3(dist * factor, 14, 65);
      projection = null;
      return true;
    }
    function pointerDown(e) {
      if (e.button !== void 0 && e.button !== 0) return;
      e.preventDefault();
      canvas2.setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        gesture = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY };
        dragged = false;
      } else {
        const p = [...pointers.values()];
        gesture = { distance: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) };
        dragged = true;
      }
    }
    function pointerMove(e) {
      if (!pointers.has(e.pointerId)) return;
      e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size > 1) {
        const p = [...pointers.values()], distance = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (gesture?.distance) zoom(gesture.distance / Math.max(10, distance));
        gesture = { distance };
        dragged = true;
      } else if (gesture && Number.isFinite(gesture.x)) {
        if (Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY) > 5) dragged = true;
        orbit(e.clientX - gesture.x, e.clientY - gesture.y);
        gesture.x = e.clientX;
        gesture.y = e.clientY;
      }
    }
    function pointerUp(e) {
      if (!pointers.has(e.pointerId)) return;
      e.preventDefault();
      if (placement && !dragged && pointers.size === 1) {
        const p = groundPoint(e.clientX, e.clientY);
        if (p) onSelectSpot?.(p);
      }
      pointers.delete(e.pointerId);
      gesture = null;
      canvas2.releasePointerCapture?.(e.pointerId);
    }
    const clearInput = () => {
      if (wasMoving) {
        onMove?.({ x: player.x, z: player.z }, player.heading);
        wasMoving = false;
      }
      keys.clear();
      input = { x: 0, z: 0 };
      pointers.clear();
      gesture = null;
    };
    if (interactive) {
      listen(canvas2, "pointerdown", pointerDown);
      listen(canvas2, "pointermove", pointerMove);
      listen(canvas2, "pointerup", pointerUp);
      listen(canvas2, "pointercancel", () => {
        pointers.clear();
        gesture = null;
        dragged = true;
      });
      listen(canvas2, "wheel", (e) => {
        e.preventDefault();
        zoom(e.deltaY > 0 ? 1.09 : 0.92);
      }, { passive: false });
      listen(eventWindow, "keydown", (e) => {
        if (e.target?.matches?.("input,textarea,select,[contenteditable=true]")) return;
        const k = e.key.toLowerCase();
        if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
          keys.add(k);
          e.preventDefault();
        }
      });
      listen(eventWindow, "keyup", (e) => keys.delete(e.key.toLowerCase()));
      listen(eventWindow, "blur", clearInput);
      listen(eventDocument, "visibilitychange", () => {
        if (eventDocument.hidden) clearInput();
      });
      if (canvas2.style) canvas2.style.touchAction = "none";
    }
    rebuild();
    return {
      resize(w, h, ratio = 1) {
        width = Math.max(1, w);
        height = Math.max(1, h);
        dpr = clamp3(ratio, 1, 2);
        canvas2.width = Math.round(width * dpr);
        canvas2.height = Math.round(height * dpr);
        if (canvas2.style) {
          canvas2.style.width = width + "px";
          canvas2.style.height = height + "px";
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        projection = null;
      },
      update,
      render,
      refresh() {
        dirty = true;
      },
      focusPlayer() {
        yaw = 0.55;
        pitch = defaultPitch;
        dist = 27;
        projection = null;
        return true;
      },
      setCamera(value = {}) {
        if (Number.isFinite(value.yaw)) yaw = value.yaw;
        if (Number.isFinite(value.pitch)) pitch = clamp3(value.pitch, 0.25, 1.18);
        if (Number.isFinite(value.distance)) dist = clamp3(value.distance, 14, 65);
        projection = null;
        return true;
      },
      locate(x, z) {
        if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
        if (!canWalk(x, z)) return false;
        player.x = x;
        player.z = z;
        dirty = true;
        projection = null;
        onMove?.({ x, z }, player.heading);
        return true;
      },
      setTime(key) {
        if (!geometry.setTime(key)) return false;
        time2 = key;
        dirty = true;
        return true;
      },
      dispose() {
        disposed = true;
        listeners.forEach((remove) => remove());
        clearInput();
        plants?.dispose();
        triangles = [];
        actors = [];
      },
      setPlacement(enabled) {
        placement = !!enabled;
      },
      moveInput(x, z) {
        input = { x: clamp3(Number(x) || 0, -1, 1), z: clamp3(Number(z) || 0, -1, 1) };
      },
      clearInput,
      pickGround,
      orbit,
      zoom,
      projectPoint,
      getCamera() {
        return { yaw, pitch, distance: dist };
      },
      getProjection() {
        return projection || camera();
      },
      get player() {
        return player;
      },
      get stats() {
        return stats;
      },
      get houses() {
        return streetHouses;
      }
    };
  }

  // src/ruili-home/map-assets.js
  var import_avatar2 = __toESM(require_avatar(), 1);
  var import_houses4 = __toESM(require_houses(), 1);
  function createHomeMapAssets(createCanvas2) {
    const house = createHomeEnvironmentModel().house;
    const avatar = import_avatar2.default.applyPreset("daiGirl");
    const villagers = ["daiBoy", "jingpoMum", "oldMan", "kid", "daiGirl", "daiBoy"].map(import_avatar2.default.applyPreset);
    const avatarSize = 96;
    const avatarSprites = import_avatar2.default.createSpriteCache({ size: avatarSize, max: 40, createCanvas: createCanvas2 });
    let selectedStyle = house.styleId;
    function model(savedHome) {
      if (savedHome?.hut && Math.hypot(savedHome.x - house.x, savedHome.z - house.z) < 9) return null;
      const { w, d } = import_houses4.default.STYLE_MAP[selectedStyle].footprint;
      return { x: house.x, z: house.z, width: w, depth: d, styleId: selectedStyle, seed: house.seed };
    }
    function playerBillboard({ player, yaw, elapsed: elapsed2, walking, npc }) {
      const relative = player.heading - yaw;
      const lateral = Math.sin(relative), depth = Math.cos(relative);
      const dir = Math.abs(lateral) > 0.68 ? lateral > 0 ? "e" : "w" : depth > 0 ? "s" : "n";
      const frame2 = walking ? Math.floor(elapsed2 * 10) % 4 : 0;
      const sprite = avatarSprites.get(villagers[npc] ?? avatar, walking ? "walk" : "idle", frame2, dir);
      return {
        ...player,
        canvas: sprite.canvas,
        height: 1.65 * sprite.canvas.height / avatarSize,
        anchorX: sprite.ox / sprite.canvas.width,
        anchorY: sprite.oy / sprite.canvas.height
      };
    }
    return {
      model,
      playerBillboard,
      dispose() {
        avatarSprites.clear();
      },
      setStyle(style2) {
        if (Object.hasOwn(import_houses4.default.STYLE_MAP, style2)) selectedStyle = style2;
      }
    };
  }

  // src/ruili-home/map-entry.js
  var { origin: origin2, entrance } = HOME_COMPONENT_LAYOUT;
  var gate = { x: origin2.x + entrance.x, z: origin2.z + entrance.z };
  var lane = FUSION_MAP_LAYOUT.map.roads.find((road) => road.id === entrance.connectsTo);
  var [laneX, laneZ] = lane.points[lane.points.length - 1];
  var approach = { x: laneX, z: laneZ };
  var pasture = FUSION_MAP_LAYOUT.elements["mianmian-pasture"];
  var homePath = [
    [pasture.gate.x, pasture.gate.z],
    [laneX, laneZ],
    [gate.x, gate.z],
    [gate.x + 3, gate.z]
  ];
  var homeMarker = { x: gate.x, z: gate.z, name: "\u6E56\u7554\u5C0F\u9662" };

  // demos/ruili-street/home-visit.js
  var { entrance: entrance2 } = HOME_COMPONENT_LAYOUT;
  var entryWidth = entrance2.width / 2;
  var withinGate = (position, radius) => Math.hypot(position.x - gate.x, position.z - gate.z) <= radius;
  var gateOnMap = { x: gate.x - 1.35, z: gate.z };
  function connectHomeVisit({ frame: frame2, mapScene, canvas: canvas2, renderer: renderer2, enterButton, approachButton, notice: notice2, pauseInput, onHouseStyle }) {
    let active = false;
    let ready = false;
    let previous = { ...renderer2.player };
    let returnPosition = gateOnMap;
    const inDoorway = (at) => Math.abs(at.z - gate.z) <= entryWidth;
    function enter(position) {
      if (!ready || active) return;
      const z = Math.min(gate.z + entryWidth, Math.max(gate.z - entryWidth, position.z));
      returnPosition = { x: gateOnMap.x, z };
      active = true;
      pauseInput();
      mapScene.inert = true;
      frame2.hidden = false;
      frame2.contentWindow.postMessage({ type: "ruili-home:enter", position: { x: gate.x, z } }, location.origin);
    }
    function receive(event) {
      if (event.origin !== location.origin || event.source !== frame2.contentWindow) return;
      const { type, position, style: style2 } = event.data ?? {};
      if (type === "ruili-home:ready") {
        ready = true;
      } else if (type === "ruili-home:exit" && active) {
        onHouseStyle?.(style2);
        const nearExit = position && Number.isFinite(position.x) && Number.isFinite(position.z) && position.x < gate.x && withinGate(position, 3) && inDoorway(position);
        const target = nearExit ? position : returnPosition;
        renderer2.locate(target.x, target.z) || renderer2.locate(approach.x, approach.z);
        previous = { ...renderer2.player };
        frame2.hidden = true;
        mapScene.inert = false;
        active = false;
        canvas2.focus({ preventScroll: true });
      }
    }
    window.addEventListener("message", receive);
    frame2.src = "/home/?embedded=1";
    approachButton.onclick = () => {
      renderer2.setPlacement(false);
      pauseInput();
      if (!renderer2.locate(approach.x, approach.z)) {
        notice2("\u6CBF\u7267\u573A\u8DEF\u5230\u5C0F\u9662\u897F\u95E8\u3002");
        return;
      }
      renderer2.setCamera({ yaw: 0, distance: 36 });
      previous = { ...renderer2.player };
      canvas2.focus({ preventScroll: true });
      notice2("\u6CBF\u8DEF\u5F80\u53F3\u8D70\u5230\u5C0F\u9662\u897F\u95E8\u3002");
    };
    enterButton.onclick = () => {
      if (withinGate(renderer2.player, 2.6)) enter(renderer2.player);
    };
    return {
      beforeUpdate() {
        previous = { ...renderer2.player };
      },
      update() {
        const position = renderer2.player;
        enterButton.hidden = !(ready && withinGate(position, 2.6));
        if (!ready || previous.x >= gate.x || position.x < gate.x) return;
        const along = (gate.x - previous.x) / (position.x - previous.x);
        const crossing = { x: gate.x, z: previous.z + along * (position.z - previous.z) };
        if (inDoorway(crossing)) enter(crossing);
      },
      get active() {
        return active;
      },
      get ready() {
        return ready;
      },
      dispose() {
        window.removeEventListener("message", receive);
      }
    };
  }

  // demos/ruili-street/app.js
  var $ = (id) => document.getElementById(id);
  var canvas = $("world");
  var renderer;
  var panel;
  var minimap;
  var elapsed = 0;
  var last = 0;
  var stopped = false;
  var toastTimer;
  var avenue = ruili_map_data_default.roads.find((road) => road.id === "ruili-avenue");
  var lakesideIndex = avenue.points.findIndex(([x]) => x >= -575);
  var streetView = routeSample(avenue.points, routeLength(avenue.points.slice(0, lakesideIndex + 2)) + 38);
  function notice(message) {
    $("toast").textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").textContent = "", 5500);
  }
  var acceptance = new URLSearchParams(location.search).has("acceptance");
  var hasHomeVisit = location.protocol === "http:" || location.protocol === "https:";
  var keyPrefix = acceptance ? "acceptance:" : "";
  var storage = { getItem: (key) => localStorage.getItem(keyPrefix + key), setItem: (key, value) => localStorage.setItem(keyPrefix + key, value) };
  var { progress, tracker } = createStreetEconomy(storage, { map: ruili_map_data_default });
  if (progress.revision === 0 && !progress.state.name && !progress.state.home && !progress.error) progress.saveLocation(hasHomeVisit ? { x: approach.x, z: approach.z + 7 } : { x: -480, z: 70 }, 0);
  var createCanvas = () => document.createElement("canvas");
  var homeAssets = createHomeMapAssets(createCanvas);
  var ownedSheepSprites = createSheepSpriteFactory(createCanvas);
  function billboards() {
    const h = progress.state.home;
    if (!h?.hut) return [];
    return Array.from({ length: h.animals }, (_, i) => ({
      id: `own-sheep-${i}`,
      x: h.x + 3.9 + i % 4 * 0.8 + Math.sin(elapsed * 0.3 + i) * 0.25,
      z: h.z + 1.5 + Math.floor(i / 4) * 1.1 + Math.cos(elapsed * 0.25 + i) * 0.2,
      height: 1.73,
      anchorY: 0.983,
      canvas: ownedSheepSprites.get({ color: i % 5, hat: i % 3 === 0 ? "flower" : "none", flip: Math.sin(elapsed * 0.3 + i) < 0, variant: i % 3 })
    }));
  }
  function refresh() {
    renderer?.refresh();
    panel?.refresh();
    $("balance").textContent = progress.state.coins.toLocaleString("zh-CN") + " \u5B89\u5E01";
    $("identity").textContent = (progress.state.name ? progress.state.name + " \xB7 " : "") + (acceptance ? "\u72EC\u7ACB\u9A8C\u6536\u6863" : "\u514D\u8D39\u751F\u6D3B\u8BD5\u73A9 \xB7 \u672C\u673A\u5B58\u6863");
  }
  function result(value) {
    if (value?.ok) {
      refresh();
      if (value.msg) notice(value.msg);
    } else notice(value?.error?.message || "\u8FD9\u6B21\u64CD\u4F5C\u6CA1\u6709\u5B8C\u6210\u3002");
    return value;
  }
  function savePosition(position, heading) {
    const value = progress.saveLocation(position, heading);
    if (!value.ok) notice(value.error.message);
  }
  renderer = createStreetRenderer({
    canvas,
    map: ruili_map_data_default,
    extraPath: hasHomeVisit ? homePath : void 0,
    landmark: hasHomeVisit ? homeMarker : void 0,
    getState: () => progress.state,
    getBillboards: billboards,
    getLandmarkFootprint: () => hasHomeVisit ? homeAssets.model(progress.state.home) : null,
    getPlayerBillboard: homeAssets.playerBillboard,
    createCanvas,
    onSelectSpot: (position) => {
      const settled = result(progress.settle(position));
      if (settled.ok) renderer.setPlacement(false);
    },
    onMove: savePosition,
    onNotice: notice
  });
  panel = createEconomyPanel({
    initiallyExpanded: false,
    root: $("economy-root"),
    progress,
    economy: import_preview_economy2.default,
    onChange: (change) => {
      refresh();
      if (change.msg) notice(change.msg);
    },
    onChooseSpot: () => {
      renderer.setPlacement(true);
      notice("\u70B9\u4E00\u5757\u7A7A\u8349\u5730\u5B89\u5BB6\uFF1B\u9996\u6B21\u6210\u529F\u624D\u6263600\u5B89\u5E01\uFF0C\u518D\u6B21\u9009\u5740\u4E3A\u514D\u8D39\u642C\u5BB6\u3002");
    },
    onLocateHome: (home) => renderer.locate(home.x, home.z + 10)
  });
  minimap = createRuiliMinimap({
    root: $("map-root"),
    map: ruili_map_data_default,
    getPlayer: () => renderer.player,
    getHome: () => progress.state.home,
    getHouses: () => renderer.houses,
    landmark: hasHomeVisit ? homeMarker : void 0,
    onLocate: () => renderer.focusPlayer?.()
  });
  $("street-view").onclick = () => {
    if (renderer.locate(streetView.x, streetView.z)) renderer.setCamera({ yaw: Math.atan2(-streetView.dx, -streetView.dz), pitch: 0.5, distance: 23 });
    else notice("\u6CBF\u745E\u4E3D\u5927\u9053\u53EF\u4EE5\u770B\u5230\u4E24\u4FA7\u7684\u8857\u5C4B\u3002");
  };
  $("lake-view").onclick = () => {
    const point2 = routeSample(avenue.points, routeLength(avenue.points.slice(0, lakesideIndex + 1)) + 17);
    if (renderer.locate(point2.x, point2.z + 2.3)) renderer.setCamera({ yaw: 0.44, pitch: 0.4, distance: 32 });
  };
  $("home-view").onclick = () => {
    const h = progress.state.home;
    renderer.locate(h?.x ?? -539, (h?.z ?? 66) + 10);
  };
  var times = [{ key: "noon", next: "\u9EC4\u660F" }, { key: "dusk", next: "\u591C\u666F" }, { key: "night", next: "\u767D\u5929" }];
  var timeIndex = 0;
  $("day-night").onclick = () => {
    timeIndex = (timeIndex + 1) % times.length;
    const time2 = times[timeIndex];
    renderer.setTime(time2.key);
    $("day-night").textContent = time2.next;
  };
  var vector = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
  var pressed = /* @__PURE__ */ new Map();
  function padInput() {
    const v = [0, 0];
    for (const d of pressed.values()) {
      v[0] += d[0];
      v[1] += d[1];
    }
    renderer.moveInput(...v);
  }
  for (const button of $("walkpad").querySelectorAll("button")) {
    button.onpointerdown = (e) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      pressed.set(e.pointerId, vector[button.dataset.dir]);
      padInput();
    };
    const release = (e) => {
      pressed.delete(e.pointerId);
      padInput();
    };
    button.onpointerup = release;
    button.onpointercancel = release;
    button.onlostpointercapture = release;
  }
  canvas.tabIndex = 0;
  $("home-approach").hidden = !hasHomeVisit;
  var homeVisit = hasHomeVisit ? connectHomeVisit({
    frame: $("home-scene"),
    mapScene: $("map-scene"),
    canvas,
    renderer,
    enterButton: $("home-enter"),
    approachButton: $("home-approach"),
    notice,
    onHouseStyle: (style2) => {
      homeAssets.setStyle(style2);
      renderer.refresh();
    },
    pauseInput: () => {
      pressed.clear();
      renderer.clearInput();
    }
  }) : null;
  window.__ruiliMapHome = Object.freeze({
    snapshot: () => ({
      scene: homeVisit?.active ? "home" : "map",
      player: { ...renderer.player },
      gate: { ...gate },
      camera: renderer.getCamera(),
      ready: !!homeVisit?.ready
    })
  });
  function resize() {
    renderer.resize(innerWidth, innerHeight, devicePixelRatio || 1);
  }
  addEventListener("resize", resize);
  addEventListener("blur", () => {
    pressed.clear();
    padInput();
  });
  document.addEventListener("visibilitychange", () => {
    tracker.pulse(progress.state.coins, !document.hidden);
    if (document.hidden) {
      pressed.clear();
      padInput();
    }
  });
  tracker.startSession(progress.state.coins, !document.hidden);
  var pulse = setInterval(() => tracker.pulse(progress.state.coins, !document.hidden), 25e3);
  function frame(ts) {
    if (stopped) return;
    const dt = last ? Math.min(0.05, (ts - last) / 1e3) : 0;
    last = ts;
    if (!document.hidden && !homeVisit?.active) {
      elapsed += dt;
      homeVisit?.beforeUpdate();
      renderer.update(dt, elapsed);
      homeVisit?.update();
      renderer.render(elapsed);
      minimap.draw();
    }
    const s = renderer.stats || {};
    $("scene-state").textContent = `\u745E\u4E3D\u5927\u9053 \xB7 ${s.housesCount ?? STREET_HOUSES.length}\u680B\u8857\u5C4B \xB7 \u884C\u4EBA\u4E3ANPC`;
    requestAnimationFrame(frame);
  }
  addEventListener("pagehide", () => {
    stopped = true;
    clearInterval(pulse);
    tracker.pulse(progress.state.coins, false);
    homeVisit?.dispose();
    panel.dispose();
    minimap.dispose();
    renderer.dispose();
    ownedSheepSprites.dispose();
    homeAssets.dispose();
  }, { once: true });
  resize();
  refresh();
  $("loading").hidden = true;
  requestAnimationFrame(frame);
  if (progress.error) notice(progress.error.message);
  else if (homeVisit) notice("\u6E56\u7554\u5C0F\u9662\u5728\u7EF5\u7EF5\u7267\u573A\u4E1C\u4FA7\u3002\u70B9\u201C\u5230\u5C0F\u9662\u8DEF\u53E3\u201D\uFF0C\u6CBF\u8DEF\u8D70\u5230\u897F\u95E8\u3002");
})();
/*! 念西 · 房屋模组 */
/*! 念西 · 玩家外观模组 / avatar-modules.js
 * 分层矢量合成，无贴图依赖；浏览器 canvas 与微信小游戏 canvas 通用。
 * 存档只落 desc 对象（17 个目录 ID），分享/QA 用 18 字符外观码。
 */
/*! 念西 · 内容包契约 / content-registry.js
 * 目的：所有模组共用一套注册、存档命名空间和校验。换地区只换数据包。
 */
/*! 念西 · 植被与农作模组 / content-flora.js
 * 20 种德宏常见植物，同一份数据既用于地图装饰，也用于种养的作物表。
 */
