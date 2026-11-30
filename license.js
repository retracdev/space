// The footer's "MIT License" link opens a popup that grows out of the link.
// Modified clicks (new tab, etc.) and browsers without <dialog> keep the plain link.
(() => {
  const link = document.getElementById("license-link");
  const dialog = document.getElementById("license-dialog");
  if (!link || !dialog || typeof dialog.showModal !== "function") return;
  const popup = createPopup(dialog, { closeButton: document.getElementById("license-close") });

  link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    popup.open(link);
  });
})();
