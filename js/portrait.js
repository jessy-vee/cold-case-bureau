// Procedural mugshots: a small ray-marched bust, lit hard and printed badly,
// used until a real photo is dropped into /assets/. Pure maths up to toCanvas().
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

  // Repeatable per-point noise, for soft hairlines and strands.
  const feather = (x, y) => { const v = Math.sin(Math.round(x * 90) * 12.99 + Math.round(y * 90) * 78.23) * 43758.5; return v - Math.floor(v) - 0.5; };

  function hash(text) {
    let h = 2166136261;
    for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }
  function random(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // look: { build, jaw, hair: bald|short|crop|long|bun, tone, beard, glasses, age }
  function makeBust(look) {
    const W = 0.5 * (look.build ?? 1);
    const jaw = look.jaw ?? 1;
    const hair = look.hair ?? 'short';
    return (x, y, z) => {
      const ax = Math.abs(x);
      let head = ell(x, y - 0.2, z + 0.08, W + 0.1, 0.68, 0.7);
      head = smin(head, ell(x, y + 0.34, z - 0.1, W * 0.84 * jaw, 0.46, 0.46), 0.22);
      head = smin(head, ell(ax - 0.3, y + 0.08, z - 0.36, 0.17, 0.13, 0.14), 0.16);
      head = smin(head, cap(ax, y, z, 0.07, 0.2, 0.55, 0.36, 0.24, 0.42, 0.055), 0.12);
      head = smax(head, -ell(ax - 0.22, y - 0.09, z - 0.66, 0.15, 0.085, 0.13), 0.12);
      head = smin(head, cap(x, y, z, 0, 0.12, 0.58, 0, -0.13, 0.72, 0.05), 0.09);
      head = smin(head, ell(ax - 0.065, y + 0.17, z - 0.64, 0.06, 0.045, 0.07), 0.05);
      head = smin(head, ell(x, y + 0.385, z - 0.5, 0.17, 0.035, 0.09), 0.05);
      head = smin(head, ell(x, y + 0.455, z - 0.49, 0.14, 0.04, 0.09), 0.05);
      head = smax(head, -cap(ax, y, z, 0, -0.418, 0.63, 0.15, -0.425, 0.55, 0.011), 0.03);
      head = smin(head, ell(x, y + 0.68, z - 0.38, 0.15 * jaw, 0.1, 0.14), 0.14);
      if (look.age > 50) head = smax(head, -cap(ax, y, z, 0.12, -0.2, 0.68, 0.23, -0.44, 0.55, 0.016), 0.06);
      head = smin(head, ell(ax - W - 0.1, y - 0.03, z + 0.08, 0.06, 0.16, 0.1), 0.04);
      head = smin(head, cap(x, y, z, 0, -0.5, -0.12, 0, -1.2, -0.2, 0.31 * (look.build ?? 1)), 0.12);
      let best = head; let id = 1;
      const eye = Math.hypot(ax - 0.22, y - 0.085, z - 0.44) - 0.115;
      if (eye < best) { best = eye; id = 2; }
      let cloth = smin(ell(x, y + 1.62, z + 0.2, 1.22 * (look.build ?? 1), 0.6, 0.48), cap(ax, y, z, 0.1, -1.1, 0.08, 0.36, -0.9, -0.3, 0.08), 0.12);
      if (cloth < best) { best = cloth; id = 3; }
      if (hair !== 'bald') {
        const grow = hair === 'crop' ? 0.022 : 0.06;
        let h = ell(x, y - 0.24, z + 0.12, W + 0.1 + grow, 0.7 + grow, 0.72 + grow);
        // Hairline: high over the forehead, falling to the nape behind the ears.
        const f = Math.min(1, Math.max(0, (z + 0.2) / 0.42));
        const nape = hair === 'long' ? -0.8 : -0.12;
        const front = (hair === 'crop' ? 0.56 : 0.55) + Math.sin(x * 17 + 1) * 0.018 + feather(x, y) * 0.07 + (look.part ? x * look.part : 0) - ax * 0.12;
        h = smax(h, nape + (front - nape) * f * f * (3 - 2 * f) - y, 0.04);
        if (hair === 'long') h = smin(h, cap(ax, y, z, W + 0.07, 0.3, -0.12, W + 0.13, -0.95, -0.02, 0.15), 0.18);
        if (hair === 'bun') h = smin(h, ell(x - 0.04, y - 0.86, z + 0.46, 0.27, 0.22, 0.25), 0.05);
        h += Math.sin(Math.atan2(x, 1.15 - y) * 38) * 0.0025;
        if (h < best) { best = h; id = 4; }
      }
      if (look.beard) {
        let b = ell(x, y + 0.42, z - 0.12, W * 0.88 * jaw, 0.45, 0.47);
        b = smax(b, y + 0.27 - ax * 0.35 + feather(x, y) * 0.05, 0.05);
        b = smin(b, ell(x, y + 0.68, z - 0.38, 0.2 * jaw, 0.14, 0.18), 0.1);
        b = smax(b, -ell(x, y + 0.42, z - 0.6, 0.14, 0.05, 0.16), 0.03) ;
        if (b < best) { best = b; id = 5; }
      }
      if (look.glasses) {
        const r = Math.hypot((ax - 0.23) / 1.18, y - 0.09) - 0.155;
        const g = Math.min(Math.hypot(r, z - 0.63 + ax * 0.12) - 0.009, cap(ax, y, z, 0.03, 0.12, 0.65, 0.07, 0.12, 0.645, 0.012));
        if (g < best) { best = g; id = 6; }
      }
      return [best, id];
    };
  }

  // Returns brightness per pixel. Yields between rows so the desk stays smooth.
  async function renderBust(look, width, height, pause) {
    const map = makeBust(look);
    const out = new Float32Array(width * height);
    const turn = look.turn ?? 0.12;
    const cs = Math.cos(turn); const sn = Math.sin(turn);
    const at = (x, y, z) => map(x * cs - z * sn, y, x * sn + z * cs);
    const tone = look.tone ?? 0.62;
    const albedo = [0, tone, 0.75, 0.13, look.hairTone ?? 0.12, (look.hairTone ?? 0.12) * 1.2, 0.05];
    const L = [-0.5, 0.78, 0.38]; const e = 0.012;
    for (let j = 0; j < height; j += 1) {
      if (pause && j % 6 === 0) await pause();
      for (let i = 0; i < width; i += 1) {
        const px = ((i + 0.5) / width - 0.5) * 2.5;
        const py = 1.32 - ((j + 0.5) / height) * 2.5 * (height / width);
        let z = 1.1; let hit = null;
        for (let s = 0; s < 44 && z > -1.3; s += 1) {
          const d = at(px, py, z);
          if (d[0] < 0.004) { hit = d; break; }
          z -= Math.max(d[0] * 0.85, 0.003);
        }
        // Lineup wall behind the head.
        let v = 0.33 - Math.hypot(px + 0.2, py - 0.3) * 0.11;
        const mark = ((py + 3) % 0.36) / 0.36;
        if (mark < 0.03) v *= 0.45;
        const shade = at(px - 0.34, py + 0.2, -0.75)[0];
        v *= 0.42 + 0.58 * Math.min(1, Math.max(0, shade * 3.2 + 0.15));
        if (hit) {
          const nx0 = at(px + e, py, z)[0] - at(px - e, py, z)[0];
          const ny0 = at(px, py + e, z)[0] - at(px, py - e, z)[0];
          const nz0 = at(px, py, z + e)[0] - at(px, py, z - e)[0];
          const n = Math.hypot(nx0, ny0, nz0) || 1;
          const nx = nx0 / n; const ny = ny0 / n; const nz = nz0 / n;
          let shadow = 1;
          for (let t = 0.05, s = 0; s < 12 && t < 1.3; s += 1) {
            const d = at(px + L[0] * t, py + L[1] * t, z + L[2] * t)[0];
            shadow = Math.min(shadow, Math.max(0, d * 9 / t));
            if (shadow < 0.02) break;
            t += Math.max(d, 0.05);
          }
          const ao = Math.min(1, 0.35 + at(px + nx * 0.12, py + ny * 0.12, z + nz * 0.12)[0] * 5.4);
          const key = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * shadow;
          const rim = Math.max(0, nx * 0.85 + ny * 0.2 - nz * 0.1) ** 2;
          const spec = Math.max(0, nx * -0.35 + ny * 0.32 + nz * 0.88) ** 26 * shadow;
          let a = albedo[hit[1]];
          if (hit[1] === 2) {
            const qx = Math.abs(px * cs - z * sn) - 0.22;
            a = Math.hypot(qx, py - 0.08) < 0.058 ? 0.015 : 0.24;
          }
          if (hit[1] === 4 || hit[1] === 5) a *= 0.55 + 1.1 * Math.abs(Math.sin(Math.atan2(px, 1.2 - py) * 70 + feather(px, 1) * 2.2)) ;
          v = a * (key * 1.12 + rim * 0.34 + 0.05 * nz + 0.03) * ao + spec * (hit[1] === 1 ? 0.16 : 0.09);
        }
        out[j * width + i] = v;
      }
    }
    return out;
  }

  // Cheap print: crushed contrast, grain, dust, a scan line or two.
  async function toCanvas(look, seed, width = 150, height = 180) {
    const light = await renderBust(look, width, height, () => new Promise((next) => setTimeout(next)));
    const rnd = random(hash(seed));
    const small = document.createElement('canvas');
    small.width = width; small.height = height;
    const sctx = small.getContext('2d');
    const data = sctx.createImageData(width, height);
    for (let i = 0; i < light.length; i += 1) {
      let v = Math.min(1, light[i] * 1.55) ** 0.72;
      v = v * v * (3 - 2 * v);
      data.data[i * 4] = v * 236 + 10; data.data[i * 4 + 1] = v * 226 + 11; data.data[i * 4 + 2] = v * 204 + 14; data.data[i * 4 + 3] = 255;
    }
    sctx.putImageData(data, 0, 0);
    const big = document.createElement('canvas');
    big.width = width * 3; big.height = height * 3;
    const ctx = big.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, big.width, big.height);
    const px = ctx.getImageData(0, 0, big.width, big.height);
    for (let i = 0; i < px.data.length; i += 4) {
      const y = Math.floor(i / 4 / big.width);
      const n = (rnd() - 0.5) * 46 - (y % 3 === 0 ? 9 : 0);
      px.data[i] += n; px.data[i + 1] += n; px.data[i + 2] += n;
    }
    ctx.putImageData(px, 0, 0);
    ctx.strokeStyle = 'rgba(255,250,235,.35)';
    for (let i = 0; i < 9; i += 1) {
      const x = rnd() * big.width; const y = rnd() * big.height;
      ctx.lineWidth = 0.5 + rnd(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 12, y + rnd() * 46); ctx.stroke();
    }
    return big;
  }

  Object.assign(CCB, { hash, random, renderBust, portraitCanvas: toCanvas });
})();
