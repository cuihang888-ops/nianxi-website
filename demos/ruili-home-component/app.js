import { createHomeEnvironment } from '../../src/ruili-home/environment.js';

const canvas = document.querySelector('#world');
const map = document.querySelector('#map');
const action = document.querySelector('#action-button');
const notice = document.querySelector('#notice');
const location = document.querySelector('#hud-location');
const timeToggle = document.querySelector('#time-toggle');
const styleChoice = document.querySelector('#style-choice');
const returnButton = document.querySelector('#return-to-map');
const embedded = window.parent !== window && new URLSearchParams(window.location.search).has('embedded');

const destinations = {
  yard: '瑞丽 · 牧场东侧',
  home: '瑞丽 · 自家门前',
  pen: '瑞丽 · 小院羊圈',
  pasture: '瑞丽 · 绵绵牧场',
};
const arrows = {
  w: 'up', arrowup: 'up',
  a: 'left', arrowleft: 'left',
  s: 'down', arrowdown: 'down',
  d: 'right', arrowright: 'right',
};
const directions = {
  up: { x: 0, z: -1 },
  left: { x: -1, z: 0 },
  down: { x: 0, z: 1 },
  right: { x: 1, z: 0 },
};

const environment = createHomeEnvironment(canvas);
const keyboard = new Map();
const touchButtons = new Map();
const focusButtons = Object.keys(destinations).map(view => ({
  view, element: document.querySelector('#focus-' + view),
}));
let worldPointer;
let noticeTimer;
let previousMapFrame = -Infinity;
let active = !embedded;
let animationFrame;

function showNotice(message) {
  if (!message) return;
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3000);
}

function updateTime(time) {
  const dusk = time === 'dusk';
  timeToggle.textContent = dusk ? '回到白天' : '看黄昏';
  timeToggle.setAttribute('aria-pressed', String(dusk));
}

function updateView(view) {
  location.textContent = destinations[view] ?? destinations.yard;
  for (const button of focusButtons) {
    button.element.setAttribute('aria-pressed', String(button.view === view));
  }
}

function updateAction() {
  const label = environment.actionLabel();
  action.hidden = !label;
  if (label && action.textContent !== label) action.textContent = label;
}

function interact() {
  showNotice(environment.interact());
}

for (const { view, element } of focusButtons) {
  element.addEventListener('click', () => {
    notice.textContent = '';
    environment.focus(view);
    updateView(view);
  });
}

timeToggle.addEventListener('click', () => updateTime(environment.toggleTime()));
styleChoice.addEventListener('change', () => environment.setStyle(styleChoice.value));
document.querySelector('#zoom-in').addEventListener('click', () => environment.zoom(1.16));
document.querySelector('#zoom-out').addEventListener('click', () => environment.zoom(1 / 1.16));
action.addEventListener('click', interact);
action.title = '快捷键 E';

window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest?.('select, textarea, input, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'e') {
    if (!event.repeat) interact();
    return;
  }
  const direction = arrows[key];
  if (!direction) return;
  event.preventDefault();
  keyboard.set(key, direction);
});

window.addEventListener('keyup', event => keyboard.delete(event.key.toLowerCase()));

for (const button of document.querySelectorAll('[data-move]')) {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    touchButtons.set(event.pointerId, button.dataset.move);
    button.setPointerCapture(event.pointerId);
  });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => touchButtons.delete(event.pointerId));
  }
}

canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0 || worldPointer) return;
  worldPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== worldPointer?.id) return;
  const dx = event.clientX - worldPointer.x;
  const dy = event.clientY - worldPointer.y;
  if (!worldPointer.dragging && Math.hypot(dx, dy) < 6) return;
  worldPointer.dragging = true;
  worldPointer.x = event.clientX;
  worldPointer.y = event.clientY;
  environment.pan(dx, dy);
});

canvas.addEventListener('pointerup', event => {
  if (event.pointerId !== worldPointer?.id) return;
  if (!worldPointer.dragging) {
    const rect = canvas.getBoundingClientRect();
    environment.moveTo(event.clientX - rect.left, event.clientY - rect.top);
  }
  worldPointer = undefined;
});

for (const type of ['pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(type, event => {
    if (event.pointerId === worldPointer?.id) worldPointer = undefined;
  });
}

canvas.addEventListener('wheel', event => {
  event.preventDefault();
  const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
  const delta = Math.max(-400, Math.min(400, event.deltaY * factor));
  environment.zoom(Math.exp(-delta * .0012));
}, { passive: false });

function clearInput() {
  keyboard.clear();
  touchButtons.clear();
  worldPointer = undefined;
}

function movement() {
  const held = new Set([...keyboard.values(), ...touchButtons.values()]);
  let x = 0;
  let z = 0;
  for (const direction of held) {
    x += directions[direction].x;
    z += directions[direction].z;
  }
  return { x, z };
}

function returnToMap(position) {
  if (!embedded || !active) return;
  active = false;
  cancelAnimationFrame(animationFrame);
  clearInput();
  window.parent.postMessage({ type: 'ruili-home:exit', position, style:styleChoice.value }, window.location.origin);
}

function frame(now) {
  if (!active) return;
  environment.draw(now, movement());
  const exit = embedded ? environment.takeMapExit() : null;
  if (exit) {
    returnToMap(exit);
    return;
  }
  updateAction();
  if (now - previousMapFrame >= 80) {
    environment.drawMap(map);
    previousMapFrame = now;
  }
  animationFrame = requestAnimationFrame(frame);
}

const initial = environment.snapshot();
styleChoice.value = initial.model.house.styleId;
updateView(initial.view);
updateTime(initial.time);
environment.resize();
window.addEventListener('resize', () => environment.resize());
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInput();
});
window.__homePreview = Object.freeze({ snapshot: () => environment.snapshot() });
if (embedded) {
  returnButton.hidden = false;
  returnButton.addEventListener('click', () => returnToMap());
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== window.location.origin ||
        event.data?.type !== 'ruili-home:enter' || active) return;
    clearInput();
    notice.textContent = '';
    previousMapFrame = -Infinity;
    environment.resize();
    environment.enterFromMap(event.data.position);
    updateView('yard');
    location.textContent = '瑞丽 · 小院西门';
    active = true;
    canvas.focus({ preventScroll: true });
    animationFrame = requestAnimationFrame(frame);
  });
  window.parent.postMessage({ type: 'ruili-home:ready' }, window.location.origin);
} else {
  animationFrame = requestAnimationFrame(frame);
}
