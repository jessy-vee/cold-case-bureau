// Voice recordings. Every clip is assets/audio/<name>.mp3, and any of them may
// be missing: then the transcript plays to typewriter keys instead, so nothing
// ever looks broken. Also the waveform player used in calls and interviews.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, hash, random, playSound } = CCB;
  const BARS = 76;
  const LETTERS_PER_SECOND = 15;

  /* ---------- Finding clips ---------- */

  const clips = new Map();

  // Resolves with { audio, duration, peaks } or null when there is no such file.
  function findClip(name) {
    if (!clips.has(name)) clips.set(name, loadClip(name));
    return clips.get(name);
  }

  async function loadClip(name) {
    const url = `assets/audio/${name}.mp3`;
    try {
      let src = url;
      // From a web address the bytes can be read, which gives the true waveform.
      // A double-clicked page may only play the file, not look inside it.
      if (location.protocol !== 'file:') {
        const response = await fetch(url);
        if (!response.ok) return null;
        const blob = await response.blob();
        src = URL.createObjectURL(blob);
        const heard = await measure(await blob.arrayBuffer()).catch(() => null);
        // Phones may refuse to load a sound before it is tapped, so no waiting for that here.
        if (heard) return { audio: new Audio(src), url: src, ...heard };
      }
      const audio = new Audio();
      await new Promise((resolve, reject) => {
        audio.addEventListener('loadedmetadata', resolve, { once: true });
        audio.addEventListener('error', reject, { once: true });
        audio.preload = 'auto';
        audio.src = src;
      });
      return Number.isFinite(audio.duration) && audio.duration > 0 ? { audio, url: src, duration: audio.duration, peaks: null } : null;
    } catch { return null; }
  }

  async function measure(bytes) {
    const sound = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes);
    const data = sound.getChannelData(0);
    const step = data.length / BARS;
    const peaks = Array.from({ length: BARS }, (_, i) => {
      let sum = 0; const from = Math.floor(i * step); const to = Math.floor((i + 1) * step);
      for (let k = from; k < to; k += 1) sum += data[k] ** 2;
      return Math.sqrt(sum / Math.max(1, to - from));
    });
    const top = Math.max(...peaks, 0.0001);
    return { peaks: peaks.map((p) => p / top), duration: sound.duration };
  }

  // The intro speaks without a tap for every line. Phones only allow that on a
  // sound element that was first started by a tap, so one is started silently.
  const narrator = new Audio();
  const SILENCE = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  function unlock() {
    if (narrator.src) return;
    narrator.src = SILENCE;
    narrator.play().then(() => { window.removeEventListener('click', unlock, true); }, () => { if (narrator.src === SILENCE) narrator.removeAttribute('src'); });
  }
  window.addEventListener('click', unlock, true);

  /* ---------- Matching speech to text ---------- */

  // How far through a recording each letter is likely to be spoken: letters take
  // equal time, and punctuation and new lines add a pause.
  function timeText(lines) {
    const ends = []; const starts = []; const letters = [];
    let at = 0;
    lines.forEach((text, n) => {
      if (n) at += 12;
      starts.push(at);
      for (const c of text) {
        at += 1; ends.push(at); letters.push(c);
        if (/[.?!…]/.test(c)) at += 8; else if (/[,;:—]/.test(c)) at += 4;
      }
    });
    const total = at || 1;
    return {
      letters, seconds: total / LETTERS_PER_SECOND,
      ends: ends.map((x) => x / total), starts: starts.map((x) => x / total),
    };
  }

  // Measured start times (spec.cues) belong to one take. A new take has another
  // length, so they are dropped and the estimate is used until it is measured.
  const cuesFor = (spec, clip) => (clip && spec.cues && Math.abs(clip.duration - spec.length) < 0.3 ? spec.cues : null);

  // When each letter of `text` is spoken in this clip, in seconds. Cues here are per sentence.
  function letterTimes(text, spec, clip) {
    const cues = cuesFor(spec, clip);
    const sentences = text.split(/(?<=[.?!])\s+/);
    if (!cues || cues.length !== sentences.length) return timeText([text]).ends.map((x) => x * clip.duration);
    const times = [];
    sentences.forEach((sentence, i) => {
      const from = cues[i]; const to = cues[i + 1] ?? clip.duration;
      if (i) times.push(from); // the space between
      timeText([sentence]).ends.forEach((x) => times.push(from + x * (to - from)));
    });
    return times;
  }

  // A speech-like shape for when the real one cannot be measured.
  function sketch(timing, name) {
    const rnd = random(hash(name));
    let k = 0;
    return Array.from({ length: BARS }, (_, i) => {
      const at = (i + 0.5) / BARS;
      while (k < timing.ends.length - 1 && timing.ends[k] < at) k += 1;
      const quiet = timing.ends[k] - at > 2.2 / (timing.seconds * LETTERS_PER_SECOND);
      return quiet ? 0.07 : 0.32 + rnd() * 0.68;
    });
  }

  /* ---------- One recording plays at a time ---------- */

  let now = null; // { name, clip, timing, time, playing, seen }
  const players = new Set();
  let frame = 0; let last = 0;

  function start(name, clip, timing, at) {
    if (now?.name !== name) { stopPlayback(); now = { name, clip, timing, time: 0, playing: false, seen: 0 }; }
    seek(at);
    now.playing = true;
    if (clip) clip.audio.play().catch(() => { if (now?.clip === clip) now.playing = false; });
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }
  function pause() {
    if (!now) return;
    now.playing = false; now.clip?.audio.pause();
    cancelAnimationFrame(frame);
    paint();
  }
  function stopPlayback() { pause(); now = null; paint(); }
  const lengthOf = (track) => track.clip?.duration ?? track.timing.seconds;
  function seek(at) {
    now.time = Math.max(0, Math.min(at, lengthOf(now)));
    if (now.clip) now.clip.audio.currentTime = now.time;
    now.seen = now.timing.ends.findIndex((x) => x > now.time / lengthOf(now));
  }

  function tick(t) {
    if (!now?.playing) { paint(); return; }
    // The page with this player was taken off the desk.
    if (![...players].some((p) => p.name === now.name && p.node.isConnected)) { stopPlayback(); return; }
    if (now.clip) now.time = now.clip.audio.currentTime;
    else {
      const passed = Math.min(t - last, 250);
      now.time += passed / 1000;
      const at = now.time / lengthOf(now);
      let typed = false;
      while (now.seen >= 0 && now.seen < now.timing.ends.length && now.timing.ends[now.seen] <= at) { typed ||= now.timing.letters[now.seen] !== ' '; now.seen += 1; }
      if (typed && t - (now.keyAt ?? 0) > 75) { playSound('key'); now.keyAt = t; }
    }
    last = t;
    if (now.clip ? now.clip.audio.ended : now.time >= lengthOf(now)) { now.playing = false; now.clip?.audio.pause(); now.time = 0; paint(); return; }
    paint();
    frame = requestAnimationFrame(tick);
  }

  function paint() {
    for (const p of players) if (p.node.isConnected) p.draw(); else if (p.wasShown) players.delete(p);
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden && now?.playing) pause(); });

  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // rec = { audio: file name without .mp3, label, lines: [text], cues?: [seconds], length?: seconds }
  // `mark(index)` highlights the line being spoken, or none for -1.
  function createPlayer(rec, mark) {
    const name = rec.audio;
    const timing = timeText(rec.lines);
    let clip = null; let peaks = sketch(timing, name); let marked = -1;
    const canvas = el('canvas', { 'aria-hidden': 'true' });
    const range = el('input', { type: 'range', min: '0', max: '1000', value: '0', step: '1', 'aria-label': `Position in ${rec.label}` });
    const button = el('button.play', { type: 'button' });
    const time = el('span.play-time');
    const node = el('div.player', {}, button, el('div.wave', {}, canvas, range), time);
    const mine = () => now?.name === name;
    const length = () => clip?.duration ?? timing.seconds;
    let resting = 0;

    function draw() {
      const cues = cuesFor(rec, clip);
      self.wasShown = true;
      const at = mine() ? now.time : resting;
      const playing = mine() && now.playing;
      const share = Math.min(1, at / length());
      button.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${rec.label}`);
      button.dataset.playing = String(playing);
      time.textContent = `${clock(at)} / ${clock(length())}`;
      range.value = String(Math.round(share * 1000));
      range.setAttribute('aria-valuetext', `${clock(at)} of ${clock(length())}`);
      const w = canvas.clientWidth; const h = canvas.clientHeight; const d = Math.min(2, devicePixelRatio || 1);
      if (w && h) {
        if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
        const g = canvas.getContext('2d'); const ink = getComputedStyle(node);
        g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
        const step = w / BARS;
        const [on, off] = [ink.getPropertyValue('--wave-on'), ink.getPropertyValue('--wave-off')];
        peaks.forEach((p, i) => { const tall = Math.max(2, p * h); g.fillStyle = (i + 0.5) / BARS <= share ? on : off; g.fillRect(i * step, (h - tall) / 2, Math.max(1.5, step * 0.62), tall); });
        g.fillStyle = on; if (share > 0) g.fillRect(share * w - 1, 0, 2, h);
      }
      let line = -1;
      if (playing || share > 0) for (let i = 0; i < rec.lines.length; i += 1) if ((cues?.[i] ?? timing.starts[i] * length()) <= at) line = i;
      if (line !== marked) { marked = line; mark(line); }
    }

    button.addEventListener('click', () => { if (mine() && now.playing) pause(); else start(name, clip, timing, mine() ? now.time : resting); });
    range.addEventListener('input', () => {
      const at = (Number(range.value) / 1000) * length();
      if (mine()) seek(Math.min(at, length() - 0.05)); else resting = at;
      draw();
    });
    const self = { name, node, draw, wasShown: false };
    players.add(self);
    new ResizeObserver(() => { if (node.isConnected) draw(); }).observe(canvas);
    findClip(name).then((hit) => {
      if (!hit) return;
      clip = hit; if (hit.peaks) peaks = hit.peaks;
      // Someone pressed play before the file was ready: switch to the real voice.
      if (mine() && !now.clip) { const was = now.playing; stopPlayback(); if (was) start(name, clip, timing, 0); }
      if (node.isConnected) draw();
    });
    return node;
  }

  Object.assign(CCB, { narrator, findClip, letterTimes, createPlayer, stopPlayback });
})();
