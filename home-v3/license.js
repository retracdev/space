// The footer's "MIT License" link opens a popup that grows out of the link.
// Modified clicks (new tab, etc.) and browsers without <dialog> keep the plain link.
(() => {
  const link = document.getElementById("license-link");
  const dialog = document.getElementById("license-dialog");
  const closeButton = document.getElementById("license-close");
  if (!link || !dialog || typeof dialog.showModal !== "function") return;
  const motion = motionSettings;

  function open(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialog.open) return;
    dialog.classList.remove("is-closing");
    dialog.showModal();
    // Grow from the link's center, measured in the dialog's own coordinates.
    const from = link.getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    dialog.style.transformOrigin =
      `${from.left + from.width / 2 - box.left}px ${from.top + from.height / 2 - box.top}px`;
    if (!motion.matches) dialog.classList.add("is-opening");
  }

  function close() {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    dialog.classList.remove("is-opening");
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

  link.addEventListener("click", open);
  closeButton?.addEventListener("click", close);
  // Escape plays the closing animation instead of closing at once.
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
  // The dialog box is exactly the card, so a click on the dialog itself is the backdrop.
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener("close", () => dialog.classList.remove("is-opening", "is-closing"));
})();
