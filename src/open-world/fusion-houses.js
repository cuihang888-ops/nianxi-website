import Houses from './vendor/houses.cjs';

const TIERS = ['简', '常', '精'];
const positive = n => Number.isFinite(n) && n > 0;

/** Render into generous padding and find the actual painted bounds. The supplied
 * measureHouse omits annexes, plants and spires; its box is only an initial hint. */
export function createHouseSprites(createCanvas) {
  const cache = new Map();
  function get(record) {
    const style = Houses.STYLE_MAP[record?.styleId];
    if (!style || !Number.isInteger(record.tier) || record.tier < 0 || record.tier > 2) throw new TypeError('Unknown house appearance');
    const seed = String(record.seed ?? ''), key = `${style.id}|${record.tier}|${seed}`;
    if (cache.has(key)) { const value = cache.get(key); cache.delete(key); cache.set(key, value); return value; }
    const hint = Houses.measureHouse(style.id, record.tier), pixels = 36, pad = 6;
    let canvas, bounds, originX, originY;
    for (let attempt = 0; attempt < 3; attempt++) {
      const margin = pad * (attempt + 1);
      canvas = createCanvas(); canvas.width = Math.ceil((hint.w + margin * 2) * pixels); canvas.height = Math.ceil((hint.h + margin * 2) * pixels);
      const ctx = canvas.getContext('2d'); originX = (hint.ox + margin) * pixels; originY = (hint.oy + margin) * pixels;
      Houses.drawHouse(ctx, { ...record, seed, x: originX, y: originY, s: pixels });
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) if (data[(y * canvas.width + x) * 4 + 3] > 0) {
        minX = Math.min(x, minX); minY = Math.min(y, minY); maxX = Math.max(x, maxX); maxY = Math.max(y, maxY);
      }
      if (maxX < 0) throw new Error('Empty house drawing');
      bounds = { minX, minY, maxX, maxY };
      if (minX > 1 && minY > 1 && maxX < canvas.width - 2 && maxY < canvas.height - 2) break;
      if (attempt === 2) throw new Error('House drawing exceeds padded canvas');
    }
    const left = bounds.minX - 2, top = bounds.minY - 2, width = bounds.maxX - bounds.minX + 5, height = bounds.maxY - bounds.minY + 5;
    const trimmed = createCanvas(); trimmed.width = width; trimmed.height = height;
    trimmed.getContext('2d').drawImage(canvas, left, top, width, height, 0, 0, width, height);
    // The source uses the front-left corner. This anchor is the physical ground
    // centre, independent of the tallest roof, annex or plants in each variant.
    const anchorX = originX + (style.footprint.w / 2 + style.footprint.d * .31) * pixels - left;
    const anchorY = originY - style.footprint.d * .17 * pixels - top;
    const unitsWidth = width / pixels, unitsHeight = height / pixels;
    const scale = Math.min(11 / unitsWidth, 11.5 / unitsHeight);
    const sprite = { canvas: trimmed, width, height, anchorX, anchorY, pixels, scale,
      styleId: style.id, tier: record.tier, sourceUnclipped: true };
    cache.set(key, sprite);
    if (cache.size > 32) cache.delete(cache.keys().next().value);
    return sprite;
  }
  return { get, get cacheSize() { return cache.size; }, dispose() { cache.clear(); } };
}

