// Toasts: small glass pills that rise into the bottom-right corner and stack.
// Ported from Simple Soundboard; live-update.js uses them to say an update landed.
//
//   RetracToasts.show({ text, icon, duration, key, wrap })
//
// - icon: optional 'warning' (yellow warning sign) or 'success' (green checkmark).
// - duration: milliseconds before closing (default 4500).
// - key: showing a key that is already on screen updates that toast in place.
// - wrap: let a longer message wrap onto more lines instead of staying on one.
//
// Returns { dismiss() }. Text is set with textContent, never as HTML.
(() => {
  'use strict';

  const DEFAULT_DURATION = 4500;
  const MAX_VISIBLE = 4;
  const LEAVE_MS = 320;
  const SVGS = {
    warning: '<svg viewBox="0 0 16 16" focusable="false"><path d="M8 1.6c.5 0 .95.27 1.2.7l5.9 10.3c.5.9-.15 2-1.2 2H2.1c-1.05 0-1.7-1.1-1.2-2L6.8 2.3c.25-.43.7-.7 1.2-.7Z" fill="currentColor"/><path d="M8 5.6v4" stroke="#1a1408" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="12.1" r="1" fill="#1a1408"/></svg>',
    success: '<svg viewBox="0 0 16 16" focusable="false"><circle cx="8" cy="8" r="7.2" fill="currentColor"/><path d="m4.9 8.2 2.1 2.1 4.1-4.3" fill="none" stroke="#0b1d13" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const keyed = new Map();
  const visible = [];
  let region = null;

  function container() {
    if (region && region.isConnected) return region;
    region = document.createElement('div');
    region.className = 'toasts';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-relevant', 'additions');
    document.body.append(region);
    return region;
  }

  function dismiss(toast) {
    if (toast.gone) return;
    toast.gone = true;
    clearTimeout(toast.timer);
    if (toast.key && keyed.get(toast.key) === toast) keyed.delete(toast.key);
    const index = visible.indexOf(toast);
    if (index !== -1) visible.splice(index, 1);
    if (motionSettings.matches) {
      toast.node.remove();
      return;
    }
    toast.node.classList.add('is-leaving');
    setTimeout(() => toast.node.remove(), LEAVE_MS);
  }

  function render(toast, options) {
    const { node } = toast;
    const icon = node.querySelector('.toast__icon');
    const kind = Object.hasOwn(SVGS, options.icon) ? options.icon : null;
    icon.className = 'toast__icon' + (kind ? ' toast__icon--' + kind : '');
    // Static, trusted markup only; never caller-supplied HTML.
    icon.innerHTML = kind ? SVGS[kind] : '';
    icon.hidden = !kind;
    node.classList.toggle('toast--wrap', Boolean(options.wrap));
    node.querySelector('.toast__message').textContent = options.text || '';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => dismiss(toast), options.duration || DEFAULT_DURATION);
  }

  function show(options = {}) {
    const existing = options.key && keyed.get(options.key);
    if (existing) {
      render(existing, options);
      return { dismiss: () => dismiss(existing) };
    }

    const node = document.createElement('div');
    node.className = 'toast';
    const pill = document.createElement('div');
    pill.className = 'toast__pill';
    const icon = document.createElement('span');
    icon.className = 'toast__icon';
    icon.setAttribute('aria-hidden', 'true');
    const message = document.createElement('span');
    message.className = 'toast__message';
    pill.append(icon, message);
    node.append(pill);

    const toast = { node, key: options.key || null, gone: false, timer: null };
    if (toast.key) keyed.set(toast.key, toast);
    visible.push(toast);
    render(toast, options);
    container().append(node);
    while (visible.length > MAX_VISIBLE) dismiss(visible[0]);
    return { dismiss: () => dismiss(toast) };
  }

  window.RetracToasts = { show };
})();
