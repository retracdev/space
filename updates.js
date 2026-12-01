// The footer's "Check for Updates" button.
//
// It asks the live updater (live-update.js) to fetch the newest copy of the page and restart
// it in this same tab, even when the version hasn't changed, so the tab never reloads. The
// updater shows the toast that follows. Without the updater the button stays hidden.
(() => {
  const button = document.getElementById("check-updates");
  const label = document.getElementById("check-updates-label");
  const updater = window.RetracLiveUpdate;
  if (!button || !label || !updater || typeof updater.refresh !== "function") return;

  function busy(on) {
    button.disabled = on;
    button.classList.toggle("is-checking", on);
    button.setAttribute("aria-busy", String(on));
    label.textContent = on ? "Checking for updates…" : "Check for Updates";
  }

  button.hidden = false;
  button.addEventListener("click", async () => {
    if (button.disabled) return;
    busy(true);
    try {
      // When the page restarts, this button goes away with the rest of the old page.
      await updater.refresh();
    } catch (error) {
      console.warn("retrac.space: Check for Updates failed.", error);
      window.RetracToasts?.show({
        text: "Couldn't check for updates. Try again in a moment.",
        icon: "warning",
        key: "check-updates",
      });
    } finally {
      if (button.isConnected) busy(false);
    }
  });
})();
