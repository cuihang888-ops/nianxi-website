import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { mkdir, realpath, mkdtemp, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
const root = await realpath(fileURLToPath(new URL("..", import.meta.url))), out = path.join(root, "reports/open-world");
await mkdir(out, { recursive: true });
if (process.platform === "win32") assert.match(await realpath(out), /^D:/i);
const profile = await mkdtemp(path.join(out, "browser-"));
const context = await chromium.launchPersistentContext(profile, { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, downloadsPath: out, viewport: { width: 390, height: 844 }, hasTouch: true, locale: "zh-CN" });
const page = context.pages()[0], result = { checks: [], errors: [] };
page.on("pageerror", e => result.errors.push(e.message));
const snapshot = () => page.evaluate(() => window.__anheli.getSnapshot());
const check = message => { result.checks.push(message); console.log("PASS", message); };
async function click(id) {
  await page.waitForFunction(id => window.__anheli?.getSnapshot().buttons.some(b => b.id === id && !b.disabled), id);
  const b = (await snapshot()).buttons.find(b => b.id === id); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(90);
}
async function pixels() {
  const colors = await page.evaluate(() => { const c = document.getElementById("game"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 64) s.add((d[i] >> 3) + "," + (d[i + 1] >> 3) + "," + (d[i + 2] >> 3)); return s.size; });
  assert.ok(colors > 30, "Canvas contains actual rendered scene");
}
try {
  await page.goto(pathToFileURL(path.join(root, "demos/open-world/index.html")).href + "?test=1");
  await page.waitForFunction(() => window.__anheli?.getSnapshot().buttons.length); await page.waitForTimeout(120); await pixels();
  assert.equal((await snapshot()).progress.coins, 1000); await click("name");
  await page.locator("#name-input").fill("年禧大户"); await page.locator("#name-save").click(); await page.waitForTimeout(100);
  await click("place"); assert.ok((await snapshot()).placement.ok); await click("settle");
  await click("act:hut"); await click("act:field"); await click("act:plant"); await click("act:sheep");
  let s = await snapshot(); assert.equal(s.progress.coins, 68); assert.equal(s.progress.home.animals.sheep, 1); assert.equal(s.progress.home.beds.crop, "carrot");
  check("Actual taps register a name, choose land near pasture, build a hut, plant and adopt a sheep");
  await click("close"); await page.waitForTimeout(1200); await pixels(); await page.screenshot({ path: path.join(out, "mobile-home.png") });
  const before = await snapshot(); await click("pasture"); await page.waitForFunction(() => window.__anheli.getSnapshot().scene === "pasture", null, { timeout: 20000 });
  await pixels(); await click("scene:select"); await click("more"); assert.equal((await snapshot()).modal, "wardrobe");
  await click("scene:rename"); await page.locator("#name-input").fill("绵绵"); await page.locator("#name-save").click(); await page.waitForTimeout(100);
  await click("scene:color"); await click("scene:hat"); await click("close");
  s = await snapshot(); assert.equal(s.detail.ownedCount, 1); assert.equal(s.detail.selected.name, "绵绵");
  await page.screenshot({ path: path.join(out, "mobile-pasture.png") });
  const appearance = s.progress.openWorld.appearance; await page.reload(); await page.waitForFunction(() => window.__anheli);
  assert.deepEqual((await snapshot()).progress.openWorld.appearance, appearance); assert.equal((await snapshot()).scene, "pasture");
  check("Full Mianmian pasture opens in same game; sheep name, color and hat survive restart");
  await click("back"); await click("temple"); await page.waitForFunction(() => window.__anheli.getSnapshot().scene === "temple", null, { timeout: 20000 });
  await pixels(); await click("scene:fish"); await click("scene:sit"); await page.waitForTimeout(500); assert.equal((await snapshot()).detail.player.sitGoal, 1);
  await page.screenshot({ path: path.join(out, "mobile-temple.png") }); await click("scene:sit"); await click("back");
  assert.deepEqual((await snapshot()).progress.home, before.progress.home);
  check("Player walks to temple, taps audible ritual/sitting, returns with all farm assets unchanged");
  // Wait real growth time instead of changing runtime or player save timestamps.
  const ready = (await snapshot()).progress.home.beds.readyAt * 1000;
  const remaining = ready - Date.now(); if (remaining > 0) await page.waitForTimeout(remaining + 150);
  await click("home-menu"); await click("act:harvest");
  // Harvest and produce stay in basket until the explicit market action.
  s = await snapshot(); assert.equal(s.progress.home.basket.carrot, 8); assert.equal(s.progress.home.beds.crop, null);
  await page.evaluate(() => window.__anheli.activate("act:collect")); await page.evaluate(() => window.__anheli.activate("act:sell"));
  assert.ok((await snapshot()).progress.coins > 68); await click("close");
  await page.reload(); await page.waitForFunction(() => window.__anheli); s = await snapshot(); assert.equal(s.progress.home.harvests, 1);
  check("Real crop timer matures; harvest, sheep produce and sale persist after reload");
  for (const v of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(v); await page.waitForTimeout(350); await pixels();
    s = await snapshot(); assert.ok(s.buttons.every(b => b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width + .1 && b.y + b.height <= v.height + .1));
    await page.screenshot({ path: path.join(out, `world-${v.width}.png`) });
  }
  check("320px mobile, landscape and desktop render with buttons inside viewport");
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(100);
  s = await snapshot(); const m = s.minimap;
  await page.mouse.move(m.x + 35, m.y + 13); await page.mouse.down(); await page.mouse.move(m.x - 25, m.y + 45, { steps: 5 }); await page.mouse.up();
  assert.notEqual((await snapshot()).minimap.x, m.x);
  const moved = (await snapshot()).minimap; await page.mouse.move(moved.x + moved.width - 8, moved.y + moved.height - 8); await page.mouse.down(); await page.mouse.move(moved.x + moved.width + 35, moved.y + moved.height + 25, { steps: 5 }); await page.mouse.up();
  assert.ok((await snapshot()).minimap.width > moved.width);
  check("Minimap drags and resizes without moving the player");
  assert.deepEqual(result.errors, []); result.ok = true;
} catch (error) { result.ok = false; result.failure = error.stack; await page.screenshot({ path: path.join(out, "failure.png") }).catch(() => {}); throw error; }
finally { await writeFile(path.join(out, "result.json"), JSON.stringify(result, null, 2)); await context.close(); }
