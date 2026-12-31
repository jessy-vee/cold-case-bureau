// Finds pictures in /assets/<case id>/ and stands in for the ones that are not
// there yet. A file only has to have the right name: see CLAUDE.md.
(() => {
  const CCB = (window.CCB ??= {});
  const { hash, random, portraitCanvas } = CCB;
  const TYPES = ['jpg', 'png', 'webp']; // First match wins, so a .jpg replaces a shipped .webp.
  const known = new Map();

  const probe = (url) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ url, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });

  // name: "case01/scene-slip". Resolves to { url, type, width, height } or null.
  function findImage(name) {
    if (!known.has(name)) {
      known.set(name, Promise.all(TYPES.map((type) => probe(`assets/${name}.${type}`))).then((hits) => {
        const i = hits.findIndex(Boolean);
        return i < 0 ? null : { ...hits[i], type: TYPES[i] };
      }));
    }
    return known.get(name);
  }

  const drawn = new Map();
  let queue = Promise.resolve();
  function drawnPortrait(look, seed) {
    if (!drawn.has(seed)) {
      queue = queue.then(() => portraitCanvas(look ?? {}, seed));
      drawn.set(seed, queue.then((canvas) => canvas.toDataURL('image/jpeg', 0.85)));
    }
    return drawn.get(seed);
  }

  // Fills an <img> with the person's photo, or a generated one.
  async function loadPortrait(img, caseId, slug, look) {
    const photo = await findImage(`${caseId}/${slug}`);
    img.src = photo ? photo.url : await drawnPortrait(look, `${caseId}/${slug}`);
    img.classList.add('is-ready');
  }

  // A security-camera still of an empty room, with a marker at each hotspot.
  function drawScene(photo, uv) {
    const c = document.createElement('canvas');
    c.width = 1200; c.height = 800;
    const g = c.getContext('2d');
    const rnd = random(hash(photo.id));
    const horizon = 250 + rnd() * 90;
    const wall = g.createLinearGradient(0, 0, 0, horizon);
    wall.addColorStop(0, uv ? '#0a0830' : '#1c2221'); wall.addColorStop(1, uv ? '#171252' : '#4a5450');
    g.fillStyle = wall; g.fillRect(0, 0, 1200, horizon);
    const floor = g.createRadialGradient(600, 560, 40, 600, 560, 760);
    floor.addColorStop(0, uv ? '#2b2388' : '#a3aaa2'); floor.addColorStop(1, uv ? '#070520' : '#1d2322');
    g.fillStyle = floor; g.fillRect(0, horizon, 1200, 800 - horizon);
    g.strokeStyle = uv ? '#3d35a855' : '#20262588'; g.lineWidth = 2;
    for (let i = -14; i <= 14; i += 1) { g.beginPath(); g.moveTo(600 + i * 45, horizon); g.lineTo(600 + i * 240, 800); g.stroke(); }
    for (let i = 1; i < 9; i += 1) { const y = horizon + (800 - horizon) * (i / 9) ** 2; g.beginPath(); g.moveTo(0, y); g.lineTo(1200, y); g.stroke(); }
    photo.hotspots.forEach((h) => {
      const x = h.x * 12; const y = h.y * 8;
      if (h.uv) {
        if (!uv) return;
        g.filter = 'blur(14px)'; g.fillStyle = '#5fe0ffcc';
        for (let i = 0; i < 12; i += 1) { g.beginPath(); g.ellipse(x + (rnd() - 0.5) * 150, y + (rnd() - 0.5) * 46, 18 + rnd() * 46, 7 + rnd() * 15, rnd(), 0, 7); g.fill(); }
        g.filter = 'none';
        return;
      }
      g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x + 4, y + 30, 36, 9, 0, 0, 7); g.fill();
      g.fillStyle = uv ? '#a6ff3d' : '#d8b32b'; g.beginPath(); g.moveTo(x - 25, y + 28); g.lineTo(x - 17, y - 24); g.lineTo(x + 17, y - 24); g.lineTo(x + 25, y + 28); g.fill();
    });
    const px = g.getImageData(0, 0, 1200, 800);
    for (let i = 0; i < px.data.length; i += 4) {
      const n = (rnd() - 0.5) * 40 - (Math.floor(i / 4800) % 4 === 0 ? 12 : 0);
      px.data[i] += n; px.data[i + 1] += n; px.data[i + 2] += n;
    }
    g.putImageData(px, 0, 0);
    return c.toDataURL('image/jpeg', 0.82);
  }

  // Resolves to { normal, uv, uvIsFilter, ratio } with ready-to-use URLs.
  async function loadScene(caseId, photo) {
    const name = `${caseId}/scene-${photo.id}`;
    const main = await findImage(name);
    if (!main) return { normal: drawScene(photo, false), uv: drawScene(photo, true), uvIsFilter: false, ratio: 1.5 };
    const plate = await findImage(`${name}-uv`);
    // A UV plate only belongs to the photo it was made with. A replacement photo
    // without its own plate gets a colour filter instead.
    const matches = plate && plate.type === main.type;
    return { normal: main.url, uv: matches ? plate.url : main.url, uvIsFilter: !matches, ratio: main.width / main.height };
  }

  Object.assign(CCB, { findImage, loadPortrait, loadScene });
})();
