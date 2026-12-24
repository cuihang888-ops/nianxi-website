import test from 'node:test';
import assert from 'node:assert/strict';
import map from '../modules/ruili-map/data/ruili-map-data.cjs';
import { createMapRoutes, sampleMapCurve, nearestOnMapPath } from '../src/open-world/fusion-bridges.js';

test('the full RuiLi map has traversable bridges on the avenue and Jiegao road', () => {
  const routes = createMapRoutes(map);
  for (const [road, river] of [['ruili-avenue', '南宛河'], ['jiegan-road', '瑞丽江']]) {
    const bridge = routes.bridges.find(b => b.roadId === road && b.riverName === river);
    assert.ok(bridge, road + ' crosses ' + river);
    // Walk the actual bridge deck from one bank to the other, including its ends.
    for (let n = -1; n <= 1.001; n += .05) {
      const x = bridge.x + bridge.ux * bridge.halfLength * n, z = bridge.z + bridge.uz * bridge.halfLength * n;
      const p = routes.collideRivers(x, z, 1.05);
      assert.ok(Math.hypot(p[0] - x, p[1] - z) < 1e-5, road + ' deck stays walkable at ' + n);
    }
    const beside = { x: bridge.x - bridge.uz * (bridge.halfWidth + 3), z: bridge.z + bridge.ux * (bridge.halfWidth + 3) };
    assert.equal(routes.isBridge(beside.x, beside.z, 1.05, bridge.riverId), false);
    const p = routes.collideRivers(beside.x, beside.z, 1.05);
    assert.ok(Math.hypot(p[0] - beside.x, p[1] - beside.z) > 1, 'water next to the bridge stays blocked');
  }
});

test('bridges are deterministic, finite narrow footprints rather than whole-road exemptions', () => {
  const a = createMapRoutes(map), b = createMapRoutes(map);
  assert.deepEqual(a.bridges, b.bridges);
  for (const bridge of a.bridges) {
    assert.ok(bridge.halfWidth <= 3.5);
    assert.ok(bridge.halfLength < 140);
    assert.ok(bridge.polygon.flat().every(Number.isFinite));
  }
  const river = a.riverLines.find(r => r.name === '瑞丽江');
  const [x, z] = river.points[5];
  assert.equal(a.isBridge(x, z), false);
  const p = a.collideRivers(x, z, 1);
  assert.ok(Math.hypot(p[0] - x, p[1] - z) > 20);
});

test('parallel roads and overlapping rivers cannot create a broad water shortcut', () => {
  const routes = createMapRoutes({
    roads: [{ id: 'crossing', level: 'trunk', points: [[0, -20], [0, 20]] }, { id: 'along', level: 'trunk', points: [[-20, 0], [20, 0]] }],
    rivers: [{ id: 'first', width: 8, points: [[-20, 0], [20, 0]] }, { id: 'second', width: 8, points: [[-20, 10], [20, 10]] }],
  });
  assert.equal(routes.bridges.some(b => b.roadId === 'along'), false);
  assert.equal(routes.isBridge(0, 0, 1, 'first'), true);
  assert.equal(routes.isBridge(0, 0, 1, 'second'), false);
  assert.equal(routes.isBridge(10, 0, 1), false);
  assert.ok(Math.abs(routes.collideRivers(10, 0, 1)[1]) > 4);
});

test('curve sampling matches the renderer and rejects invalid coordinates', () => {
  assert.deepEqual(sampleMapCurve([[0, 0], [10, 10]]), [[0, 0], [10, 10]]);
  const curve = sampleMapCurve([[0, 0], [10, 0], [20, 10]]);
  assert.deepEqual(curve.at(-2), [15, 5]);
  assert.deepEqual(curve.at(-1), [20, 10]);
  assert.equal(nearestOnMapPath(4, 2, [[0, 0], [10, 0]]).distance, 2);
  const routes = createMapRoutes(map);
  assert.equal(routes.isBridge(NaN, 0), false);
  assert.throws(() => routes.collideRivers(Infinity, 0), TypeError);
  assert.throws(() => routes.collideRivers(0, 0, -1), TypeError);
  assert.throws(() => sampleMapCurve([[0, NaN], [1, 2]]), TypeError);
  assert.throws(() => createMapRoutes({ roads: [], rivers: [{ width: 0, points: [[0, 0], [1, 1]] }] }), TypeError);
});
