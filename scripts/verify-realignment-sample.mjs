import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = await realpath(fileURLToPath(new URL("..", import.meta.url)));
if (process.platform === "win32" && !/^d:/i.test(root)) throw new Error("Acceptance outputs must stay on D:");
const label = process.env.ANHELI_TRIAL_RUN || "realignment-sample-check";
assert.match(label, /^[a-z0-9][a-z0-9-]{0,79}$/i);
const reportRoot = path.join(root, "reports", label);
const profileRoot = path.join(root, "reports", "minigame-browser-profile");
for (const folder of [reportRoot, profileRoot]) {
  await mkdir(folder, { recursive: true });
  if (process.platform === "win32" && !/^d:/i.test(await realpath(folder))) throw new Error("Report directory resolves outside D:");
}
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
assert.ok(existsSync(executablePath), "Installed Chrome is available");
const baseUrl = process.env.ANHELI_TRIAL_URL || "http://127.0.0.1:5180/?test=1";
const visualOnly = process.env.ANHELI_REALIGNMENT_VISUAL_ONLY === "1";
const results = { url: baseUrl, startedAt: new Date().toISOString(), checks: [], screenshots: [], errors: [] };
const day = Date.parse("2026-11-16T12:00:00+08:00");
const night = Date.parse("2026-11-16T22:00:00+08:00");
let context, page, caseLabel, fakeNow = day;
const check = message => { results.checks.push(`${caseLabel}: ${message}`); console.log(`PASS ${caseLabel}: ${message}`); };
const snapshot = () => page.evaluate(() => {
  const state = window.__trial.getState();
  return { coins: state.coins, home: state.home };
});
const sheepState = () => page.evaluate(() => window.__trial.getWorld().getDecorationApi().sampleSheep.getState());

async function click(id) {
  await page.waitForFunction(value => window.__trial.ui.getHitRects().some(r => r.id === value && r.enabled !== false), id);
  const rect = await page.evaluate(value => window.__trial.ui.getHitRects().find(r => r.id === value), id);
  assert.ok(rect.w >= 12 && rect.h >= 12, `${caseLabel}: ${id} has a usable target`);
  assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= page.viewportSize().width + 0.1
    && rect.y + rect.h <= page.viewportSize().height + 0.1, `${caseLabel}: ${id} fits the viewport`);
  await page.mouse.click(rect.x + rect.w / 2, rect.y + rect.h / 2);
  await page.waitForTimeout(100);
}

async function action(text) {
  await page.waitForFunction(value => window.__trial.ui.getActionLabel().includes(value), text);
  await click("action");
}

async function scene(index) {
  for (let count = 0; count < 7 && await page.evaluate(() => window.__trial.getActive()) !== index; count++) await click("next-scene");
  assert.equal(await page.evaluate(() => window.__trial.getActive()), index);
}

async function locate(point) {
  await page.evaluate(value => window.__trial.getWorld().debugSetPlayer(value.x, value.z), point);
  await page.waitForTimeout(150);
}

async function anchor(name) {
  const point = await page.evaluate(value => window.__trial.getWorld().getInterior().anchors[value], name);
  assert.ok(point, `Interior anchor ${name} exists`);
  await locate(point);
}

async function enterTemple() {
  await locate(await page.evaluate(() => window.__trial.getWorld().getTempleSite().entryAnchor));
  await action("进大殿");
  await page.waitForFunction(() => window.__trial.getWorld().isInteriorActive());
}

async function leaveTemple() {
  await anchor("exit");
  await action("出寺");
  await page.waitForFunction(() => !window.__trial.getWorld().isInteriorActive());
  const position = await page.evaluate(() => window.__trial.getWorld().getPlayerPos());
  assert.ok(position.x < 250, "Exit returns to the outdoor map");
}

