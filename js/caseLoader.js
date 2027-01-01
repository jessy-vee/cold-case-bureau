// Loads a case file and checks it, so a typo in the JSON gives a clear error
// instead of a broken puzzle.
(() => {
  const CCB = (window.CCB ??= {});
  const { INTRO_SLIDES } = CCB;

  const cache = new Map();

  // The real case file. Used whenever the page comes from a web address.
  async function loadJson(id) {
    const response = await fetch(`cases/${id}.json`);
    if (!response.ok) throw new Error(`cases/${id}.json could not be loaded (${response.status}).`);
    try { return await response.json(); } catch (error) { throw new Error(`cases/${id}.json is not valid JSON. ${error.message}`); }
  }

  // Browsers refuse to read .json from a double-clicked page, but they do run
  // scripts. cases/<id>.js is a generated copy of the .json: never edit it by hand.
  function loadTwin(id) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `cases/${id}.js`;
      script.onload = () => {
        const file = window.CCB_CASES?.[id];
        if (file) resolve(file); else reject(new Error(`cases/${id}.js is empty or broken. Make it again from the .json file.`));
      };
      script.onerror = () => reject(new Error(`cases/${id}.js is missing. Make it from cases/${id}.json.`));
      document.head.append(script);
    });
  }

  async function loadCase(id) {
    if (cache.has(id)) return cache.get(id);
    const file = location.protocol === 'file:' ? await loadTwin(id) : await loadJson(id);
    CCB.PHOTOS = new Set([...(CCB.PHOTOS ?? []), ...(file.photos ?? []).map((id) => `${file.id}/person-${id}`)]);
    const problems = validateCase(file);
    if (problems.length) throw new Error(`cases/${id}.json has mistakes: ${problems.join(' ')}`);
    cache.set(id, file);
    return file;
  }

  // Every problem in the file, in words. Empty when the case is playable.
  function validateCase(file) {
    const bad = []; const say = (text) => bad.push(text);
    const beats = file.intro?.beats ?? [];
    if (beats.length < 3 || beats.length > 4) say('The intro needs 3 or 4 beats.');
    for (const b of beats) { if (b.text.length > 170) say('An intro beat is over 170 characters.'); if (!INTRO_SLIDES.includes(b.slide)) say(`Unknown slide "${b.slide}".`); }
    const exhibits = new Set(file.exhibits.map((x) => x.id)); const docs = new Set(file.docs.map((d) => d.id)); const people = new Set(Object.keys(file.people)); const staff = new Set(Object.keys(file.team));
    const views = file.places.flatMap((p) => p.views); const viewIds = new Set(views.map((v) => v.id));
    const refs = new Set(Object.keys(file.people).map((id) => `card-${id}.pr-${id}`));
    const add = (ref) => { if (refs.has(ref)) say(`"${ref}" appears twice.`); refs.add(ref); };
    for (const d of file.docs) for (const b of d.blocks) { if (b.id) add(`${d.id}.${b.id}`); for (const t of b.spots ?? []) add(`${d.id}.${t.id}`); }
    for (const v of file.visits) { if (!people.has(v.person)) say(`Visit "${v.id}" has no person.`); for (const q of v.claims) add(`${v.id}.${q.id}`); }
    for (const p of file.places) for (const v of p.views) for (const t of v.spots) { if (t.text) add(`place-${p.id}.${t.id}`); if (t.go && !viewIds.has(t.go)) say(`Spot "${t.id}" goes to unknown view "${t.go}".`); if (t.doc && !docs.has(t.doc)) say(`Spot "${t.id}" gives unknown paper "${t.doc}".`); }
    for (const p of file.tips) { for (const l of p.lines) add(`tip-${p.id}.${l.id}`); if (p.cracked) add(`tip-${p.id}.${p.cracked.id}`); if (!['real', 'fake', 'paid'].includes(p.kind)) say(`Tip "${p.id}" needs a kind.`); if (p.kind === 'real' ? !p.missed : !(p.breaks?.length && p.crack && p.fallout)) say(`Tip "${p.id}" has no way to go wrong.`); }
    for (const w of file.web) for (const l of w.lines) add(`web-${w.id}.${l.id}`);
    for (const p of file.tips) for (const ref of p.breaks ?? []) if (!refs.has(ref)) say(`Tip "${p.id}" breaks on unknown line "${ref}".`);
    const need = (owner, list = []) => { for (const n of list) { const [kind, a, b] = n.split(':'); const ok = kind === 'heard' ? refs.has(a) : kind === 'met' ? people.has(a) : kind === 'doc' ? docs.has(a) : kind === 'spot' ? views.some((v) => v.spots.some((t) => `${v.id}.${t.id}` === a)) : kind === 'place' ? file.places.some((p) => p.id === a) : kind === 'react' ? people.has(a) && exhibits.has(b) : exhibits.has(n); if (!ok) say(`${owner} needs unknown "${n}".`); } };
    for (const x of [...file.exhibits, ...file.decoys, ...file.remarks]) for (const ref of x.pairs.flat(2)) if (!refs.has(ref)) say(`${x.id ?? 'A remark'} points to unknown line "${ref}".`);
    for (const t of file.theories) { for (const ref of t.cites) if (!refs.has(ref)) say(`${t.id} cites unknown line "${ref}".`); if (!staff.has(t.who)) say(`${t.id} has no speaker.`); if (!t.sound && !t.speech && !t.fallout) say(`${t.id} is wrong but costs nothing.`); if (t.x && !exhibits.has(t.x)) say(`${t.id} proves unknown "${t.x}".`); }
    for (const j of file.jobs) { need(j.id, j.needs); for (const d of j.docs) if (!docs.has(d)) say(`${j.id} brings unknown paper "${d}".`); if (!staff.has(j.who)) say(`${j.id} has nobody to do it.`); }
    for (const p of file.places) need(p.id, p.needs);
    for (const v of file.visits) for (const q of v.claims) need(`${v.id}.${q.id}`, q.needs);
    const ids = new Set([...file.visits.map((v) => v.id), ...file.theories.map((t) => t.id), ...file.tips.map((p) => `tip-${p.id}`), 'handover']);
    for (const w of file.web) { need(w.id, w.needs); for (const d of w.docs ?? []) if (!docs.has(d)) say(`The computer prints unknown paper "${d}".`); }
    for (const b of file.handover ?? []) for (const d of b.docs ?? []) if (!docs.has(d)) say(`The handover brings unknown paper "${d}".`);
    for (const d of file.days) for (const q of d.queue) if (!ids.has(q)) say(`Day ${d.n} waits for unknown "${q}".`);
    for (const [who, list] of Object.entries(file.reacts)) for (const id of Object.keys(list)) if (!people.has(who) || !exhibits.has(id)) say(`Reaction ${who}/${id} is unknown.`);
    // A fair puzzle: everyone innocent can look guilty enough and can be cleared, and the killer can be convicted more than one way.
    const strength = (id) => CCB.weigh(file, id, file.exhibits.map((x) => x.id)).total;
    for (const id of people) {
      if (strength(id) < file.convict.total - 1) say(`Too little points at ${id} to be a real suspect.`);
      const cleared = file.exhibits.some((x) => x.clears?.includes(id));
      if (id === file.culprit ? cleared : !cleared) say(id === file.culprit ? 'The killer can be cleared.' : `Nothing ever clears ${id}.`);
      if (id !== file.culprit && !file.endings.wrong.lines[id]) say(`No ending for charging ${id}.`);
    }
    return bad;
  }

  Object.assign(CCB, { loadCase, validateCase });
})();
