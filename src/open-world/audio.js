export function createWorldAudio(createContext) {
  let context = null, enabled = true, voices = new Set();
  function playTone(options = {}) {
    if (!enabled || typeof createContext !== "function") return;
    try {
      if (!context) context = createContext();
      if (context.state === "suspended") context.resume?.();
      const at = context.currentTime, oscillator = context.createOscillator(), gain = context.createGain();
      oscillator.type = options.kind === "woodfish" ? "sine" : "triangle";
      const hz = options.frequency || (options.kind === "woodfish" ? 620 : 440);
      oscillator.frequency.setValueAtTime(hz, at);
      if (options.kind === "woodfish") oscillator.frequency.exponentialRampToValueAtTime(hz * 0.42, at + 0.12);
      const duration = Math.min(2, Math.max(0.06, options.duration || 0.25));
      gain.gain.setValueAtTime(Math.min(0.3, options.gain || 0.12), at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      oscillator.connect(gain); gain.connect(context.destination); voices.add(oscillator);
      oscillator.onended = () => { voices.delete(oscillator); try { oscillator.disconnect(); gain.disconnect(); } catch {} };
      oscillator.start(at); oscillator.stop(at + duration);
    } catch {}
  }
  function pause() { for (const voice of voices) { try { voice.stop(); } catch {} } voices.clear(); try { context?.suspend?.(); } catch {} }
  return { playTone, pause, resume() {}, toggle() { enabled = !enabled; if (!enabled) pause(); return enabled; },
    get enabled() { return enabled; }, dispose() { pause(); try { context?.close?.(); } catch {} context = null; } };
}
