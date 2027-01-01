// Pixel people. A small ray-marched head and shoulders, shaded into a few flat
// colours per material with an ordered dither, so every face is original and
// nobody needs a drawing. `look` comes from the case file.
(() => {
  const CCB = (window.CCB ??= {});

  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const ell = (x, y, z, a, b, c) => {
    const k0 = Math.hypot(x / a, y / b, z / c);
    const k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c));
    return k1 === 0 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  };
  const cap = (x, y, z, ax, ay, az, bx, by, bz, r) => {
    const dx = bx - ax; const dy = by - ay; const dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r;
  };

  function hash(text) {
    let h = 2166136261;
    for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }
  function random(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Materials: 1 skin, 2 eye, 3 coat, 4 hair, 5 beard, 6 frames, 7 shirt, 8 tie, 9 hat.
  function makeBust(look) {
    const W = 0.5 * (look.build ?? 1);
    const jaw = look.jaw ?? 1;
    const nose = look.nose ?? 1;
    const hair = look.hair ?? 'short';
    const B = look.build ?? 1;
    return (x, y, z) => {
      const ax = Math.abs(x);
      let head = ell(x, y - 0.2, z + 0.08, W + 0.1, 0.68, 0.7);
      head = smin(head, ell(x, y + 0.34, z - 0.1, W * 0.84 * jaw, 0.46, 0.46), 0.22);
      head = smin(head, ell(ax - 0.3, y + 0.08, z - 0.36, 0.17, 0.13, 0.14), 0.16);
      head = smin(head, cap(ax, y, z, 0.07, 0.2, 0.55, 0.36, 0.24, 0.42, 0.055), 0.12);
      head = smax(head, -ell(ax - 0.22, y - 0.09, z - 0.66, 0.15, 0.085, 0.13), 0.12);
      head = smin(head, cap(x, y, z, 0, 0.12, 0.58, 0, -0.13, 0.66 + 0.1 * nose, 0.055 * nose), 0.09);
      head = smin(head, ell(ax - 0.065, y + 0.17, z - 0.64, 0.06 * nose, 0.045, 0.07), 0.05);
      head = smin(head, ell(x, y + 0.68, z - 0.38, 0.15 * jaw, 0.1, 0.14), 0.14);
      head = smin(head, ell(ax - W - 0.1, y - 0.03, z + 0.08, 0.06, 0.16, 0.1), 0.04);
      head = smin(head, cap(x, y, z, 0, -0.5, -0.12, 0, -1.2, -0.2, 0.31 * B), 0.12);
      let best = head; let id = 1;
      const coat = smin(ell(x, y + 1.66, z + 0.2, 1.24 * B, 0.64, 0.52), cap(ax, y, z, 0.16, -1.1, 0.12, 0.4, -0.93, -0.3, 0.1), 0.12);
      if (coat < best) { best = coat; id = 3; }
      // Open collar: a V of shirt between the lapels.
      const v = Math.max(ell(x, y + 1.66, z + 0.2, 1.25 * B, 0.66, 0.545), ax - (y + 1.75) * 0.46);
      const collar = Math.max(cap(ax, y, z, 0.06, -1.13, 0.2, 0.33, -0.9, -0.16, 0.085), 0);
      const shirt = Math.min(v, collar);
      if (shirt < best && look.top !== 'plain') { best = shirt; id = 7; }
      if (look.tie) { const t = Math.max(ell(x, y + 1.66, z + 0.2, 1.26 * B, 0.68, 0.575), ax - 0.075 - Math.max(0, -1.12 - y) * 0.08); if (t < best) { best = t; id = 8; } }
      if (hair !== 'bald') {
        const grow = hair === 'crop' ? 0.03 : 0.08;
        let h = ell(x, y - 0.24, z + 0.12, W + 0.1 + grow, 0.7 + grow, 0.72 + grow);
        const f = Math.min(1, Math.max(0, (z + 0.2) / 0.42));
        const nape = hair === 'long' || hair === 'bob' ? -0.75 : hair === 'ring' ? 0 : -0.12;
        const front = (hair === 'ring' ? 0.12 : hair === 'thin' ? 0.72 : 0.54) + Math.sin(x * 17 + 1) * 0.02 + (look.part ? x * look.part : 0) - ax * 0.12;
        h = smax(h, nape + (front - nape) * f * f * (3 - 2 * f) - y, 0.04);
        if (hair === 'ring') h = smax(h, y - 0.34, 0.05);
        if (hair === 'long') h = smin(h, cap(ax, y, z, W + 0.07, 0.3, -0.12, W + 0.13, -0.95, -0.02, 0.15), 0.18);
        if (hair === 'bob') h = smin(h, cap(ax, y, z, W + 0.09, 0.35, -0.1, W + 0.12, -0.42, 0.02, 0.16), 0.16);
        if (hair === 'bun') h = smin(h, ell(x - 0.04, y - 0.9, z + 0.36, 0.27, 0.22, 0.25), 0.05);
        if (hair === 'curls') h -= 0.05 + 0.045 * Math.sin(x * 15) * Math.sin(y * 15 + 1) ;
        if (hair === 'quiff') h = smin(h, ell(x + 0.05, y - 0.82, z - 0.28, 0.4, 0.14, 0.24), 0.14);
        if (h < best) { best = h; id = 4; }
      }
      if (look.beard) {
        let b = ell(x, y + 0.42, z - 0.12, W * 0.88 * jaw, 0.47, 0.49);
        b = smax(b, y + 0.27 - ax * 0.35, 0.05);
        b = smin(b, ell(x, y + 0.7, z - 0.38, 0.2 * jaw, 0.15, 0.19), 0.1);
        b = smax(b, -ell(x, y + 0.42, z - 0.62, 0.15, 0.06, 0.17), 0.03);
        if (b < best) { best = b; id = 5; }
      }
      if (look.tache) { const t = cap(ax, y, z, 0, -0.285, 0.64, 0.19, -0.34, 0.54, 0.05); if (t < best) { best = t; id = 5; } }
      if (look.hat) {
        const crown = Math.max(ell(x, y - 0.5, z + 0.1, W + 0.2, look.hat === 'cap' ? 0.56 : 0.62, 0.78), 0.47 - y);
        const brim = look.hat === 'cap' ? Math.max(ell(x, y - 0.5 + z * 0.12, z - 0.45, W + 0.06, 0.05, 0.62), -z + 0.2) : ell(x, y - 0.5, z + 0.1, W + 0.22, 0.1, 0.82);
        const hat = Math.min(crown, brim);
        if (hat < best) { best = hat; id = 9; }
      }
      return [best, id];
    };
  }

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  // Five steps from a cold shadow to a warm light, around one base colour.
  const ramp = (hex) => { const c = rgb(hex); return [mix(c, [16, 14, 26], 0.8), mix(c, [20, 18, 34], 0.55), mix(c, [24, 22, 38], 0.25), c, mix(c, [255, 236, 200], 0.28)]; };

  const SKIN = ['#e0ac84', '#d49a72', '#c68a63', '#a86e4b', '#8a573b', '#6c4230'];
  const HAIR = { black: '#26222b', brown: '#5b3a28', fair: '#c79a55', red: '#9a4a26', grey: '#8d8c8f', white: '#cfcbc4', dark: '#3a2a26' };

  // Draws the face into a small canvas. `bg` null keeps the background clear.
  async function renderFace(look, { width = 72, height = 84, bg = null, pause = null, gray = false } = {}) {
    const map = makeBust(look);
    const turn = look.turn ?? 0.22;
    const cs = Math.cos(turn); const sn = Math.sin(turn);
    const at = (x, y, z) => map(x * cs - z * sn, y, x * sn + z * cs);
    const hair = ramp(HAIR[look.hairColour] ?? look.hairColour ?? HAIR.brown);
    const ramps = [null, ramp(SKIN[look.skin ?? 1]), null, ramp(look.coat ?? '#5b6660'), hair, hair, ramp('#3a3a44'), ramp(look.shirt ?? '#c9c3b2'), ramp(look.tieColour ?? '#7c2f2a'), ramp(look.hatColour ?? '#39434f')];
    const L = [-0.52, 0.66, 0.54]; const e = 0.014;
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const g = canvas.getContext('2d'); const img = g.createImageData(width, height); const out = img.data;
    const ids = new Uint8Array(width * height); const depth = new Float32Array(width * height).fill(-9);
    const S = 2.62;
    for (let j = 0; j < height; j += 1) {
      if (pause && j % 5 === 0) await pause();
      for (let i = 0; i < width; i += 1) {
        const px = ((i + 0.5) / width - 0.5) * S;
        const py = 1.3 - ((j + 0.5) / height) * S * (height / width);
        let z = 1.15; let hit = null;
        for (let s = 0; s < 40 && z > -1.2; s += 1) {
          const d = at(px, py, z);
          if (d[0] < 0.006) { hit = d; break; }
          z -= Math.max(d[0] * 0.88, 0.005);
        }
        if (!hit) continue;
        const k = j * width + i; let id = hit[1];
        const nx0 = at(px + e, py, z)[0] - at(px - e, py, z)[0];
        const ny0 = at(px, py + e, z)[0] - at(px, py - e, z)[0];
        const nz0 = at(px, py, z + e)[0] - at(px, py, z - e)[0];
        const n = Math.hypot(nx0, ny0, nz0) || 1;
        const nx = nx0 / n; const ny = ny0 / n; const nz = nz0 / n;
        let shadow = 1;
        for (let t = 0.07, s = 0; s < 8 && t < 1.1; s += 1) { const d = at(px + L[0] * t, py + L[1] * t, z + L[2] * t)[0]; shadow = Math.min(shadow, Math.max(0, (d * 8) / t)); if (shadow < 0.05) break; t += Math.max(d, 0.07); }
        const key = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * shadow;
        let v = 0.14 + key * 0.82 + Math.max(0, nx) ** 2 * 0.12;
        // Paint the features that are too small to model: lids, pupils, brows, mouth.
        const qx = px * cs - z * sn; const qz = px * sn + z * cs; const aq = Math.abs(qx);
        let paint = null;
        if (id === 1 && qz > 0.3) {
          const ex = aq - 0.22; const ey = py - 0.07;
          if (Math.abs(ex) < 0.115 && Math.abs(ey) < 0.05 + (0.115 - Math.abs(ex)) * 0.18) paint = Math.abs(ex + (qx > 0 ? 0.02 : -0.02)) < 0.05 ? [22, 20, 28] : [206, 200, 186];
          if (Math.abs(ex) < 0.14 && ey > 0.045 && ey < 0.085) paint = [44, 28, 28];
          if (Math.abs(ex + 0.01) < 0.155 && Math.abs(py - 0.225 + (look.frown ?? 0) * (0.1 - aq) * 0.6) < 0.03) paint = ramps[4][look.hairColour === 'fair' || look.hairColour === 'white' || look.hairColour === 'grey' ? 2 : 1];
          const mouth = -0.405 - (look.smile ?? 0) * (0.12 - aq) * 0.5;
          if (aq < 0.17 && Math.abs(py - mouth) < 0.019) paint = [70, 30, 32];
          else if (look.lips && aq < 0.14 && Math.abs(py - mouth) < 0.06) paint = mix(ramps[1][v > 0.5 ? 3 : 2], [150, 40, 50], 0.6);
          if ((look.age ?? 40) > 52) {
            const fold = aq - 0.13 - (-0.17 - py) * 0.34; if (py < -0.18 && py > -0.42 && Math.abs(fold) < 0.02) v -= 0.3;
            if (Math.abs(ex) < 0.11 && Math.abs(ey + 0.085) < 0.018) v -= 0.25;
            if (aq < 0.24 && py > 0.34 && Math.abs(((py * 9) % 1) - 0.5) < 0.12) v -= 0.16;
          }
          if (look.scar && Math.abs(qx - 0.3 - (py - 0.05) * 0.2) < 0.018 && py < 0.02 && py > -0.3) v += 0.3;
        }
        if (look.glasses && qz > 0.2 && id !== 4) {
          const r = Math.hypot((aq - 0.225) / 1.2, py - 0.075);
          if (Math.abs(r - 0.155) < 0.024 || (aq < 0.07 && Math.abs(py - 0.1) < 0.02) || (aq > 0.4 && Math.abs(py - 0.1) < 0.02)) paint = [30, 28, 36];
          else if (r < 0.14 && qx + py > 0.18 && qx + py < 0.24) paint = [214, 222, 222];
        }
        const th = (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16 - 0.5;
        if (id === 4 || id === 5) v += Math.sin(Math.atan2(px, 1.3 - py) * 44) * 0.13;
        let c = paint;
        if (!c) { const step = Math.max(0, Math.min(4, Math.round(v * 4.1 + th * 0.62))); c = ramps[id][step]; }
        if (id === 3 && look.badge && Math.hypot(px - 0.5, py + 1.38) < 0.07) c = [214, 178, 84];
        if (gray) { const q = Math.round((c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 24) * 24 + 10; c = [q, q, q]; }
        out.set([c[0], c[1], c[2], 255], k * 4); ids[k] = id; depth[k] = z;
      }
    }
    // A dark pixel wherever the surface jumps back: the ink line of the drawing.
    const ink = gray ? [14, 14, 14] : [20, 16, 26];
    for (let j = 1; j < height - 1; j += 1) for (let i = 1; i < width - 1; i += 1) {
      const k = j * width + i; if (!ids[k]) continue;
      if ([k - 1, k + 1, k - width].some((q) => depth[k] - depth[q] > 0.34)) out.set([...ink, 255], k * 4);
    }
    g.putImageData(img, 0, 0);
    if (bg) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = bg; g.fillRect(0, 0, width, height); }
    return canvas;
  }

  Object.assign(CCB, { hash, random, renderFace, SKIN_TONES: SKIN.length, HAIR_COLOURS: Object.keys(HAIR) });
})();
