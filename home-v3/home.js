// V1's card hover on still images: each card rests as chunky pixels, and
// hovering sends sharper rings out from the cursor until the art is crisp.
(() => {
  const motion = motionSettings;
  const MAX_PIXEL = 16;              // how chunky when idle
  const LEVELS = [10, 6, 4, 2, 1];   // pixel sizes of each ripple ring, outer -> inner
  const RIPPLE_TIME = 0.9;           // seconds for the ripple to cover the whole card
  const BAND = 0.16;                 // ring thickness (fraction of card diagonal)
  const tiles = [];
  let frame = null, last = 0;

  for (const el of document.querySelectorAll(".tile")) {
    const img = el.querySelector(".frame img");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!img || !ctx) continue;
    canvas.setAttribute("aria-hidden", "true");
    img.after(canvas);
    const tile = { el, img, canvas, ctx, hover: false, r: 0, ox: 0.5, oy: 0.5, layers: {}, ready: false };
    tiles.push(tile);

    const setOrigin = (e) => {
      const rect = canvas.getBoundingClientRect();
      tile.ox = (e.clientX - rect.left) / rect.width;
      tile.oy = (e.clientY - rect.top) / rect.height;
    };
    const setHover = (hover) => { tile.hover = hover; el.classList.toggle("active", hover); start(); };
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      if (tile.r < 0.05) setOrigin(e);   // a new ripple starts where the cursor lands
      setHover(true);
    });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") setHover(false); });
    // Touch: the tapped card sharpens from the tap point and the others settle.
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      for (const other of tiles) if (other !== tile && other.hover) { other.hover = false; other.el.classList.remove("active"); }
      if (tile.r < 0.05) setOrigin(e);
      setHover(true);
    });
    // Keyboard focus ripples out from the middle.
    el.addEventListener("focus", () => {
      if (tile.r < 0.05) { tile.ox = 0.5; tile.oy = 0.5; }
      setHover(true);
    });
    el.addEventListener("blur", () => setHover(false));

    // Until the image decodes (or if it fails), the plain <img> stays visible.
    (img.decode ? img.decode() : Promise.resolve()).then(() => {
      tile.ready = true;
      size(tile);
      draw(tile);
      el.classList.add("pixel-ready");
    }).catch(() => {});
  }

  function size(tile) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(tile.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(tile.canvas.clientHeight * dpr));
    if (tile.canvas.width !== w || tile.canvas.height !== h || tile.dpr !== dpr) {
      tile.canvas.width = w;
      tile.canvas.height = h;
      tile.dpr = dpr;
      tile.layers = {};
    }
  }

  // The art is still, so each pixel size is rendered once and reused.
  function layer(tile, px) {
    const W = tile.canvas.width, H = tile.canvas.height;
    let cv = tile.layers[px];
    if (!cv) {
      const scale = Math.max(1, px * tile.dpr);
      cv = tile.layers[px] = document.createElement("canvas");
      cv.width = Math.max(2, Math.ceil(W / scale));
      cv.height = Math.max(2, Math.ceil(H / scale));
      const c = cv.getContext("2d");
      const { naturalWidth: iw, naturalHeight: ih } = tile.img;
      // Center-crop like object-fit: cover.
      const fit = Math.max(cv.width / iw, cv.height / ih);
      const sw = cv.width / fit, sh = cv.height / fit;
      c.drawImage(tile.img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
    }
    tile.ctx.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, W, H);
  }

  function draw(tile) {
    const { ctx, r } = tile;
    const W = tile.canvas.width, H = tile.canvas.height;
    ctx.imageSmoothingEnabled = false;
    if (r <= 0) { layer(tile, MAX_PIXEL); return; }
    if (r >= 1) { layer(tile, 1); return; }

    const ox = tile.ox * W, oy = tile.oy * H;
    const maxD = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
    const band = BAND * Math.hypot(W, H);
    const total = maxD + band * (LEVELS.length - 1);
    const eased = r < 0.5 ? 2 * r * r : 1 - Math.pow(-2 * r + 2, 2) / 2;
    const front = eased * total;

    // Base: fully pixelated, then sharper rings clipped inside each other.
    layer(tile, MAX_PIXEL);
    const cell = MAX_PIXEL * tile.dpr;
    LEVELS.forEach((px, i) => {
      const rad = front - i * band;
      if (rad <= 0) return;
      // Clip to whole pixel blocks, not a smooth circle, so the edge stays blocky.
      ctx.save();
      ctx.beginPath();
      for (let y = 0; y < H; y += cell) {
        for (let x = 0; x < W; x += cell) {
          if (Math.hypot(x + cell / 2 - ox, y + cell / 2 - oy) < rad) ctx.rect(x, y, cell, cell);
        }
      }
      ctx.clip();
      layer(tile, px);
      ctx.restore();
    });
  }

  // Frames run only while a ripple is moving.
  function step(now) {
    frame = null;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let moving = false;
    for (const tile of tiles) {
      if (!tile.ready) continue;
      const target = tile.hover ? 1 : 0;
      if (tile.r === target) continue;
      tile.r = motion.matches
        ? target
        : Math.min(1, Math.max(0, tile.r + (tile.hover ? 1 : -1.4) * dt / RIPPLE_TIME));
      draw(tile);
      if (tile.r !== target) moving = true;
    }
    if (moving) frame = requestAnimationFrame(step);
  }

  function start() {
    if (frame !== null) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  window.addEventListener("resize", () => {
    for (const tile of tiles) if (tile.ready) { size(tile); draw(tile); }
  });
})();
