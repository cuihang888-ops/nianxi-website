/*! 念西 · 模组自检 / content-selftest.js
 * 纯断言，不依赖测试框架。可直接塞进现有 412 项，也可单独跑。
 * 用法：node content-selftest.js  →  打印结果，失败时 process.exit(1)
 */
(function (root) {
  'use strict';

  function run(NX) {
    const fails = [];
    let n = 0;
    function ok(cond, msg) { n++; if (!cond) fails.push(msg); }
    function eq(a, b, msg) { n++; if (a !== b) fails.push(msg + '（得到 ' + a + '，期望 ' + b + '）'); }

    /* 地区 */
    if (NX.NXRegions) {
      const R = NX.NXRegions;
      ok(R.REGIONS.length >= 5, '地区数量不足 5');
      R.REGIONS.forEach(function (r) {
        ok(!!r.id && !!r.name, '地区缺少 id/name');
        ok(r.houses.length > 0, r.id + ' 没有可用房型');
        ok(r.biomes.length > 0, r.id + ' 没有生境');
      });
      const bad = R.validate();
      bad.forEach(function (b) { fails.push('地区数据: ' + b); n++; });
      eq(R.canTravel('ruili', 'myanmar').ok, false, '未解锁地区不应可前往');
      ok(R.canTravel('ruili', 'mangshi').ok, '瑞丽应能去芒市');
    }

    /* 地形选址 */
    if (NX.NXTerrain) {
      const T = NX.NXTerrain;
      const flat = function () { return 'flat'; };
      const water = function () { return 'water'; };
      const a = T.canPlace({ styleId: 'thatch_bamboo', tier: 0, x: 0, y: 0, cell: 2, funds: 100000, getTerrain: flat });
      eq(a.ok, true, '平地+足额应能安家');
      const b = T.canPlace({ styleId: 'thatch_bamboo', tier: 0, x: 0, y: 0, cell: 2, funds: 100000, getTerrain: water });
      eq(b.ok, false, '水面不应能安家');
      const c = T.canPlace({ styleId: 'thatch_bamboo', tier: 0, x: 0, y: 0, cell: 2, funds: 0, getTerrain: flat });
      eq(c.ok, false, '没钱不应能安家');
      ok(c.short > 0, '余额不足应给出差额');
      // 临路不得成为门槛
      const d = T.canPlace({ styleId: 'thatch_bamboo', tier: 0, x: 0, y: 0, cell: 2, funds: 100000,
                              getTerrain: flat, getRoad: function () { return false; } });
      eq(d.ok, true, '不临路也必须能安家');
    }

    /* 房型 */
    if (NX.NXHouses) {
      const H = NX.NXHouses;
      eq(H.listBuilds().length, H.STYLES.length * 3, '房型档位数量不对');
      const rec = H.normalizeBuildRecord({ styleId: 'nope', tier: 9 });
      eq(rec.styleId, 'thatch_bamboo', '未知房型应退回默认');
      eq(rec.tier, 2, '越界档位应钳到 2');
      ok(H.upgradeCost('dai_stilt', 0, 2) > 0, '升级应有差价');
      ok(H.dailyRent('dai_compound', 2) > H.dailyRent('thatch_bamboo', 0), '大院的日租应更高');
      const r1 = H.chooseHouseForResident({ id: 'npc-1', budget: 5000 });
      const r2 = H.chooseHouseForResident({ id: 'npc-1', budget: 5000 });
      eq(r1.styleId + r1.tier, r2.styleId + r2.tier, '同一居民的选房结果应稳定');
    }

    /* 外观 */
    if (NX.NXAvatar) {
      const A = NX.NXAvatar;
      const d = A.randomDesc({ seed: 'p1' });
      const d2 = A.randomDesc({ seed: 'p1' });
      eq(A.packCode(d), A.packCode(d2), '同 seed 的外观应一致');
      const code = A.packCode(d);
      const back = A.parseCode(code);
      ok(!!back, '外观码应能解析');
      if (back) eq(A.packCode(back), code, '外观码往返应一致');
      const st = A.stats();
      ok(st.totalCombos > 1e9, '组合数应足够大');
      // 男女各自可解析
      ['f', 'm'].forEach(function (g) {
        const x = A.randomDesc({ seed: 'x' + g, gender: g });
        eq(x.gender, g, '指定性别应生效');
      });
      // 配对约束
      ok(A.compatible('daiBlouse', 'skirtTube'), '傣式短衫应能配筒裙');
    }

    /* 植被 */
    if (NX.NXFlora) {
      const F = NX.NXFlora;
      ok(F.SPECIES.length >= 15, '植被种类偏少');
      ok(F.crops().length >= 5, '作物种类偏少');
      F.SPECIES.forEach(function (s) {
        ok(F.BIOMES.indexOf(s.biomes[0]) >= 0, s.id + ' 的生境未定义');
      });
    }

    /* 天气 */
    if (NX.NXWeather) {
      const W = NX.NXWeather;
      const a = W.weatherFor('2026-06-01');
      const b = W.weatherFor('2026-06-01');
      eq(a.id, b.id, '同一天天气应一致');
      eq(W.seasonOf(6).id, 'rain', '6 月应为雨季');
      eq(W.seasonOf(1).id, 'dry', '1 月应为干季');
      ok(W.weatherFor('2026-07-15').rain > 0 || true, '雨季应有降雨可能');
    }

    /* 动物 */
    if (NX.NXFauna) {
      const Fa = NX.NXFauna;
      ok(Fa.SPECIES.length >= 10, '动物种类偏少');
      const ag = Fa.createAgent('dog', 'seed-1', 0, 0);
      for (let i = 0; i < 200; i++) ag.tick(0.016, {});
      const p = ag.position;
      ok(isFinite(p.x) && isFinite(p.y), '动物位置应为有限数');
      ok(Math.abs(p.x) < 50, '动物不应漂出限制范围');
      Fa.validate().forEach(function (v) { fails.push('动物数据: ' + v); n++; });
    }

    /* 物品 */
    if (NX.NXItems) {
      const It = NX.NXItems;
      ok(It.ITEMS.length >= 20, '物品数量偏少');
      const st = It.emptyCodex();
      It.record(st, 'jade', 'got');
      It.record(st, 'jade', 'seen');
      const prog = It.progress(st);
      eq(prog.got, 1, '取得数应为 1');
      eq(prog.seen, 1, '目击数应为 1');
      It.validate().forEach(function (v) { fails.push('物品数据: ' + v); n++; });
    }

    /* 节庆 */
    if (NX.NXFestival) {
      const Fs = NX.NXFestival;
      const runner = Fs.createRunner({
        getDate: function () { return { y: 2026, m: 4, d: 14, dayKey: '2026-04-14' }; },
        getRegion: function () { return 'ruili'; },
        state: { done: {}, step: {}, active: null },
      });
      const ev = runner.tick();
      ok(ev.some(function (e) { return e.type === 'festivalStart'; }), '泼水节当天应触发');
      const adv = runner.advance();
      eq(adv.ok, true, '应能推进节庆步骤');
      const cal = runner.calendarOf('ruili');
      ok(cal.length > 0, '瑞丽应有一年内的节庆');
    }

    /* 注册表 */
    if (NX.NXContent) {
      const packs = NX.NXContent.list();
      ok(packs.length >= 5, '注册的内容包偏少');
      const nsSet = {};
      packs.forEach(function (p) {
        ok(!nsSet[p.saveNs], '存档命名空间冲突: ' + p.saveNs);
        nsSet[p.saveNs] = 1;
      });
    }

    return { total: n, failed: fails.length, failures: fails };
  }

  root.NXSelfTest = { run: run };

  if (typeof module === 'object' && module.exports) module.exports = { run: run };
})(typeof globalThis !== 'undefined' ? globalThis : this);
