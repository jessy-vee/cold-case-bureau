// Loads a case file and checks it, so a typo in the JSON gives a clear error
// instead of a broken puzzle.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    listItems, isUnlocked, splitRef, INTRO_SLIDES,
  } = CCB;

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
    const problems = validateCase(file);
    if (problems.length) throw new Error(`cases/${id}.json has mistakes: ${problems.join(' ')}`);
    cache.set(id, file);
    return file;
  }

  function validateCase(file) {
    const problems = [];
    for (const key of ['id', 'title', 'briefing', 'intro', 'suspects', 'documents', 'findings', 'charge', 'endings']) {
      if (!file[key]) problems.push(`Missing "${key}".`);
    }
    if (problems.length) return problems;

    const beats = file.intro.beats ?? [];
    if (beats.length < 3 || beats.length > 4) problems.push('The intro needs 3 or 4 beats.');
    beats.forEach((beat, i) => {
      if (!beat.text || beat.text.length > 170) problems.push(`Intro beat ${i + 1} needs text of 170 characters or fewer.`);
      if (!INTRO_SLIDES.includes(beat.slide)) problems.push(`Intro beat ${i + 1} has unknown slide "${beat.slide}".`);
    });

    const refs = new Set();
    const docIds = new Set();
    const findingIds = new Set(file.findings.map((f) => f.id));
    if (findingIds.size !== file.findings.length) problems.push('Two findings share an id.');

    for (const doc of file.documents) {
      if (docIds.has(doc.id) || /[.@]/.test(doc.id)) problems.push(`Document id "${doc.id}" is repeated or contains "." or "@".`);
      docIds.add(doc.id);
      if (doc.stamp && !['verified', 'disputed'].includes(doc.stamp.expected)) problems.push(`Bad stamp on "${doc.id}".`);
      for (const need of doc.requires ?? []) if (!findingIds.has(need)) problems.push(`"${doc.id}" requires unknown finding "${need}".`);
      let items = [];
      try { items = listItems(doc); } catch (error) { problems.push(`"${doc.id}": ${error.message}.`); }
      for (const item of items) {
        const ref = `${doc.id}.${item.id}`;
        if (refs.has(ref)) problems.push(`"${ref}" appears twice.`);
        refs.add(ref);
      }
    }
    const pairs = [
      ...file.findings.flatMap((f) => f.pairs.map((p) => [f.id, p])),
      ...(file.remarks ?? []).map((r) => ['remark', r.pair]),
    ];
    const seen = new Map();
    for (const [owner, pair] of pairs) {
      for (const ref of pair) if (!refs.has(ref)) problems.push(`${owner} points to unknown line "${ref}".`);
      const key = [...pair].sort().join('|');
      if (seen.has(key)) problems.push(`${owner} and ${seen.get(key)} use the same pair ${key}.`);
      seen.set(key, owner);
    }

    // Every finding must be reachable from the documents open at the start.
    const found = [];
    for (let grew = true; grew;) {
      const open = new Set(file.documents.filter((d) => isUnlocked(d, found)).map((d) => d.id));
      const next = file.findings.filter((f) => !found.includes(f.id)
        && f.pairs.some((p) => p.every((ref) => open.has(splitRef(ref).docId))));
      found.push(...next.map((f) => f.id));
      grew = next.length > 0;
    }
    for (const id of findingIds) if (!found.includes(id)) problems.push(`Finding "${id}" can never be reached.`);

    const suspects = new Set(file.suspects.map((s) => s.id));
    if (!suspects.has(file.charge.culprit)) problems.push('The culprit is not in the suspect list.');
    for (const id of suspects) if (id !== file.charge.culprit && !file.endings.wrong?.[id]) problems.push(`No "wrong" ending for "${id}".`);
    if (!file.endings.solved || !file.endings.weak) problems.push('Missing "solved" or "weak" ending.');
    const clips = new Set();
    const recordings = file.documents.flatMap((d) => [d.recording, ...(d.apps ?? []).flatMap((a) => (a.calls ?? []).map((c) => c.recording))]).filter(Boolean);
    for (const { audio, label } of recordings) {
      if (!label || !new RegExp(`^${file.id}-(call|witness)-[a-z0-9-]+$`).test(audio)) problems.push(`Recording "${audio}" needs a label and a name like ${file.id}-call-01.`);
      if (clips.has(audio)) problems.push(`Recording "${audio}" is used twice.`);
      clips.add(audio);
    }
    const people = new Set([...suspects, 'victim']);
    for (const link of file.links ?? []) {
      if (!people.has(link.from) || !people.has(link.to)) problems.push(`A link joins unknown people "${link.from}" and "${link.to}".`);
      for (const need of link.requires ?? []) if (!findingIds.has(need)) problems.push(`A link requires unknown finding "${need}".`);
    }
    for (const s of file.suspects) if (s.statement && !docIds.has(s.statement)) problems.push(`"${s.id}" points to unknown statement "${s.statement}".`);
    for (const slot of file.charge.slots) for (const id of slot.accepts) if (!findingIds.has(id)) problems.push(`Charge slot "${slot.id}" accepts unknown finding "${id}".`);
    return problems;
  }

  Object.assign(CCB, {
    loadCase, validateCase,
  });
})();
