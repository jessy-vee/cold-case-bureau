// Animation. GSAP is bundled in /vendor so it works offline. Every function is
// a no-op when motion is off, and the game never waits on one to continue.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, prefs, hash, random } = CCB;
  const NS = 'http://www.w3.org/2000/svg';
  const on = () => prefs.motion && Boolean(window.gsap) && !document.hidden;

  // The old page slides off the desk while the new one is lifted into place.
  function swapPage(desk, oldSheet, sheet, side, from) {
    if (!on() || !sheet) return;
    const dir = side === 'left' ? -1 : 1;
    if (oldSheet?.box?.width) {
      const { node, box } = oldSheet;
      const ghost = el('div.ghost', {}, node);
      ghost.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${Math.min(box.height, innerHeight)}px`;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      document.body.append(ghost);
      gsap.to(ghost, { x: dir * innerWidth * 0.16, y: innerHeight * 0.85, rotation: dir * 13, duration: 0.5, ease: 'power2.in', onComplete: () => ghost.remove() });
    }
    const target = sheet.getBoundingClientRect();
    const dx = from ? from.left - target.left - target.width * 0.3 : dir * 120;
    gsap.timeline()
      .fromTo(sheet, { x: dx * 0.55, y: 150, rotation: from ? -7 : dir * 6, scale: 0.86, autoAlpha: 0 },
        { x: 0, y: -14, rotation: dir * 0.9, scale: 1.025, autoAlpha: 1, duration: 0.4, ease: 'power3.out' })
      .to(sheet, { y: 0, rotation: 0, scale: 1, duration: 0.28, ease: 'power2.in', clearProps: 'transform,opacity,visibility' })
      .fromTo(sheet, { '--lift': 1 }, { '--lift': 0, duration: 0.68, ease: 'power2.in' }, 0);
  }

  // Ink that lands around the mark. The same document always splatters the same way.
  function splatter(kind, seed) {
    const rnd = random(hash(seed + kind));
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-150 -90 300 180');
    svg.setAttribute('class', 'splatter');
    for (let i = 0; i < 34; i += 1) {
      const a = rnd() * Math.PI * 2; const far = 0.82 + rnd() ** 2 * 0.62;
      const dot = document.createElementNS(NS, 'ellipse');
      const r = 0.7 + rnd() ** 3 * 5.2;
      dot.setAttribute('rx', (r * (1 + rnd() * 1.3)).toFixed(1)); dot.setAttribute('ry', r.toFixed(1));
      dot.setAttribute('transform', `translate(${(Math.cos(a) * 104 * far).toFixed(1)} ${(Math.sin(a) * 42 * far).toFixed(1)}) rotate(${((a * 180) / Math.PI).toFixed(0)})`);
      dot.setAttribute('opacity', (0.45 + rnd() * 0.5).toFixed(2));
      svg.append(dot);
    }
    return svg;
  }

  function stampMark(kind, label, seed) {
    const mark = el(`span.stamp-mark.stamp-${kind}`, {}, el('b', {}, label));
    mark.append(splatter(kind, seed));
    return mark;
  }

  // The stamp drops, the desk jumps, the ink sprays, the stamp lifts away.
  function slamStamp(mark, kind, shake) {
    if (!on()) { CCB.playSound('stamp'); return; }
    const box = mark.getBoundingClientRect();
    const tool = el('img.stamp-tool', { src: `assets/ui/stamp-${kind}.webp`, alt: '' });
    const size = Math.max(150, box.width * 1.25);
    tool.style.width = `${size}px`;
    tool.style.left = `${box.left + box.width / 2 - size / 2}px`;
    tool.style.top = `${box.top + box.height / 2 - size * 1.0}px`;
    document.body.append(tool);
    const word = mark.querySelector('b');
    const ink = mark.querySelector('.splatter');
    const spots = ink.querySelectorAll('ellipse');
    gsap.set(mark, { visibility: 'hidden' });
    const tl = gsap.timeline({ onComplete: () => tool.remove() });
    tl.fromTo(tool, { y: -innerHeight * 0.42, x: 110, scale: 1.75, rotation: 17, autoAlpha: 0 }, { autoAlpha: 1, duration: 0.09 })
      .to(tool, { y: 0, x: 0, scale: 1, rotation: -7, duration: 0.25, ease: 'power4.in' }, 0)
      .add(() => CCB.playSound('stamp'))
      .set(mark, { visibility: 'visible' })
      .to(tool, { scaleY: 0.9, scaleX: 1.05, transformOrigin: '50% 90%', duration: 0.045, yoyo: true, repeat: 1 })
      .addLabel('hit', '<')
      .fromTo(spots, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.2, ease: 'back.out(3)', stagger: { amount: 0.05, from: 'random' } }, 'hit')
      .fromTo(word, { scale: 1.09 }, { scale: 1, duration: 0.22, ease: 'power2.out' }, 'hit')
      .to(shake, { keyframes: { x: [0, -7, 6, -4, 3, -1, 0], y: [0, 9, -5, 4, -2, 1, 0], rotation: [0, 0.25, -0.18, 0.1, 0] }, duration: 0.36, ease: 'none', clearProps: 'transform' }, 'hit')
      .to(tool, { y: -innerHeight * 0.4, x: 150, rotation: 14, scale: 1.4, duration: 0.42, ease: 'power2.in' }, 'hit+=0.2')
      .to(tool, { autoAlpha: 0, duration: 0.14 }, '-=0.14');
  }

  function dealPolaroids(cards, strings) {
    if (!on()) return;
    gsap.from(cards, { y: -90, rotation: (i) => (i % 2 ? 16 : -16), scale: 1.25, autoAlpha: 0, duration: 0.5, ease: 'back.out(1.5)', stagger: 0.09, clearProps: 'transform,opacity,visibility' });
    strings.forEach((path, i) => {
      const length = path.getTotalLength();
      gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 0.7, delay: 0.5 + i * 0.16, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' });
    });
  }

  function openOverlay(panel) {
    if (on()) gsap.from(panel, { y: -40, scale: 0.97, autoAlpha: 0, duration: 0.32, ease: 'power3.out', clearProps: 'transform,opacity,visibility' });
  }

  Object.assign(CCB, { swapPage, stampMark, slamStamp, dealPolaroids, openOverlay });
})();
