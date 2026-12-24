/*! 念西 · 音景 / content-audio.js
 * 三层：ambient（环境）/ event（事件）/ music（音乐）。事件触发时压低音乐。
 * 微信小游戏与浏览器各有一套底层，接口统一。
 */
(function (root) {
  'use strict';
  const C = root.NXContent;
  if (!C) throw new Error('先加载 content-registry.js');

  const CUES = [
    { id: 'rainLight', file: 'rain-light', loop: true,  layer: 'ambient', gain: 0.45 },
    { id: 'rainHeavy', file: 'rain-heavy', loop: true,  layer: 'ambient', gain: 0.60 },
    { id: 'thunder',   file: 'thunder',    loop: false, layer: 'event',   gain: 0.80 },
    { id: 'birds',     file: 'birds',      loop: true,  layer: 'ambient', gain: 0.35, day: true },
    { id: 'crickets',  file: 'crickets',   loop: true,  layer: 'ambient', gain: 0.35, night: true },
    { id: 'river',     file: 'river',      loop: true,  layer: 'ambient', gain: 0.40 },
    { id: 'market',    file: 'market',     loop: true,  layer: 'ambient', gain: 0.45, region: 'market' },
    { id: 'woodfish',  file: 'woodfish',   loop: false, layer: 'event',   gain: 0.75 },
    { id: 'bell',      file: 'bell',       loop: false, layer: 'event',   gain: 0.70 },
    { id: 'chantFar',  file: 'chant-far',  loop: true,  layer: 'ambient', gain: 0.30, region: 'temple' },
    { id: 'splash',    file: 'splash',     loop: false, layer: 'event',   gain: 0.65 },
    { id: 'stepWood',  file: 'step-wood',  loop: false, layer: 'event',   gain: 0.35 },
    { id: 'stepStone', file: 'step-stone', loop: false, layer: 'event',   gain: 0.35 },
    { id: 'musicDay',  file: 'music-day',  loop: true,  layer: 'music',   gain: 0.35 },
    { id: 'musicTemple', file: 'music-temple', loop: true, layer: 'music', gain: 0.30 },
    { id: 'festivalDrum', file: 'drum',    loop: true,  layer: 'event',   gain: 0.55 },
  ];

  const MAP = {};
  CUES.forEach(function (c) { MAP[c.id] = c; });

  const isWx = typeof wx !== 'undefined' && typeof wx.createInnerAudioContext === 'function';

  function createAudio(opts) {
    const o = opts || {};
    const base = o.base || 'audio/';
    const ext = o.ext || '.mp3';
    const volume = o.volume == null ? 1 : o.volume;
    const nodes = {};
    const playing = {};
    let unlocked = !isWx;
    let duckLevel = 1;

    // iOS 静音键：小游戏侧可以不听系统静音，但必须容错
    if (isWx && typeof wx.setInnerAudioOption === 'function') {
      try {
        wx.setInnerAudioOption({ obeyMuteSwitch: false, mixWithOther: true, success: function () {}, fail: function () {} });
      } catch (e) { /* 低版本基础库没有这个接口，忽略 */ }
    }

    function urlOf(cue) { return base + cue.file + ext; }

    function ensure(id) {
      if (nodes[id]) return nodes[id];
      const cue = MAP[id];
      if (!cue) return null;
      let n = null;
      const src = urlOf(cue);
      if (isWx) {
        n = wx.createInnerAudioContext();
        n.src = src;
        n.loop = !!cue.loop;
        n.volume = clamp(cue.gain * volume * duckLevel);
        n.onError(function (e) {
          if (typeof console !== 'undefined') console.warn('[NXAudio] 加载失败 ' + id + ' ' + (e && e.errMsg));
        });
      } else if (typeof Audio !== 'undefined') {
        n = new Audio(src);
        n.loop = !!cue.loop;
        n.preload = 'auto';
        n.volume = clamp(cue.gain * volume * duckLevel);
      } else {
        return null;
      }
      nodes[id] = n;
      return n;
    }

    function clamp(v) { return Math.max(0, Math.min(1, v)); }

    function play(id) {
      const cue = MAP[id];
      if (!cue) return false;
      if (cue.layer === 'music' && playing.__music && playing.__music !== id) stop(playing.__music);
      if (cue.layer === 'ambient' && playing.__ambient && playing.__ambient !== id) stop(playing.__ambient);
      const n = ensure(id);
      if (!n) return false;
      try {
        if (cue.loop) { n.stop && n.stop(); }
        if (n.seek) n.seek(0);
        const p = n.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) { return false; }
      playing[id] = true;
      if (cue.layer === 'music') playing.__music = id;
      if (cue.layer === 'ambient') playing.__ambient = id;
      if (cue.layer === 'event') duck(id);
      return true;
    }

    function stop(id) {
      const n = nodes[id];
      if (n) { try { n.stop ? n.stop() : n.pause(); } catch (e) {} }
      delete playing[id];
      if (playing.__music === id) delete playing.__music;
      if (playing.__ambient === id) delete playing.__ambient;
    }

    function duck(eventId, ms) {
      duckLevel = 0.55;
      applyVolumes();
      if (typeof setTimeout === 'function') {
        setTimeout(function () { duckLevel = 1; applyVolumes(); }, ms || 900);
      }
    }

    function applyVolumes() {
      Object.keys(nodes).forEach(function (id) {
        const cue = MAP[id];
        if (!cue) return;
        const g = clamp(cue.gain * volume * (cue.layer === 'event' ? 1 : duckLevel));
        try { nodes[id].volume = g; } catch (e) {}
      });
    }

    /** 切换地区/时段的环境音。传 null 停止所有环境音。 */
    function setAmbience(list) {
      const want = (list || []).filter(function (id) { return !!MAP[id]; });
      Object.keys(playing).forEach(function (id) {
        if (id.charAt(0) === '_') return;
        const cue = MAP[id];
        if (cue && cue.layer === 'ambient' && want.indexOf(id) < 0) stop(id);
      });
      want.forEach(function (id) { if (!playing[id]) play(id); });
    }

    function ambienceFor(region, hour, weatherId) {
      const out = [];
      if (weatherId === 'rain' || weatherId === 'storm') out.push('rainHeavy');
      else if (weatherId === 'drizzle') out.push('rainLight');
      if (region && region.market && !out.length) out.push('market');
      if (hour >= 6 && hour < 18) out.push('birds');
      if (hour >= 19 || hour < 6) out.push('crickets');
      return out;
    }

    return {
      unlocked: function () { return unlocked; },
      unlock: function () { unlocked = true; return true; },
      play: play, stop: stop, setAmbience: setAmbience, ambienceFor: ambienceFor,
      setVolume: function (v) { volume = clamp(v); applyVolumes(); },
      stopAll: function () { Object.keys(nodes).forEach(stop); },
      cues: function () { return CUES.slice(); },
    };
  }

  root.NXAudio = { CUES: CUES, MAP: MAP, createAudio: createAudio };

  C.definePack({
    id: 'audio', name: '音景', version: 1, saveNs: 'audio',
    defaults: { volume: 0.8, muted: false },
    data: { cues: CUES },
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
