// audio.js — tiny WebAudio bleeps, synthesized, no audio files.
let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

/** Play one short tone. */
export function blip(freq, seconds = 0.09, type = "sine", gain = 0.12, when = 0) {
  if (muted) return;
  try {
    const ac = audioCtx();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ac.currentTime + when;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  } catch {
    // Audio is decoration; a blocked context must never break the game.
  }
}

export const sfx = {
  step() { blip(520, 0.09, "triangle", 0.12); blip(780, 0.12, "triangle", 0.1, 0.07); },
  warmer() { blip(660, 0.08, "sine", 0.12); blip(880, 0.1, "sine", 0.12, 0.06); },
  colder() { blip(300, 0.14, "sine", 0.1); },
  bad() { blip(180, 0.16, "square", 0.06); },
  hint() { blip(440, 0.08, "sine", 0.1); blip(587, 0.08, "sine", 0.1, 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.16, "triangle", 0.12, i * 0.09)); },
  lose() { [392, 330, 262].forEach((f, i) => blip(f, 0.18, "sine", 0.1, i * 0.11)); },
  tick() { blip(980, 0.04, "sine", 0.05); },
};
