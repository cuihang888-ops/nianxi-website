import test from "node:test";
import assert from "node:assert/strict";
import { createMapScene, MAP_PLACES } from "../src/open-world/map-scene.js";

function canvasFactory() {
  const gradient = { addColorStop() {} };
  const context = new Proxy({}, {
    get(target, name) {
      if (name === "createLinearGradient" || name === "createRadialGradient") return () => gradient;
      if (name === "measureText") return text => ({ width: String(text).length * 7 });
      return target[name] ?? (() => {});
    },
    set(target, name, value) { target[name] = value; return true; },
  });
  return { width: 0, height: 0, getContext: () => context };
}
function scene(options = {}) {
  return createMapScene({ canvas: canvasFactory(), createCanvas: canvasFactory,
    viewport: { width: 390, height: 844, pixelRatio: 2 }, ...options });
}

test("map projection round trips canonical positions across mobile, desktop and camera zoom", () => {
  const map = scene();
  for (const viewport of [{ width: 390, height: 844, pixelRatio: 2 }, { width: 1280, height: 800, pixelRatio: 1 }]) {
    map.resize(viewport);
    for (const camera of [{ x: -14, z: 10, zoom: .6 }, { x: 65, z: -52, zoom: 1.8 }]) {
      map.focus(camera);
      for (const point of [MAP_PLACES.homeSuggestion, MAP_PLACES.pasture.entry, MAP_PLACES.temple.entry, { x: -120, z: -35 }]) {
        const projected = map.worldToScreen(point), restored = map.screenToWorld(projected);
        assert.ok(Math.hypot(restored.x - point.x, restored.z - point.z) < 1e-6);
      }
    }
  }
  map.dispose();
});

test("settlement checks the entire parcel against public circles, road and elliptical dam boundary", () => {
  const map = scene();
  assert.equal(map.checkPlacement(MAP_PLACES.homeSuggestion).ok, true);
  // The center is outside the pasture, but the left edge intersects its fence.
  assert.equal(map.checkPlacement({ x: 2, z: -10 }).ok, false);
  assert.equal(map.checkPlacement({ x: 22, z: -16 }).ok, false);
  assert.equal(map.checkPlacement({ x: 3, z: -10.7 }).ok, false);
  assert.equal(map.checkPlacement({ x: -80, z: 45 }).ok, true, "no road connection prerequisite");
  assert.equal(map.checkPlacement({ x: 247, z: 0 }).ok, false, "center is legal but parcel exceeds the ellipse");
  assert.equal(map.checkPlacement({ x: 0, z: 203 }).ok, false);
  assert.equal(map.checkPlacement({ x: NaN, z: 10 }).ok, false);
  map.dispose();
});

test("placement click reports canonical coordinates without starting a walk; pinch and wheel zoom do not select land", () => {
  const clicked = [], map = scene({ onWalk: point => clicked.push(point) });
  map.focus({ ...MAP_PLACES.homeSuggestion, zoom: 1 });
  const point = { x: -12, z: 12 }, p = map.worldToScreen(point);
  map.input({ type: "start", touches: [{ id: 1, ...p }], changedTouches: [{ id: 1, ...p }] });
  map.input({ type: "end", touches: [], changedTouches: [{ id: 1, ...p }] });
  assert.equal(clicked.length, 1);
  assert.ok(Math.hypot(clicked[0].x - point.x, clicked[0].z - point.z) < 1e-6);
  assert.equal(map.getSnapshot().target, null);
  const original = map.getSnapshot().camera.gzoom;
  map.input({ type: "wheel", deltaY: -100 });
  assert.ok(map.getSnapshot().camera.gzoom > original);
  const a = { id: 1, x: 80, y: 300 }, b = { id: 2, x: 180, y: 300 };
  map.input({ type: "start", touches: [a, b], changedTouches: [a, b] });
  map.input({ type: "move", touches: [{ ...a, x: 60 }, { ...b, x: 220 }], changedTouches: [] });
  map.input({ type: "end", touches: [], changedTouches: [a, b] });
  assert.equal(clicked.length, 1);
  map.dispose();
});

test("walking continuously avoids house walls and pauses without losing its target", () => {
  const home = { x: -14, z: 10, hut: true, field: true, beds: { crop: "carrot", readyAt: 9999999999 }, animals: { sheep: 1 } };
  const map = scene({ getHome: () => home, getPlayer: () => ({ x: -19, z: 8.9 }) });
  const target = { x: -11, z: 8.9 };
  assert.equal(map.setPlayerTarget({ x: -15.2, z: 8.9 }), false, "cannot walk into the house");
  assert.equal(map.setPlayerTarget(target), true, "route finds a way around the house");
  const initial = map.getSnapshot().player;
  map.pause(); for (let i = 0; i < 5; i++) map.update(.05);
  assert.deepEqual(map.getSnapshot().player, initial);
  assert.deepEqual(map.getSnapshot().target, target);
  map.resume();
  for (let i = 0; i < 150; i++) {
    map.update(.05);
    const p = map.getSnapshot().player;
    assert.equal(Math.abs(p.x - (home.x - 1.2)) < 1.45 && Math.abs(p.z - (home.z - 1.1)) < 1.05, false);
  }
  const final = map.getSnapshot().player;
  assert.ok(Math.hypot(final.x - target.x, final.z - target.z) < .01);
  assert.equal(map.getSnapshot().target, null);
  assert.ok(map.getControls().some(c => c.id === "overview"));
  map.dispose(); assert.equal(map.getSnapshot().chunkBytes, 0);
});

test("arriving behind a house keeps the whole homestead in the mobile camera", () => {
  const home = { x: -14, z: 10, hut: true, field: true };
  const map = scene({ getHome: () => home, getPlayer: () => ({ x: -14, z: 16 }) });
  map.focus({ x: -14, z: 16, zoom: 1.25 });
  for (const [dx, dz] of [[-3.5, -3.2], [3.5, -3.2], [3.5, 3.2], [-3.5, 3.2]]) {
    const point = map.worldToScreen({ x: home.x + dx, z: home.z + dz });
    assert.ok(point.x >= 10 && point.x <= 380, "parcel stays within the 390px viewport");
  }
  const homePixel = map.worldToScreen(home);
  assert.ok(Math.abs(homePixel.x - 195) < 35);
  map.dispose();
});
