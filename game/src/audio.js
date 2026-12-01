// Tiny synthesized sound effects with WebAudio — no audio files, no network.
// Each effect is a short oscillator blip (or two), created lazily on the first
// user gesture so browsers allow the AudioContext.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        context = new Ctor();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, gain, when, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain || 0.12, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    plant() { tone(420, 0.12, 'triangle', 0.12, 0, 640); },
    water() {
      tone(900, 0.18, 'sine', 0.05, 0, 500);
      tone(1200, 0.14, 'sine', 0.04, 0.08, 700);
    },
    harvest() {
      tone(660, 0.1, 'triangle', 0.12);
      tone(880, 0.14, 'triangle', 0.12, 0.08);
    },
    coin() {
      tone(1320, 0.09, 'sine', 0.1);
      tone(1760, 0.16, 'sine', 0.1, 0.07);
    },
    error() { tone(180, 0.16, 'square', 0.06, 0, 120); },
    day() {
      tone(523, 0.12, 'triangle', 0.1);
      tone(659, 0.12, 'triangle', 0.1, 0.1);
      tone(784, 0.2, 'triangle', 0.1, 0.2);
    },
    festival() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.11));
    },
  };
}
