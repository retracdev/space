// V2, the 3D homepage, is sunset. Visitors who opted into it with the old
// "Try out the new look" switch still carry its cookie. They land here once
// behind a starfield with a note; closing it pixelates the stars away to
// reveal this page. Loaded in <head> so the cards never flash first.
(() => {
  const cookieName = "retrac_new_look";
  const root = document.documentElement;
  let optedIn = false;
  try {
    optedIn = document.cookie.split(";").some(cookie => cookie.trim() === `${cookieName}=1`);
  } catch { /* Blocked cookies mean there was never an opt-in to retire. */ }
  if (!optedIn) return;
  root.classList.add("sunset-on");

  // The note shows once: dismissing it clears the old opt-in.
  function forget() {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    try {
      document.cookie = `${cookieName}=0; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    } catch { /* Nothing stored, nothing to clear. */ }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const motion = motionSettings;
    const overlay = document.getElementById("sunset");
    const dialog = document.getElementById("sunset-dialog");
    const reveal = () => {
      if (overlay) overlay.hidden = true;
      root.classList.remove("sunset-on");
    };
    if (!overlay || !dialog || typeof dialog.showModal !== "function" || typeof createPopup !== "function") {
      forget();
      reveal();
      return;
    }

    const canvas = overlay.querySelector("canvas");
    const ctx = canvas?.getContext("2d");
    const scene = document.createElement("canvas");
    const sceneCtx = scene.getContext("2d");
    const tiny = document.createElement("canvas");
    const tinyCtx = tiny.getContext("2d");
    let leaving = false, frame = null, dpr = 1;

    // Star positions are fractions of the screen, so a resize keeps the sky.
    const tints = ["255, 255, 255", "255, 255, 255", "205, 218, 255", "255, 236, 212"];
    const stars = Array.from({ length: Math.min(1600, Math.round(innerWidth * innerHeight / 1500)) }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.35 + Math.random() ** 5 * 1.4,
      a: 0.3 + Math.random() * 0.7,
      tint: tints[Math.floor(Math.random() * tints.length)],
      twinkle: Math.random() < 0.14 ? Math.random() * Math.PI * 2 : null,
      speed: 0.7 + Math.random() * 1.6,
    }));
    const twinklers = stars.filter(star => star.twinkle !== null);

    function drawStar(target, star, alpha) {
      const x = star.x * canvas.width, y = star.y * canvas.height, r = star.r * dpr;
      target.fillStyle = `rgba(${star.tint}, ${alpha})`;
      if (star.r > 1.1) {
        // The brightest few get a soft halo.
        target.globalAlpha = 0.12;
        target.beginPath();
        target.arc(x, y, r * 4, 0, Math.PI * 2);
        target.fill();
        target.globalAlpha = 1;
      }
      target.beginPath();
      target.arc(x, y, r, 0, Math.PI * 2);
      target.fill();
    }

    // Black sky, two faint clouds and every star that holds still.
    function paintScene() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = scene.width = Math.max(1, Math.round(innerWidth * dpr));
      canvas.height = scene.height = Math.max(1, Math.round(innerHeight * dpr));
      const W = scene.width, H = scene.height;
      sceneCtx.fillStyle = "#000";
      sceneCtx.fillRect(0, 0, W, H);
      for (const [x, y, size, color] of [[0.22, 0.3, 0.55, "120, 80, 200"], [0.8, 0.72, 0.5, "50, 90, 190"]]) {
        const glow = sceneCtx.createRadialGradient(x * W, y * H, 0, x * W, y * H, size * Math.max(W, H));
        glow.addColorStop(0, `rgba(${color}, 0.07)`);
        glow.addColorStop(1, `rgba(${color}, 0)`);
        sceneCtx.fillStyle = glow;
        sceneCtx.fillRect(0, 0, W, H);
      }
      for (const star of stars) if (star.twinkle === null) drawStar(sceneCtx, star, star.a);
    }

    function drawSky(now) {
      ctx.drawImage(scene, 0, 0);
      for (const star of twinklers) {
        const shimmer = motion.matches ? 1 : 0.55 + 0.45 * Math.sin(now / 1000 * star.speed + star.twinkle);
        drawStar(ctx, star, star.a * shimmer);
      }
    }

    function twinkle(now) {
      frame = null;
      if (leaving) return;
      drawSky(now);
      if (!motion.matches) frame = requestAnimationFrame(twinkle);
    }

    // The sky at a coarse resolution: every star becomes at least one solid block.
    function drawPixelated(size) {
      const W = canvas.width, H = canvas.height;
      const w = Math.ceil(W / size), h = Math.ceil(H / size);
      if (tiny.width !== w || tiny.height !== h) { tiny.width = w; tiny.height = h; }
      tinyCtx.imageSmoothingEnabled = true;
      tinyCtx.drawImage(scene, 0, 0, w, h);
      for (const star of stars) {
        tinyCtx.fillStyle = `rgba(${star.tint}, ${Math.min(1, star.a * (0.45 + star.r * 0.6))})`;
        tinyCtx.fillRect(Math.floor(star.x * w), Math.floor(star.y * h), 1, 1);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tiny, 0, 0, w, h, 0, 0, w * size, h * size);
      ctx.imageSmoothingEnabled = true;
    }

    // Closing the note: the stars coarsen into blocks, then the blocks blink
    // out in a scattered wave from the middle, revealing the page underneath.
    function pixelOut() {
      if (leaving) return;
      leaving = true;
      forget();
      if (frame !== null) cancelAnimationFrame(frame);
      if (!ctx || motion.matches) { reveal(); return; }

      const W = canvas.width, H = canvas.height;
      const cell = Math.max(8, Math.round(28 * dpr));
      const sizes = [2, 4, 8, 14].map(size => Math.max(1, Math.round(size * dpr))).concat(cell);
      const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
      const order = new Float32Array(cols * rows);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const distance = Math.min(1, Math.hypot((col + 0.5) / cols - 0.5, (row + 0.5) / rows - 0.5) / Math.SQRT1_2);
          order[row * cols + col] = (0.55 * Math.random() + 0.45 * distance) * 0.88;
        }
      }
      const duration = 1300;
      let start = null;

      function step(now) {
        start ??= now;
        const progress = Math.min(1, (now - start) / duration);
        const cleared = progress ** 1.35;
        const stage = Math.min(sizes.length - 1, Math.floor(progress / 0.3 * sizes.length));
        drawPixelated(sizes[stage]);
        for (let i = 0; i < order.length; i++) {
          const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
          if (order[i] < cleared) ctx.clearRect(x, y, cell, cell);
          else if (order[i] < cleared + 0.05) {
            // A brief dim block at the edge of the reveal.
            ctx.fillStyle = "#17151d";
            ctx.fillRect(x, y, cell, cell);
          }
        }
        if (progress < 1) requestAnimationFrame(step);
        else reveal();
      }
      requestAnimationFrame(step);
    }

    if (ctx) {
      paintScene();
      drawSky(performance.now());
      overlay.classList.add("is-drawn");
      if (!motion.matches) frame = requestAnimationFrame(twinkle);
      window.addEventListener("resize", () => {
        if (leaving) return;
        paintScene();
        drawSky(performance.now());
      });
      motion.addEventListener("change", () => {
        if (!leaving && !motion.matches && frame === null) frame = requestAnimationFrame(twinkle);
      });
    }

    const popup = createPopup(dialog, { closeButton: document.getElementById("sunset-close"), onClose: pixelOut });
    // Let the sky settle for a moment before the note grows in.
    setTimeout(() => popup.open(), motion.matches ? 0 : 450);
  });
})();
