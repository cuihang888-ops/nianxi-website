"use strict";

// Optional client metadata. Economy and home ownership stay in daily-state.
const HATS = ["none", "straw", "knit", "flower", "party", "shell", "scarf", "bell"];
const plain = value => value && typeof value === "object" && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const exact = (value, keys) => plain(value) && Reflect.ownKeys(value).length === keys.length
  && keys.every(key => Object.hasOwn(value, key));
const text = (value, max, nonempty = false) => typeof value === "string" && value.length <= max
  && (!nonempty || value.trim().length > 0) && !/[\x00-\x1f\x7f]/.test(value);
const validPoint = point => exact(point, ["x", "z"]) && Number.isFinite(point.x) && Number.isFinite(point.z)
  && Math.hypot(point.x / 250, point.z / 205) <= 1 + 1e-10;

function validateAppearance(value) {
  return plain(value) && Object.keys(value).length <= 16 && Object.keys(value).every(id =>
    /^sheep-\d{4}$/.test(id) && exact(value[id], ["name", "color", "hat", "mood", "story"])
    && text(value[id].name, 6, true) && text(value[id].story, 80)
    && Number.isInteger(value[id].color) && value[id].color >= 0 && value[id].color < 7
    && HATS.includes(value[id].hat) && Number.isInteger(value[id].mood) && value[id].mood >= 0 && value[id].mood < 6);
}

function validateOpenWorld(value) {
  return exact(value, ["version", "name", "player", "scene", "appearance"])
    && value.version === 1 && text(value.name, 12)
    && validPoint(value.player) && ["map", "pasture", "temple"].includes(value.scene)
    && validateAppearance(value.appearance);
}

function createOpenWorldState() {
  return { version: 1, name: "", player: { x: -14, z: 10 }, scene: "map", appearance: {} };
}

module.exports = { validateOpenWorld, validateAppearance, validPoint, createOpenWorldState };