async function visual(name) {
  await page.waitForTimeout(180);
  const stats = await page.evaluate(() => {
    const source = document.querySelector("#game"), trial = window.__trial;
    trial.game.render();
    const copy = document.createElement("canvas"); copy.width = 96; copy.height = 72;
    const ctx = copy.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(source, source.width * 0.08, source.height * 0.18, source.width * 0.84, source.height * 0.56, 0, 0, 96, 72);
    const pixels = ctx.getImageData(0, 0, 96, 72).data, colors = new Set();
    let opaque = 0, lit = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] > 200) opaque++;
      if (pixels[index] + pixels[index + 1] + pixels[index + 2] > 10) lit++;
      colors.add([pixels[index] >> 2, pixels[index + 1] >> 2, pixels[index + 2] >> 2].join(","));
    }
    return { colors: colors.size, opaque, lit, samples: pixels.length / 4,
      width: source.width, height: source.height, expectedWidth: Math.round(innerWidth * Math.min(devicePixelRatio, 2)),
      expectedHeight: Math.round(innerHeight * Math.min(devicePixelRatio, 2)),
      badRects: trial.ui.getHitRects().filter(r => r.x < 0 || r.y < 0 || r.x + r.w > innerWidth + 0.1 || r.y + r.h > innerHeight + 0.1) };
  });
  assert.ok(stats.colors >= 8 && stats.opaque > stats.samples * 0.95 && stats.lit > stats.samples * 0.5,
    `${caseLabel}/${name}: rendered world is nonblank (${JSON.stringify(stats)})`);
  assert.deepEqual(stats.badRects, [], `${caseLabel}/${name}: controls fit the viewport`);
  assert.equal(stats.width, stats.expectedWidth); assert.equal(stats.height, stats.expectedHeight);
  const filename = path.join(reportRoot, `${caseLabel}-${name}.png`);
  await page.screenshot({ path: filename });
  results.screenshots.push({ label: `${caseLabel}-${name}`, filename, stats });
}

async function inspectSheep() {
  const original = await sheepState(), before = await snapshot();
  await locate({ x: original.x + 5.5, z: original.z });
  await page.waitForFunction(initial => {
    const sheep = window.__trial.getWorld().getDecorationApi().sampleSheep.getState();
    return Math.hypot(sheep.x - initial.x, sheep.z - initial.z) > 0.25;
  }, original);
  check("sample sheep moves toward the nearby player");
  const current = await sheepState();
  await locate({ x: current.x + 2.8, z: current.z });
  await visual("pasture-day");
  for (const [category, choice, key, expected] of [["rename", "云朵", "name", "云朵"], ["color", "white", "color", "white"], ["accessory", "hat", "accessory", "hat"]]) {
    await action("拾掇");
    await click(`ch:${category}`);
    await visual(`sheep-${category}-menu`);
    await click(`ch:${choice}`);
    assert.equal((await sheepState())[key], expected);
  }
  assert.ok(await page.evaluate(() => {
    let labels = 0;
    window.__trial.getWorld().scene.traverse(object => { if (object.isSprite && object.material?.map?.image) labels++; });
    return labels > 0;
  }), "The sample sheep label has a canvas texture");
  assert.deepEqual(await snapshot(), before, "Sample customization does not alter owned assets or coins");
  await visual("sheep-customized");
  check("real clicks customize sample name, color and accessory without changing owned assets");
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(() => !!window.__trial);
  await scene(3);
  const reset = await sheepState();
  assert.deepEqual({ name: reset.name, color: reset.color, accessory: reset.accessory },
    { name: original.name, color: original.color, accessory: original.accessory }, "Sample appearance resets on reload as documented");
  assert.deepEqual(await snapshot(), before);
  check("reload resets only the nonpersistent sample appearance");
}

async function inspectTemple() {
  const before = await snapshot();
  await enterTemple();
  await visual("temple-entry-day");
  await anchor("sit"); await action("静坐");
  await page.waitForFunction(() => window.__trial.getWorld().isResting());
  fakeNow += 60_000; await page.clock.setFixedTime(fakeNow);
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isResting()), true, "Temple sitting has no automatic timeout");
  await visual("temple-sitting");
  await action("起身");
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isResting()), false);
  await anchor("worship"); await action("跪拜");
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isKneeling()), true);
  fakeNow += 1200; await page.clock.setFixedTime(fakeNow);
  await page.waitForFunction(() => window.__trial.ui.getActionLabel().includes("再拜一次"));
  await action("再拜一次");
  fakeNow += 1200; await page.clock.setFixedTime(fakeNow);
  await page.waitForFunction(() => window.__trial.ui.getActionLabel().includes("再拜一次"));
  await anchor("exit");
  await page.waitForFunction(() => !window.__trial.getWorld().isKneeling());
  await anchor("pray"); await action("许个心愿");
  await visual("temple-wish-menu");
  await click("ch:1");
  assert.equal(await page.evaluate(() => window.__trial.getWorld().getPrayerPose()), 1);
  fakeNow += 2800; await page.clock.setFixedTime(fakeNow);
  await page.waitForFunction(() => window.__trial.getWorld().getPrayerPose() === 0);
  await anchor("beads"); await action("盘佛珠");
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isBeadsHeld()), true);
  await action("第 0 颗");
  await page.waitForFunction(() => window.__trial.ui.getActionLabel().includes("第 1 颗"));
  const beadRotation = await page.evaluate(() => window.__trial.getWorld().scene.getObjectByName("player:beads").rotation.z);
  await action("第 1 颗");
  await page.waitForFunction(initial => window.__trial.getWorld().scene.getObjectByName("player:beads").rotation.z !== initial, beadRotation);
  await visual("temple-beads");
  await anchor("fish");
  await page.waitForFunction(() => !window.__trial.getWorld().isBeadsHeld());
  await page.evaluate(() => {
    const fx = window.__trial.getWorld().getDecorationApi().templeFx, strike = fx.strikeFish;
    window.__fishStrikes = 0;
    fx.strikeFish = function (...args) { window.__fishStrikes++; return strike.apply(this, args); };
  });
  await action("敲木鱼"); await action("敲木鱼");
  assert.equal(await page.evaluate(() => window.__fishStrikes), 2, "Each real fish click reaches the animation hook once");
  await visual("temple-wooden-fish");
  await leaveTemple();
  assert.deepEqual(await snapshot(), before, "Temple actions do not change coins or owned assets");
  check("entry, indefinite sitting, standing, repeated bows, wishes, beads, fish and exit work by real clicks");
}

