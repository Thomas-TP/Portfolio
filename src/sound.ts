let context: AudioContext | undefined;
export function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Private storage can be disabled. */
  }
}
export const sound = { on: true };
try {
  sound.on = localStorage.getItem("sound") !== "off";
} catch {
  /* Keep the default. */
}
export function note(hz: number, duration = 0.14, gain = 0.046, delay = 0) {
  if (!sound.on || !window.AudioContext) return;
  const ctx = (context ??= new AudioContext());
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  const t = ctx.currentTime + delay;
  for (const [multiple, level] of [
    [1, 1],
    [2.01, 0.12],
    [3.03, 0.045],
  ]) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.frequency.setValueAtTime(hz * multiple * 1.035, t);
    osc.frequency.exponentialRampToValueAtTime(hz * multiple, t + 0.04);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(gain * level, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    osc.connect(env).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }
}
export function signature() {
  [392, 587.33, 783.99].forEach((pitch, i) => note(pitch, 0.52, 0.04, i * 0.085));
}
export function tap() {
  note(280, 0.12, 0.05);
  if (matchMedia("(pointer:coarse)").matches) navigator.vibrate?.(7);
}
