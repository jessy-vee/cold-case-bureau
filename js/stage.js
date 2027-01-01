// A conversation: a face behind a counter, speech that types itself out, and
// stamps to answer with. Used at the window, on the phone and in court.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, prefs, playSound, face, backdrop, counter, hash, shake } = CCB;
  const nap = (ms) => new Promise((go) => { setTimeout(go, ms); });

  function createStage({ small = false } = {}) {
    const set = el('div.set'); const person = el('div.person'); const sill = el('div.sill'); const plate = el('div.plate'); const extra = el('div.stage-extra');
    const view = el('div.stage', {}, set, person, sill, plate, extra);
    const log = el('div.log', { 'aria-live': 'polite', tabindex: '0' });
    const acts = el('div.acts');
    const node = el(`div.talk${small ? '.is-small' : ''}`, {}, view, log, acts);
    let voice = 220; let hurry = null; let kind = '';

    function scene(next, day) { if (kind !== next) { kind = next; fill(set, backdrop(next, day)); fill(sill, next === 'phone' || next === 'dark' ? [] : counter(next)); } view.dataset.kind = next; }
    function enter(who) {
      voice = 120 + (hash(who.name ?? '') % 190);
      fill(person, face(who.key, who.look, { alt: who.name ?? '' }));
      fill(plate, who.name ? [el('b', {}, who.name), el('span', {}, who.role ?? '')] : []);
      person.className = 'person walk-in';
      fill(log); fill(acts); fill(extra);
    }
    function leave() { person.className = 'person walk-out'; return nap(prefs.motion ? 420 : 0); }
    const react = (name) => { person.classList.remove('hit', 'nod'); void person.offsetWidth; person.classList.add(name); };
    let hold = null; // keeps papers in view while the buttons appear
    const down = () => { if (hold?.isConnected) { log.scrollTop = hold.offsetTop - log.offsetTop; return; } hold = null; log.scrollTop = log.scrollHeight; };

    // Types a line. A tap anywhere on the conversation finishes it at once.
    async function say(text, { as = 'them', tag } = {}) {
      const body = el('span'); const bubble = el(`div.bubble.${as}`, {}, tag ? el('b.tag', {}, tag) : null, body);
      log.append(bubble); down();
      if (as === 'me' || !prefs.motion) { body.textContent = text; down(); await nap(as === 'me' ? 260 : 60); return bubble; }
      let skip = false; hurry = () => { skip = true; };
      person.classList.add('speaking');
      for (let i = 1; i <= text.length && !skip; i += 1) {
        body.textContent = text.slice(0, i);
        const c = text[i - 1];
        if (i % 3 === 0 && /\w/.test(c)) playSound('blip', voice);
        if (i % 24 === 0) down();
        await nap(/[.?!]/.test(c) && i < text.length ? 210 : c === ',' ? 90 : 20);
      }
      person.classList.remove('speaking');
      hurry = null; body.textContent = text; down();
      await nap(skip ? 90 : 300);
      return bubble;
    }
    view.addEventListener('click', () => hurry?.()); log.addEventListener('click', () => hurry?.());

    // Shows buttons and resolves with the value of the one pressed.
    // { label, value, kind: 'yes' | 'no' | 'hold' | 'plain', note }
    function choose(options) {
      return new Promise((resolve) => {
        const stamps = options.some((o) => ['yes', 'no', 'hold'].includes(o.kind));
        acts.className = `acts${stamps ? ' has-stamps' : ''}`;
        fill(acts, options.map((o) => el(`button.${o.kind && o.kind !== 'plain' ? `stamp.is-${o.kind}` : 'btn'}`, {
          type: 'button', disabled: o.off,
          onclick: () => { hold = null; fill(acts); if (stamps) { playSound('stamp'); shake(30); } else playSound('switch'); resolve(o.value); },
        }, el('b', {}, o.label), o.note ? el('small', {}, o.note) : null)));
        down();
      });
    }
    const show = (...nodes) => { const box = el('div.exhibit-row', {}, nodes); log.append(box); down(); return box; };
    // The stamp lands on the last thing that was said.
    function mark(bubble, word, tone) { const m = el(`i.mark.${tone}`, {}, word); bubble.append(m); return m; }
    const toTop = (n) => { hold = n; down(); };
    return { node, scene, enter, leave, say, choose, show, toTop, mark, react, extra, acts, clear: () => { fill(log); fill(acts); } };
  }

  Object.assign(CCB, { createStage, nap });
})();
