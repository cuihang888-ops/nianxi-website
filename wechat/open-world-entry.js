import { createOpenWorldGame } from "../src/open-world/game.js";

export function createGame(context) {
  let pendingCancel = null;
  function requestName({ value = "", maxLength = 12 }) {
    pendingCancel?.();
    return new Promise(resolve => {
      if (typeof wx.showKeyboard !== "function") { resolve(null); return; }
      let finished = false;
      const finish = value => {
        if (finished) return;
        finished = true;
        wx.offKeyboardConfirm?.(confirm); wx.offKeyboardComplete?.(complete);
        pendingCancel = null; wx.hideKeyboard?.({}); resolve(value);
      };
      const confirm = event => finish(typeof event.value === "string" ? event.value.slice(0, maxLength) : null);
      const complete = () => finish(null);
      pendingCancel = () => finish(null);
      wx.onKeyboardConfirm?.(confirm); wx.onKeyboardComplete?.(complete);
      wx.showKeyboard({ defaultValue: value, maxLength, multiple: maxLength > 12, confirmType: "done", fail: () => finish(null) });
    });
  }
  const game = createOpenWorldGame({ ...context, requestName,
    createAudioContext: typeof wx.createWebAudioContext === "function" ? () => wx.createWebAudioContext() : undefined });
  return { ...game, dispose() { pendingCancel?.(); game.dispose(); } };
}
