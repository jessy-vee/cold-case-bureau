// A conversation: somebody in your office, speech that types itself out while
// they babble, and stamps to answer with. Used in the office, on calls and in court.
(() => {
  const CCB = (window.CCB ??= {});
  const { el, fill, prefs, playSound, babble, face, setFrame, hash, shake } = CCB;
  const nap = (ms) => new Promise((go) => { setTimeout(go, ms); });
  const VOICE = { f: 140, v: 2 };

  function createStage({ small = false } = {}) {
    const set = el('div.set'); const person = el('div.person'); const front = el('div.front'); const plate = el('div.plate'); const extra = el('div.stage-extra');
    const view = el('div.stage', {}, set, el('div.shade'), person, front, plate, extra);
    const log = el('div.log', { 'aria-live': 'polite', tabindex: '0' });
    const acts = el('div.acts');
    const node = el(`div.talk${small ? '.is-small' : ''}`, {}, view, log, acts);
    let voice = VOICE; let hurry = null; let kind = ''; let skin = null; let mood = 'calm'; let talking = false; let blink = 0;

    function scene(next) { if (kind !== next) { kind = next; view.dataset.kind = next; } }
    function rest() { if (skin) setFrame(skin, mood); }
    function blinks() { clearTimeout(blink); blink = setTimeout(() => { if (!node.isConnected && skin && !person.isConnected) return; if (skin && !talking && prefs.motion) { setFrame(skin, 'blink'); setTimeout(() => { if (!talking) rest(); }, 130); } blinks(); }, 1800 + Math.random() * 3600); }
    function enter(who) {
      voice = who.voice ?? { ...VOICE, f: 110 + (hash(who.name ?? '') % 110) }; mood = 'calm';
      skin = face(who.look, { alt: who.name ?? '' });
      fill(person, el('div.sway', {}, skin));
      fill(plate, who.name ? [el('b', {}, who.name), el('span', {}, who.role ?? '')] : []);
      person.className = 'person walk-in';
      fill(log); fill(acts); fill(extra); blinks();
    }
    function leave() { person.className = 'person walk-out'; return nap(prefs.motion ? 420 : 0); }
    const react = (name) => {
      person.classList.remove('hit', 'nod'); void person.offsetWidth; person.classList.add(name);
      if (name === 'hit') { mood = 'tense'; rest(); }
    };
    const setMood = (m) => { mood = m; rest(); };
    let hold = null; // keeps papers in view while the buttons appear
    const down = () => { if (hold?.isConnected) { log.scrollTop = hold.offsetTop - log.offsetTop; return; } hold = null; log.scrollTop = log.scrollHeight; };

    // Types a line. A tap anywhere on the conversation finishes it at once.
    async function say(text, { as = 'them', tag } = {}) {
      const body = el('span'); const bubble = el(`div.bubble.${as}`, {}, tag ? el('b.tag', {}, tag) : null, body);
      log.append(bubble); down();
      if (as !== 'them' || !prefs.motion) { body.textContent = text; down(); await nap(as === 'me' ? 260 : 60); return bubble; }
      let skip = false; hurry = () => { skip = true; }; talking = true;
      person.classList.add('speaking');
      const far = view.dataset.kind === 'phone'; const ask = text.trim().endsWith('?'); let n = 0;
      for (let i = 1; i <= text.length && !skip; i += 1) {
        body.textContent = text.slice(0, i);
        const c = text[i - 1]; const stop = /[.?!]/.test(c);
        if (i % 4 === 1 && /[a-z0-9]/i.test(c)) {
          n += 1; babble(voice, text.slice(i - 1, i + 2), { lift: ask && i > text.length * 0.7 ? 0.22 : 0, far });
          if (skin) setFrame(skin, n % 3 === 0 ? 'talkb' : n % 3 === 1 ? 'talka' : mood);
        }
        if (stop || c === ',') rest();
        if (i % 24 === 0) down();
        await nap(stop && i < text.length ? 230 : c === ',' ? 110 : 24);
      }
      talking = false; person.classList.remove('speaking'); rest();
      hurry = null; body.textContent = text; down();
      await nap(skip ? 90 : 300);
      return bubble;
    }
    view.addEventListener('click', () => hurry?.()); log.addEventListener('click', () => hurry?.());

    // Shows buttons and resolves with the value of the one pressed.
    // { label, value, kind: 'yes' | 'no' | 'hold' | 'plain', note }
    let settle = null;
    function choose(options) {
      return new Promise((resolve) => {
        settle = (value) => { settle = null; hold = null; fill(acts); resolve(value); };
        const mine = settle;
        const stamps = options.filter((o) => ['yes', 'no', 'hold'].includes(o.kind)); const plain = options.filter((o) => !stamps.includes(o));
        const button = (o) => el(`button.${o.kind && o.kind !== 'plain' ? `stamp.is-${o.kind}` : 'btn'}`, {
          type: 'button', disabled: o.off,
          onclick: () => { if (settle !== mine) return; if (stamps.includes(o)) { playSound('stamp'); shake(30); } else playSound('switch'); mine(o.value); },
        }, el('b', {}, o.label), o.note ? el('small', {}, o.note) : null);
        acts.className = `acts${stamps.length ? ' has-stamps' : ''}`;
        fill(acts, plain.length ? el('div.plain', {}, plain.map(button)) : null, stamps.length ? el('div.stamps', {}, stamps.map(button)) : null);
        down();
      });
    }
    // Something outside the buttons was chosen, such as a line that was tapped.
    const pick = (value) => settle?.(value);
    const show = (...nodes) => { const box = el('div.exhibit-row', {}, nodes); log.append(box); down(); return box; };
    // The stamp lands on the last thing that was said.
    function mark(bubble, word, tone) { const m = el(`i.mark.${tone}`, {}, word); bubble.append(m); return m; }
    const toTop = (n) => { hold = n; down(); };
    return { node, scene, enter, leave, say, choose, pick, show, toTop, mark, react, setMood, extra, acts, clear: () => { fill(log); fill(acts); } };
  }

  Object.assign(CCB, { createStage, nap });
})();
