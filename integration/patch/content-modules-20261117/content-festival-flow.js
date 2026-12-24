/*! 念西 · 节庆流程 / content-festival-flow.js
 * 只读日历。所有日期由外部 getDate() 注入，本模组绝不写日历、不碰日历校验。
 */
(function (root) {
  'use strict';
  const C = root.NXContent;
  if (!C) throw new Error('先加载 content-registry.js');

  const REWARD = {
    water:   { items: ['flower', 'waterJar'], merit: 6, note: '泼水之后进寺院浴佛' },
    munao:   { items: ['weaveCloth'], merit: 8, note: '跟着鼓点走完一圈' },
    aluwo:   { items: ['husaKnife'], merit: 6, note: '看阿昌人蹬窝罗' },
    jiaohua: { items: ['flower', 'incense'], merit: 7, note: '采花、浴佛、浇花' },
    kuoshi:  { items: ['incense'], merit: 5, note: '上山祭山' },
  };

  /**
   * @param {object} opts { getDate(): {y,m,d,dayKey}, getRegion(): string, state:object }
   */
  function createRunner(opts) {
    const o = opts || {};
    const state = o.state || { done: {}, step: {}, active: null };
    if (!state.done) state.done = {};
    if (!state.step) state.step = {};
    if (!state.active) state.active = null;

    function today() {
      const f = o.getDate;
      if (typeof f !== 'function') throw new Error('[NXFestival] 需要注入 getDate()');
      return f();
    }

    function activeNow() {
      const d = today();
      const regionId = typeof o.getRegion === 'function' ? o.getRegion() : 'ruili';
      const W = root.NXWeather;
      if (!W) return null;
      const hit = W.festivalsIn(regionId, d.m, d.d);
      return hit.length ? hit[0] : null;
    }

    /** 每次进入场景/跨天时调用。返回事件列表供 UI 播报。 */
    function tick() {
      const f = activeNow();
      const events = [];
      const prev = state.active;
      if (!f && prev) {
        // 结束：未走完的步骤不再给奖励
        events.push({ type: 'festivalEnd', id: prev });
        state.active = null;
      }
      if (f && prev !== f.id) {
        state.active = f.id;
        state.step[f.id] = state.step[f.id] || 0;
        if (!state.done[f.id]) events.push({ type: 'festivalStart', id: f.id, name: f.name, steps: f.steps });
      }
      if (f && state.done[f.id]) {
        events.push({ type: 'festivalOngoing', id: f.id });
      }
      return events;
    }

    /** 推进当前节庆的下一步。返回 {ok, step, stepName, reward?} */
    function advance() {
      const f = activeNow();
      if (!f) return { ok: false, reason: '当前没有节庆' };
      if (state.done[f.id]) return { ok: false, reason: '今年已经过完了' };
      const cur = state.step[f.id] || 0;
      if (cur >= f.steps.length) return { ok: false, reason: '步骤已走完' };
      state.step[f.id] = cur + 1;
      const out = { ok: true, step: cur + 1, stepName: f.steps[cur], festival: f.id };
      if (state.step[f.id] >= f.steps.length) {
        state.done[f.id] = today().dayKey;
        out.reward = REWARD[f.id] || { items: [], merit: 3 };
        out.finished = true;
      }
      return out;
    }

    function progressOf(festivalId) {
      const W = root.NXWeather;
      if (!W) return null;
      const f = W.FESTIVALS.filter(function (x) { return x.id === festivalId; })[0];
      if (!f) return null;
      const cur = state.step[festivalId] || 0;
      return {
        id: f.id, name: f.name, steps: f.steps, current: cur,
        done: !!state.done[festivalId],
        pct: Math.round(cur / f.steps.length * 100),
      };
    }

    function calendarOf(regionId) {
      const W = root.NXWeather;
      if (!W) return [];
      const d = today();
      return W.FESTIVALS.filter(function (f) { return f.places.indexOf(regionId) >= 0; })
        .map(function (f) {
          const delta = (f.month - d.m) * 30 + (f.day - d.d);
          return { id: f.id, name: f.name, people: f.people, inDays: delta,
                   lunar: !!f.lunar, done: !!state.done[f.id] };
        })
        .sort(function (a, b) { return a.inDays - b.inDays; });
    }

    return { tick: tick, advance: advance, progressOf: progressOf, calendarOf: calendarOf,
             activeNow: activeNow, state: state };
  }

  root.NXFestival = { createRunner: createRunner, REWARD: REWARD };

  C.definePack({
    id: 'festival', name: '节庆流程', version: 1, saveNs: 'festival',
    defaults: { done: {}, step: {}, active: null },
    requires: ['weather'],
    data: { reward: REWARD },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
