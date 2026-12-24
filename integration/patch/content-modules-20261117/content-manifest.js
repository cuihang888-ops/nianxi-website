/*! 念西 · 模组清单 / content-manifest.js
 * 唯一入口。按顺序加载；任何模组缺失，boot() 会直接报出来。
 */
(function (root) {
  'use strict';

  const ORDER = [
    ['content-registry.js',         'NXContent'],
    ['content-flora.js',            'NXFlora'],
    ['house-modules.js',            'NXHouses'],
    ['avatar-modules.js',           'NXAvatar'],
    ['content-regions.js',          'NXRegions'],
    ['content-terrain.js',          'NXTerrain'],
    ['content-fauna.js',            'NXFauna'],
    ['content-items.js',            'NXItems'],
    ['content-audio.js',            'NXAudio'],
    ['content-weather-festival.js', 'NXWeather'],
    ['content-festival-flow.js',    'NXFestival'],
  ];

  function check() {
    return ORDER.filter(function (p) { return !root[p[1]]; })
                .map(function (p) { return p[0] + ' → ' + p[1]; });
  }

  function diagnostics() {
    const out = [];
    ['NXRegions', 'NXTerrain', 'NXItems'].forEach(function (k) {
      const m = root[k];
      if (m && typeof m.validate === 'function') {
        const r = m.validate();
        if (r && r.length) out.push.apply(out, r.map(function (x) { return k + ': ' + x; }));
      }
    });
    return out;
  }

  /**
   * @param {object} opts { strict:boolean, save:object }
   * @return {{packs:Array, diagnostics:Array, save:object}}
   */
  function boot(opts) {
    const o = opts || {};
    const strict = o.strict !== false;
    const missing = check();
    if (missing.length) {
      const msg = '[NX] 缺少模组: ' + missing.join(', ');
      if (strict) throw new Error(msg);
      if (typeof console !== 'undefined') console.warn(msg);
    }
    const C = root.NXContent;
    if (!C) throw new Error('[NX] content-registry.js 未加载，其余模组无法注册');
    C.resolve({ strict: strict });

    let save = o.save || null;
    if (save) save = C.migrate(save);

    const diag = diagnostics();
    if (diag.length && strict && typeof console !== 'undefined') {
      console.warn('[NX] 数据引用有误:\n  ' + diag.join('\n  '));
    }
    return {
      packs: C.list().map(function (p) { return { id: p.id, version: p.version, ns: p.saveNs }; }),
      diagnostics: diag,
      save: save,
    };
  }

  root.NXBoot = { ORDER: ORDER, check: check, boot: boot, diagnostics: diagnostics };
})(typeof globalThis !== 'undefined' ? globalThis : this);
