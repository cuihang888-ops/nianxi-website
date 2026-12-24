/** Geometry shared by the world renderer, river collision and route planning.
 * Coordinates stay in map units; bridges only open the river they cross. */
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const cross = (ax, az, bx, bz) => ax * bz - az * bx;

export function sampleMapCurve(points, subdivisions = 16) {
  if (!Array.isArray(points) || points.length < 2 || !points.every(p => Array.isArray(p) && finite(p[0]) && finite(p[1]))) {
    throw new TypeError('A map path needs at least two finite coordinate pairs');
  }
  if (!Number.isInteger(subdivisions) || subdivisions < 1 || subdivisions > 128) throw new TypeError('Invalid map curve subdivisions');
  const result = [points[0].slice(0, 2)];
  let from = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const c = points[i], to = [(c[0] + points[i + 1][0]) / 2, (c[1] + points[i + 1][1]) / 2];
    for (let j = 1; j <= subdivisions; j++) {
      const t = j / subdivisions, a = 1 - t;
      result.push([a * a * from[0] + 2 * a * t * c[0] + t * t * to[0], a * a * from[1] + 2 * a * t * c[1] + t * t * to[1]]);
    }
    from = to;
  }
  result.push(points.at(-1).slice(0, 2));
  return result;
}

export function nearestOnMapPath(x, z, points) {
  if (!finite(x) || !finite(z)) throw new TypeError('Map coordinates must be finite');
  let best = { x, z, distance: Infinity, segment: -1 };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const nx = a[0] + t * dx, nz = a[1] + t * dz, distance = Math.hypot(x - nx, z - nz);
    if (distance < best.distance) best = { x: nx, z: nz, distance, segment: i - 1 };
  }
  return best;
}

function crossing(a, b, c, d) {
  const ax = b[0] - a[0], az = b[1] - a[1], bx = d[0] - c[0], bz = d[1] - c[1];
  const al = Math.hypot(ax, az), bl = Math.hypot(bx, bz), denominator = cross(ax, az, bx, bz);
  if (!al || !bl || Math.abs(denominator) < 1e-8) return null;
  const sine = Math.abs(denominator) / (al * bl);
  // A road following the river is not a broad crossing permission.
  if (sine < .22) return null;
  const dx = c[0] - a[0], dz = c[1] - a[1];
  const t = cross(dx, dz, bx, bz) / denominator, u = cross(dx, dz, ax, az) / denominator;
  if (t < -1e-8 || t > 1 + 1e-8 || u < -1e-8 || u > 1 + 1e-8) return null;
  return { x: a[0] + t * ax, z: a[1] + t * az, ux: ax / al, uz: az / al, sine };
}

function bridgeContains(bridge, x, z, radius = 0) {
  const dx = x - bridge.x, dz = z - bridge.z;
  const along = dx * bridge.ux + dz * bridge.uz, across = dx * -bridge.uz + dz * bridge.ux;
  return Math.abs(along) <= bridge.halfLength - radius && Math.abs(across) <= bridge.halfWidth - radius;
}

export function createMapRoutes(map) {
  if (!map || !Array.isArray(map.rivers) || !Array.isArray(map.roads)) throw new TypeError('Map roads and rivers are required');
  const riverLines = map.rivers.map((r, index) => {
    if (!finite(r.width) || r.width <= 0) throw new TypeError('River width must be positive and finite');
    return { id: r.id || 'river-' + index, name: r.name || '', points: sampleMapCurve(r.points), width: Math.max(1.2, r.width * .92) };
  });
  const roadLines = map.roads.map((r, index) => ({ id: r.id || 'road-' + index, name: r.name || '', points: sampleMapCurve(r.points), width: r.level === 'trunk' ? 7 : 4.4 }));
  const bridges = [];
  for (const road of roadLines) for (const river of riverLines) {
    for (let i = 1; i < road.points.length; i++) for (let j = 1; j < river.points.length; j++) {
      const hit = crossing(road.points[i - 1], road.points[i], river.points[j - 1], river.points[j]);
      if (!hit || bridges.some(b => b.roadId === road.id && b.riverId === river.id && Math.hypot(b.x - hit.x, b.z - hit.z) < 3)) continue;
      const bridge = { ...hit, id: road.id + '::' + river.id + '::' + Math.round(hit.x * 100) + ',' + Math.round(hit.z * 100),
        roadId: road.id, riverId: river.id, roadName: road.name, riverName: river.name,
        halfLength: river.width / (2 * hit.sine) + 4, halfWidth: road.width / 2 };
      bridge.polygon = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [bridge.x + bridge.ux * a * bridge.halfLength - bridge.uz * b * bridge.halfWidth, bridge.z + bridge.uz * a * bridge.halfLength + bridge.ux * b * bridge.halfWidth]);
      bridge.start = { x: bridge.x - bridge.ux * bridge.halfLength, z: bridge.z - bridge.uz * bridge.halfLength };
      bridge.end = { x: bridge.x + bridge.ux * bridge.halfLength, z: bridge.z + bridge.uz * bridge.halfLength };
      bridges.push(bridge);
    }
  }
  function isBridge(x, z, radius = 0, riverId = null) {
    if (!finite(x) || !finite(z) || !finite(radius) || radius < 0) return false;
    return bridges.some(b => (!riverId || b.riverId === riverId) && bridgeContains(b, x, z, radius));
  }
  function collideRivers(x, z, radius = .9) {
    if (!finite(x) || !finite(z) || !finite(radius) || radius < 0) throw new TypeError('River collision needs finite coordinates and a nonnegative radius');
    for (const river of riverLines) {
      if (isBridge(x, z, radius, river.id)) continue;
      const nearest = nearestOnMapPath(x, z, river.points), reach = river.width / 2 + radius;
      if (nearest.distance >= reach) continue;
      let dx = x - nearest.x, dz = z - nearest.z, d = nearest.distance;
      if (d < 1e-8) {
        const a = river.points[nearest.segment], b = river.points[nearest.segment + 1];
        dx = -(b[1] - a[1]); dz = b[0] - a[0]; d = Math.hypot(dx, dz) || 1;
      }
      x = nearest.x + dx / d * reach; z = nearest.z + dz / d * reach;
    }
    return [x, z];
  }
  return { riverLines, roadLines, bridges, isBridge, collideRivers };
}
