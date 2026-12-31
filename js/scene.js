// The room around the case file: rendered desk, live rain and city lights
// behind the window, lamp glow, steam. Nothing here affects the game.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, prefs, onPrefs, random } = CCB;

  // Where the glass is in assets/ui/desk.webp, as fractions of the picture.
  const GLASS = { left: 0.08, top: 0, width: 0.82, height: 0.275 };
  const FPS = 30;
  let canvas; let g; let city; let drops = []; let cars = []; let frame = 0; let last = 0; let root;

  function buildScene() {
    canvas = el('canvas.scene-glass', { 'aria-hidden': 'true' });
    canvas.style.cssText = `left:${GLASS.left * 100}%;top:${GLASS.top * 100}%;width:${GLASS.width * 100}%;height:${GLASS.height * 100}%`;
    root = el('div', { id: 'scene', 'aria-hidden': 'true' },
      el('div.scene-camera', {}, el('div.scene-frame', {},
        canvas,
        el('img.scene-desk', { src: 'assets/ui/desk.webp', alt: '', draggable: 'false' }),
        el('div.scene-lamp'),
        el('div.scene-steam', {}, el('i'), el('i'), el('i')))),
      el('div.scene-vignette'));
    document.body.prepend(root);
    g = canvas.getContext('2d');
    canvas.width = 900; canvas.height = 170;
    paintCity();
    for (let i = 0; i < 110; i += 1) drops.push(newDrop(true));
    for (let i = 0; i < 7; i += 1) cars.push({ x: Math.random() * 900, v: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.5), y: 120 + Math.random() * 26 });
    draw(16);
    onPrefs(start);
    document.addEventListener('visibilitychange', start);
    if (window.gsap) {
      const camera = root.querySelector('.scene-frame');
      const x = gsap.quickTo(camera, 'x', { duration: 1.4, ease: 'power3' });
      const y = gsap.quickTo(camera, 'y', { duration: 1.4, ease: 'power3' });
      window.addEventListener('pointermove', (event) => {
        if (!prefs.desk || !prefs.motion || event.pointerType !== 'mouse') return;
        x((0.5 - event.clientX / innerWidth) * 16);
        y((0.5 - event.clientY / innerHeight) * 9);
      }, { passive: true });
    }
  }

  // Out-of-focus city, painted once.
  function paintCity() {
    city = document.createElement('canvas');
    city.width = 900; city.height = 170;
    const c = city.getContext('2d');
    const rnd = random(1187);
    const sky = c.createLinearGradient(0, 0, 0, 170);
    sky.addColorStop(0, '#0b1426'); sky.addColorStop(0.6, '#1c2a44'); sky.addColorStop(1, '#3a3346');
    c.fillStyle = sky; c.fillRect(0, 0, 900, 170);
    c.filter = 'blur(5px)';
    for (let i = 0; i < 24; i += 1) {
      const w = 30 + rnd() * 60; const h = 40 + rnd() * 100;
      c.fillStyle = `rgba(8,12,22,${0.45 + rnd() * 0.4})`;
      c.fillRect(i * 40 - 20 + rnd() * 20, 170 - h, w, h);
    }
    c.filter = 'none';
    const colours = ['255,176,92', '255,206,140', '255,120,72', '150,190,255', '255,86,80', '120,230,200'];
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 95; i += 1) {
      const x = rnd() * 900; const y = 40 + rnd() * 125; const r = 3 + rnd() ** 2 * 15;
      const colour = colours[Math.floor(rnd() ** 1.6 * colours.length)]; const a = 0.1 + rnd() * 0.28;
      const disc = c.createRadialGradient(x, y, 0, x, y, r);
      disc.addColorStop(0, `rgba(${colour},${a * 0.75})`); disc.addColorStop(0.82, `rgba(${colour},${a})`); disc.addColorStop(1, `rgba(${colour},0)`);
      c.fillStyle = disc; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  }

  function newDrop(anywhere) {
    return { x: Math.random() * 900, y: anywhere ? Math.random() * 170 : -4, r: 0.8 + Math.random() ** 3 * 3, v: 0, wait: Math.random() * 160, trail: [] };
  }

  function draw(dt) {
    const step = Math.min(dt, 60) / 16;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(city, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const car of cars) {
      car.x += car.v * step;
      if (car.x < -20) car.x = 920; if (car.x > 920) car.x = -20;
      const lamp = g.createRadialGradient(car.x, car.y, 0, car.x, car.y, 9);
      lamp.addColorStop(0, car.v > 0 ? 'rgba(255,240,205,.5)' : 'rgba(255,60,46,.5)'); lamp.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lamp; g.fillRect(car.x - 9, car.y - 9, 18, 18);
    }
    // Falling rain outside.
    g.strokeStyle = 'rgba(170,195,230,.13)'; g.lineWidth = 0.8;
    g.beginPath();
    for (let i = 0; i < 46; i += 1) { const x = Math.random() * 900; const y = Math.random() * 170; g.moveTo(x, y); g.lineTo(x - 2.5, y + 15); }
    g.stroke();
    // Beads and runs on the glass.
    g.globalCompositeOperation = 'source-over';
    drops.forEach((d, i) => {
      if (d.wait > 0) { d.wait -= step; d.r += 0.004 * step; } else {
        d.v += (0.02 + d.r * 0.012) * step * (Math.random() < 0.12 ? -4 : 1);
        d.v = Math.max(0, Math.min(d.v, 2.6));
        d.y += d.v * step; d.x += (Math.random() - 0.5) * 0.35 * step;
        if (Math.random() < 0.01) d.wait = 20 + Math.random() * 50;
        d.trail.push(d.x, d.y);
        if (d.trail.length > 56) d.trail.splice(0, 2);
        if (d.y > 176) { drops[i] = newDrop(false); return; }
      }
      if (d.trail.length > 4) {
        g.strokeStyle = 'rgba(190,212,240,.17)'; g.lineWidth = d.r * 0.9; g.lineCap = 'round';
        g.beginPath(); g.moveTo(d.trail[0], d.trail[1]);
        for (let k = 2; k < d.trail.length; k += 2) g.lineTo(d.trail[k], d.trail[k + 1]);
        g.stroke();
      }
      g.fillStyle = 'rgba(8,14,26,.42)'; g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 1.25, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(226,236,255,.75)'; g.beginPath(); g.arc(d.x - d.r * 0.25, d.y + d.r * 0.4, d.r * 0.36, 0, 7); g.fill();
    });
  }

  function start() {
    cancelAnimationFrame(frame);
    if (!prefs.desk || !prefs.motion || document.hidden) return;
    last = performance.now();
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / FPS - 2) return;
      draw(now - last);
      last = now;
    };
    frame = requestAnimationFrame(tick);
  }

  Object.assign(CCB, { buildScene });
})();
