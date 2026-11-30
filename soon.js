// "Coming soon" tile: every .countdown ticks down to the tile's data-unlock time
// (HH:MM:SS, hours can pass 24), and a click on the tile opens its popup.
(() => {
  const tile = document.getElementById("soon-tile");
  if (!tile) return;
  const unlock = Date.parse(tile.dataset.unlock);
  const clocks = document.querySelectorAll(".countdown");
  const pad = (n) => String(n).padStart(2, "0");

  function tick() {
    const left = Math.max(0, Math.ceil((unlock - Date.now()) / 1000));
    const text = `${pad(Math.floor(left / 3600))}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
    clocks.forEach((clock) => { clock.textContent = text; });
    if (left > 0) setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  }
  if (!Number.isNaN(unlock)) tick();

  const dialog = document.getElementById("soon-dialog");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const popup = createPopup(dialog, { closeButton: document.getElementById("soon-close") });
  tile.addEventListener("click", () => popup.open(tile.querySelector(".frame")));
})();
