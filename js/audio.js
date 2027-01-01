// Sound effects and rain. All of it is synthesised: only voices are files (player.js).
(() => {
  const CCB = (window.CCB ??= {});
  const { prefs, onPrefs } = CCB;
  let ctx = null;
  let noise = null;
  let rain = null;

  function ready() {
    if (!ctx) {
      ctx = new AudioContext();
      noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One shaped burst of noise.
  function burst({ at = 0, length, type, freq, to = freq, q = 0.7, level, attack = 0.004 }) {
    const t = ctx.currentTime + at;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t, Math.random() * 2);
    source.stop(t + length + 0.02);
  }

  function thud(from, to, length, level) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length * 1.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + length * 1.4);
  }

  const sounds = {
    stamp() {
      thud(125, 38, 0.2, 0.75);
      burst({ length: 0.09, type: 'lowpass', freq: 1500, to: 300, level: 0.6 });
      burst({ at: 0.24, length: 0.12, type: 'bandpass', freq: 900, to: 2200, level: 0.05 });
    },
    // A sheet lifted and set down: a few overlapping crackles.
    paper() {
      for (let i = 0; i < 5; i += 1) {
        burst({ at: i * 0.045 + Math.random() * 0.03, length: 0.09 + Math.random() * 0.1, type: 'bandpass', freq: 2400 + Math.random() * 2600, to: 1500 + Math.random() * 1500, q: 0.9, level: 0.035 + Math.random() * 0.045, attack: 0.02 });
      }
    },
    mark() { burst({ length: 0.13, type: 'bandpass', freq: 3200, to: 4600, q: 2.2, level: 0.05, attack: 0.03 }); },
    // Typebar on paper: a sharp tick, a small body knock, a faint spring ring.
    key() {
      const p = 0.85 + Math.random() * 0.35;
      burst({ length: 0.022, type: 'highpass', freq: 2600 * p, level: 0.16 });
      burst({ at: 0.004, length: 0.05, type: 'bandpass', freq: 780 * p, q: 3, level: 0.2 });
      burst({ at: 0.03, length: 0.05, type: 'bandpass', freq: 4300 * p, q: 9, level: 0.025 });
    },
    // The same key further away, for typing under a voice.
    softKey() { burst({ length: 0.02, type: 'highpass', freq: 2400 + Math.random() * 700, level: 0.045 }); burst({ at: 0.004, length: 0.04, type: 'bandpass', freq: 760, q: 3, level: 0.05 }); },
    carriage() {
      burst({ length: 0.2, type: 'bandpass', freq: 1500, to: 3200, q: 5, level: 0.07, attack: 0.06 });
      const t = ctx.currentTime + 0.16;
      const bell = ctx.createOscillator(); const gain = ctx.createGain();
      bell.frequency.value = 2350;
      gain.gain.setValueAtTime(0.05, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      bell.connect(gain).connect(ctx.destination); bell.start(t); bell.stop(t + 1);
    },
    boom() {
      thud(72, 27, 1.1, 0.8);
      burst({ length: 1.4, type: 'lowpass', freq: 240, to: 50, level: 0.5, attack: 0.02 });
    },
    folder() {
      thud(105, 34, 0.26, 0.9);
      burst({ length: 0.16, type: 'lowpass', freq: 2400, to: 280, level: 0.8 });
      burst({ at: 0.07, length: 0.3, type: 'bandpass', freq: 1900, to: 700, q: 0.7, level: 0.13, attack: 0.03 });
    },
    // Somebody knocks on the office door.
    knock() { for (const [at, l] of [[0, 0.5], [0.17, 0.42], [0.34, 0.55]]) { burst({ at, length: 0.07, type: 'bandpass', freq: 330, to: 170, q: 1.6, level: l }); burst({ at, length: 0.03, type: 'lowpass', freq: 900, level: l * 0.4 }); } },
    door() { burst({ length: 0.5, type: 'bandpass', freq: 420, to: 780, q: 12, level: 0.05, attack: 0.15 }); burst({ at: 0.45, length: 0.12, type: 'lowpass', freq: 500, to: 90, level: 0.5 }); },
    drawer() { burst({ length: 0.34, type: 'bandpass', freq: 500, to: 1100, q: 1.2, level: 0.16, attack: 0.1 }); burst({ at: 0.3, length: 0.07, type: 'lowpass', freq: 700, level: 0.5 }); },
    thunder() { burst({ length: 2.8, type: 'lowpass', freq: 190, to: 40, level: 0.5, attack: 0.25 }); },
    boot() { [180, 240, 360].forEach((f, i) => burst({ at: i * 0.05, length: 0.05, type: 'bandpass', freq: f * 6, q: 18, level: 0.12 })); },
    ring() { for (let i = 0; i < 14; i += 1) { const t = ctx.currentTime + i * 0.055 + (i > 6 ? 0.12 : 0); const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'square'; o.frequency.value = i % 2 ? 880 : 1108; g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.07); } },
    buzz() { for (const at of [0, 0.16]) burst({ at, length: 0.11, type: 'lowpass', freq: 240, level: 0.35, attack: 0.02 }); },
    slam() { thud(160, 30, 0.3, 1); burst({ length: 0.14, type: 'lowpass', freq: 3200, to: 260, level: 0.9 }); },
    good() { [523, 659, 880].forEach((f, i) => { const t = ctx.currentTime + i * 0.08; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.18); }); },
    bad() { [196, 147].forEach((f, i) => { const t = ctx.currentTime + i * 0.14; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.26); }); },
    horn() { const t = ctx.currentTime; for (const f of [87, 110.5]) { const o = ctx.createOscillator(); const g = ctx.createGain(); const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 320; o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.5); g.gain.setValueAtTime(0.16, t + 2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); o.connect(l).connect(g).connect(ctx.destination); o.start(t); o.stop(t + 3.5); } },
    heart() { thud(62, 34, 0.14, 0.8); setTimeout(() => { try { thud(54, 30, 0.14, 0.6); } catch { /* gone */ } }, 190); },
    switch() { burst({ length: 0.025, type: 'highpass', freq: 2500, level: 0.18 }); },
  };

  function playSound(kind, value) {
    if (!prefs.sound) return;
    try { ready(); sounds[kind](value); } catch { /* Sound is optional. */ }
  }

  // Babble: what people sound like while their words appear. Nothing is spoken.
  // Each letter pair becomes one syllable: a buzz at the speaker's pitch pushed
  // through two filters shaped like the vowel. voice: { f: pitch, v: 1 to 5 }.
  const VOWELS = { a: [820, 1250], e: [520, 1900], i: [330, 2300], o: [500, 900], u: [350, 760], y: [400, 2000] };
  const GRAIN = { 1: ['sawtooth', 1.06, 0.085], 2: ['triangle', 1, 0.1], 3: ['sawtooth', 0.97, 0.105], 4: ['triangle', 1.03, 0.12], 5: ['sawtooth', 0.93, 0.125] };
  let bus = null;
  function babble(voice, letters, { lift = 0, far = false } = {}) {
    if (!prefs.sound || !prefs.babble) return;
    try {
      ready();
      if (!bus) { bus = ctx.createDynamicsCompressor(); bus.threshold.value = -22; bus.ratio.value = 5; const up = ctx.createGain(); up.gain.value = 1.5; bus.connect(up).connect(ctx.destination); }
      const [type, bend, length] = GRAIN[voice.v] ?? GRAIN[2];
      const t = ctx.currentTime + 0.005; const c = letters.toLowerCase();
      const vowel = VOWELS[[...c].find((x) => VOWELS[x])] ?? VOWELS[['e', 'a', 'o'][c.charCodeAt(0) % 3]];
      const f = voice.f * (1 + lift) * (0.9 + ((c.charCodeAt(0) * 7) % 20) / 100);
      const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f * bend, t); osc.frequency.linearRampToValueAtTime(f, t + length);
      const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(far ? 0.85 : 0.3, t + 0.014); out.gain.setValueAtTime(far ? 0.85 : 0.3, t + length * 0.55); out.gain.exponentialRampToValueAtTime(0.0001, t + length);
      const size = voice.f > 160 ? 1.14 : 0.96;
      vowel.forEach((freq, i) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = freq * size; b.Q.value = far ? 6 : 5; const g = ctx.createGain(); g.gain.value = i ? 0.5 : 1; osc.connect(b).connect(g).connect(out); });
      const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = far ? 10 : 420; const lg = ctx.createGain(); lg.gain.value = 0.34; osc.connect(low).connect(lg).connect(out);
      if ('stkpcfhx'.includes(c[0])) burst({ length: 0.03, type: 'highpass', freq: 3200, level: 0.03 });
      out.connect(bus); osc.start(t); osc.stop(t + length + 0.02);
    } catch { /* Sound is optional. */ }
  }

  // Low tension hum under the case intro. Returns a function that fades it out.
  function startHum() {
    if (!prefs.sound) return () => {};
    try {
      ready();
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, ctx.currentTime);
      out.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 3);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 170; filter.Q.value = 4;
      const sweep = ctx.createOscillator(); const depth = ctx.createGain();
      sweep.frequency.value = 0.07; depth.gain.value = 70;
      sweep.connect(depth).connect(filter.frequency);
      const parts = [[41.2, 'sawtooth', 0.5], [41.7, 'sawtooth', 0.5], [61.9, 'triangle', 0.45], [65.4, 'sine', 0.22]].map(([freq, type, level]) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.type = type; osc.frequency.value = freq; gain.gain.value = level;
        osc.connect(gain).connect(filter); osc.start();
        return osc;
      });
      sweep.start(); parts.push(sweep);
      filter.connect(out).connect(ctx.destination);
      return () => {
        out.gain.cancelScheduledValues(ctx.currentTime);
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
        parts.forEach((osc) => osc.stop(ctx.currentTime + 2));
      };
    } catch { return () => {}; }
  }

  function setRain() {
    const wanted = prefs.ambience && !document.hidden && ctx;
    if (!wanted) { rain?.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3); return; }
    if (!rain) {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      for (const [type, freq, level] of [['highpass', 3800, 0.16], ['bandpass', 900, 0.3], ['lowpass', 130, 0.8]]) {
        const source = ctx.createBufferSource();
        source.buffer = noise; source.loop = true; source.playbackRate.value = 0.8 + Math.random() * 0.3;
        const filter = ctx.createBiquadFilter();
        filter.type = type; filter.frequency.value = freq;
        const part = ctx.createGain();
        part.gain.value = level;
        source.connect(filter).connect(part).connect(gain);
        source.start(0, Math.random() * 2);
      }
      gain.connect(ctx.destination);
      rain = { gain };
    }
    rain.gain.gain.setTargetAtTime(0.075, ctx.currentTime, 1.2);
  }

  // Browsers only allow sound after the first tap or key press.
  const wake = () => {
    if (!prefs.sound && !prefs.ambience) return;
    try { ready(); setRain(); } catch { /* No audio on this device. */ }
    window.removeEventListener('pointerdown', wake);
    window.removeEventListener('keydown', wake);
  };
  window.addEventListener('pointerdown', wake);
  window.addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', () => { if (ctx) setRain(); });
  onPrefs(() => {
    if (!ctx && prefs.ambience && navigator.userActivation?.hasBeenActive) { try { ready(); } catch { return; } }
    if (ctx) setRain();
  });

  Object.assign(CCB, { playSound, babble, startHum });
})();
