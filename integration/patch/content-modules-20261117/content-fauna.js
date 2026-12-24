/*! 念西 · 动物模组 / content-fauna.js
 * 参数化绘制 + 确定性行为。动物不需要逐只存档，按 seed + tick 重算即可。
 */
(function (root) {
  'use strict';
  const C = root.NXContent;
  if (!C) throw new Error('先加载 content-registry.js');

  const SPECIES = [
    { id: 'peacock',  name: '绿孔雀', kind: 'bird',   h: 1.15, w: 0.9, body: '#1E6E5A', accent: '#2E9C7A', leg: '#4A4638',
      speed: 0.5, behavior: 'wander', rare: 4, biome: ['山地', '寺院'], note: '开屏时停住不动' },
    { id: 'pheasant', name: '白鹇',   kind: 'bird',   h: 0.85, w: 0.8, body: '#E8E6E0', accent: '#2A2A2E', leg: '#B8402F',
      speed: 0.7, behavior: 'flee', rare: 3, biome: ['山地', '路边'], note: '见人就往林子里钻' },
    { id: 'loris',    name: '蜂猴',   kind: 'primate',h: 0.34, w: 0.30, body: '#9C8A6A', accent: '#5A4A34', leg: '#8A7A5E',
      speed: 0.2, behavior: 'nocturnal', rare: 4, biome: ['山地'], note: '夜里才动，白天蜷在树杈上' },
    { id: 'elephant', name: '亚洲象', kind: 'quad',   h: 2.6, w: 3.4, body: '#6E6A64', accent: '#57544E', leg: '#615D58',
      speed: 0.45, behavior: 'raid', rare: 5, biome: ['坝区', '山地'], note: '会下田吃稻，别靠太近' },
    { id: 'sambar',   name: '水鹿',   kind: 'quad',   h: 1.4, w: 1.7, body: '#8A6A4A', accent: '#6A5038', leg: '#4E3C2A',
      speed: 0.9, behavior: 'flee', rare: 3, biome: ['山地', '水边'] },
    { id: 'cattle',   name: '黄牛',   kind: 'quad',   h: 1.3, w: 1.8, body: '#B08A5E', accent: '#8A6A44', leg: '#6A5034',
      speed: 0.3, behavior: 'graze', rare: 1, biome: ['坝区', '寨内'], domestic: true },
    { id: 'buffalo',  name: '水牛',   kind: 'quad',   h: 1.45, w: 2.0, body: '#57544E', accent: '#3E3C38', leg: '#4A4742',
      speed: 0.24, behavior: 'graze', rare: 1, biome: ['水边', '坝区'], domestic: true, note: '爱泡水' },
    { id: 'chicken',  name: '鸡',     kind: 'bird',   h: 0.52, w: 0.42, body: '#E0D4B8', accent: '#B8402F', leg: '#C08A3E',
      speed: 0.65, behavior: 'peck', rare: 1, biome: ['寨内'], domestic: true },
    { id: 'duck',     name: '鸭',     kind: 'bird',   h: 0.46, w: 0.5, body: '#D8D2C2', accent: '#8A8474', leg: '#C08A3E',
      speed: 0.5, behavior: 'peck', rare: 1, biome: ['水边', '坝区'], domestic: true },
    { id: 'dog',      name: '狗',     kind: 'quad',   h: 0.62, w: 0.85, body: '#C0A47E', accent: '#8A6A44', leg: '#A08460',
      speed: 1.1, behavior: 'follow', rare: 1, biome: ['寨内'], domestic: true },
    { id: 'cat',      name: '猫',     kind: 'quad',   h: 0.36, w: 0.56, body: '#8A8478', accent: '#6A645A', leg: '#7A7468',
      speed: 0.8, behavior: 'wander', rare: 1, biome: ['寨内'], domestic: true },
    { id: 'fish',     name: '鱼',     kind: 'fish',   h: 0.22, w: 0.44, body: '#7E8E92', accent: '#A8B4B6', leg: '#7E8E92',
      speed: 0.5, behavior: 'swim', rare: 1, biome: ['水边'] },
  ];

  const MAP = {};
  SPECIES.forEach(function (s) { MAP[s.id] = s; });

  function hash32(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  /* ---------- 绘制 ---------- */
  function ell(ctx, cx, cy, rx, ry, fill) {
    ctx.beginPath();
    if (ctx.ellipse) ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    else { ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.restore(); }
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }

  /**
   * @param ctx
   * @param {string|object} spec
   * @param {object} o { x, y, s, dir:'l'|'r', state:'idle'|'walk'|'graze'|'flee'|'display', t }
   */
  function drawFauna(ctx, spec, o) {
    const sp = typeof spec === 'string' ? MAP[spec] : spec;
    if (!sp) return;
    const S = o.s || 24;
    const t = o.t || 0;
    const walking = o.state === 'walk' || o.state === 'flee';
    const step = walking ? Math.sin(t * 6) : 0;

    ctx.save();
    ctx.translate(o.x || 0, o.y || 0);
    ctx.scale(S, -S);                    // 竖直翻转，向上为负
    if (o.dir === 'l') ctx.scale(-1, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    ctx.save(); ctx.globalAlpha *= 0.16;
    ell(ctx, 0, 0.01, sp.w * 0.55, sp.h * 0.07, '#2A2012');
    ctx.restore();

    if (sp.kind === 'strip') { /* 预留 */ }
    if (sp.kind === 'fish') {
      ell(ctx, 0, -sp.h * 0.5, sp.w * 0.5, sp.h * 0.32, sp.body);
      ctx.beginPath();
      ctx.moveTo(-sp.w * 0.45, -sp.h * 0.5);
      ctx.lineTo(-sp.w * 0.78, -sp.h * 0.28);
      ctx.lineTo(-sp.w * 0.78, -sp.h * 0.72);
      ctx.closePath(); ctx.fillStyle = sp.accent; ctx.fill();
      return ctx.restore();
    }

    if (sp.kind === 'bird') {
      const bodyH = sp.h * 0.55;
      const legH = sp.h * 0.32;
      const by = -legH - bodyH * 0.5;
      // 腿
      ctx.strokeStyle = sp.leg; ctx.lineWidth = sp.h * 0.05;
      [[-0.12, 1], [0.12, -1]].forEach(function (p) {
        ctx.beginPath();
        ctx.moveTo(p[0] * sp.w, by - bodyH * 0.2);
        ctx.lineTo(p[0] * sp.w + step * p[1] * sp.h * 0.06, 0);
        ctx.stroke();
      });
      // 身
      ell(ctx, 0, by, sp.w * 0.42, bodyH * 0.55, sp.body);
      // 颈头
      ctx.beginPath();
      ctx.moveTo(sp.w * 0.28, by);
      ctx.quadraticCurveTo(sp.w * 0.5, by + bodyH * 0.4, sp.w * 0.42, by + bodyH * 0.62);
      ctx.strokeStyle = sp.body; ctx.lineWidth = sp.h * 0.12; ctx.stroke();
      ell(ctx, sp.w * 0.44, by + bodyH * 0.66, sp.h * 0.10, sp.h * 0.09, sp.body);
      // 喙
      ctx.beginPath();
      ctx.moveTo(sp.w * 0.52, by + bodyH * 0.66);
      ctx.lineTo(sp.w * 0.64, by + bodyH * 0.62);
      ctx.lineTo(sp.w * 0.52, by + bodyH * 0.58);
      ctx.closePath(); ctx.fillStyle = '#C8A24A'; ctx.fill();
      // 尾
      if (sp.id === 'peacock') {
        const spread = o.state === 'display' ? 1 : 0.35;
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * (1.05 + spread * 0.9 * (i / 6));
          ctx.beginPath();
          ctx.moveTo(-sp.w * 0.3, by);
          ctx.quadraticCurveTo(-sp.w * 0.6, by + Math.sin(a) * sp.h * 0.9 * spread,
                               -sp.w * 0.5, by + sp.h * 0.55 * spread - i * 0.02);
          ctx.strokeStyle = i % 2 ? sp.accent : sp.body;
          ctx.lineWidth = sp.h * 0.05; ctx.stroke();
          ell(ctx, -sp.w * 0.5, by + sp.h * 0.55 * spread - i * 0.02, sp.h * 0.028, sp.h * 0.028, '#D8B24A');
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(-sp.w * 0.38, by + bodyH * 0.1);
        ctx.lineTo(-sp.w * 0.78, by + bodyH * 0.55);
        ctx.lineTo(-sp.w * 0.40, by - bodyH * 0.05);
        ctx.closePath(); ctx.fillStyle = sp.accent; ctx.fill();
      }
      return ctx.restore();
    }

    if (sp.kind === 'primate') {
      const bodyH = sp.h * 0.6;
      const by = -sp.h * 0.55;
      ell(ctx, 0, by, sp.w * 0.45, bodyH * 0.5, sp.body);
      ell(ctx, sp.w * 0.42, by + bodyH * 0.22, sp.h * 0.16, sp.h * 0.16, sp.body);
      ell(ctx, sp.w * 0.40, by + bodyH * 0.26, sp.h * 0.10, sp.h * 0.09, sp.accent);
      [[-0.22, 1], [0.20, -1]].forEach(function (p) {
        ctx.beginPath();
        ctx.moveTo(p[0] * sp.w, by - bodyH * 0.3);
        ctx.lineTo(p[0] * sp.w, -sp.h * 0.1);
        ctx.strokeStyle = sp.leg; ctx.lineWidth = sp.h * 0.07; ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(-sp.w * 0.4, by);
      ctx.quadraticCurveTo(-sp.w * 0.75, by - sp.h * 0.1, -sp.w * 0.7, by - sp.h * 0.5);
      ctx.strokeStyle = sp.accent; ctx.lineWidth = sp.h * 0.05; ctx.stroke();
      return ctx.restore();
    }

    // quad
    const bodyH = sp.h * 0.42;
    const legH = sp.h * 0.52;
    const by = -legH - bodyH * 0.42;
    const legW = sp.h * 0.075;
    ctx.strokeStyle = sp.leg; ctx.lineWidth = legW;
    [[-0.28, 1], [-0.14, -1], [0.20, 1], [0.34, -1]].forEach(function (p) {
      ctx.beginPath();
      ctx.moveTo(p[0] * sp.w, by - bodyH * 0.25);
      ctx.lineTo(p[0] * sp.w + step * p[1] * sp.h * 0.07, 0);
      ctx.stroke();
    });
    ell(ctx, 0, by, sp.w * 0.42, bodyH * 0.5, sp.body);
    // 头
    const hx = sp.w * 0.44, hy = by + bodyH * 0.18;
    ell(ctx, hx, hy, sp.h * 0.15, sp.h * 0.13, sp.body);
    if (sp.id === 'elephant') {
      ctx.beginPath();
      ctx.moveTo(hx + sp.h * 0.10, hy - sp.h * 0.05);
      ctx.quadraticCurveTo(hx + sp.h * 0.22, hy - sp.h * 0.45, hx + sp.h * 0.10, hy - sp.h * 0.62);
      ctx.strokeStyle = sp.body; ctx.lineWidth = sp.h * 0.075; ctx.stroke();
      ell(ctx, hx + sp.h * 0.09, hy + sp.h * 0.10, sp.h * 0.11, sp.h * 0.13, sp.body);
    } else if (sp.id === 'buffalo') {
      ctx.beginPath();
      ctx.moveTo(hx, hy + sp.h * 0.10);
      ctx.quadraticCurveTo(hx - sp.h * 0.14, hy + sp.h * 0.28, hx + sp.h * 0.04, hy + sp.h * 0.30);
      ctx.strokeStyle = '#D8D2C4'; ctx.lineWidth = sp.h * 0.045; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx, hy + sp.h * 0.10);
      ctx.quadraticCurveTo(hx + sp.h * 0.16, hy + sp.h * 0.26, hx + sp.h * 0.02, hy + sp.h * 0.30);
      ctx.stroke();
    } else if (sp.id === 'sambar') {
      ctx.strokeStyle = sp.accent; ctx.lineWidth = sp.h * 0.03;
      [[-0.04, -1], [0.06, 1]].forEach(function (p) {
        ctx.beginPath(); ctx.moveTo(hx + p[0], hy + sp.h * 0.10);
        ctx.lineTo(hx + p[0] + p[1] * sp.h * 0.10, hy + sp.h * 0.34); ctx.stroke();
      });
    } else {
      ell(ctx, hx + sp.h * 0.10, hy + sp.h * 0.02, sp.h * 0.055, sp.h * 0.045, sp.accent);
    }
    // 尾
    ctx.beginPath();
    ctx.moveTo(-sp.w * 0.40, by + bodyH * 0.10);
    ctx.quadraticCurveTo(-sp.w * 0.52, by + bodyH * 0.05 + step * sp.h * 0.03, -sp.w * 0.50, by - bodyH * 0.18);
    ctx.strokeStyle = sp.accent; ctx.lineWidth = sp.h * 0.04; ctx.stroke();

    ctx.restore();
  }

  /* ---------- 行为 ---------- */
  /**
   * 生成一只动物的确定性行为代理。位置不必须入档：
   * 给定 seed 与累计 tick，位置永远一致。
   */
  function createAgent(specId, seed, x, y) {
    const sp = MAP[specId];
    const h = hash32(specId + '|' + seed);
    let a = h;
    function rnd() {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const st = { x: x || 0, y: y || 0, dir: rnd() < 0.5 ? 'l' : 'r', state: 'idle', t: 0, timer: 0, homeX: x || 0, homeY: y || 0 };
    return {
      spec: sp,
      get position() { return { x: st.x, y: st.y, dir: st.dir, state: st.state }; },
      tick: function (dt, ctxInfo) {
        st.t += dt; st.timer -= dt;
        const r = ctxInfo || {};
        if (r.playerNear && (sp.behavior === 'flee')) { st.state = 'flee'; st.dir = r.playerDx > 0 ? 'l' : 'r'; }
        if (st.timer <= 0) {
          st.timer = 1.5 + rnd() * 3.5;
          const roll = rnd();
          if (sp.behavior === 'graze') st.state = roll < 0.6 ? 'graze' : 'walk';
          else if (sp.behavior === 'peck') st.state = roll < 0.55 ? 'graze' : (roll < 0.8 ? 'walk' : 'idle');
          else if (sp.behavior === 'nocturnal') st.state = (r.isNight && roll < 0.7) ? 'walk' : 'idle';
          else if (sp.behavior === 'raid') st.state = roll < 0.3 ? 'walk' : 'graze';
          else st.state = roll < 0.5 ? 'walk' : 'idle';
          if (sp.id === 'peacock' && roll > 0.9) st.state = 'display';
          if (rnd() < 0.5) st.dir = st.dir === 'l' ? 'r' : 'l';
        }
        if (st.state === 'walk' || st.state === 'flee') {
          const sp2 = sp.speed * (st.state === 'flee' ? 1.8 : 1);
          const dx = (st.dir === 'l' ? -1 : 1) * sp2 * dt;
          st.x += dx;
          const leash = 6;
          if (Math.abs(st.x - st.homeX) > leash) st.dir = st.x > st.homeX ? 'l' : 'r';
        }
        return st;
      },
    };
  }

  function validate() {
    const bad = [];
    SPECIES.forEach(function (s) {
      if (!s.kind) bad.push(s.id + ' 缺少 kind');
      if (['bird', 'quad', 'primate', 'fish'].indexOf(s.kind) < 0) bad.push(s.id + ' 的 kind 未实现: ' + s.kind);
      if (s.h <= 0 || s.w <= 0) bad.push(s.id + ' 尺寸非法');
    });
    return bad;
  }

  root.NXFauna = { SPECIES: SPECIES, MAP: MAP, drawFauna: drawFauna, createAgent: createAgent, validate: validate };

  C.definePack({
    id: 'fauna', name: '动物', version: 1, saveNs: 'fauna',
    defaults: { tamed: [], seen: [] },
    requires: ['flora'],
    data: { species: SPECIES },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
