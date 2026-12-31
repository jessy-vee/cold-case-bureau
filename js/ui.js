// Small DOM helpers shared by every screen. Text always goes in as text nodes,
// so nothing from a case file or an imported save can become markup.
(() => {
  const CCB = (window.CCB ??= {});

  function el(spec, props = {}, ...children) {
    const [tag, ...classes] = spec.split('.');
    const node = document.createElement(tag || 'div');
    if (classes.length) node.className = classes.join(' ');
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'class') node.className = `${node.className} ${value}`.trim();
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key in node && typeof value !== 'string') node[key] = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    return fill(node, ...children);
  }

  // Replaces a node's children. Accepts nested lists and skips null, undefined and false.
  function fill(node, ...children) {
    node.replaceChildren(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
    return node;
  }

  let toastTimer;
  function hideToast() { document.getElementById('toast').classList.remove('show'); }

  function toast(message, { tone = 'plain', action, ms = 4200 } = {}) {
    const box = document.getElementById('toast');
    clearTimeout(toastTimer);
    box.replaceChildren(el('span', {}, message));
    if (action) {
      box.append(el('button.btn', { type: 'button', onclick: () => { hideToast(); action.run(); } }, action.label));
    }
    box.className = `toast show tone-${tone}`;
    toastTimer = setTimeout(hideToast, action ? 9000 : ms);
  }

  // Shows a dialog and resolves with the value of the button pressed (null on Esc).
  function ask({ title, body = [], buttons, kind = '' }) {
    const dialog = document.getElementById('dialog');
    return new Promise((resolve) => {
      let result = null;
      // Browsers send "close" late. If the next dialog is already open by then, the event is not for it.
      const finish = () => { if (dialog.open) return; dialog.removeEventListener('close', finish); resolve(result); };
      dialog.className = `dialog ${kind}`;
      dialog.setAttribute('aria-labelledby', 'dialog-title');
      dialog.replaceChildren(
        el('h2', { id: 'dialog-title' }, title),
        el('div.dialog-body', {}, body),
        el('div.dialog-actions', {}, buttons.map((b) => el('button.btn', {
          type: 'button', class: b.primary ? 'btn-primary' : '', autofocus: Boolean(b.primary),
          onclick: () => { result = b.value; dialog.close(); finish(); },
        }, b.label))),
      );
      dialog.addEventListener('close', finish);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }

  const formatTime = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'unknown time';
    return date.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  Object.assign(CCB, {
    el, fill, hideToast, toast, ask, formatTime,
  });
})();
