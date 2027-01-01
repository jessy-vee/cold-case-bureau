// Small drawings made in code: the window, the office, thumbprints and seals.
(() => {
  const CCB = (window.CCB ??= {});
  const { hash, random } = CCB;
  const W = 160; const H = 104;

  function sheet(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  const dots = (g, x, y, w, h, colour, keep) => { g.fillStyle = colour; for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) if (keep(i, j)) g.fillRect(x + i, y + j, 1, 1); };

  // kind: window (public side), office (someone came round to your desk), phone, dark
  function backdrop(kind, day = 1) {
    const [c, g] = sheet(W, H); const rnd = random(hash(kind));
    const dither = (i, j, t) => ((i * 7 + j * 13) % 16) / 16 < t;
    if (kind === 'window') {
      // The waiting room behind the glass.
      g.fillStyle = '#3d4a44'; g.fillRect(0, 0, W, H);
      dots(g, 0, 0, W, 78, '#46564e', (i, j) => dither(i, j, 1 - Math.hypot((i - 80) / 90, (j - 20) / 70)));
      g.fillStyle = '#2b3531'; g.fillRect(0, 62, W, 20); g.fillStyle = '#35413c'; for (let x = 0; x < W; x += 20) g.fillRect(x, 64, 18, 17);
      g.fillStyle = '#27302d'; g.fillRect(8, 16, 26, 46); g.fillStyle = '#56685f'; g.fillRect(10, 18, 22, 43); g.fillStyle = '#9fb0a0'; g.fillRect(12, 20, 18, 16); g.fillStyle = '#6d8078'; g.fillRect(20, 20, 2, 16);
      g.fillStyle = '#d9cfae'; g.fillRect(118, 20, 22, 15); g.fillStyle = '#b3412f'; g.fillRect(120, 22, 18, 3); g.fillStyle = '#6b6250'; for (let i = 0; i < 3; i += 1) g.fillRect(120, 27 + i * 3, 12 + ((i * 5) % 7), 1);
      g.fillStyle = '#1d2422'; for (const x of [0, 156]) g.fillRect(x, 0, 4, H);
      g.fillStyle = '#8a7a52'; g.fillRect(0, 0, W, 5); g.fillStyle = '#6a5c3c'; g.fillRect(0, 5, W, 2);
      g.fillStyle = '#b9a873'; for (let y = 7; y < 7 + 6 - Math.min(4, day); y += 2) g.fillRect(4, y, W - 8, 1);
    } else if (kind === 'office') {
      g.fillStyle = '#4a4436'; g.fillRect(0, 0, W, H);
      dots(g, 0, 0, W, 80, '#655a42', (i, j) => dither(i, j, 1.05 - Math.hypot((i - 112) / 70, (j - 28) / 60)));
      g.fillStyle = '#262a30'; g.fillRect(8, 8, 40, 42); g.fillStyle = '#16202c'; g.fillRect(10, 10, 36, 38); g.fillStyle = '#26364a'; for (let i = 0; i < 9; i += 1) { const h = 6 + rnd() * 18; g.fillRect(10 + i * 4, 48 - h, 4, h); }
      g.fillStyle = '#e0b45a'; for (let i = 0; i < 12; i += 1) g.fillRect(11 + Math.floor(rnd() * 34), 30 + Math.floor(rnd() * 16), 1, 1);
      g.fillStyle = '#7a7058'; for (let y = 11; y < 24; y += 3) g.fillRect(10, y, 36, 1); g.fillStyle = '#262a30'; g.fillRect(27, 10, 2, 38);
      g.fillStyle = '#3b4a44'; g.fillRect(126, 22, 28, 60); g.fillStyle = '#50635b'; for (const y of [24, 43, 62]) { g.fillRect(128, y, 24, 17); g.fillStyle = '#c9b36a'; g.fillRect(137, y + 7, 6, 2); g.fillStyle = '#50635b'; }
      g.fillStyle = '#d9cfae'; g.fillRect(64, 10, 16, 20); g.fillRect(84, 14, 20, 14); g.fillStyle = '#b3412f'; g.fillRect(70, 9, 2, 2); g.fillRect(93, 13, 2, 2); g.fillRect(72, 12, 20, 1);
    } else {
      g.fillStyle = '#0e1114'; g.fillRect(0, 0, W, H);
      const col = kind === 'phone' ? '#1f2f33' : '#1a1a22';
      dots(g, 0, 0, W, H, col, (i, j) => dither(i, j, 1 - Math.hypot((i - 80) / 70, (j - 50) / 50)));
    }
    return c;
  }
  // The sill in front of the person, drawn separately so it covers their chest.
  function counter(kind) {
    const [c, g] = sheet(W, 18);
    if (kind === 'window') {
      g.fillStyle = '#20282a'; g.fillRect(0, 0, W, 18); g.fillStyle = '#7d6a45'; g.fillRect(0, 2, W, 9); g.fillStyle = '#9c8658'; g.fillRect(0, 2, W, 2); g.fillStyle = '#4d4029'; g.fillRect(0, 11, W, 2);
      g.fillStyle = '#14181a'; g.fillRect(62, 4, 36, 5); g.fillStyle = '#5b6b66'; g.fillRect(64, 5, 32, 3);
    } else { g.fillStyle = '#5a3d22'; g.fillRect(0, 2, W, 16); g.fillStyle = '#7d5730'; g.fillRect(0, 2, W, 3); g.fillStyle = '#3c2815'; g.fillRect(0, 12, W, 1); }
    return c;
  }

  // A thumbprint as ridges around a core. The same type and seed always give
  // the same print; `worn` breaks it up the way glass and powder do.
  function thumb({ type, seed }, { worn = false, size = 76 } = {}) {
    const w = size; const h = Math.round(size * 1.25); const [c, g] = sheet(w, h);
    const rnd = random(hash(`print/${type}/${seed}`)); const img = g.createImageData(w, h);
    const wob = [rnd() * 6, rnd() * 6, 0.5 + rnd() * 0.5, rnd() * 6]; const lean = (rnd() - 0.5) * 0.5; const gap = 5.1 + rnd() * 1.1;
    const cuts = Array.from({ length: 9 }, () => [rnd() * w, rnd() * h, 2 + rnd() * 2.4]);
    const scar = [0.2 + rnd() * 0.6, rnd() * 1.4 - 0.7];
    const dust = random(hash(`worn/${seed}`));
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
      const x = (i - w / 2) / (w / 2); const y = (j - h * 0.47) / (w / 2);
      const X = x + lean * y; let f;
      if (type === 'whorl') f = Math.hypot(X * 1.15, y * 0.9) * 1.0;
      else if (type === 'loop') f = y < 0 ? Math.hypot(X * 1.25, y) : Math.abs(X * 1.25 - y * 0.28 * Math.sign(wob[2] - 0.75)) + Math.max(0, y - 0.9) * 0.3;
      else if (type === 'arch') f = y * 0.95 + 0.62 * Math.exp(-X * X * 5) + 1.2;
      else { const a = Math.hypot(X - 0.02, (y + 0.3) * 1.15); const b = Math.hypot(X + 0.02, (y - 0.34) * 1.15); f = Math.min(a, b) + 0.16 * Math.sin(Math.atan2(y, X) * 2); }
      const v = Math.sin((f * (w / 2) * 2 * Math.PI) / gap + Math.sin(x * 3 + wob[0]) * 0.8 + Math.sin(y * 3.4 + wob[1]) * 0.8);
      const edge = (x / 0.9) ** 2 + ((y - 0.05) / 1.12) ** 2;
      let on = v > -0.05 && edge < 1;
      if (cuts.some(([cx, cy, r]) => Math.hypot(i - cx, j - cy) < r)) on = false;
      if (Math.abs(x - (scar[0] - 0.5) * 1.4 - y * scar[1] * 0.4) < 0.035 && Math.abs(y) < 0.42) on = false;
      if (worn) { if (x > 0.42 + 0.14 * Math.sin(y * 5) || y > 0.78) on = false; if (dust() < 0.24) on = !on && edge < 1.15 && dust() < 0.45; }
      const k = (j * w + i) * 4; const q = worn ? [214, 226, 220] : [38, 36, 52];
      img.data[k] = q[0]; img.data[k + 1] = q[1]; img.data[k + 2] = q[2]; img.data[k + 3] = on ? 255 : 0;
    }
    g.putImageData(img, 0, 0);
    c.className = 'thumb'; return c;
  }

  const SEALS = {
    anchor: ['.....##.....', '....#..#....', '.....##.....', '..########..', '.....##.....', '.....##.....', '.....##.....', '#....##....#', '##...##...##', '.###.##.###.', '...######...', '.....##.....'],
    star: ['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '..########..', '..########..', '.####..####.', '.###....###.', '##........##', '............'],
  };
  function seal(kind) {
    const [c, g] = sheet(20, 20); g.fillStyle = '#8f2d24';
    for (let a = 0; a < 64; a += 1) g.fillRect(Math.round(9.5 + 9 * Math.cos(a / 10.2)), Math.round(9.5 + 9 * Math.sin(a / 10.2)), 1, 1);
    SEALS[kind].forEach((line, j) => [...line].forEach((ch, i) => { if (ch === '#') g.fillRect(4 + i, 4 + j, 1, 1); }));
    c.className = 'seal'; return c;
  }

  Object.assign(CCB, { backdrop, counter, thumb, seal });
})();
