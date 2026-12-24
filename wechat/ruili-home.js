import {createHomeEnvironment} from '../src/ruili-home/environment.js';
import Houses from '../src/open-world/vendor/houses.cjs';

const views = [
  ['yard', '小院'],
  ['home', '家门'],
  ['pen', '羊圈'],
  ['pasture', '绵绵牧场'],
];

const styles = [
  ['dai_stilt', '傣家竹楼'],
  ['lumber_cabin', '林间木屋'],
  ['dai_compound', '傣家合院'],
];

const contains = (point, rect) =>
  point.x >= rect.x && point.x <= rect.x + rect.width &&
  point.y >= rect.y && point.y <= rect.y + rect.height;

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRuiliWechatHome({canvas, createCanvas, onExit}) {
  const ctx = canvas.getContext('2d');
  const scene = createHomeEnvironment(canvas, {createCanvas, managedCanvas: true, compact: true});
  const fingers = new Map();
  let viewport;
  let controls = [];
  let joystick;
  let active = false;
  let clock = 1;
  let selectedView = 'yard';
  let time = 'day';
  let houseStyle = 'dai_stilt';
  let movement = {x: 0, z: 0};
  let notice = '';
  let noticeUntil = 0;
  let showWalkthrough = false;
  let watered = false;
  let greeted = false;
  let guiding = null;

  function clearInput() {
    fingers.clear();
    movement = {x: 0, z: 0};
  }

  function resize(nextViewport) {
    viewport = nextViewport;
    clearInput();
    scene.resize(viewport);
    const left = (viewport.safeLeft || 0) + 12;
    const right = viewport.width - (viewport.safeRight || 0) - 12;
    const top = (viewport.safeTop || 0) + 8;
    const bottom = viewport.height - (viewport.safeBottom || 0) - 10;
    const tabWidth = Math.min(right - left, 300);
    const tabLeft = (left + right - tabWidth) / 2;
    const gap = 6;
    const tabWidths = [0.21, 0.21, 0.21, 0.37].map(fraction => (tabWidth - 3 * gap) * fraction);
    const controlsY = top + 43;
    const tabsY = bottom - 38;
    const button = (id, label, x, y, width, height = 36) => ({id, label, x, y, width, height});
    controls = [
      button('exit', '返回地图', right - 80, top, 80),
      button('style', '换房型', left, controlsY, 103),
      button('time', '看黄昏', left + 109, controlsY, 72),
      button('zoom:out', '−', right - 78, controlsY, 36),
      button('zoom:in', '+', right - 36, controlsY, 36),
    ];
    let tabX = tabLeft;
    views.forEach(([id, label], index) => {
      controls.push(button('focus:' + id, label, tabX, tabsY, tabWidths[index], 38));
      tabX += tabWidths[index] + gap;
    });
    joystick = {x: left + 48, y: tabsY - 60, radius: 39};
  }

  function visibleControls() {
    if (!viewport) return [];
    const action = scene.getInteraction();
    const goal = !watered ? 'garden' : !greeted ? 'sheep' : null;
    const buttons = controls.map(control => {
      if (control.id === 'time') {
        return {...control, label: time === 'dusk' ? '回到白天' : '看黄昏'};
      }
      return control;
    });
    const actionWidth = 128;
    const actionX = viewport.width - (viewport.safeRight || 0) - actionWidth - 16;
    const actionY = joystick.y - 22;
    if (action) {
      buttons.push({
        id: 'interact', label: action.label,
        x: actionX, y: actionY, width: actionWidth, height: 44,
      });
    }
    if (showWalkthrough && goal && action?.kind !== goal) {
      buttons.push({id:'guide',label:goal==='garden'?'到菜畦边':'去找小羊',
        x:actionX,y:action?actionY-45:actionY,width:actionWidth,height:42});
    }
    if (showWalkthrough && !goal) {
      buttons.push({id:'settle',label:'去选地安家',x:actionX,y:action?actionY-45:actionY,width:actionWidth,height:42});
    }
    return buttons;
  }

  function enter(position, styleId, {welcome=false}={}) {
    if (Houses.STYLE_MAP[styleId]) {
      houseStyle = styleId;
      scene.setStyle(houseStyle);
    }
    clearInput();
    active = true;
    selectedView = 'yard';
    notice = '';
    noticeUntil = 0;
    showWalkthrough ||= welcome;
    guiding = null;
    scene.enterFromMap(position,{welcome});
  }

  function exit(position, goal) {
    clearInput();
    active = false;
    onExit?.({position, styleId: houseStyle, goal});
  }

  function showNotice(message) {
    if (!message) return;
    notice = message;
    noticeUntil = clock + 2600;
  }

  function press(id) {
    if (id.startsWith('focus:')) {
      selectedView = id.slice(6);
      scene.focus(selectedView);
      return;
    }
    switch (id) {
      case 'exit': exit(); break;
      case 'time': time = scene.toggleTime(); break;
      case 'style': {
        const index = styles.findIndex(([styleId]) => styleId === houseStyle);
        const [nextStyle, label] = styles[(index + 1) % styles.length];
        houseStyle = nextStyle;
        scene.setStyle(nextStyle);
        showNotice(label);
        break;
      }
      case 'zoom:in': scene.zoom(1.18); break;
      case 'zoom:out': scene.zoom(1 / 1.18); break;
      case 'guide': {
        const goal = watered ? 'sheep' : 'garden';
        scene.guideTo(goal);
        guiding = goal;
        break;
      }
      case 'settle': exit(undefined, 'settle'); break;
      case 'interact': {
        const action = scene.getInteraction();
        const result = scene.interact();
        if (!result) break;
        if (action?.kind === 'garden') watered = true;
        if (action?.kind === 'sheep') greeted = true;
        guiding = null;
        showNotice(result);
        break;
      }
    }
  }

  function steer(point) {
    const x = point.x - joystick.x;
    const z = point.y - joystick.y;
    const length = Math.hypot(x, z);
    const scale = length < 6 ? 0 : 1 / Math.max(length, joystick.radius);
    movement = {x: x * scale, z: z * scale};
    if (scale) guiding = null;
  }

  function input(event) {
    if (!active || !viewport) return;
    if (event.type === 'cancel') {
      clearInput();
      return;
    }
    const changed = event.changedTouches ?? [];
    const hit = point => visibleControls().find(control => contains(point, control))?.id;
    if (event.type === 'start') {
      for (const point of changed) {
        const button = hit(point);
        const insideStick = Math.hypot(point.x - joystick.x, point.y - joystick.y) <= joystick.radius + 10;
        const stickInUse = [...fingers.values()].some(finger => finger.kind === 'stick');
        const kind = button ? 'button' : insideStick && !stickInUse ? 'stick' : 'world';
        fingers.set(point.id, {kind, button, point, dragged: false});
        if (kind === 'stick') steer(point);
      }
      return;
    }
    if (event.type === 'move') {
      const world = (event.touches ?? []).filter(point => fingers.get(point.id)?.kind === 'world');
      if (world.length >= 2) {
        const [first, second] = world;
        const a = fingers.get(first.id), b = fingers.get(second.id);
        const previous = Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y);
        const next = Math.hypot(first.x - second.x, first.y - second.y);
        if (previous > 8 && next > 8) scene.zoom(next / previous);
        for (const point of world) {
          const finger = fingers.get(point.id);
          finger.point = point;
          finger.dragged = true;
        }
      }
      for (const point of changed) {
        const finger = fingers.get(point.id);
        if (!finger) continue;
        const dx = point.x - finger.point.x, dy = point.y - finger.point.y;
        if (finger.kind === 'stick') steer(point);
        if (finger.kind === 'world' && world.length < 2 && (finger.dragged || Math.hypot(dx, dy) > 6)) {
          finger.dragged = true;
          scene.pan(dx, dy);
        }
        if (finger.kind === 'button' && Math.hypot(dx, dy) > 6) finger.dragged = true;
        if (finger.dragged || finger.kind === 'stick') finger.point = point;
      }
      return;
    }
    if (event.type === 'end') {
      for (const point of changed) {
        const finger = fingers.get(point.id);
        fingers.delete(point.id);
        if (!finger) continue;
        const tap = !finger.dragged && Math.hypot(point.x - finger.point.x, point.y - finger.point.y) <= 10;
        if (finger.kind === 'stick') movement = {x: 0, z: 0};
        else if (tap && finger.kind === 'world') {
          guiding = null;
          scene.moveTo(point.x, point.y);
        }
        else if (tap && hit(point) === finger.button) press(finger.button);
      }
    }
  }

  function drawButton({id, label, x, y, width, height}) {
    const selected = id === 'focus:' + selectedView || id === 'interact' || id === 'guide' || id === 'settle';
    roundedRect(ctx, x, y, width, height, 10);
    ctx.fillStyle = selected ? '#526548' : 'rgba(252,246,224,.94)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#e4dfb4' : '#fff5d5';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = selected ? '#fff8e9' : '#405138';
    ctx.font = id.startsWith('zoom:') ? '22px sans-serif' : '600 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + width / 2, y + height / 2, width - 12);
  }

  function drawStick() {
    const {x, y, radius} = joystick;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(66,77,50,.54)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(253,246,219,.86)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + movement.x * radius * .48, y + movement.z * radius * .48, radius * .43, 0, Math.PI * 2);
    ctx.fillStyle = '#f3edcc';
    ctx.fill();
  }

  function drawUI() {
    const x = (viewport.safeLeft || 0) + 12;
    const y = (viewport.safeTop || 0) + 8;
    ctx.save();
    roundedRect(ctx, x, y, 140, 36, 10);
    ctx.fillStyle = 'rgba(56,72,43,.82)';
    ctx.fill();
    ctx.fillStyle = '#fff5d9';
    ctx.font = '600 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('瑞丽 · 湖畔小院', x + 12, y + 18);
    visibleControls().forEach(drawButton);
    drawStick();
    if (notice && clock < noticeUntil) {
      const center = (x + viewport.width - (viewport.safeRight || 0) - 12) / 2;
      ctx.font = '600 13px sans-serif';
      const width = Math.min(viewport.width - 40, ctx.measureText(notice).width + 28);
      const bottom = joystick.y - joystick.radius - 10;
      roundedRect(ctx, center - width / 2, bottom - 31, width, 31, 12);
      ctx.fillStyle = '#42563de9';
      ctx.fill();
      ctx.fillStyle = '#fff8e5';
      ctx.textAlign = 'center';
      ctx.fillText(notice, center, bottom - 15.5, width - 16);
    }
    ctx.restore();
  }

  return {
    resize, enter, input,
    update(dt) {
      if (active) clock += dt * 1000;
    },
    render() {
      if (!active || !viewport) return;
      scene.draw(clock, movement);
      const position = scene.takeMapExit();
      if (position) exit(position);
      else {
        if (showWalkthrough && (!watered || !greeted)) {
          const goal=watered?'sheep':'garden';
          if (guiding===goal || scene.getInteraction()?.kind!==goal) scene.drawGuide(goal);
        }
        drawUI();
      }
    },
    pause: clearInput,
    snapshot() {
      return {
        ...scene.snapshot(), active,
        notice: clock < noticeUntil ? notice : '',
        buttons: visibleControls(), joystick: joystick && {...joystick},
        walkthrough: {watered,greeted,guiding},
      };
    },
    dispose() {
      active = false;
      clearInput();
      scene.dispose();
    },
  };
}