// Game rules. Pure functions: no DOM, no storage. Endless mode will reuse this file.
(() => {
  const CCB = (window.CCB ??= {});
  const {
    PENALTY, RANKS,
  } = CCB;

  // Every selectable line in a document as { id, text }.
  function listItems(doc) {
    const items = [];
    const add = (id, text) => items.push({ id, text });
    switch (doc.type) {
      case 'report':
        doc.sections.forEach((s) => s.items.forEach((i) => add(i.id, i.text)));
        break;
      case 'statement':
        doc.exchanges.forEach((x) => x.answers.forEach((a) => add(a.id, a.text)));
        break;
      case 'photos':
        doc.photos.forEach((p) => p.hotspots.forEach((h) => add(h.id, h.text)));
        break;
      case 'social':
        doc.posts.forEach((p) => add(p.id, `${p.time}: ${p.text}`));
        break;
      case 'ledger':
        doc.rows.forEach((r) => add(r.id, r.cells.join(', ')));
        break;
      case 'phone':
        doc.apps.forEach((app) => {
          if (app.kind === 'calls') {
            app.calls.forEach((c) => {
              add(c.id, `${c.time}: ${c.with}. ${c.status}`);
              c.recording?.lines.forEach((l) => add(l.id, `${c.with}: ${l.text}`));
            });
          } else if (app.kind === 'threads') app.threads.forEach((t) => t.messages.forEach((m) => add(m.id, `${m.time}: ${m.text}`)));
          else app.rows.forEach((r) => add(r.id, r.cells.join(', ')));
        });
        break;
      default:
        throw new Error(`Unknown document type "${doc.type}"`);
    }
    return items;
  }

  const splitRef = (ref) => {
    const dot = ref.indexOf('.');
    return { docId: ref.slice(0, dot), itemId: ref.slice(dot + 1) };
  };

  const samePair = ([a, b], x, y) => (a === x && b === y) || (a === y && b === x);

  const isUnlocked = (doc, found) => (doc.requires ?? []).every((id) => found.includes(id));
  const unlockedDocs = (file, found) => file.documents.filter((d) => isUnlocked(d, found));

  function comparePair(file, progress, a, b) {
    const finding = file.findings.find((f) => f.pairs.some((p) => samePair(p, a, b)));
    if (finding) {
      if (progress.found.includes(finding.id)) return { kind: 'known', finding };
      const before = new Set(unlockedDocs(file, progress.found).map((d) => d.id));
      const unlocked = unlockedDocs(file, [...progress.found, finding.id]).filter((d) => !before.has(d.id));
      return { kind: 'found', finding, unlocked };
    }
    const remark = (file.remarks ?? []).find((r) => samePair(r.pair, a, b));
    if (remark) return { kind: 'remark', text: remark.text };
    const key = [a, b].sort().join('|');
    return { kind: progress.tried.includes(key) ? 'repeat' : 'miss', key };
  }

  // The next finding the player can actually reach with the documents on hand.
  function nextHint(file, found) {
    const open = new Set(unlockedDocs(file, found).map((d) => d.id));
    return file.findings.find((f) => !found.includes(f.id)
      && f.pairs.some((pair) => pair.every((ref) => open.has(splitRef(ref).docId)))) ?? null;
  }

  function credibility(progress) {
    const lost = progress.tried.length * PENALTY.miss
      + progress.hinted.length * PENALTY.hint
      + progress.referrals * PENALTY.referral;
    return Math.max(0, 100 - lost);
  }

  function judgeCharge(file, charge) {
    if (charge.suspect !== file.charge.culprit) return { result: 'wrong', ending: file.endings.wrong[charge.suspect] };
    const proven = file.charge.slots.every((slot) => slot.accepts.includes(charge.slots[slot.id]));
    return proven ? { result: 'solved', ending: file.endings.solved } : { result: 'weak', ending: file.endings.weak };
  }

  function finalScore(file, progress) {
    const stampable = file.documents.filter((d) => d.stamp);
    const correct = stampable.filter((d) => progress.stamps[d.id] === d.stamp.expected).length;
    const base = credibility(progress);
    const total = Math.max(0, base - (stampable.length - correct) * PENALTY.stamp);
    return {
      base, total, correct, stampable: stampable.length, rank: RANKS.find((r) => total >= r.min).label,
    };
  }

  Object.assign(CCB, {
    listItems, splitRef, isUnlocked, unlockedDocs, comparePair, nextHint, credibility, judgeCharge, finalScore,
  });
})();
