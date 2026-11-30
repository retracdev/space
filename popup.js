// Animated popups styled by .license in home.css (the license and the V2 sunset note).
// open(origin) grows the card out of `origin`, or out of its own center without one.
// The × button, Escape and a click on the backdrop all shrink it away again.
// onClose runs as soon as closing starts, so callers can animate alongside it.
function createPopup(dialog, { closeButton, onClose } = {}) {
  const motion = motionSettings;

  function open(origin) {
    if (dialog.open) return;
    dialog.classList.remove("is-closing");
    dialog.style.transformOrigin = "";
    dialog.showModal();
    if (origin) {
      // Measured in the dialog's own coordinates.
      const from = origin.getBoundingClientRect();
      const box = dialog.getBoundingClientRect();
      dialog.style.transformOrigin =
        `${from.left + from.width / 2 - box.left}px ${from.top + from.height / 2 - box.top}px`;
    }
    if (!motion.matches) dialog.classList.add("is-opening");
  }

  function close() {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.remove("is-opening");
    onClose?.();
    if (motion.matches) { dialog.close(); return; }
    dialog.classList.add("is-closing");
    // Close even if the animation never reports back (e.g. in a hidden tab).
    const finish = () => {
      clearTimeout(fallback);
      dialog.removeEventListener("animationend", onEnd);
      dialog.close();
    };
    const onEnd = (event) => { if (event.target === dialog) finish(); };
    const fallback = setTimeout(finish, 400);
    dialog.addEventListener("animationend", onEnd);
  }

  closeButton?.addEventListener("click", close);
  // Escape plays the closing animation instead of closing at once.
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
  // The dialog box is exactly the card, so a click on the dialog itself is the backdrop.
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener("close", () => dialog.classList.remove("is-opening", "is-closing"));
  return { open, close };
}
