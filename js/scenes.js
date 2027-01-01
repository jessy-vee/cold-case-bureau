// Crime scenes: several pictures of one place. Nothing is marked. The player
// taps what looks wrong, goes closer, and switches the lamp on for blood.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, picture, playSound, face, shake, prefs, findImage } = CCB;

  // Resolves when the player leaves. host: { file, state(), update(fn), onFound(spot, place) }
  function visitPlace(root, host, place, guide) {
    const { file } = host;
    return new Promise((resolve) => {
      let view = place.views[0]; let uv = false; const known = new Set([view.id]);
      for (const v of place.views) if (v.spots.some((t) => host.state().spots.includes(`${v.id}.${t.id}`))) known.add(v.id);
      const frame = el('div.scene-frame'); const strip = el('div.strip'); const speech = el('p'); const left = el('span.remain');
      const lamp = el('button.btn.lamp', { type: 'button', onclick: () => { uv = !uv; playSound('switch'); draw(); } }, 'UV lamp');
      const node = el('div.scene', { role: 'dialog', 'aria-label': place.name }, el('header', {}, el('div', {}, el('b', {}, place.name), el('small', {}, place.when)), lamp, el('button.btn', { type: 'button', onclick: done }, 'Leave')), frame, strip,
        el('footer', {}, face(guide.key, guide.look, { alt: guide.name }), el('div', {}, el('b', {}, guide.name), speech, left)));
      const views = new Map(place.views.map((v) => [v.id, v]));
      const all = place.views.flatMap((v) => v.spots.filter((t) => t.text).map((t) => `${v.id}.${t.id}`));
      function done() { node.remove(); resolve(); }
      const tell = (text) => { speech.textContent = text; speech.classList.remove('pop'); void speech.offsetWidth; speech.classList.add('pop'); };

      function draw() {
        lamp.hidden = !view.uv; if (!view.uv) uv = false;
        lamp.setAttribute('aria-pressed', String(uv)); node.classList.toggle('is-uv', uv);
        const name = view.img ?? view.id;
        const shot = picture(file.id, uv ? `${name}-uv` : name, view.name);
        const s = host.state();
        fill(frame, shot, view.spots.filter((t) => t.text && s.spots.includes(`${view.id}.${t.id}`) && Boolean(t.uv) === uv).map((t) => el('i.found', { style: `left:${t.x}%;top:${t.y}%;width:${t.w}%;height:${t.h}%` })), el('div.flash'));
        fill(strip, [...known].map((id) => el('button', { type: 'button', 'aria-label': views.get(id).name, 'aria-pressed': String(id === view.id), onclick: () => go(id) }, picture(file.id, views.get(id).img ?? id, ''), el('span', {}, views.get(id).name))));
        const n = all.filter((id) => !s.spots.includes(id)).length;
        left.textContent = n ? `${n} ${n === 1 ? 'thing' : 'things'} here you have not seen yet` : 'You have seen everything here';
      }
      function go(id) { view = views.get(id); known.add(id); uv = false; playSound('mark'); draw(); frame.classList.remove('zoom'); void frame.offsetWidth; frame.classList.add('zoom'); }
      frame.addEventListener('click', (e) => {
        const r = frame.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 100; const y = ((e.clientY - r.top) / r.height) * 100;
        const hit = view.spots.filter((t) => (t.go || Boolean(t.uv) === uv) && x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h).sort((a, b) => a.w * a.h - b.w * b.h)[0];
        if (!hit) { playSound('switch'); frame.append(el('i.miss', { style: `left:${x}%;top:${y}%` })); return; }
        if (!hit.text) { go(hit.go); return; }
        const id = `${view.id}.${hit.id}`; const fresh = !host.state().spots.includes(id);
        if (fresh) { playSound('good'); shake(40); host.update((s) => { s.spots.push(id); if (hit.doc && !s.docs.includes(hit.doc)) s.docs.push(hit.doc); }); }
        draw(); tell(hit.text);
        if (fresh) host.onFound(hit, place);
        if (hit.go) known.add(hit.go), draw();
      });
      root.append(node); draw(); tell('Take your time. Tap anything that looks wrong and we will go closer.');
      for (const v of place.views) { findImage(`${file.id}/${v.img ?? v.id}`); if (v.uv) findImage(`${file.id}/${v.id}-uv`); }
      if (prefs.motion) frame.classList.add('zoom');
    });
  }
  Object.assign(CCB, { visitPlace });
})();
