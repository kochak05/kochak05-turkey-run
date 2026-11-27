// Tiny WebAudio sound effects, synthesised with oscillators — no audio files, no network.
// Created lazily on the first user gesture, so browsers' autoplay rules are respected.
export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(); osc.stop(c.currentTime + dur);
    } catch { /* sound is decoration; never break the game */ }
  }

  return {
    /** Call from a user gesture so the context is allowed to start. */
    unlock() { ensure(); },
    corn() { tone(880, 0.09, 'sine', 0.12, 1320); },
    gold() { tone(660, 0.12, 'sine', 0.14, 990); tone(990, 0.16, 'sine', 0.1, 1480); },
    feather() { tone(520, 0.2, 'triangle', 0.14, 1040); },
    jump() { tone(300, 0.12, 'square', 0.05, 520); },
    hit() {
      // A gobble-ish burst: three quick low honks.
      tone(180, 0.1, 'sawtooth', 0.16, 120);
      setTimeout(() => tone(160, 0.1, 'sawtooth', 0.16, 110), 90);
      setTimeout(() => tone(140, 0.14, 'sawtooth', 0.16, 90), 180);
    },
    escaped() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.14), i * 110));
    },
  };
}
