// Preview videos play only while motion is allowed and the page is visible.
(() => {
  const motion = motionSettings;
  const videos = [...document.querySelectorAll("video[data-autoplay]")];

  function sync() {
    for (const video of videos) {
      if (motion.matches || document.hidden) video.pause();
      else video.play().catch(() => {});
    }
  }

  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  sync();
})();
