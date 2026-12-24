import Avatar from './vendor/avatar.cjs';

const LABELS = {
  gender: '性别', age: '年龄', build: '体型', skin: '肤色', face: '脸型',
  hair: '发型', hairColor: '发色', top: '上装', topColor: '上装颜色',
  pattern: '衣服纹样', bottom: '下装', bottomColor: '下装颜色',
  shoes: '鞋子', shoeColor: '鞋子颜色', head: '头饰', acc: '配饰', height: '身高',
};
const PRESET_NAMES = {
  daiGirl: '傣家姑娘', daiBoy: '傣家少年', jingpoMum: '景颇阿姐',
  fairYouth: '田野青年', oldMan: '寨中长者', kid: '花间小童',
};
const DIRECTIONS = new Set(['s', 'n', 'e', 'w']);

/** Appearance previews stay local until chooseAvatar commits the save. */
export function installFusionAvatar(G, progress, { onChange = () => {} } = {}) {
  const doc = G.document;
  const catalog = Avatar.catalog();
  const sprites = Avatar.createSpriteCache({ max: 64, size: 160 });
  const get = id => doc.getElementById(id);
  let draft = null, disposed = false;
  const saved = () => Avatar.normalizeDesc(progress.state.avatarAppearance || Avatar.applyPreset('daiGirl'));
  const appearance = () => draft || saved();
  const notify = () => onChange({ ...appearance() });

  const css = doc.createElement('style');
  css.textContent = `
    #avatar-open{font:inherit;font-size:12px;white-space:nowrap;min-height:34px;padding:5px 9px;border:1px solid #c8d7b0;border-radius:10px;background:#fffdf5;color:#526d40;cursor:pointer}
    #avatar-drawer{position:fixed;z-index:66;right:12px;top:105px;bottom:12px;width:350px;max-width:calc(100vw - 24px);box-sizing:border-box;overflow:auto;overscroll-behavior:contain;background:#fcf8edfa;border:1px solid #c9d0b3;border-radius:22px;box-shadow:0 16px 55px #33442d40;padding:16px;color:#4d5c42;backdrop-filter:blur(10px)}
    #avatar-drawer[hidden]{display:none}#avatar-drawer *{box-sizing:border-box}#avatar-drawer h2{font-size:20px;margin:0 32px 5px 0}#avatar-drawer p{font-size:12px;line-height:1.5;color:#77826c;margin:5px 0 10px}
    #avatar-close{position:absolute;right:12px;top:12px;width:30px;height:30px;padding:0!important;border:0!important;border-radius:50%!important;background:#eee8d7!important;font-size:20px!important}
    #avatar-preview{display:block;width:100%;height:220px;border-radius:16px;background:linear-gradient(#eff3e5,#f8f2df)}
    #avatar-drawer button,#avatar-drawer select,#avatar-code{font:inherit;font-size:13px;color:#526d40;border:1px solid #c3cfad;background:#fffdf6;border-radius:10px;padding:9px;min-height:38px;max-width:100%}
    #avatar-drawer button{cursor:pointer}#avatar-drawer button:disabled{opacity:.55;cursor:default}#avatar-drawer select{width:100%;min-width:0}#avatar-presets{flex:1;min-width:0}
    .avatar-row{display:flex;gap:7px;margin:9px 0}.avatar-row button{flex-shrink:0}#avatar-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}#avatar-fields label{display:block;font-size:12px;min-width:0}#avatar-fields label span{display:block;margin-bottom:4px}
    #avatar-code-label{font-size:12px;display:block;margin-top:12px}#avatar-code{display:block;width:100%;font-family:monospace;letter-spacing:.6px;margin:5px 0}#avatar-code-actions button{flex:1}#avatar-error{font-size:12px;line-height:1.5;color:#a05642;min-height:18px;margin:5px 0}
    #avatar-footer{display:flex;gap:8px;position:sticky;bottom:-16px;background:#fcf8ed;padding:10px 0 4px}#avatar-footer button{flex:1}#avatar-save{background:#718f58!important;color:#fff!important;border-color:#718f58!important}
    @media(max-width:600px){#avatar-drawer{top:auto;bottom:0;left:6px;right:6px;width:auto;max-width:none;max-height:38vh;max-height:38dvh;border-radius:20px 20px 0 0;padding:13px 13px calc(13px + env(safe-area-inset-bottom))}#avatar-drawer h2{font-size:18px}#avatar-preview{height:190px}#avatar-fields{gap:7px}#avatar-footer{bottom:calc(-13px - env(safe-area-inset-bottom));padding-bottom:calc(7px + env(safe-area-inset-bottom))}}
    @media(max-height:500px) and (min-width:601px){#avatar-drawer{top:54px;bottom:7px;width:330px;padding:12px}#avatar-preview{height:155px}#avatar-drawer h2{font-size:17px}}
  `;
  doc.head.append(css);
  const drawer = doc.createElement('aside');
  drawer.id = 'avatar-drawer'; drawer.hidden = true;
  drawer.setAttribute('aria-label', '我的模样');
  drawer.innerHTML = `<button id="avatar-close" type="button" aria-label="取消外观修改">×</button><h2>我的模样</h2><p>选一身喜欢的样子，地图会同步试穿。所有外观免费，保存后下次还在。</p><canvas id="avatar-preview" aria-label="人物外观预览"></canvas><div class="avatar-row"><button id="avatar-random" type="button">随机青年模样</button><select id="avatar-presets" aria-label="选择人物预设"></select><button id="avatar-preset-apply" type="button">试穿</button></div><div id="avatar-fields"></div><label id="avatar-code-label" for="avatar-code">18 位外观码</label><input id="avatar-code" maxlength="18" spellcheck="false" autocomplete="off" aria-label="18位外观码"><div class="avatar-row" id="avatar-code-actions"><button id="avatar-copy" type="button">复制外观码</button><button id="avatar-code-apply" type="button">应用外观码</button></div><div id="avatar-error" role="status" aria-live="polite"></div><div id="avatar-footer"><button id="avatar-cancel" type="button">取消</button><button id="avatar-save" type="button">免费保存模样</button></div>`;
  doc.body.append(drawer);
  const openButton = doc.createElement('button');
  openButton.id = 'avatar-open'; openButton.type = 'button'; openButton.textContent = '我的模样';
  (get('hud') || doc.body).append(openButton);
  const fields = get('avatar-fields');
  const selects = new Map();
  for (const [field, entries] of Object.entries(catalog)) {
    const label = doc.createElement('label'), text = doc.createElement('span'), select = doc.createElement('select');
    text.textContent = LABELS[field] || field;
    select.id = 'avatar-field-' + field; select.dataset.field = field;
    select.setAttribute('aria-label', LABELS[field] || field);
    entries.forEach((entry, index) => {
      const option = doc.createElement('option'); option.value = String(index); option.textContent = entry.name; select.append(option);
    });
    select.onchange = () => {
      if (!draft) return;
      draft = Avatar.normalizeDesc({ ...draft, [field]: entries[Number(select.value)]?.id });
      render(); notify();
    };
    label.append(text, select); fields.append(label); selects.set(field, select);
  }
  for (const key of Object.keys(Avatar.PRESETS)) {
    const option = doc.createElement('option'); option.value = key; option.textContent = PRESET_NAMES[key] || key;
    get('avatar-presets').append(option);
  }

  function draw(ctx, { x = 0, y = 0, height = 64, pose = 'idle', frame = 0, dir = 's', alpha = 1 } = {}) {
    if (disposed || !ctx || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(height) || height <= 0) return;
    const normalizedFrame = Number.isFinite(frame) ? ((Math.floor(frame) % 4) + 4) % 4 : 0;
    const actualPose = Object.hasOwn(Avatar.POSES, pose) ? pose : 'idle';
    const actualDirection = DIRECTIONS.has(dir) ? dir : 's';
    const sprite = sprites.get(appearance(), actualPose, normalizedFrame, actualDirection);
    ctx.save();
    ctx.globalAlpha *= Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 1;
    if (sprite) {
      const scale = height / 160;
      ctx.drawImage(sprite.canvas, x - sprite.ox * scale, y - sprite.oy * scale, sprite.canvas.width * scale, sprite.canvas.height * scale);
    } else Avatar.drawAvatar(ctx, appearance(), { x, y, s: height, pose: actualPose, frame: normalizedFrame, dir: actualDirection });
    ctx.restore();
  }
  function drawPreview() {
    if (drawer.hidden || disposed) return;
    const canvas = get('avatar-preview'), dpr = Math.max(1, Math.min(2, G.devicePixelRatio || 1));
    const width = Math.max(220, canvas.clientWidth || 300), height = canvas.clientHeight || 220;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
    ctx.fillStyle = '#eff3e5'; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#e3e8cf'; ctx.beginPath(); ctx.ellipse(width / 2, height - 18, width * .2, 10, 0, 0, Math.PI * 2); ctx.fill();
    draw(ctx, { x: width / 2, y: height - 23, height: Math.min(160, (height - 35) / 1.2) });
  }
  function error(message = '') { get('avatar-error').textContent = message; }
  function render() {
    const desc = appearance();
    for (const [field, select] of selects) select.value = String(catalog[field].findIndex(entry => entry.id === desc[field]));
    get('avatar-code').value = Avatar.packCode(desc); error(); drawPreview();
  }
  function replaceDraft(desc) { draft = Avatar.normalizeDesc(desc); render(); notify(); }
  function close() {
    if (disposed) return;
    draft = null; drawer.hidden = true; notify();
  }
  function open() {
    if (disposed) return;
    G.clearTarget?.(); G.closePanelFn?.();
    if (get('farmPanel')) get('farmPanel').hidden = true;
    draft = saved(); drawer.hidden = false; drawer.scrollTop = 0;
    render(); notify();
  }
  openButton.onclick = open;
  get('avatar-close').onclick = close;
  get('avatar-cancel').onclick = close;
  get('avatar-random').onclick = () => replaceDraft(Avatar.randomDesc({ age: 'young' }));
  get('avatar-preset-apply').onclick = () => replaceDraft(Avatar.applyPreset(get('avatar-presets').value));
  get('avatar-code-apply').onclick = () => {
    const code = get('avatar-code').value.trim();
    const desc = code.length === 18 && code[0] === 'A' ? Avatar.parseCode(code) : null;
    if (!desc) { error('外观码需要是有效的 18 位字符，请检查后再试。'); return; }
    replaceDraft(desc);
  };
  get('avatar-copy').onclick = async () => {
    const code = Avatar.packCode(appearance()); get('avatar-code').value = code;
    try {
      if (!G.navigator?.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await G.navigator.clipboard.writeText(code); error('外观码已复制。');
    } catch {
      get('avatar-code').focus(); get('avatar-code').select();
      error('请复制已选中的外观码。');
    }
  };
  get('avatar-save').onclick = () => {
    if (!draft) return;
    let result;
    try { result = progress.chooseAvatar({ ...draft }); }
    catch (cause) { error(cause?.message || '保存失败，请重试；当前试穿仍保留。'); return; }
    if (!result?.ok) { error(result?.error?.message || '保存失败，请重试；当前试穿仍保留。'); return; }
    close(); G.toast?.('你的模样已保存，安币和家当都在');
  };
  const keydown = event => { if (!drawer.hidden && event.key === 'Escape') { event.stopPropagation(); close(); } };
  doc.addEventListener('keydown', keydown);
  G.addEventListener?.('resize', drawPreview);
  return {
    draw, open, close,
    get current() { return { ...appearance() }; },
    dispose() {
      if (disposed) return;
      const wasOpen = !drawer.hidden; draft = null; disposed = true;
      doc.removeEventListener('keydown', keydown); G.removeEventListener?.('resize', drawPreview);
      drawer.remove(); openButton.remove(); css.remove(); sprites.clear();
      if (wasOpen) notify();
    },
  };
}
