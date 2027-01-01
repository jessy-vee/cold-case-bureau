// People on screen. Each person is a strip of five pictures: calm, two open
// mouths, eyes shut, tense. `look` in a case file is the path of that strip
// under /assets, without ".webp". See CLAUDE.md for how the strips are made.
(() => {
  const CCB = (window.CCB ??= {});
  const FRAMES = { calm: 0, talka: 1, talkb: 2, blink: 3, tense: 4 };

  function hash(text) {
    let h = 2166136261;
    for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }
  function random(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function face(look, { alt = '', bg } = {}) {
    const node = CCB.el('span.face', { role: 'img', 'aria-label': alt });
    if (look) node.style.backgroundImage = `url("assets/${look}.webp")`; else node.classList.add('blank');
    if (bg) node.style.backgroundColor = bg;
    return node;
  }
  const setFrame = (node, name) => { node.style.backgroundPositionX = `${(FRAMES[name] ?? 0) * 25}%`; };

  Object.assign(CCB, { hash, random, face, setFrame });
})();
