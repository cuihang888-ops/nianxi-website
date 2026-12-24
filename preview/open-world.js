import { createOpenWorldGame } from "../src/open-world/game.js";

const canvas = document.getElementById("game"), status = document.getElementById("status");
const listeners = new Set(), pointers = new Map();
const viewport = () => ({ width: innerWidth, height: innerHeight, pixelRatio: Math.min(devicePixelRatio || 1, 2), safeTop: 0, safeBottom: 0 });
const emit = (type, changedTouches = []) => { for (const callback of listeners) callback({ type, touches: [...pointers.values()], changedTouches }); };
function requestName({ title, value, maxLength }) {
  return new Promise(resolve => {
    const dialog = document.getElementById("name-dialog"), input = document.getElementById("name-input");
    document.getElementById("name-title").textContent = title;
    input.value = value || ""; input.maxLength = maxLength;
    const finish = result => { dialog.hidden = true; resolve(result); };
    document.getElementById("name-save").onclick = () => finish(input.value);
    document.getElementById("name-cancel").onclick = () => finish(null);
    input.onkeydown = event => { if (event.key === "Enter") finish(input.value); if (event.key === "Escape") finish(null); };
    dialog.hidden = false; input.focus(); input.select();
  });
}
let game, frame = null, last = null;
function fail(error) { status.hidden = false; status.textContent = "暂时无法进入安和里，请刷新重试。"; console.error(error); if (frame !== null) cancelAnimationFrame(frame); frame = null; }
function loop(timestamp) {
  frame = null; if (document.hidden) return;
  try { game.update(last === null ? 0 : Math.min(0.05, (timestamp - last) / 1000)); last = timestamp; game.render(); frame = requestAnimationFrame(loop); } catch (error) { fail(error); }
}
try {
  game = createOpenWorldGame({ canvas, viewport: viewport(), now: Date.now,
    platform: { storage: { getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) } },
    createOverlayCanvas: () => document.createElement("canvas"), input: { subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); } },
    requestName, createAudioContext: () => new (window.AudioContext || window.webkitAudioContext)(),
  });
  status.hidden = true; frame = requestAnimationFrame(loop);
  if (new URLSearchParams(location.search).get("test") === "1") window.__anheli = game;
} catch (error) { fail(error); }
canvas.addEventListener("pointerdown", event => { if (!game || event.button > 0) return; canvas.setPointerCapture(event.pointerId); const p = { id: event.pointerId, x: event.clientX, y: event.clientY }; pointers.set(p.id, p); emit("start", [p]); });
canvas.addEventListener("pointermove", event => { if (!pointers.has(event.pointerId)) return; const p = { id: event.pointerId, x: event.clientX, y: event.clientY }; pointers.set(p.id, p); emit("move", [p]); });
canvas.addEventListener("pointerup", event => { if (!pointers.has(event.pointerId)) return; pointers.delete(event.pointerId); emit("end", [{ id: event.pointerId, x: event.clientX, y: event.clientY }]); });
function cancelInput() { pointers.clear(); emit("cancel"); }
canvas.addEventListener("pointercancel", cancelInput); canvas.addEventListener("lostpointercapture", event => { if (pointers.has(event.pointerId)) cancelInput(); });
canvas.addEventListener("wheel", event => { event.preventDefault(); emit("wheel", []); game?.input({ type: "wheel", deltaY: event.deltaY }); }, { passive: false });
addEventListener("blur", cancelInput);
addEventListener("resize", () => { cancelInput(); game?.resize(viewport()); });
document.addEventListener("visibilitychange", () => { cancelInput(); last = null;
  if (document.hidden) { if (frame !== null) cancelAnimationFrame(frame); frame = null; game?.pause(); }
  else { game?.resume(); if (game && frame === null) frame = requestAnimationFrame(loop); }
});
addEventListener("pagehide", event => { cancelInput(); if (frame !== null) cancelAnimationFrame(frame); frame = null; if (event.persisted) game?.pause(); else game?.dispose(); });
addEventListener("pageshow", event => { if (event.persisted && game) { last = null; game.resume(); frame = requestAnimationFrame(loop); } });
