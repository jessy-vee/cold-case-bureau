// Finds pictures in /assets/<case id>/ and stands in for the ones that are not
// there yet. A file only has to have the right name: see CLAUDE.md.
(() => {
  const CCB = (window.CCB ??= {});
  const TYPES = ['png', 'jpg', 'webp']; // Tried in this order, one at a time, so phones do not ask for files that are not there.
  const known = new Map();

  const probe = (url) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ url, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });

  // name: "case01/scene-slip". Resolves to { url, type, width, height } or null.
  function findImage(name) {
    if (!known.has(name)) {
      known.set(name, (async () => {
        for (const type of TYPES) { const hit = await probe(`assets/${name}.${type}`); if (hit) return { ...hit, type }; }
        return null;
      })());
    }
    return known.get(name);
  }

  // A face as a data URL: a drawn one, or a real photo from
  // /assets/<case>/person-<id> for the ids in the case's "photos" list.
  const faces = new Map();
  let queue = Promise.resolve();
  function faceURL(key, look, options = {}) {
    const name = `${key}${options.gray ? '/gray' : ''}${options.bg ?? ''}`;
    if (!faces.has(name)) {
      faces.set(name, (async () => {
        const photo = CCB.PHOTOS?.has(key) ? await findImage(key) : null;
        if (photo) return photo.url;
        queue = queue.then(() => CCB.renderFace(look, options));
        return (await queue).toDataURL();
      })());
      if (faces.size > 140) faces.delete(faces.keys().next().value);
    }
    return faces.get(name);
  }
  function face(key, look, options) {
    const img = CCB.el('img.face', { alt: options?.alt ?? '', draggable: false });
    faceURL(key, look, options).then((url) => { img.src = url; });
    return img;
  }
  function picture(caseId, name, alt) {
    const img = CCB.el('img.shot', { alt, draggable: false });
    findImage(`${caseId}/${name}`).then((hit) => { if (hit) img.src = hit.url; else img.classList.add('is-missing'); });
    return img;
  }

  Object.assign(CCB, { findImage, faceURL, face, picture });
})();
