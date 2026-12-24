/** Browser controls for the continuous Rui Li trial. No persistence or asset writes. */
export function installFusionControls(G, { homePoint = () => null, templePoint = { x: -50, z: -65 }, onPlace = null, onTravel = null } = {}) {
  const doc = G.document, win = G.window || G;
  if (!doc?.body) throw new TypeError('Fusion controls require a browser document');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const root = doc.createElement('div'), style = doc.createElement('style');
  root.id = 'fusion-controls';
  style.textContent = `
    #fusion-controls{position:fixed;inset:0;z-index:32;pointer-events:none;font:12px/1.3 "PingFang SC","Microsoft YaHei",sans-serif;color:#43553d}
    #fusion-controls *{box-sizing:border-box}
    #fusion-controls button{font:inherit;color:inherit;min-width:40px;min-height:40px;border:1px solid #b9cba6;border-radius:10px;background:rgba(250,250,236,.94);touch-action:none;cursor:pointer;pointer-events:auto;user-select:none;-webkit-user-select:none}
    #fusion-controls button:active,#fusion-controls button.pressed{background:#789b60;color:#fff}
    #fusion-controls button:focus-visible{outline:2px solid #5f854c;outline-offset:2px}
    #fusion-minimap{position:absolute;pointer-events:auto;touch-action:none;overflow:hidden;border:1px solid #b5c99d;border-radius:12px;background:#f2f6e6;box-shadow:0 3px 12px #43553d24}
    #fusion-minimap-title{position:absolute;left:0;right:0;top:0;height:29px;display:flex;align-items:center;padding:0 8px;background:#fbf9ee;cursor:move;touch-action:none;font-weight:600;user-select:none;-webkit-user-select:none}
    #fusion-minimap-canvas{position:absolute;left:0;top:29px;display:block;pointer-events:none}
    #fusion-minimap-tools{position:absolute;bottom:0;left:0;right:0;display:flex;gap:2px;padding:2px;background:#f8f8e9e8}
    #fusion-minimap-tools button{flex:1;min-width:0;min-height:40px;height:40px;font-size:12px;border-radius:6px;padding:0}
    #fusion-minimap-size{position:absolute;right:0;bottom:42px;width:40px;height:40px;display:flex;justify-content:flex-end;align-items:flex-end;padding:4px;cursor:nwse-resize;color:#5f7e47;background:linear-gradient(135deg,transparent 45%,#f6f8e9bc 46%);touch-action:none;font-size:22px;user-select:none;-webkit-user-select:none}
    #fusion-direction{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(17px,env(safe-area-inset-bottom));display:grid;grid-template-columns:44px 44px 44px;grid-template-rows:44px 44px;gap:3px;pointer-events:none}
    #fusion-direction button{width:44px;height:44px;font-size:20px;box-shadow:0 2px 6px #43553d18}
    #fusion-direction .forward{grid-column:2;grid-row:1}#fusion-direction .left{grid-column:1;grid-row:2}#fusion-direction .back{grid-column:2;grid-row:2}#fusion-direction .right{grid-column:3;grid-row:2}
    #fusion-look{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:calc(max(17px,env(safe-area-inset-bottom)) + 99px);display:flex;gap:3px;pointer-events:none}
    #fusion-look button{width:40px;height:40px;font-size:18px}
    #fusion-controls .trial-label{position:absolute;left:2px;right:2px;bottom:2px;text-align:center;font-size:8px;pointer-events:none;color:#5f7251}
    @media(min-width:800px){#fusion-direction{opacity:.8}#fusion-look{opacity:.85}}
    @media(max-height:440px){#fusion-direction{bottom:8px;grid-template-columns:40px 40px 40px;grid-template-rows:40px 40px}#fusion-direction button{width:40px;height:40px}#fusion-look{bottom:96px}}
  `;
  doc.head.appendChild(style); doc.body.appendChild(root);
  const listeners = [], pointerKeys = new Map(), gamePointers = new Map();
  let disposed = false, hidden = !!doc.hidden, raf = 0, lastDraw = -Infinity, panelDrag = null, activePinch = null, suppressClickUntil = 0;
  const viewport = () => ({ w: Math.max(240, win.innerWidth || G.view?.w || 390), h: Math.max(200, win.innerHeight || G.view?.h || 844) });
  const initial = viewport(), mobile = initial.w < 600;
  const panelState = { x: initial.w - (mobile ? 132 : 180) - 10, y: initial.h - (mobile ? 142 : 170) - (initial.w < 600 ? 174 : 30), width: mobile ? 132 : 180, height: mobile ? 142 : 170, range: 360, overview: false };
  const mapPanel = doc.createElement('section'); mapPanel.id = 'fusion-minimap'; mapPanel.setAttribute('aria-label', '可移动与调整大小的瑞丽小地图');
  const title = doc.createElement('div'); title.id = 'fusion-minimap-title'; title.textContent = '瑞丽 · 本机试玩';
  const mapCanvas = doc.createElement('canvas'); mapCanvas.id = 'fusion-minimap-canvas';
  const mapTools = doc.createElement('div'); mapTools.id = 'fusion-minimap-tools';
  const resizeHandle = doc.createElement('div'); resizeHandle.id = 'fusion-minimap-size'; resizeHandle.textContent = '◢'; resizeHandle.setAttribute('role', 'separator'); resizeHandle.setAttribute('aria-label', '拖动调整小地图大小');
  mapPanel.append(title, mapCanvas, mapTools, resizeHandle); root.appendChild(mapPanel);
  const direction = doc.createElement('div'); direction.id = 'fusion-direction'; direction.setAttribute('aria-label', '人物方向盘');
  const look = doc.createElement('div'); look.id = 'fusion-look'; look.setAttribute('aria-label', '镜头操作'); root.append(direction, look);
  function listen(element, type, callback, options) { element.addEventListener(type, callback, options); listeners.push(() => element.removeEventListener(type, callback, options)); }
  function stop(event) { event.preventDefault(); event.stopPropagation(); }
  function button(parent, text, label, action) {
    const node = doc.createElement('button'); node.type = 'button'; node.textContent = text; node.setAttribute('aria-label', label); node.title = label; parent.appendChild(node);
    if (action) listen(node, 'click', event => { stop(event); action(); draw(); });
    return node;
  }
  function clearMusePointer() {
    if (G.dragSheep) G.dragSheep.lift = 0;
    G.dragSheep = null;
    if (G.ptr) { G.ptr.down = false; G.ptr.downSheep = null; G.ptr.moved = true; G.ptr.panning = false; }
  }
  function setKey(key, pressed) { if (!G.keys || typeof G.keys !== 'object') G.keys = {}; G.keys[key] = pressed; }
  function releaseKeyPointer(id) {
    const held = pointerKeys.get(id); if (!held) return;
    pointerKeys.delete(id);
    setKey(held.key, [...pointerKeys.values()].some(value => value.key === held.key));
    held.node.classList.remove('pressed');
    try { if (held.node.hasPointerCapture?.(id)) held.node.releasePointerCapture(id); } catch {}
  }
  function clearInput() {
    for (const id of [...pointerKeys.keys()]) releaseKeyPointer(id);
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) setKey(key, false);
    clearMusePointer(); gamePointers.clear(); activePinch = null; panelDrag = null;
  }
  for (const [text, key, className, label] of [['↑', 'ArrowUp', 'forward', '向前走'], ['←', 'ArrowLeft', 'left', '向左走'], ['↓', 'ArrowDown', 'back', '向后走'], ['→', 'ArrowRight', 'right', '向右走']]) {
    const node = button(direction, text, label); node.className = className;
    listen(node, 'pointerdown', event => { stop(event); if (hidden) return; clearMusePointer(); pointerKeys.set(event.pointerId, { key, node }); setKey(key, true); node.classList.add('pressed'); try { node.setPointerCapture(event.pointerId); } catch {} });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(node, type, event => { stop(event); releaseKeyPointer(event.pointerId); });
  }
  function rotate(delta) {
    if (G.mode === 'temple') return;
    G.yaw = (Number(G.yaw) || 0) + delta; G.yawT = G.yaw;
  }
  function zoom(factor) {
    if (G.mode === 'temple') return;
    if (G.viewMode === 'overview' && G.cam) G.cam.scale = clamp((G.cam.scale || 1) * factor, .25, 16);
    else if (G.fov) G.fov.scale = clamp((G.fov.scale || 16) * factor, 5, 32);
  }
  button(look, '↶', '镜头向左转', () => rotate(-.24)); button(look, '↷', '镜头向右转', () => rotate(.24));
  button(look, '−', '拉远镜头', () => zoom(1 / 1.2)); button(look, '+', '拉近镜头', () => zoom(1.2));
  button(mapTools, '−', '小地图缩小', () => { panelState.overview = false; panelState.range = clamp(panelState.range * 1.4, 90, 1500); });
  button(mapTools, '+', '小地图放大', () => { panelState.overview = false; panelState.range = clamp(panelState.range / 1.4, 90, 1500); });
  const overviewButton = button(mapTools, '全图', '切换小地图全图', () => { panelState.overview = !panelState.overview; overviewButton.classList.toggle('pressed', panelState.overview); });
  function constrainPanel() {
    const { w, h } = viewport();
    panelState.width = clamp(panelState.width, Math.min(122, w - 12), Math.min(360, w - 12));
    panelState.height = clamp(panelState.height, Math.min(132, h - 12), Math.min(320, h - 12));
    panelState.x = clamp(panelState.x, 6, Math.max(6, w - panelState.width - 6));
    const dockHeight = doc.getElementById('dock')?.getBoundingClientRect().height || 0;
    panelState.y = clamp(panelState.y, 6, Math.max(6, h - panelState.height - dockHeight - 8));
    const dr = doc.getElementById('fusion-direction')?.getBoundingClientRect(), lr = doc.getElementById('fusion-look')?.getBoundingClientRect();
    const directionRect = dr && lr ? {x:Math.min(dr.left,lr.left),y:Math.min(dr.top,lr.top),width:Math.max(dr.right,lr.right)-Math.min(dr.left,lr.left),height:Math.max(dr.bottom,lr.bottom)-Math.min(dr.top,lr.top)}
      : { x: 10, y: h - (h <= 440 ? 136 : 156), width: h <= 440 ? 130 : 170, height: h <= 440 ? 130 : 150 };
    const intersectsControls = panelState.x < directionRect.x + directionRect.width && panelState.x + panelState.width > directionRect.x
      && panelState.y < directionRect.y + directionRect.height && panelState.y + panelState.height > directionRect.y;
    if (intersectsControls) {
      const rightX = w - panelState.width - 6, aboveY = directionRect.y - panelState.height - 6;
      if (rightX >= directionRect.x + directionRect.width + 4) panelState.x = rightX;
      else if (aboveY >= 6) panelState.y = aboveY;
    }
    Object.assign(mapPanel.style, { left: panelState.x + 'px', top: panelState.y + 'px', width: panelState.width + 'px', height: panelState.height + 'px' });
    const contentHeight = panelState.height - 71;
    mapCanvas.style.width = panelState.width + 'px'; mapCanvas.style.height = contentHeight + 'px';
    const dpr = Math.min(2, win.devicePixelRatio || 1), width = Math.round(panelState.width * dpr), height = Math.round(contentHeight * dpr);
    if (mapCanvas.width !== width) mapCanvas.width = width;
    if (mapCanvas.height !== height) mapCanvas.height = height;
  }
  function beginPanel(event, resize) {
    stop(event); clearMusePointer(); panelDrag = { id: event.pointerId, resize, startX: event.clientX, startY: event.clientY, original: { ...panelState }, element: event.currentTarget };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
  }
  listen(title, 'pointerdown', event => beginPanel(event, false)); listen(resizeHandle, 'pointerdown', event => beginPanel(event, true));
  for (const element of [title, resizeHandle]) {
    listen(element, 'pointermove', event => {
      if (!panelDrag || panelDrag.id !== event.pointerId) return; stop(event);
      const dx = event.clientX - panelDrag.startX, dy = event.clientY - panelDrag.startY, original = panelDrag.original;
      if (panelDrag.resize) { panelState.width = original.width + dx; panelState.height = original.height + dy; }
      else { panelState.x = original.x + dx; panelState.y = original.y + dy; }
      constrainPanel(); draw();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(element, type, event => {
      if (!panelDrag || panelDrag.id !== event.pointerId) return; stop(event);
      const capture = panelDrag; panelDrag = null;
      try { if (capture.element.hasPointerCapture?.(event.pointerId)) capture.element.releasePointerCapture(event.pointerId); } catch {}
    });
  }
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'dblclick', 'wheel']) listen(mapPanel, type, event => { event.stopPropagation(); if (event.cancelable) event.preventDefault(); });
  const mainCanvas = G.cv || doc.getElementById('cv');
  function pointerDistance() { const points = [...gamePointers.values()]; return points.length >= 2 ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) || 1 : 1; }
  if (mainCanvas) {
    listen(mainCanvas, 'pointerdown', event => {
      if (hidden) return;
      gamePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (gamePointers.size >= 2) {
        stop(event); event.stopImmediatePropagation(); clearMusePointer();
        activePinch = { distance: pointerDistance(), zoom: G.viewMode === 'overview' ? G.cam?.scale || 1 : G.fov?.scale || 16, overview: G.viewMode === 'overview' };
        for (const id of gamePointers.keys()) { try { mainCanvas.setPointerCapture(id); } catch {} }
      } else if (activePinch) { stop(event); event.stopImmediatePropagation(); }
    }, true);
    listen(mainCanvas, 'pointermove', event => {
      if (gamePointers.has(event.pointerId)) gamePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (!activePinch) return; stop(event); event.stopImmediatePropagation(); clearMusePointer();
      if (gamePointers.size < 2 || G.mode === 'temple') return;
      const factor = pointerDistance() / activePinch.distance;
      if (activePinch.overview && G.cam) G.cam.scale = clamp(activePinch.zoom * factor, .25, 16);
      else if (G.fov) G.fov.scale = clamp(activePinch.zoom * factor, 5, 32);
    }, true);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(mainCanvas, type, event => {
      gamePointers.delete(event.pointerId);
      if (activePinch) {
        stop(event); event.stopImmediatePropagation(); clearMusePointer(); suppressClickUntil = Date.now() + 450;
        if (gamePointers.size === 0) activePinch = null;
      }
    }, true);
    for (const type of ['click', 'dblclick']) listen(mainCanvas, type, event => { if (activePinch || Date.now() < suppressClickUntil) { stop(event); event.stopImmediatePropagation(); } }, true);
  }
  const mapContext = mapCanvas.getContext('2d');
  function draw() {
    if (disposed || hidden || !mapContext) return;
    const width = panelState.width, height = panelState.height - 71, dpr = Math.min(2, win.devicePixelRatio || 1), map = G.MAP || {}, player = G.player || { x: -97, z: 20 };
    const bounds = map.bounds || { minX: -640, maxX: 680, minZ: -480, maxZ: 470 };
    const rangeX = panelState.overview ? (bounds.maxX - bounds.minX) * 1.06 : panelState.range;
    const scale = Math.min((width - 10) / rangeX, (height - 8) / (panelState.overview ? (bounds.maxZ - bounds.minZ) * 1.06 : panelState.range * .78));
    const center = panelState.overview ? { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 } : player;
    const project = p => ({ x: width / 2 + (p.x - center.x) * scale, y: height / 2 + (p.z - center.z) * scale });
    const ctx = mapContext; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height); ctx.fillStyle = '#e1edc9'; ctx.fillRect(0, 0, width, height);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, width, height); ctx.clip();
    for (const water of map.waterBodies || []) {
      if (water.shape !== 'ellipse') continue; const p = project({ x: water.cx, z: water.cz });
      ctx.fillStyle = '#83bdd0'; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1, water.rx * scale), Math.max(1, water.rz * scale), 0, 0, Math.PI * 2); ctx.fill();
    }
    for (const [features, color, widthFactor] of [[map.rivers || [], '#83bdd0', .9], [map.roads || [], '#bd9c64', .25]]) {
      for (const feature of features) {
        const points = feature.points || []; if (points.length < 2) continue;
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.1, (feature.width || 4) * scale * widthFactor); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
        points.forEach((point, index) => { const p = project({ x: point[0], z: point[1] }); if (index) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke();
      }
    }
    const pen = G.PEN || { minX: -133, maxX: -103, minZ: -18, maxZ: 14, cx: -118, cz: -2 };
    const penCorner = project({ x: pen.minX, z: pen.minZ });
    ctx.fillStyle = '#a5c17d'; ctx.fillRect(penCorner.x, penCorner.y, (pen.maxX - pen.minX) * scale, (pen.maxZ - pen.minZ) * scale);
    ctx.strokeStyle = '#71934e'; ctx.lineWidth = 1; ctx.strokeRect(penCorner.x, penCorner.y, (pen.maxX - pen.minX) * scale, (pen.maxZ - pen.minZ) * scale);
    function marker(point, label, color) {
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return;
      const p = project(point), x = clamp(p.x, 8, width - 8), y = clamp(p.y, 8, height - 9);
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.font = '9px "PingFang SC","Microsoft YaHei",sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = x > width * .72 ? 'right' : 'left';
      ctx.fillStyle = '#40543c'; ctx.fillText(label, x + (ctx.textAlign === 'right' ? -5 : 5), y);
    }
    marker({ x: pen.cx ?? (pen.minX + pen.maxX) / 2, z: pen.cz ?? (pen.minZ + pen.maxZ) / 2 }, '羊圈', '#72954b');
    let home = null; try { home = homePoint(); } catch {} marker(home, '家', '#ad7552'); marker(templePoint, '总佛寺', '#a37a36');
    const p = project(player), heading = Number(player.heading) || 0;
    ctx.save(); ctx.translate(clamp(p.x, 6, width - 6), clamp(p.y, 6, height - 6)); ctx.rotate(heading);
    ctx.fillStyle = '#315f67'; ctx.strokeStyle = '#fff9e7'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(4.7, 4); ctx.lineTo(0, 2); ctx.lineTo(-4.7, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.font = '9px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = '#455b3c'; ctx.fillText('北 ↑', width - 5, 3);
    ctx.restore();
    title.textContent = (panelState.overview ? '瑞丽全图' : '附近地图') + ' · 本机试玩';
    overviewButton.classList.toggle('pressed', panelState.overview);
  }
  function frame(time) {
    if (disposed || hidden) { raf = 0; return; }
    if (time - lastDraw >= 100) { lastDraw = time; draw(); }
    raf = win.requestAnimationFrame(frame);
  }
  listen(win, 'resize', () => { constrainPanel(); draw(); });
  listen(win, 'blur', clearInput);
  listen(doc, 'visibilitychange', () => {
    hidden = !!doc.hidden; clearInput();
    if (hidden) { if (raf) win.cancelAnimationFrame(raf); raf = 0; }
    else { lastDraw = -Infinity; draw(); if (!raf) raf = win.requestAnimationFrame(frame); }
  });
  constrainPanel(); draw(); if (!hidden) raf = win.requestAnimationFrame(frame);
  return {
    draw,
    dispose() {
      if (disposed) return; disposed = true; clearInput(); if (raf) win.cancelAnimationFrame(raf); raf = 0;
      for (const remove of listeners.splice(0)) remove(); root.remove(); style.remove(); mapCanvas.width = 0; mapCanvas.height = 0;
    },
  };
}
