// Your office: one picture of a room, with everything in it where you left it.
// The picture, the places you can tap and the moving light all share one box
// that always covers the screen, tall on a phone and wide on a computer.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, prefs, playSound } = CCB;
  // Where things are in each picture, in percent: left, top, width, height. Made by the same script that draws the room.
  const ROOMS = CCB.OFFICE_ROOMS;
  const THINGS = [['computer', 'Computer'], ['phone', 'Phone'], ['notes', 'Notes'], ['cabinet', 'Case file'], ['shelf', 'Evidence'], ['board', 'Board'], ['door', 'Door']];

  // on: { computer(), phone(), notes(), cabinet(), shelf(), board(), door() }
  function createOffice(on) {
    const pic = el('img.room-pic', { alt: 'Your office', draggable: false });
    const rain = el('canvas.room-rain'); const glow = el('div.room-neon'); const crt = el('div.room-crt'); const lamp = el('div.room-lamp');
    const shadow = el('div.room-shadow'); const hands = [el('i.hand.is-hour'), el('i.hand')]; const clock = el('div.room-clock', {}, hands);
    const spots = Object.fromEntries(THINGS.map(([id, label]) => { const tag = el('b', {}, label); const count = el('em', { hidden: true }); return [id, { tag, count, node: el(`button.spot.is-${id}`, { type: 'button', onclick: () => on[id]() }, el('span', {}, tag, count)) }]; }));
    const box = el('div.room', {}, pic, rain, glow, clock, shadow, crt, lamp, Object.values(spots).map((s) => s.node));
    const line = el('p.room-line', { role: 'status' });
    const node = el('section.hub', { 'aria-label': 'Your office', hidden: true }, box, line);
    let time = 'day'; let shape = ''; let frame = 0; let drops = [];

    const place = (n, r) => { if (!r) return; n.style.left = `${r[0]}%`; n.style.top = `${r[1]}%`; n.style.width = `${r[2]}%`; n.style.height = `${r[3]}%`; };
    function fit() {
      const w = node.clientWidth; const h = node.clientHeight; if (!w || !h) return;
      const next = w / h > 1.05 ? 'l' : 'p'; const room = ROOMS[next]; const [W, H] = room.size;
      const k = Math.max(w / W, h / H);
      box.style.width = `${W * k}px`; box.style.height = `${H * k}px`; box.style.left = `${(w - W * k) / 2}px`; box.style.top = `${(h - H * k) * (next === 'l' ? 0.72 : 0.6)}px`;
      const src = `assets/office/${next}-${time}.webp`; if (pic.getAttribute('src') !== src) pic.src = src;
      if (next !== shape) {
        shape = next; box.dataset.shape = next;
        for (const [id] of THINGS) place(spots[id].node, room[id]);
        place(rain, room.window); place(glow, room.window); place(shadow, room.doorglass); place(clock, room.clock); place(crt, room.computer); place(lamp, room.lamp);
      }
    }
    new ResizeObserver(() => { fit(); labels(); }).observe(node);
    // A narrow screen cuts the sides off the picture. Labels near the edge move back in.
    function labels() {
      const edge = node.getBoundingClientRect(); if (!edge.width) return;
      for (const [id] of THINGS) { const s = spots[id].tag.parentElement; s.style.removeProperty('--dx'); const r = s.getBoundingClientRect(); const over = Math.max(0, r.right - edge.right + 8) - Math.max(0, edge.left + 8 - r.left); if (over) s.style.setProperty('--dx', `${-over}px`); }
    }

    // Rain on the glass: short strokes, drawn small and scaled up like the picture.
    function wet() {
      cancelAnimationFrame(frame); const g = rain.getContext('2d'); const W = rain.width = 46; const H = rain.height = 70;
      drops = Array.from({ length: 26 }, () => [Math.random() * W, Math.random() * H, 1.1 + Math.random() * 1.7]); let last = 0;
      const step = (t) => {
        if (node.hidden || !node.isConnected) return; frame = requestAnimationFrame(step); if (t - last < 50) return; last = t;
        g.clearRect(0, 0, W, H); g.fillStyle = time === 'day' ? '#e8f2f6a0' : '#a9c4e890';
        for (const d of drops) { d[1] += d[2] * 2.6; d[0] -= d[2] * 0.35; if (d[1] > H) { d[1] = -5; d[0] = Math.random() * (W + 10); } g.fillRect(d[0] | 0, d[1] | 0, 1, 3 + (d[2] | 0)); }
      };
      if (prefs.motion) frame = requestAnimationFrame(step);
    }
    // state: { time, line, door: { label, look } | null, counts: { id: n }, hot: [ids], clock: hours }
    function show(s) {
      time = s.time; node.dataset.time = time; node.hidden = false; line.textContent = s.line ?? '';
      for (const [id] of THINGS) { const n = s.counts?.[id] ?? 0; spots[id].count.hidden = !n; spots[id].count.textContent = n || ''; spots[id].node.classList.toggle('is-hot', Boolean(s.hot?.includes(id))); }
      spots.door.tag.textContent = s.door?.label ?? 'Door';
      shadow.style.backgroundImage = s.door?.look ? `url("assets/${s.door.look}.webp")` : ''; shadow.classList.toggle('is-here', Boolean(s.door?.look));
      const h = s.clock ?? 9; hands[0].style.rotate = `${(h % 12) * 30}deg`; hands[1].style.rotate = `${(h % 1) * 360}deg`;
      fit(); labels(); wet();
    }
    function hide() { node.hidden = true; cancelAnimationFrame(frame); }
    // The view leans a little toward the pointer.
    node.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !prefs.motion) return; node.style.setProperty('--mx', (e.clientX / node.clientWidth - 0.5).toFixed(3)); node.style.setProperty('--my', (e.clientY / node.clientHeight - 0.5).toFixed(3)); });
    setInterval(() => { if (!node.hidden && node.isConnected && time === 'eve' && prefs.motion && Math.random() < 0.3) { box.classList.remove('is-flash'); void box.offsetWidth; box.classList.add('is-flash'); setTimeout(() => playSound('thunder'), 700); } }, 21000);
    return { node, show, hide, set line(t) { line.textContent = t; } };
  }

  // A panel that lies over the office: notes, the evidence shelf, the board, the computer.
  function createSheet(root, name, title) {
    const body = el('div.sheet-body'); const extra = el('div.sheet-extra');
    const node = el(`section.sheet.is-${name}`, { role: 'dialog', 'aria-label': title, hidden: true }, el('header', {}, el('b', {}, title), extra, el('button.btn', { type: 'button', onclick: () => close() }, 'Close')), body);
    root.append(node); let after = null;
    function open(done) { after = done ?? null; node.hidden = false; body.scrollTop = 0; }
    function close() { if (node.hidden) return; node.hidden = true; const f = after; after = null; f?.(); }
    return { node, body, extra, open, close, get shown() { return !node.hidden; } };
  }

  Object.assign(CCB, { createOffice, createSheet });
})();
