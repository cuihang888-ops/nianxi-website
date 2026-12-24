import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Economy = require("../wechat/vendor/preview-economy.cjs");
const Village = require("../wechat/vendor/shared-village.cjs");
const vendor = new URL("../wechat/vendor/", import.meta.url);

test("sample sheep label uses the host canvas without a browser document", () => {
  const context = vm.createContext({ exports: {}, console, require: () => Economy });
  vm.runInContext(fs.readFileSync(new URL("threejs-miniprogram.cjs", vendor), "utf8"), context);
  vm.runInContext("class Canvas {}; this.THREE = exports.createScopedThreejs(new Canvas()); this.module = { exports: {} };", context);
  vm.runInContext(fs.readFileSync(new URL("dam-world.cjs", vendor), "utf8"), context);
  const damWorld = context.module.exports;
  context.module = { exports: {} };
  context.require = () => Village;
  vm.runInContext(fs.readFileSync(new URL("ruili-scene.cjs", vendor), "utf8"), context);
  const labels = [];
  const canvas = { getContext: () => ({ clearRect() {}, fillRect() {}, fillText(text) { labels.push(text); } }) };
  let calls = 0;
  const world = context.module.exports.createRuiliScene(context.THREE, damWorld, {
    createCanvas() { calls++; return canvas; },
  });
  const sprites = [];
  world.scene.traverse(object => { if (object.isSprite) sprites.push(object); });
  assert.equal(context.document, undefined);
  assert.equal(calls, 1);
  assert.equal(sprites.length, 1);
  assert.equal(sprites[0].material.map.image, canvas);
  assert.equal(canvas.width, 512);
  assert.equal(canvas.height, 128);
  assert.ok(labels.includes(world.getDecorationApi().sampleSheep.getState().name));
  const version = sprites[0].material.map.version;
  world.getDecorationApi().sampleSheep.setName("Cloud");
  assert.ok(labels.includes("Cloud"));
  assert.ok(sprites[0].material.map.version > version);
});