export function installFusionHouses(G, progress, { onChange = () => {}, goHome = () => {} } = {}) {
  const doc = G.document, sprites = createHouseSprites(() => doc.createElement('canvas'));
  const css = doc.createElement('style');
  css.textContent = `
    #house-open{margin:10px 0;background:#edf1df;color:#536c41;border-color:#b9cba6;width:100%}
    #house-drawer{position:fixed;z-index:62;right:14px;top:106px;width:350px;max-width:calc(100vw - 20px);max-height:calc(100dvh - 120px);overflow:auto;background:#fcf8edfa;border:1px solid #c9d0b3;border-radius:22px;padding:18px;box-shadow:0 16px 55px #33442d40;backdrop-filter:blur(10px);color:#4d5c42}
    #house-drawer[hidden]{display:none}#house-drawer h2{font-size:20px;margin:0 28px 5px 0}#house-drawer p{font-size:12px;line-height:1.6;color:#7c826e;margin:5px 0 10px}
    #house-close{position:absolute;right:12px;top:12px;border:0;background:#eee8d7;border-radius:50%;width:30px;height:30px;color:#6a745a;font-size:18px}
    #house-catalogue{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
    .house-option{font:inherit;font-size:11px;cursor:pointer;background:#fffdf6;border:1px solid #dedec9;border-radius:12px;padding:5px;min-width:0;color:#5d674e;overflow:hidden}
    .house-option canvas{width:100%;height:70px;display:block}.house-option.active{border-color:#718d56;background:#eef1de;box-shadow:inset 0 0 0 1px #718d56}
    #house-detail{background:#f2f0df;border-radius:14px;margin-top:10px;padding:11px;font-size:12px}#house-title{font-size:16px;font-weight:700;margin-bottom:4px}#house-description{line-height:1.6;color:#747a64}
    #house-tiers{display:flex;gap:6px;margin:10px 0}#house-tiers button{font:inherit;min-height:38px;flex:1;border:1px solid #c3cfad;border-radius:10px;background:#fffdf6;color:#61764f;cursor:pointer}#house-tiers button.active{background:#78945e;color:#fff;border-color:#78945e}
    #house-apply{font:inherit;font-size:14px;font-weight:600;border:0;background:#718f58;color:#fff;border-radius:12px;padding:12px;width:100%;cursor:pointer}#house-apply:disabled{opacity:.5;cursor:default}#house-error{color:#a05642;font-size:12px;min-height:17px;margin-top:5px}
    @media(max-width:600px){#house-drawer{right:8px;top:auto;bottom:calc(66px + env(safe-area-inset-bottom));width:calc(100vw - 16px);box-sizing:border-box;max-height:32dvh;padding:13px;border-radius:18px}#house-catalogue{display:flex;overflow-x:auto;padding:2px 1px 7px;scroll-snap-type:x proximity}.house-option{flex:0 0 104px;scroll-snap-align:start}.house-option canvas{height:63px}#house-detail{padding:8px;margin-top:5px}#house-drawer h2{font-size:17px}#house-drawer p{margin:4px 0 7px}#house-tiers{margin:7px 0}}
    @media(max-height:500px){#house-drawer{top:54px;bottom:66px;width:340px;max-height:none;padding:12px}#house-catalogue{display:flex;overflow-x:auto}.house-option{flex:0 0 88px}.house-option canvas{height:48px}#house-description{display:none}#house-drawer p{margin:3px 0 6px}#house-detail{padding:7px;margin-top:3px}}
  `;
  doc.head.append(css);
  const panel = doc.createElement('aside'); panel.id = 'house-drawer'; panel.hidden = true;
  panel.setAttribute('aria-label', '免费房型试装');
  panel.innerHTML = `<button id="house-close" type="button" aria-label="关闭房型试装">×</button><h2>选一座喜欢的房子</h2><p>9 种房型，3 档细节。先免费试装，住成自己的样子。</p><div id="house-catalogue"></div><section id="house-detail"><div id="house-title"></div><div id="house-description"></div><div id="house-tiers"></div><button id="house-apply" type="button">免费换成这座房子</button><div id="house-error" role="status"></div></section>`;
  doc.body.append(panel);
  const get = id => doc.getElementById(id), catalogue = get('house-catalogue');
  let selection = null, preview = null, disposed = false;
  const current = () => progress.state.houseAppearance || { styleId: progress.state.home?.bamboo ? 'dai_stilt' : 'thatch_bamboo', tier: 0, seed: progress.state.name };
  function drawThumb(canvas, record) {
    const dpr = Math.min(2, G.devicePixelRatio || 1), width = 180, height = 132;
    canvas.width = width * dpr; canvas.height = height * dpr;
    const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
    const image = sprites.get(record), s = Math.min((width - 12) / image.width, (height - 14) / image.height);
    ctx.drawImage(image.canvas, (width - image.width * s) / 2, (height - image.height * s) / 2, image.width * s, image.height * s);
  }
  function render() {
    if (!selection) return;
    const style = Houses.STYLE_MAP[selection.styleId];
    get('house-title').textContent = `${style.name} · ${TIERS[selection.tier]}式`;
    get('house-description').textContent = style.blurb;
    for (const option of catalogue.children) option.classList.toggle('active', option.dataset.house === selection.styleId);
    for (const button of get('house-tiers').children) button.classList.toggle('active', +button.dataset.tier === selection.tier);
    const same = current().styleId === selection.styleId && current().tier === selection.tier;
    get('house-apply').textContent = same ? '当前就是这座房子' : '免费换成这座房子';
    get('house-apply').disabled = same;
  }
  for (const style of Houses.STYLES) {
    const button = doc.createElement('button'); button.type = 'button'; button.className = 'house-option'; button.dataset.house = style.id;
    const canvas = doc.createElement('canvas'), label = doc.createElement('span'); label.textContent = style.name;
    button.append(canvas, label); catalogue.append(button);
    button.onclick = () => { selection = { styleId: style.id, tier: selection?.tier || 0, seed: progress.state.name }; preview = selection; get('house-error').textContent = ''; render(); };
  }
  for (let tier = 0; tier < 3; tier++) {
    const button = doc.createElement('button'); button.type = 'button'; button.dataset.tier = tier; button.textContent = TIERS[tier] + '式';
    button.onclick = () => { selection = { ...selection, tier }; preview = selection; get('house-error').textContent = ''; render(); };
    get('house-tiers').append(button);
  }
  function close() { panel.hidden = true; preview = null; onChange(); }
  get('house-close').onclick = close;
  get('house-apply').onclick = () => {
    const result = progress.chooseHouse(selection.styleId, selection.tier, selection.seed);
    if (!result.ok) { get('house-error').textContent = result.error?.message || '没有保存，请重试'; return; }
    preview = null; close(); G.toast?.('新房子已经换好，家当和菜地都在');
  };
  const openButton = doc.createElement('button'); openButton.type = 'button'; openButton.id = 'house-open'; openButton.textContent = '房型试装 · 竹楼 / 木屋 / 大院';
  get('farmActions')?.after(openButton);
  function open() {
    if (disposed) return;
    if (!progress.state.home?.hut) { G.toast?.('先在自己的地上免费搭好小屋，再挑房型'); return; }
    if (get('farmPanel')) get('farmPanel').hidden = true;
    if (G.mode === 'temple') G.exitTemple?.();
    G.clearTarget?.(); G.closePanelFn?.(); goHome();
    selection = { ...current() }; preview = null; get('house-error').textContent = '';
    for (let i = 0; i < catalogue.children.length; i++) drawThumb(catalogue.children[i].querySelector('canvas'), { styleId: Houses.STYLES[i].id, tier: selection.tier, seed: selection.seed });
    render(); panel.hidden = false;
  }
  openButton.onclick = open;
  function draw(ctx, scale, bamboo = false) {
    if (!positive(scale)) return;
    const record = preview || progress.state.houseAppearance || { styleId: bamboo ? 'dai_stilt' : 'thatch_bamboo', tier: 0, seed: progress.state.name };
    const sprite = sprites.get(record), factor = scale * sprite.scale / sprite.pixels;
    ctx.drawImage(sprite.canvas, -sprite.anchorX * factor, -sprite.anchorY * factor, sprite.width * factor, sprite.height * factor);
  }
  return { open, close, draw, sprites, get preview() { return preview; },
    get current() { return { ...(preview || current()) }; },
    dispose() { disposed = true; panel.remove(); openButton.remove(); css.remove(); sprites.dispose(); } };
}
