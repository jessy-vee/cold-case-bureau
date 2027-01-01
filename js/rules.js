// The rules of the case, with no screen code: what two pieces mean together,
// what can be ordered, and what would hold up in court.
(() => {
  const CCB = (window.CCB ??= {});

  // `file` is a case, `s` its saved progress.
  function has(file, s, need) {
    const [kind, a, b] = need.split(':');
    if (kind === 'doc') return s.docs.includes(a);
    if (kind === 'spot') return s.spots.includes(a);
    if (kind === 'place') return s.spots.some((id) => file.places.find((p) => p.id === a)?.views.some((v) => id.startsWith(`${v.id}.`)));
    if (kind === 'heard') return s.heard.includes(a);
    if (kind === 'met') return s.visited.includes(need) || file.docs.some((d) => d.person === a && s.docs.includes(d.id));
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
    for (const p of file.tips ?? []) {
      if (s.stamps[`tip:${p.id}`] === 'yes') for (const l of p.lines) all[`tip-${p.id}.${l.id}`] = l.text;
      if (p.cracked && s.seen.includes(`cracked:${p.id}`)) all[`tip-${p.id}.${p.cracked.id}`] = p.cracked.text;
    }
    for (const w of file.web ?? []) if (s.web.includes(w.id)) for (const l of w.lines) all[`web-${w.id}.${l.id}`] = l.text;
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
    if (id.startsWith('card-')) return 'Print taken in your office';
    if (id.startsWith('tip-')) return `${file.tips.find((p) => p.id === id.slice(4)).name}, tip`;
    if (id.startsWith('web-')) return `${file.web.find((w) => w.id === id.slice(4)).title}, from the computer`;
    const visit = file.visits.find((v) => v.id === id);
    if (visit) return `${file.people[visit.person].name}, in your office`;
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

  // Is this theory built only on things the player has already seen?
  const grounded = (file, s, t) => { const mine = lines(file, s); return t.cites.every((ref) => mine[ref] || t.gives?.includes(ref.split('.')[0])); };
  const insideKnown = (file, s) => file.docs.some((d) => d.group === 'Inside' && s.docs.includes(d.id)) || Object.keys(file.inside.extra).some((id) => s.exhibits.includes(id));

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
    const search = CCB.offeredSearches(file, s).find((w) => w.docs && (w.day ?? 1) <= s.day);
    if (search) return { text: file.partner.search.replace('{term}', search.term) };
    return { text: pick?.hint ?? file.partner.none };
  }

  Object.assign(CCB, { has, isOpen: open, readPair: read, allLines: lines, lineText, sourceOf: source, jobState, placeOpen, grounded, insideKnown, weigh, chargeSuspect: charge, flagInsider: flag, nudgeFor: nudge });
})();
