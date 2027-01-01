// The rules of the case, with no screen code: what two pieces mean together,
// what can be ordered, and what would hold up in court.
(() => {
  const CCB = (window.CCB ??= {});
  const { hash, random } = CCB;

  // `file` is a case, `s` its saved progress.
  function has(file, s, need) {
    const [kind, a, b] = need.split(':');
    if (kind === 'doc') return s.docs.includes(a);
    if (kind === 'spot') return s.spots.includes(a);
    if (kind === 'place') return s.spots.some((id) => file.places.find((p) => p.id === a)?.views.some((v) => id.startsWith(`${v.id}.`)));
    if (kind === 'react') return s.reacts.includes(`${a}:${b}`);
    return s.exhibits.includes(need);
  }
  // A list of needs is met when any one of them is.
  const open = (file, s, needs) => !needs?.length || needs.some((n) => has(file, s, n));

  const inPair = (pairs, a, b) => pairs.some(([left, right]) => (left.includes(a) && right.includes(b)) || (left.includes(b) && right.includes(a)));

  const printOf = (file, ref) => {
    if (ref === 'latent.thumb') return file.docs.find((d) => d.id === 'latent').blocks.find((x) => x.latent).latent;
    return /\.pr-(.+)$/.exec(ref)?.[1] ?? null;
  };

  // What do these two lines mean when they are put side by side?
  function read(file, s, a, b) {
    const x = file.exhibits.filter((e) => inPair(e.pairs, a, b)).sort((p, q) => s.exhibits.includes(p.id) - s.exhibits.includes(q.id))[0];
    if (x) return { kind: s.exhibits.includes(x.id) ? 'known' : 'exhibit', x };
    if (printOf(file, a) && printOf(file, b)) return { kind: 'print', same: printOf(file, a) === printOf(file, b) };
    const decoy = file.decoys.find((d) => inPair(d.pairs, a, b));
    if (decoy) return { kind: 'decoy', decoy };
    const remark = file.remarks.find((r) => inPair(r.pairs, a, b));
    if (remark) return { kind: 'remark', text: remark.text };
    return { kind: 'none' };
  }

  // Every line the player can point at, as { ref: text }.
  function lines(file, s) {
    const all = {};
    for (const d of file.docs) {
      if (!s.docs.includes(d.id)) continue;
      for (const b of d.blocks) {
        if (b.id) all[`${d.id}.${b.id}`] = lineText(file, b);
        for (const z of b.spots ?? []) if (s.spots.includes(`${d.id}.${z.id}`)) all[`${d.id}.${z.id}`] = z.text;
      }
    }
    for (const v of file.visits) for (const c of v.claims) if (s.heard.includes(`${v.id}.${c.id}`)) all[`${v.id}.${c.id}`] = c.text;
    for (const p of file.places) for (const v of p.views) for (const z of v.spots) if (z.text && s.spots.includes(`${v.id}.${z.id}`)) all[`place-${p.id}.${z.id}`] = z.text;
    for (const id of s.cards) all[`card-${id}.pr-${id}`] = `Right thumb, ${file.people[id].name}`;
    return all;
  }
  function lineText(file, b) {
    if (b.t === 'kv') return `${b.k}: ${b.v}`;
    if (b.t === 'row') return b.cells.filter(Boolean).join(', ');
    if (b.t === 'print') return b.latent ? 'The print from her phone' : `Right thumb, ${file.people[b.person].name}`;
    return b.text;
  }

  // Where a line comes from, in words.
  function source(file, ref) {
    const [id] = ref.split('.');
    if (id.startsWith('place-')) return file.places.find((p) => p.id === id.slice(6)).name;
    if (id.startsWith('card-')) return 'Visitor print card';
    const visit = file.visits.find((v) => v.id === id);
    if (visit) return `${file.people[visit.person].name}, at the window`;
    return file.docs.find((d) => d.id === id)?.title ?? '';
  }

  const jobState = (file, s, job) => {
    if (s.jobs[job.id]) return s.jobs[job.id].left > 0 ? 'running' : 'done';
    if (job.docs.every((d) => s.docs.includes(d))) return 'done';
    if ((job.day ?? 1) > s.day || !open(file, s, job.needs)) return 'locked';
    return 'open';
  };
  const placeOpen = (file, s, place) => (place.day ?? 1) <= s.day && open(file, s, place.needs);

  /* ---------- Court ---------- */

  // Adds up what the chosen exhibits say about one person. Two different kinds
  // of proof and enough weight is a conviction. Nothing else is counted.
  function weigh(file, person, chosen) {
    const sum = { motive: 0, opportunity: 0, physical: 0 };
    for (const id of chosen) for (const [kind, n] of Object.entries(file.exhibits.find((x) => x.id === id)?.w?.[person] ?? {})) sum[kind] += n;
    const total = sum.motive + sum.opportunity + sum.physical;
    return { sum, total, kinds: Object.values(sum).filter(Boolean).length };
  }
  function charge(file, s, person, chosen) {
    const { sum, total, kinds } = weigh(file, person, chosen);
    if (!total) return { result: 'none' };
    if (s.exhibits.some((id) => file.exhibits.find((x) => x.id === id)?.clears?.includes(person))) return { result: 'cleared' };
    const strong = total >= file.convict.total && kinds >= file.convict.kinds;
    if (!strong) {
      const need = !sum.opportunity && !sum.physical ? 'opportunity' : kinds < 2 ? (sum.motive ? 'physical' : 'motive') : 'more';
      return { result: 'weak', need };
    }
    return { result: person === file.culprit ? 'won' : 'wrong', airtight: kinds === 3 };
  }
  function flag(file, person, chosen) {
    let n = 0; let pieces = 0;
    for (const id of chosen) {
      const w = file.exhibits.find((x) => x.id === id)?.inside?.[person] ?? file.inside.extra[id]?.[person] ?? 0;
      if (w) { n += w; pieces += 1; }
    }
    if (!file.inside.right.includes(person)) return 'no';
    return n >= file.inside.need && pieces >= file.inside.pieces ? 'yes' : 'weak';
  }

  /* ---------- A nudge ---------- */

  // The next thing worth doing: a pair already in the file, an order, or a place.
  function nudge(file, s) {
    const mine = lines(file, s);
    const ready = file.exhibits.filter((x) => !s.exhibits.includes(x.id) && x.pairs.some(([l, r]) => l.some((i) => mine[i]) && r.some((i) => mine[i])));
    const clears = (x) => (x.clears?.every((p) => s.exhibits.some((id) => file.exhibits.find((e) => e.id === id).clears?.includes(p))) ? 1 : 0);
    const pick = ready.sort((a, b) => clears(a) - clears(b) || (s.nudged.includes(a.id) - s.nudged.includes(b.id)) || (a.big ? 1 : 0) - (b.big ? 1 : 0))[0];
    if (pick && !s.nudged.includes(pick.id)) return { x: pick.id, text: pick.hint };
    const job = file.jobs.find((j) => jobState(file, s, j) === 'open');
    if (job) return { text: null, job };
    const place = file.places.find((p) => placeOpen(file, s, p) && !s.visited.includes(p.id));
    if (place) return { text: null, place };
    const late = file.exhibits.find((x) => !s.exhibits.includes(x.id) && !s.nudged.includes(x.id));
    if (late) return { x: late.id, text: late.hint };
    return { text: pick?.hint ?? file.partner.none };
  }

  /* ---------- People with papers ---------- */

  const PATTERNS = ['loop', 'whorl', 'arch', 'double'];
  function visitor(file, s, n) {
    const rnd = random(hash(`${s.seed}/${s.day}/${n}`));
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const woman = rnd() < 0.5;
    const line = file.routine[(s.seed + s.day * 5 + n * 3) % file.routine.length];
    const look = {
      build: 0.9 + rnd() * 0.22, jaw: woman ? 0.9 + rnd() * 0.08 : 0.98 + rnd() * 0.16, nose: 0.9 + rnd() * 0.5,
      hair: pick(woman ? ['long', 'bob', 'bun', 'curls', 'short'] : ['short', 'crop', 'quiff', 'thin', 'ring', 'bald', 'curls']),
      hairColour: pick(CCB.HAIR_COLOURS), skin: Math.floor(rnd() * CCB.SKIN_TONES), coat: pick(['#5b6660', '#7a4a3a', '#3f5a6b', '#6b5a7a', '#8a7a3a', '#4f6b4a', '#7a3a4a']),
      shirt: pick(['#c9c3b2', '#9fb0bd', '#b5846a']), age: 22 + Math.floor(rnd() * 55), lips: woman && rnd() < 0.7, glasses: rnd() < 0.25,
      beard: !woman && rnd() < 0.22, tache: !woman && rnd() < 0.15, tie: rnd() < 0.2, hat: rnd() < 0.12 ? 'cap' : undefined,
    };
    const rules = file.rules.filter((r) => r.day <= s.day).map((r) => r.id);
    // The first visitor of the game is honest, so the player sees what right looks like.
    const flaw = (s.day === 1 && n === 0) || rnd() > 0.58 ? null : pick(s.day > 1 && rnd() < 0.6 ? rules.slice(-3) : rules);
    const first = pick(woman ? file.names.f : file.names.m);
    const last = flaw === 'banned' ? pick(file.exclusion) : pick(file.names.last.filter((x) => !file.exclusion.includes(x)));
    const other = pick(file.names.last.filter((x) => x !== last && !file.exclusion.includes(x)));
    const today = file.days[s.day - 1].short;
    const print = { type: pick(PATTERNS), seed: Math.floor(rnd() * 1e6) };
    return {
      say: line.say, look, flaw,
      id: { name: `${first} ${last}`, born: 2026 - look.age, until: flaw === 'expired' ? `${1 + Math.floor(rnd() * 8)} Feb 2026` : `${1 + Math.floor(rnd() * 27)} ${pick(['Mar', 'Jun', 'Sep'])} ${2026 + Math.floor(rnd() * 4)}`,
        look: flaw === 'face' ? { ...look, build: look.build > 1 ? 0.88 : 1.14, jaw: look.jaw > 1 ? 0.88 : 1.16, hair: look.hair === 'long' ? 'crop' : 'long', hairColour: look.hairColour === 'fair' ? 'black' : 'fair', beard: false, glasses: !look.glasses, nose: look.nose > 1.15 ? 0.85 : 1.5 } : look, print },
      slip: { name: `${first} ${flaw === 'name' ? other : last}`, why: line.why, caseNo: `${String(flaw === 'closed' ? 15 + Math.floor(rnd() * 9) : 78 + Math.floor(rnd() * 21)).padStart(2, '0')}-${1000 + Math.floor(rnd() * 8999)}`, date: flaw === 'date' ? `${1 + Math.floor(rnd() * 7)} Feb 2026` : today, seal: flaw === 'seal' ? 'star' : 'anchor' },
      print: flaw === 'print' ? { type: PATTERNS[(PATTERNS.indexOf(print.type) + 1) % 4], seed: print.seed + 9 } : print,
      shows: { print: rules.includes('print'), seal: rules.includes('seal'), list: rules.includes('banned') },
    };
  }

  Object.assign(CCB, { has, isOpen: open, readPair: read, allLines: lines, lineText, sourceOf: source, jobState, placeOpen, weigh, chargeSuspect: charge, flagInsider: flag, nudgeFor: nudge, makeVisitor: visitor });
})();
