/** Muse 瑞丽地图的小地图宿主适配。onLocate 只供宿主调整观察镜头。 */
export function createRuiliMinimap({ root, map, getPlayer, getHome, getHouses, landmark, onLocate }) {
  if (!root || !map?.bounds) throw new TypeError('RuiLi minimap needs root and map bounds');
  const doc = root.ownerDocument || document;
  const win = doc.defaultView || window;
  const style = doc.createElement('style');
  style.textContent = `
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
  const panel = doc.createElement('section');
  panel.className = 'nx-ruili-minimap';
  panel.setAttribute('aria-label', '瑞丽小地图，可拖动和调整大小');
  const header = doc.createElement('div');
  header.className = 'nx-mm-head';
  header.innerHTML = '<span>瑞丽小地图</span><span>拖动</span>';
  const canvas = doc.createElement('canvas');
  canvas.setAttribute('aria-label', '瑞丽道路、湖泊、街屋与我的位置');
  const controls = doc.createElement('div');
  controls.className = 'nx-mm-controls';
  const zoomIn = button('+', '放大小地图');
  const zoomOut = button('−', '缩小小地图');
  const toggle = button('全瑞丽', '切换全瑞丽和近处');
  const locate = button('回到我', '观察镜头回到我的位置');
  controls.append(zoomIn, zoomOut, toggle, locate);
  const grow = doc.createElement('div');
  grow.className = 'nx-mm-grow';
  grow.setAttribute('aria-label', '拖动调整小地图大小');
  panel.append(header, canvas, controls, grow);
  root.append(style, panel);
  const ctx = canvas.getContext('2d');
  if (!ctx) { panel.remove(); style.remove(); throw new Error('RuiLi minimap canvas unavailable'); }
  const mobile = () => win.innerWidth < 600;
  const minimumTop = () => mobile() ? 82 : 14;
  let width = mobile() ? 166 : 180;
  let height = mobile() ? 190 : 222;
  let left = Math.max(8, win.innerWidth - width - 14);
  let top = minimumTop();
  let full = false, span = 150, disposed = false, lastDraw = -Infinity;
  let gesture = null, placedManually = false;
  const listeners = [];

  function button(text, title) {
    const el = doc.createElement('button');
    el.type = 'button'; el.textContent = text; el.title = title; el.setAttribute('aria-label', title);
    return el;
  }
  function listen(target, name, fn, opts) {
    target.addEventListener(name, fn, opts);
    listeners.push(() => target.removeEventListener(name, fn, opts));
  }
  function finitePoint(p) { return p && Number.isFinite(p.x) && Number.isFinite(p.z); }
  function clamp(v, a, b) { return Math.min(Math.max(v, a), Math.max(a, b)); }
  function fitPanel() {
    const maxW = Math.max(100, Math.min(420, win.innerWidth - 16));
    const maxH = Math.max(120, Math.min(430, win.innerHeight - minimumTop() - 12));
    width = clamp(width, Math.min(166, maxW), maxW);
    height = clamp(height, Math.min(166, maxH), maxH);
    left = clamp(left, 8, win.innerWidth - width - 8);
    top = clamp(top, minimumTop(), win.innerHeight - height - 8);
    Object.assign(panel.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    lastDraw = -Infinity; draw();
  }
  function begin(event, mode) {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault(); event.stopPropagation();
    gesture = { id: event.pointerId, mode, x: event.clientX, y: event.clientY, left, top, width, height };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function move(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    event.preventDefault(); event.stopPropagation();
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (gesture.mode === 'move') { placedManually = true; left = gesture.left + dx; top = gesture.top + dy; }
    else { width = gesture.width + dx; height = gesture.height + dy; }
    fitPanel();
  }
  function finish(event) {
    if (gesture && (event.pointerId == null || event.pointerId === gesture.id)) gesture = null;
    event.stopPropagation();
  }
  for (const eventName of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'dblclick', 'wheel']) {
    listen(panel, eventName, event => event.stopPropagation());
  }
  listen(header, 'pointerdown', event => begin(event, 'move'));
  listen(grow, 'pointerdown', event => begin(event, 'size'));
  for (const target of [header, grow]) {
    listen(target, 'pointermove', move);
    listen(target, 'pointerup', finish);
    listen(target, 'pointercancel', finish);
    listen(target, 'lostpointercapture', finish);
  }
  listen(win, 'resize', () => {
    if (!placedManually) {
      left = win.innerWidth - width - 14;
      top = minimumTop();
    }
    fitPanel();
  });
  listen(zoomIn, 'click', () => { full = false; span = clamp(span / 1.4, 35, 900); refresh(); });
  listen(zoomOut, 'click', () => { full = false; span = clamp(span * 1.4, 35, 900); refresh(); });
  listen(toggle, 'click', () => { full = !full; refresh(); });
  listen(locate, 'click', () => {
    const p = getPlayer?.();
    if (finitePoint(p)) onLocate?.({ x: p.x, z: p.z });
    full = false; refresh();
  });
  function refresh() { toggle.textContent = full ? '近处' : '全瑞丽'; lastDraw = -Infinity; draw(); }

  function draw() {
    if (disposed) return;
    const now = win.performance?.now() ?? Date.now();
    if (now - lastDraw < 90) return;
    lastDraw = now;
    const cw = Math.max(1, panel.clientWidth - 2), ch = Math.max(1, panel.clientHeight - 60);
    const dpr = Math.min(2, win.devicePixelRatio || 1);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#eaf1d9'; ctx.fillRect(0, 0, cw, ch);
    const player = getPlayer?.(), home = getHome?.(), houses = getHouses?.() || [];
    const fallback = finitePoint(player) ? player : finitePoint(home) ? home : { x: -460, z: 56 };
    const bounds = map.bounds;
    const center = full ? { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 } : fallback;
    const scale = full ? Math.min((cw - 12) / (bounds.maxX - bounds.minX), (ch - 12) / (bounds.maxZ - bounds.minZ)) : cw / span;
    const X = x => cw / 2 + (x - center.x) * scale;
    const Z = z => ch / 2 + (z - center.z) * scale;
    const visible = p => X(p.x) > -20 && X(p.x) < cw + 20 && Z(p.z) > -16 && Z(p.z) < ch + 16;
    const colors = { '坝子平原': '#e7efcf', '丘陵': '#cadfb0', '山地': '#abc994', '林地': '#bbd3a6' };
    function path(points, close = false) {
      ctx.beginPath();
      points.forEach((p, i) => { const x = Array.isArray(p) ? p[0] : p.x, z = Array.isArray(p) ? p[1] : p.z; i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z)); });
      if (close) ctx.closePath();
    }
    for (const zone of map.terrainZones || []) {
      ctx.fillStyle = colors[zone.type] || '#dce7bf';
      if (zone.points) { path(zone.points, true); ctx.fill(); }
      else if (Number.isFinite(zone.rx) && Number.isFinite(zone.rz)) {
        ctx.beginPath(); ctx.ellipse(X(zone.cx), Z(zone.cz), zone.rx * scale, zone.rz * scale, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const river of map.rivers || []) {
      path(river.points); ctx.strokeStyle = '#98c7d8'; ctx.lineWidth = Math.max(.8, (river.width || 8) * scale); ctx.stroke();
    }
    for (const lake of map.waterBodies || []) {
      ctx.fillStyle = '#a6d2e2'; ctx.beginPath();
      ctx.ellipse(X(lake.cx), Z(lake.cz), lake.rx * scale, lake.rz * scale, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const road of map.roads || []) {
      path(road.points); ctx.strokeStyle = road.id === 'ruili-avenue' || road.sourceId === 'ruili-avenue' ? '#bd9c69' : '#d0bd93';
      ctx.lineWidth = Math.max(full ? .8 : 1.1, (road.level === 'trunk' ? 7 : 4.4) * scale); ctx.stroke();
      path(road.points); ctx.strokeStyle = '#faf0cf'; ctx.lineWidth = Math.max(.3, ctx.lineWidth * .57); ctx.stroke();
    }
    for (const house of houses) {
      if (!finitePoint(house) || !visible(house)) continue;
      const fw = Number(house.width || house.w || house.footprint?.width || 5);
      const fd = Number(house.depth || house.d || house.footprint?.depth || 4);
      ctx.save(); ctx.translate(X(house.x), Z(house.z)); ctx.rotate(-(house.ry || house.rotation || 0));
      ctx.fillStyle = '#bd886e'; ctx.fillRect(-Math.max(2.5, fw * scale) / 2, -Math.max(2.5, fd * scale) / 2, Math.max(2.5, fw * scale), Math.max(2.5, fd * scale));
      ctx.restore();
    }
    const pen = (map.elements || []).find(el => el.id === 'mianmian-pasture');
    if (pen?.bounds) {
      ctx.strokeStyle = '#997e51'; ctx.lineWidth = 1.2;
      ctx.strokeRect(X(pen.bounds.minX), Z(pen.bounds.minZ), (pen.bounds.maxX - pen.bounds.minX) * scale, (pen.bounds.maxZ - pen.bounds.minZ) * scale);
    }
    function dot(point, color, r) {
      if (!finitePoint(point)) return;
      ctx.beginPath(); ctx.arc(X(point.x), Z(point.z), r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = '#fffdf4'; ctx.lineWidth = 1.1; ctx.stroke();
    }
    function label(text, point, color = '#6c6b4e', dy = -7) {
      if (!finitePoint(point) || !visible(point)) return;
      ctx.font = `${full ? 8 : 9}px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif`;
      const measured = ctx.measureText(text).width;
      const x = clamp(X(point.x), measured / 2 + 3, cw - measured / 2 - 3);
      const y = clamp(Z(point.z) + dy, 10, ch - 4);
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#f8f6e9'; ctx.strokeText(text, x, y);
      ctx.fillStyle = color; ctx.fillText(text, x, y);
    }
    const lake = (map.waterBodies || []).find(el => el.name === '弄莫湖');
    if (lake) label('弄莫湖', { x: lake.cx, z: lake.cz }, '#5b8a9b', 3);
    if (pen?.center) label('羊圈', pen.center);
    const avenue = (map.roads || []).find(el => el.id === 'ruili-avenue' || el.sourceId === 'ruili-avenue');
    if (avenue) {
      let best = avenue.points[0], distance = Infinity;
      for (let i = 0; i < avenue.points.length - 1; i++) {
        const a = avenue.points[i], b = avenue.points[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
        const t = clamp(((center.x - a[0]) * dx + (center.z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        const p = [a[0] + t * dx, a[1] + t * dz], d = Math.hypot(p[0] - center.x, p[1] - center.z);
        if (d < distance) { distance = d; best = p; }
      }
      label('瑞丽大道', { x: best[0], z: best[1] }, '#8f754a', 13);
    }
    if (full) {
      for (const place of map.places || []) if (['瑞丽（勐卯）', '畹町', '弄岛'].includes(place.name)) label(place.name.replace('（勐卯）', ''), place);
    }
    if (landmark) {
      dot(landmark, '#43744d', 3);
      label(landmark.name, landmark, '#365740', -8);
    }
    dot(home, '#b9805f', 3); if (finitePoint(home)) label('我的家', home, '#9f684e', -8);
    dot(player, '#587f83', 3.4);
    if (finitePoint(player)) label('我', player, '#426c74', 15);
    ctx.fillStyle = '#7a8869'; ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('北 ↑', 6, 13);
  }
  fitPanel();
  return {
    draw,
    dispose() {
      if (disposed) return;
      disposed = true; gesture = null;
      for (const remove of listeners) remove();
      panel.remove(); style.remove();
    },
  };
}
