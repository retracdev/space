// "Coming soon" tile: a click on it opens its popup, grown out of the card.
(() => {
  const tile = document.getElementById("soon-tile");
  const dialog = document.getElementById("soon-dialog");
  if (!tile || !dialog || typeof dialog.showModal !== "function") return;
  const popup = createPopup(dialog, { closeButton: document.getElementById("soon-close") });
  tile.addEventListener("click", () => popup.open(tile.querySelector(".frame")));
})();
