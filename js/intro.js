// The cold open: full-screen slides, typed beats, narration, then the case
// folder hits the desk. Story text comes from "intro" in the case file.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, prefs, setPref, hash, random, findImage, playSound, startHum, narrator, findClip, letterTimes, stopPlayback } = CCB;

  // What each slide shows when there is no assets/<case>/intro-<n> picture.
  const SLIDES = {
    streetlamp: { fx: ['rain', 'flicker'], paint: paintStreet },
    police: { fx: ['rain', 'police'], paint: paintPolice },
    outline: { fx: ['flash'], paint: paintOutline },
    evidence: { fx: ['flash'], paint: paintEvidence },
    skyline: { fx: ['rain'], paint: paintSkyline },
    polaroid: { fx: [], paint: paintTable },
  };
  // Ken Burns moves: [from, to] as scale, x %, y %.
  const CAMERA = {
    in: [[1.04, 0, 0], [1.2, 0, -1.5]],
    out: [[1.22, 0, -1], [1.05, 0, 0]],
    left: [[1.16, 4, 0], [1.16, -4, 0]],
    right: [[1.16, -4, 0], [1.16, 4, 0]],
  };

  /* ---------- Painted slides ---------- */

  const W = 1280; const H = 720;
  function sheet() { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }
  function wash(g, stops, y0 = 0, y1 = H) { const f = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([at, c]) => f.addColorStop(at, c)); return f; }
  function glow(g, x, y, r, colour, a) {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(${colour},${a})`); f.addColorStop(0.3, `rgba(${colour},${a * 0.38})`); f.addColorStop(1, `rgba(${colour},0)`);
    g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function skyline(g, rnd, base, colour, scale) {
    g.fillStyle = colour;
    for (let x = -20; x < W; x += 34 + rnd() * 50) {
      const w = 40 + rnd() * 80; const h = (60 + rnd() * 190) * scale;
      g.fillRect(x, base - h, w, h);
      if (rnd() < 0.3) g.fillRect(x + w * 0.45, base - h - 34 * scale, 3, 36 * scale);
    }
  }
  function figure(g, x, y, s, colour) {
    g.fillStyle = colour;
    g.beginPath(); g.ellipse(x, y - 172 * s, 15 * s, 18 * s, 0, 0, 7); g.fill();
    g.fillRect(x - 24 * s, y - 186 * s, 48 * s, 4 * s); g.fillRect(x - 14 * s, y - 200 * s, 28 * s, 16 * s);
    g.beginPath(); g.moveTo(x - 12 * s, y - 155 * s); g.quadraticCurveTo(x - 40 * s, y - 148 * s, x - 38 * s, y - 100 * s); g.lineTo(x - 36 * s, y - 34 * s); g.lineTo(x + 34 * s, y - 34 * s); g.lineTo(x + 38 * s, y - 100 * s); g.quadraticCurveTo(x + 40 * s, y - 148 * s, x + 12 * s, y - 155 * s); g.fill();
    g.fillRect(x - 21 * s, y - 40 * s, 15 * s, 40 * s); g.fillRect(x + 6 * s, y - 40 * s, 15 * s, 40 * s);
  }
  function wetFloor(g, rnd, top, colour) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 240; i += 1) {
      const y = top + rnd() ** 0.7 * (H - top);
      g.fillStyle = `rgba(${colour},${rnd() * 0.05})`;
      g.fillRect(rnd() * W - 60, y, 50 + rnd() * 190, 1 + rnd() * 2.4);
    }
    g.globalCompositeOperation = 'source-over';
  }

  function paintStreet(rnd) {
    const [c, g] = sheet();
    g.fillStyle = wash(g, [[0, '#070a10'], [0.6, '#18202c'], [1, '#07090c']]); g.fillRect(0, 0, W, H);
    skyline(g, rnd, 470, '#0c1118', 1); skyline(g, rnd, 480, '#06090d', 0.6);
    g.fillStyle = wash(g, [[0, '#11161d'], [1, '#050709']], 470); g.fillRect(0, 470, W, 250);
    const lamp = 380 + rnd() * 120;
    g.globalCompositeOperation = 'lighter';
    const cone = g.createLinearGradient(0, 150, 0, 600); cone.addColorStop(0, 'rgba(255,190,110,.42)'); cone.addColorStop(1, 'rgba(255,170,90,0)');
    g.filter = 'blur(12px)'; g.fillStyle = cone; g.beginPath(); g.moveTo(lamp + 58, 150); g.lineTo(lamp + 98, 150); g.lineTo(lamp + 330, 610); g.lineTo(lamp - 170, 610); g.fill(); g.filter = 'none';
    glow(g, lamp + 78, 150, 260, '255,196,120', 0.8);
    g.save(); g.translate(0, 600); g.scale(1, 0.18); glow(g, lamp + 80, 0, 330, '255,176,96', 0.6); g.restore();
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#020304'; g.fillRect(lamp, 130, 9, 470); g.fillRect(lamp, 130, 84, 7); g.beginPath(); g.moveTo(lamp + 50, 150); g.lineTo(lamp + 66, 130); g.lineTo(lamp + 92, 130); g.lineTo(lamp + 108, 150); g.fill();
    figure(g, lamp + 225, 620, 1.05, '#020304');
    wetFloor(g, rnd, 500, '255,190,120');
    return c;
  }
  function paintPolice(rnd) {
    const [c, g] = sheet();
    g.fillStyle = wash(g, [[0, '#080a12'], [0.62, '#1a1c2a'], [1, '#060709']]); g.fillRect(0, 0, W, H);
    skyline(g, rnd, 460, '#0a0c14', 0.9);
    g.fillStyle = wash(g, [[0, '#14161f'], [1, '#050608']], 450); g.fillRect(0, 450, W, 270);
    g.fillStyle = '#030406';
    g.beginPath(); g.moveTo(640, 540); g.lineTo(650, 470); g.lineTo(730, 456); g.lineTo(790, 402); g.lineTo(980, 400); g.lineTo(1050, 456); g.lineTo(1160, 470); g.lineTo(1172, 540); g.fill();
    g.fillRect(850, 386, 90, 15);
    for (const x of [740, 1070]) { g.beginPath(); g.arc(x, 540, 34, 0, 7); g.fill(); }
    figure(g, 330, 600, 1.15, '#030406'); figure(g, 470, 590, 1.05, '#030406');
    g.save(); g.translate(0, 330); g.rotate(-0.035); g.fillStyle = '#b8932080'; g.fillRect(-20, 210, W + 60, 22); g.fillStyle = '#0a0a0a'; for (let x = 0; x < W; x += 74) { g.beginPath(); g.moveTo(x, 210); g.lineTo(x + 22, 210); g.lineTo(x + 8, 232); g.lineTo(x - 14, 232); g.fill(); } g.restore();
    wetFloor(g, rnd, 560, '150,170,255');
    return c;
  }
  function paintOutline(rnd) {
    const [c, g] = sheet();
    const f = g.createRadialGradient(660, 350, 60, 640, 380, 760); f.addColorStop(0, '#6f7271'); f.addColorStop(0.45, '#303434'); f.addColorStop(1, '#050606');
    g.fillStyle = f; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5000; i += 1) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.09})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 2); }
    g.save(); g.translate(640, 370); g.rotate(-0.22 + rnd() * 0.3); g.scale(1.5, 1.05);
    g.strokeStyle = '#eeeae0'; g.lineWidth = 6; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([17, 3, 30, 5]); g.shadowColor = '#fff6'; g.shadowBlur = 5;
    g.beginPath(); g.moveTo(-196, -26); g.quadraticCurveTo(-242, -30, -240, 2); g.quadraticCurveTo(-236, 34, -192, 22); g.lineTo(-168, 24); g.quadraticCurveTo(-120, 112, -46, 128); g.quadraticCurveTo(-26, 118, -44, 98); g.quadraticCurveTo(-100, 80, -110, 40); g.lineTo(20, 40); g.quadraticCurveTo(130, 76, 246, 74); g.quadraticCurveTo(262, 54, 240, 42); g.quadraticCurveTo(140, 36, 66, 6); g.quadraticCurveTo(150, -8, 236, -46); g.quadraticCurveTo(240, -72, 214, -72); g.quadraticCurveTo(120, -38, 26, -38); g.lineTo(-60, -44); g.quadraticCurveTo(-90, -96, -30, -140); g.quadraticCurveTo(-36, -164, -58, -154); g.quadraticCurveTo(-140, -110, -152, -34); g.closePath(); g.stroke(); g.restore();
    [[300, 520, 1], [900, 560, 2], [1010, 230, 3]].forEach(([x, y, n]) => marker(g, x, y, n, 1));
    return c;
  }
  function marker(g, x, y, n, s) {
    g.fillStyle = '#000a'; g.beginPath(); g.ellipse(x + 8 * s, y + 40 * s, 50 * s, 10 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#d3ab25'; g.beginPath(); g.moveTo(x - 34 * s, y + 38 * s); g.lineTo(x - 24 * s, y - 34 * s); g.lineTo(x + 24 * s, y - 34 * s); g.lineTo(x + 34 * s, y + 38 * s); g.fill();
    g.fillStyle = '#14120a'; g.font = `700 ${46 * s}px Arial`; g.textAlign = 'center'; g.fillText(String(n), x, y + 19 * s);
  }
  function paintEvidence(rnd) {
    const [c, g] = sheet();
    const f = g.createRadialGradient(560, 380, 40, 600, 400, 720); f.addColorStop(0, '#62686b'); f.addColorStop(0.5, '#22272a'); f.addColorStop(1, '#040506');
    g.fillStyle = f; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i += 1) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.03})`; g.fillRect(rnd() * W, rnd() * H, 90 + rnd() * 260, 1); }
    marker(g, 400, 330, 1 + Math.floor(rnd() * 6), 2.7);
    g.save(); g.translate(800, 450); g.rotate(-0.28); g.fillStyle = '#0009'; g.filter = 'blur(12px)'; g.fillRect(-110, -50, 250, 130); g.filter = 'none';
    g.fillStyle = '#cfd6d822'; g.strokeStyle = '#e6ecee66'; g.lineWidth = 2; g.fillRect(-130, -80, 250, 150); g.strokeRect(-130, -80, 250, 150); g.fillStyle = '#a3271f'; g.fillRect(-130, -80, 250, 22);
    g.fillStyle = '#0b0c0d'; g.beginPath(); g.ellipse(-10, 18, 58, 25, 0.2, 0, 7); g.fill(); g.restore();
    for (let i = 0; i < 12; i += 1) { g.fillStyle = i % 2 ? '#e9e6da' : '#0b0b0b'; g.fillRect(260 + i * 34, 590, 34, 15); }
    return c;
  }
  function paintSkyline(rnd) {
    const [c, g] = sheet();
    g.fillStyle = wash(g, [[0, '#05070d'], [0.7, '#22293a'], [1, '#0a0c12']]); g.fillRect(0, 0, W, H);
    glow(g, 900, 170, 300, '190,205,235', 0.32);
    skyline(g, rnd, 600, '#121826', 1.7); skyline(g, rnd, 640, '#0a0e17', 1.3); skyline(g, rnd, 720, '#04060a', 1.1);
    for (let i = 0; i < 130; i += 1) { g.fillStyle = `rgba(255,${180 + rnd() * 50},110,${0.25 + rnd() * 0.5})`; g.fillRect(rnd() * W, 330 + rnd() * 330, 3, 5); }
    return c;
  }
  function paintTable(rnd) {
    const [c, g] = sheet();
    g.fillStyle = '#120c08'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i += 1) { g.fillStyle = `rgba(${120 + rnd() * 60},${70 + rnd() * 40},36,${rnd() * 0.07})`; g.fillRect(rnd() * W - 200, rnd() * H, 300 + rnd() * 500, 1 + rnd() * 2); }
    glow(g, 640, 330, 620, '255,190,120', 0.36);
    return c;
  }

  /* ---------- Live effects over the slide ---------- */

  function runEffects(canvas, getFx) {
    const g = canvas.getContext('2d');
    canvas.width = 960; canvas.height = 540;
    const grain = document.createElement('canvas'); grain.width = 256; grain.height = 256;
    const gg = grain.getContext('2d'); const px = gg.createImageData(256, 256);
    for (let i = 0; i < px.data.length; i += 4) { const v = Math.random() * 255; px.data[i] = v; px.data[i + 1] = v; px.data[i + 2] = v; px.data[i + 3] = 20; }
    gg.putImageData(px, 0, 0);
    const rain = Array.from({ length: 190 }, () => ({ x: Math.random() * 1040, y: Math.random() * 540, z: 0.35 + Math.random() * 0.65 }));
    let frame = 0; let last = performance.now(); const born = last; let flashAt = born + 1400;
    const still = !prefs.motion;
    const tick = (now) => {
      if (!still) frame = requestAnimationFrame(tick);
      if (!still && now - last < 30) return;
      const dt = Math.min(now - last, 60) / 16; last = now;
      const fx = getFx();
      g.clearRect(0, 0, 960, 540);
      if (fx.includes('police')) {
        // Slow alternation, about one change a second, to stay well clear of strobe rates.
        const s = still ? 0.8 : Math.sin(((now - born) / 1000) * Math.PI * 1.05);
        for (const [x, colour, a] of [[0, '255,32,32', Math.max(0, s)], [960, '40,90,255', Math.max(0, -s)]]) {
          const f = g.createRadialGradient(x, 230, 0, x, 230, 820);
          f.addColorStop(0, `rgba(${colour},${0.34 * a})`); f.addColorStop(1, `rgba(${colour},0)`);
          g.fillStyle = f; g.fillRect(0, 0, 960, 540);
        }
      }
      if (fx.includes('flicker') && Math.random() < 0.05) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, 960, 540); }
      if (fx.includes('flash') && !still && now > flashAt) {
        const a = Math.max(0, 1 - (now - flashAt) / 480) ** 2 * 0.5;
        g.fillStyle = `rgba(240,246,255,${a})`; g.fillRect(0, 0, 960, 540);
        if (now - flashAt > 520) flashAt = now + 3800 + Math.random() * 2500;
      }
      if (fx.includes('rain')) {
        for (const d of rain) {
          if (!still) { d.y += 17 * d.z * dt; d.x -= 2.2 * d.z * dt; if (d.y > 540) { d.y = -30; d.x = Math.random() * 1040; } }
          g.strokeStyle = `rgba(190,208,235,${0.05 + d.z * 0.17})`; g.lineWidth = 0.6 + d.z * 0.7;
          g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 3.2 * d.z, d.y + 26 * d.z); g.stroke();
        }
      }
      g.globalCompositeOperation = 'overlay';
      const ox = -Math.random() * 256; const oy = -Math.random() * 256;
      for (let x = ox; x < 960; x += 256) for (let y = oy; y < 540; y += 256) g.drawImage(grain, x, y);
      g.globalCompositeOperation = 'source-over';
    };
    tick(last + (still ? 0 : 31));
    return { redraw: () => { if (still) tick(performance.now()); }, stop: () => cancelAnimationFrame(frame) };
  }

  /* ---------- Narration ---------- */

  // assets/audio/<case>-briefing-01.mp3 and so on, one per beat.
  const clipName = (file, n) => `${file.id}-briefing-${String(n + 1).padStart(2, '0')}`;
  const patience = (ms) => new Promise((resolve) => { setTimeout(resolve, ms, null); });

  /* ---------- The sequence ---------- */

  let active = null;
  function stopIntro() { active?.(); }

  // Resolves when the intro is over, however it ended. onSeen runs once it was
  // finished or skipped, but not if the player left the page part-way.
  async function playIntro(file, onSeen = () => {}) {
    stopIntro(); stopPlayback();
    const box = el('div.intro', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Case intro: ${file.title}`, tabindex: '-1' });
    const slides = el('div.intro-slides');
    const effects = el('canvas.intro-fx');
    const type = el('p.intro-text', { 'aria-hidden': 'true' });
    const reader = el('p.sr-only', { 'aria-live': 'polite' });
    const count = el('div.intro-count', { 'aria-hidden': 'true' }, file.intro.beats.map(() => el('i')));
    const prompt = el('p.intro-prompt', {}, 'Click to continue');
    const voice = el('button.btn', { type: 'button', 'aria-pressed': String(prefs.voice), hidden: true });
    const drawVoice = () => { voice.textContent = prefs.voice ? 'Voice is on' : 'Voice is off'; voice.setAttribute('aria-pressed', String(prefs.voice)); };
    const skip = el('button.btn', { type: 'button' }, 'Skip intro');
    drawVoice();
    fill(box, slides, effects, el('div.intro-shade'), el('header.intro-top', {}, el('p', {}, `Case ${file.number}`), voice, skip), el('div.intro-foot', {}, type, el('div.intro-row', {}, count, prompt)), reader);
    const others = [...document.body.children].filter((n) => !n.inert && n.tagName !== 'SCRIPT');
    others.forEach((n) => { n.inert = true; });
    document.body.append(box);
    box.focus();

    const hum = startHum();
    let fx = []; let index = -1; let typing = null; let ended = false;
    const live = runEffects(effects, () => fx);
    // The voice button only appears once there is a voice to turn off.
    file.intro.beats.forEach((_, n) => findClip(clipName(file, n)).then((clip) => { if (clip) voice.hidden = false; }));
    let speaking = null;
    const hush = () => { speaking?.pause(); speaking = null; };
    // Starts the recording for a beat. Resolves with it, or null if there is none or it may not play.
    async function speak(n) {
      hush();
      if (!prefs.voice) return null;
      const clip = await Promise.race([findClip(clipName(file, n)), patience(2500)]);
      if (!clip || ended || n !== index || !prefs.voice) return null;
      if (narrator.src !== new URL(clip.url, document.baseURI).href) narrator.src = clip.url;
      narrator.currentTime = 0;
      speaking = narrator;
      return narrator.play().then(() => clip, () => { speaking = null; return null; });
    }

    return new Promise((resolve) => {
      function close() {
        if (ended) return;
        ended = true; active = null;
        clearTimeout(typing?.timer); hush(); hum(); live.stop();
        document.removeEventListener('keydown', onKey);
        others.forEach((n) => { n.inert = false; });
        box.remove();
        resolve();
      }
      active = close;

      async function showSlide(beat, n) {
        const kind = SLIDES[beat.slide];
        const picture = await findImage(`${file.id}/intro-${n + 1}`);
        if (ended || n !== index) return;
        fx = beat.fx ?? kind.fx;
        const art = picture ? el('img.intro-art', { src: picture.url, alt: '' }) : kind.paint(random(hash(`${file.id}/${n}`)));
        art.classList.add('intro-art');
        const slide = el('div.intro-slide', {}, art);
        if (beat.slide === 'polaroid' && !picture) slide.append(el('div.intro-polaroid', {}, el('figure.polaroid', {}, CCB.face(`${file.id}/victim`, file.victim.look, { bg: '#5b6a62' }), el('figcaption', {}, file.victim.name))));
        const old = slides.lastElementChild;
        slides.append(slide);
        live.redraw();
        if (window.gsap && prefs.motion) {
          const [from, to] = CAMERA[beat.camera] ?? CAMERA[['in', 'left', 'out', 'right'][n % 4]];
          gsap.fromTo(art, { scale: from[0], xPercent: from[1], yPercent: from[2] }, { scale: to[0], xPercent: to[1], yPercent: to[2], duration: 16, ease: 'sine.out' });
          gsap.fromTo(slide, { autoAlpha: 0 }, { autoAlpha: 1, duration: n ? 0.9 : 1.6, ease: 'power1.inOut', onComplete: () => old?.remove() });
          const card = slide.querySelector('.polaroid');
          if (card) gsap.fromTo(card, { y: -innerHeight * 0.5, rotation: 24, scale: 1.4 }, { y: 0, rotation: -4, scale: 1, duration: 0.7, delay: 0.25, ease: 'power3.out' });
        } else old?.remove();
      }

      async function typeBeat(text) {
        const mine = index;
        const letters = [...text];
        const words = text.split(' ').map((word) => el('span.word', {}, [...word].map((c) => el('span.ch', {}, c))));
        fill(type, words.flatMap((w, i) => (i ? [' ', w] : [w])));
        reader.textContent = text;
        const marks = [...type.querySelectorAll('.ch')];
        const caret = el('span.caret');
        let i = 0; let at = 0;
        let clip = null; let times = []; let keyAt = 0;
        const finish = () => { clearTimeout(typing?.timer); marks.forEach((m) => m.classList.add('on')); caret.remove(); typing = null; prompt.classList.add('show'); playSound('carriage'); };
        const next = () => {
          if (typing?.finish !== finish) return;
          if (i >= marks.length) { finish(); return; }
          // With a recording, each letter waits for the voice to reach it.
          if (clip && speaking === narrator && !narrator.ended && times[at] > narrator.currentTime + 0.12) { typing.timer = setTimeout(next, 16); return; }
          const mark = marks[i]; mark.classList.add('on'); mark.after(caret); i += 1;
          const c = letters[at]; at += 1;
          if (letters[at] === ' ') at += 1;
          if (performance.now() - keyAt > 34) { playSound(clip ? 'softKey' : 'key'); keyAt = performance.now(); }
          if (clip && speaking === narrator) { typing.timer = setTimeout(next, 8); return; }
          const pause = /[.?!]/.test(c) ? 420 : c === ',' ? 190 : 0;
          typing.timer = setTimeout(next, 30 + Math.random() * 38 + pause);
        };
        typing = { finish, timer: 0 };
        const started = typing;
        const voiced = speak(mine);
        if (!prefs.motion) { finish(); return; }
        clip = await voiced;
        if (clip) times = letterTimes(text, file.intro.beats[mine], clip);
        if (typing === started) typing.timer = setTimeout(next, clip ? 0 : 450);
      }

      function advance() {
        if (ended) return;
        if (typing) { typing.finish(); return; }
        index += 1;
        if (index >= file.intro.beats.length) { land(); return; }
        const beat = file.intro.beats[index];
        prompt.classList.remove('show');
        [...count.children].forEach((dot, i) => dot.classList.toggle('on', i <= index));
        prompt.textContent = index === file.intro.beats.length - 1 ? 'Click to open the file' : 'Click to continue';
        playSound('boom');
        showSlide(beat, index);
        typeBeat(beat.text);
      }

      // Lights up on the desk, and the folder comes down hard.
      function land() {
        if (ended || box.dataset.landing) return;
        box.dataset.landing = 'yes';
        clearTimeout(typing?.timer); typing = null; hush(); hum();
        onSeen();
        if (!window.gsap || !prefs.motion) { playSound('folder'); close(); return; }
        const folder = el('div.slam-folder', {}, el('span.slam-tab', {}, `Case ${file.number}`), el('div.slam-cover', {}, el('b', {}, file.title), el('span', {}, file.location)));
        box.append(folder);
        const app = document.getElementById('app');
        gsap.timeline({ onComplete: close })
          .to([slides, effects, box.querySelector('.intro-shade'), box.querySelector('.intro-top'), box.querySelector('.intro-foot')], { autoAlpha: 0, duration: 0.45 })
          .set(box, { backgroundColor: 'rgba(0,0,0,0)' }, 0.1)
          .fromTo(folder, { xPercent: -50, yPercent: -50, y: -innerHeight * 1.1, scale: 1.9, rotation: 19 }, { y: 0, scale: 1, rotation: -3, duration: 0.42, ease: 'power4.in' }, 0.22)
          .add(() => playSound('folder'))
          .to([app], { keyframes: { y: [0, 13, -7, 4, -1, 0], x: [0, -6, 5, -2, 0] }, duration: 0.42, ease: 'none', clearProps: 'transform' })
          .to(folder, { scale: 0.965, duration: 0.06, yoyo: true, repeat: 1 }, '<')
          .to(folder, { y: innerHeight * 0.2, scale: 1.5, autoAlpha: 0, rotation: 2, duration: 0.42, ease: 'power2.in' }, '+=0.45');
      }

      function onKey(event) {
        if (event.key === 'Escape') { event.preventDefault(); land(); return; }
        if ((event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight') && event.target.tagName !== 'BUTTON') { event.preventDefault(); if (!event.repeat) advance(); }
      }
      document.addEventListener('keydown', onKey);
      box.addEventListener('click', (event) => { if (!event.target.closest('button')) advance(); });
      skip.addEventListener('click', land);
      voice.addEventListener('click', () => { setPref('voice', !prefs.voice); drawVoice(); if (prefs.voice) speak(index); else hush(); });
      advance();
    });
  }

  Object.assign(CCB, { playIntro, stopIntro, INTRO_SLIDES: Object.keys(SLIDES) });
})();
