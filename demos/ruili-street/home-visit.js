import {HOME_COMPONENT_LAYOUT} from '../../src/ruili-home/layout.js';
import {gate, approach} from '../../src/ruili-home/map-entry.js';

export {gate, approach, homePath, homeMarker} from '../../src/ruili-home/map-entry.js';

const {entrance} = HOME_COMPONENT_LAYOUT;
const entryWidth = entrance.width/2;
const withinGate = (position,radius) => Math.hypot(position.x-gate.x,position.z-gate.z)<=radius;
const gateOnMap = {x:gate.x-1.35,z:gate.z};

export function connectHomeVisit({frame, mapScene, canvas, renderer, enterButton, approachButton, notice, pauseInput, onHouseStyle}) {
  let active = false;
  let ready = false;
  let previous = {...renderer.player};
  let returnPosition = gateOnMap;
  const inDoorway = at => Math.abs(at.z-gate.z)<=entryWidth;

  function enter(position) {
    if (!ready || active) return;
    const z = Math.min(gate.z+entryWidth,Math.max(gate.z-entryWidth,position.z));
    returnPosition = {x:gateOnMap.x,z};
    active = true;
    pauseInput();
    mapScene.inert = true;
    frame.hidden = false;
    frame.contentWindow.postMessage({type:'ruili-home:enter',position:{x:gate.x,z}},location.origin);
  }

  function receive(event) {
    if (event.origin!==location.origin || event.source!==frame.contentWindow) return;
    const {type,position,style} = event.data ?? {};
    if (type==='ruili-home:ready') {
      ready = true;
    } else if (type==='ruili-home:exit' && active) {
      onHouseStyle?.(style);
      const nearExit = position && Number.isFinite(position.x) && Number.isFinite(position.z) &&
        position.x<gate.x && withinGate(position,3) && inDoorway(position);
      const target = nearExit ? position : returnPosition;
      renderer.locate(target.x,target.z) || renderer.locate(approach.x,approach.z);
      previous = {...renderer.player};
      frame.hidden = true;
      mapScene.inert = false;
      active = false;
      canvas.focus({preventScroll:true});
    }
  }

  window.addEventListener('message',receive);
  frame.src = '/home/?embedded=1';
  approachButton.onclick = () => {
    renderer.setPlacement(false);
    pauseInput();
    if (!renderer.locate(approach.x,approach.z)) {
      notice('沿牧场路到小院西门。');
      return;
    }
    renderer.setCamera({yaw:0,distance:36});
    previous = {...renderer.player};
    canvas.focus({preventScroll:true});
    notice('沿路往右走到小院西门。');
  };
  enterButton.onclick = () => {
    if (withinGate(renderer.player,2.6)) enter(renderer.player);
  };

  return {
    beforeUpdate() { previous = {...renderer.player}; },
    update() {
      const position = renderer.player;
      enterButton.hidden = !(ready && withinGate(position,2.6));
      if (!ready || previous.x>=gate.x || position.x<gate.x) return;
    const along = (gate.x-previous.x)/(position.x-previous.x);
    const crossing = {x:gate.x,z:previous.z+along*(position.z-previous.z)};
    if (inDoorway(crossing)) enter(crossing);
    },
    get active() { return active; },
    get ready() { return ready; },
    dispose() { window.removeEventListener('message',receive); },
  };
}