async function inspectLifecycle() {
  await enterTemple(); await anchor("sit"); await action("静坐");
  await scene(4); await scene(3);
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isInteriorActive()), false);
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isResting()), false);
  await enterTemple(); await anchor("beads"); await action("盘佛珠");
  await page.evaluate(() => { window.__trial.pause(); window.__trial.resume(); });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isInteriorActive()), false);
  assert.equal(await page.evaluate(() => window.__trial.getWorld().isBeadsHeld()), false);
  await enterTemple(); await leaveTemple();
  check("scene changes and pause/resume clear interior poses and permit another complete visit");
}

try {
  for (const renderer of ["modern", "wechat"]) {
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 844, height: 390 }].filter(value => !visualOnly || value.width !== 1280)) {
      caseLabel = `${renderer}-${viewport.width}x${viewport.height}`;
      const profile = await mkdtemp(path.join(profileRoot, `${caseLabel}-`));
      context = await chromium.launchPersistentContext(profile, {
        executablePath, headless: true, viewport, deviceScaleFactor: viewport.width === 1280 ? 1 : 2,
        locale: "zh-CN", timezoneId: "Asia/Shanghai", downloadsPath: reportRoot,
        args: ["--disable-dev-shm-usage", "--disable-background-timer-throttling"],
      });
      page = context.pages()[0] || await context.newPage(); page.setDefaultTimeout(15_000);
      page.on("pageerror", error => results.errors.push({ case: caseLabel, type: "pageerror", message: error.message }));
      page.on("console", message => { if (message.type() === "error") results.errors.push({ case: caseLabel, type: "console", message: message.text() }); });
      fakeNow = day; await page.clock.setFixedTime(fakeNow);
      const url = new URL(baseUrl); url.searchParams.set("test", "1");
      if (renderer === "wechat") url.searchParams.set("renderer", "wechat"); else url.searchParams.delete("renderer");
      await page.goto(url.href, { waitUntil: "networkidle" });
      await page.waitForFunction(() => !!window.__trial);
      await scene(3);
      if (visualOnly) {
        await enterTemple();
        await page.waitForTimeout(3000);
        await visual("temple-entry-day");
        fakeNow = night; await page.clock.setFixedTime(fakeNow);
        await page.waitForTimeout(250);
        await visual("temple-interior-night");
        await leaveTemple();
        check("phone temple entrance renders in day and night");
        await context.close(); context = null;
        continue;
      }
      await inspectSheep();
      await inspectTemple();
      await inspectLifecycle();
      fakeNow = night; await page.clock.setFixedTime(fakeNow);
      await page.waitForTimeout(200);
      await locate({ x: 105, z: -6 });
      await visual("temple-exterior-night");
      await enterTemple(); await visual("temple-interior-night"); await leaveTemple();
      const sheep = await sheepState(); await locate({ x: sheep.x + 3, z: sheep.z });
      await visual("pasture-night");
      check("day and night scenes render with all visible controls inside viewport");
      await context.close(); context = null;
    }
  }
  assert.deepEqual(results.errors, [], "No browser JavaScript or console errors");
  results.ok = true;
} catch (error) {
  results.ok = false; results.failure = { case: caseLabel, message: error.message, stack: error.stack };
  try {
    results.failure.runtime = await page.evaluate(() => ({ active: window.__trial?.getActive(),
      action: window.__trial?.ui.getActionLabel(), controls: window.__trial?.ui.getHitRects(),
      player: window.__trial?.getWorld().getPlayerPos?.(), interior: window.__trial?.getWorld().isInteriorActive?.() }));
    await page.screenshot({ path: path.join(reportRoot, "failure.png") });
  } catch {}
  throw error;
} finally {
  results.finishedAt = new Date().toISOString();
  await writeFile(path.join(reportRoot, "result.json"), JSON.stringify(results, null, 2));
  await context?.close();
}
