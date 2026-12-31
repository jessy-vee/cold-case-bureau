// The forensic light table: full-size photo, magnifier, UV plate, hotspots.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, loadScene, playSound, openOverlay, prefs } = CCB;
  const ZOOM = { min: 1.8, max: 5, start: 2.6 };

  // ctx = { caseId, pins(), pick(ref), uvSeen, onUv() }
  async function openLightbox(doc, photo, ctx, { uv = false } = {}) {
    const box = document.getElementById('overlay');
    const state = { uv: false, lens: true, zoom: ZOOM.start, x: 0.5, y: 0.45, current: null };
    const pictures = await loadScene(ctx.caseId, photo);

    const image = () => el('img', { src: state.uv ? pictures.uv : pictures.normal, alt: '', draggable: 'false', class: state.uv && pictures.uvIsFilter ? 'uv-filter' : '' });
    const plate = el('div.lb-plate', {}, image());
    const enlarged = el('div.lb-enlarged', {}, image());
    const lens = el('div.lb-lens', { tabindex: '0', role: 'slider', 'aria-label': 'Magnifying glass. Arrow keys move it, plus and minus change its strength.', 'aria-valuemin': String(ZOOM.min), 'aria-valuemax': String(ZOOM.max) },
      el('div.lb-glass', {}, enlarged), el('span.lb-handle'));
    const spots = el('div.lb-spots');
    const stage = el('div.lb-stage', { style: `--ratio:${pictures.ratio}` }, plate, spots, lens);
    plate.firstChild.alt = photo.alt;
    const note = el('div.lb-note', { 'aria-live': 'polite' });
    const uvButton = el('button.btn.lb-uv', { type: 'button', 'aria-pressed': 'false', onclick: () => setUv(!state.uv) }, 'UV light');
    const lensButton = el('button.btn', { type: 'button', 'aria-pressed': 'true', onclick: () => { state.lens = !state.lens; lens.hidden = !state.lens; lensButton.setAttribute('aria-pressed', String(state.lens)); } }, 'Magnifier');
    const panel = el('div.lb', {},
      el('header.lb-bar', {}, el('h2', {}, doc.title), uvButton, lensButton, el('button.btn.btn-primary', { type: 'button', onclick: () => box.close() }, 'Close')),
      el('div.lb-table', {}, stage), note);

    const visible = () => photo.hotspots.filter((h) => !h.uv || state.uv);

    function drawSpots() {
      fill(spots, visible().map((h) => {
        const ref = `${doc.id}.${h.id}`;
        const pin = ctx.pins().indexOf(ref) + 1;
        return el('button.hotspot', {
          type: 'button', 'data-pin': pin ? String(pin) : '', 'aria-label': h.text, 'aria-pressed': String(state.current === h),
          style: `left:${h.x}%;top:${h.y}%`, class: h.uv ? 'is-uv' : '',
          onclick: () => { state.current = h; playSound('mark'); drawSpots(); drawNote(); },
        }, el('span', {}, String.fromCharCode(65 + photo.hotspots.indexOf(h))));
      }));
    }

    function drawNote() {
      const h = state.current;
      if (!h) {
        fill(note, el('p', {}, `${photo.caption} Drag the glass over the photo, and tap a letter to read what was logged there.`));
        return;
      }
      const ref = `${doc.id}.${h.id}`;
      const pin = ctx.pins().indexOf(ref) + 1;
      fill(note, el('p', {}, h.text), el('button.btn', { type: 'button', class: pin ? `pin-${pin}` : 'btn-primary', onclick: () => { ctx.pick(ref); drawSpots(); drawNote(); } }, pin ? 'Remove from compare' : 'Use in compare'));
    }

    function setUv(on) {
      state.uv = on;
      playSound('switch');
      uvButton.setAttribute('aria-pressed', String(on));
      panel.classList.toggle('is-uv', on);
      plate.replaceChildren(image()); plate.firstChild.alt = photo.alt;
      enlarged.replaceChildren(image());
      if (!on && state.current?.uv) state.current = null;
      if (on) ctx.onUv();
      drawSpots(); drawNote();
    }

    // The lens shows the same picture, scaled about the point under its centre.
    function moveLens() {
      const w = stage.clientWidth; const h = stage.clientHeight; const size = lens.offsetWidth;
      lens.style.transform = `translate(${state.x * w - size / 2}px, ${state.y * h - size / 2}px)`;
      enlarged.style.width = `${w}px`; enlarged.style.height = `${h}px`;
      const r = lens.clientWidth / 2;
      enlarged.style.transform = `translate(${r - state.x * w * state.zoom}px, ${r - state.y * h * state.zoom}px) scale(${state.zoom})`;
      lens.setAttribute('aria-valuenow', state.zoom.toFixed(1));
    }
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const goal = { x: state.x, y: state.y };
    const glide = () => {
      goal.x = clamp(goal.x); goal.y = clamp(goal.y);
      if (window.gsap && prefs.motion) gsap.to(state, { ...goal, duration: 0.22, ease: 'power2.out', overwrite: true, onUpdate: moveLens });
      else { Object.assign(state, goal); moveLens(); }
    };
    let grip = null;
    lens.addEventListener('pointerdown', (event) => { grip = { x: event.clientX, y: event.clientY, gx: goal.x, gy: goal.y }; lens.setPointerCapture(event.pointerId); event.preventDefault(); lens.focus({ preventScroll: true }); });
    lens.addEventListener('pointermove', (event) => {
      if (!grip) return;
      goal.x = grip.gx + (event.clientX - grip.x) / stage.clientWidth;
      goal.y = grip.gy + (event.clientY - grip.y) / stage.clientHeight;
      glide();
    });
    const release = () => { grip = null; };
    lens.addEventListener('pointerup', release); lens.addEventListener('pointercancel', release);
    const zoomBy = (d) => { state.zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, state.zoom + d)); moveLens(); };
    stage.addEventListener('wheel', (event) => { event.preventDefault(); zoomBy(event.deltaY < 0 ? 0.3 : -0.3); }, { passive: false });
    lens.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[event.key];
      if (step) { goal.x += step[0]; goal.y += step[1]; glide(); event.preventDefault(); }
      if (event.key === '+' || event.key === '=') zoomBy(0.3);
      if (event.key === '-') zoomBy(-0.3);
    });

    box.className = 'overlay overlay-lightbox';
    box.setAttribute('aria-label', doc.title);
    box.replaceChildren(panel);
    const watch = new ResizeObserver(moveLens);
    watch.observe(stage);
    // A late "close" from the panel before this one must not empty this one.
    const tidy = () => { if (box.open) return; box.removeEventListener('close', tidy); watch.disconnect(); panel.remove(); };
    box.addEventListener('close', tidy);
    box.showModal();
    drawSpots(); drawNote(); moveLens();
    if (uv) setUv(true);
    openOverlay(panel);
  }

  Object.assign(CCB, { openLightbox });
})();
