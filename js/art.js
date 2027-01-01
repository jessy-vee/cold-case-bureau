// Thumbprints, drawn in code.
(() => {
  const CCB = (window.CCB ??= {});
  const { hash, random } = CCB;

  function sheet(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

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

  Object.assign(CCB, { thumb });
})();
