// V1's title hover: a small pixel wave that follows the cursor across the logo.
// The title is redrawn on a canvas once its font loads. Until then, and
// without canvas, the plain HTML heading shows as usual.
(() => {
  const motion = motionSettings;
  const wrap = document.getElementById("title-wave");
  const canvas = wrap?.querySelector("canvas");
  const ctx = canvas?.getContext("2d");
  const off = document.createElement("canvas");
  const offCtx = off.getContext("2d");
  const pixel = document.createElement("canvas");
  const pixelCtx = pixel.getContext("2d");
  if (!wrap || !ctx || !offCtx || !pixelCtx) return;

  const wave = { active: false, strength: 0, x: 0.5, y: 0.5, ready: false };
  let fs = 0, frame = null, last = 0;

  // Render the heading's own text, colors and spacing into a crisp offscreen copy.
  function layout() {
    // Read the real text colors, not the transparent ones used once the canvas shows.
    wrap.classList.remove("wave-ready");
    const css = getComputedStyle(wrap);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = wrap.getBoundingClientRect();
    const size = parseFloat(css.fontSize);
    const padX = size * 0.1, padY = size * 0.2;
    const w = rect.width + padX * 2, h = rect.height + padY * 2;
    Object.assign(canvas.style, { left: `${-padX}px`, top: `${-padY}px`, width: `${w}px`, height: `${h}px` });
    canvas.width = off.width = Math.max(1, Math.round(w * dpr));
    canvas.height = off.height = Math.max(1, Math.round(h * dpr));
    fs = size * dpr;

    offCtx.clearRect(0, 0, off.width, off.height);
    offCtx.font = `${css.fontWeight} ${fs}px ${css.fontFamily}`;
    if ("letterSpacing" in offCtx) offCtx.letterSpacing = `${(parseFloat(css.letterSpacing) || 0) * dpr}px`;
    offCtx.textBaseline = "alphabetic";
    const metrics = offCtx.measureText(wrap.textContent);
    const ascent = metrics.fontBoundingBoxAscent ?? fs * 0.8;
    const descent = metrics.fontBoundingBoxDescent ?? fs * 0.2;
    // Match the HTML line box: the glyphs sit centered in it (half-leading).
    const baseline = padY * dpr + (rect.height * dpr - ascent - descent) / 2 + ascent;
    let x = padX * dpr;
    for (const node of wrap.childNodes) {
      if (node === canvas || !node.textContent) continue;
      offCtx.fillStyle = getComputedStyle(node.nodeType === 1 ? node : wrap).color;
      offCtx.fillText(node.textContent, x, baseline);
      x += offCtx.measureText(node.textContent).width;
    }
    drawPlain();
    wrap.classList.add("wave-ready");
  }

  function drawPlain() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(off, 0, 0);
  }

  function drawWave(now, dt) {
    const target = wave.active ? 1 : 0;
    wave.strength += (target - wave.strength) * (1 - Math.exp(-dt * 14));
    if (!target && wave.strength < 0.005) wave.strength = 0;

    // Restore a pristine heading every frame so moving the cursor leaves no trail.
    drawPlain();
    if (!wave.strength) return;
    const W = canvas.width, H = canvas.height;
    const dpr = W / parseFloat(canvas.style.width);
    const cell = Math.max(2, Math.round(3 * dpr));
    const lw = Math.ceil(W / cell), lh = Math.ceil(H / cell);
    if (pixel.width !== lw || pixel.height !== lh) { pixel.width = lw; pixel.height = lh; }
    pixelCtx.clearRect(0, 0, lw, lh);
    pixelCtx.drawImage(off, 0, 0, off.width, off.height, 0, 0, lw, lh);

    const center = wave.x * W;
    const radius = fs * 0.72; // about two to three letters, independent of screen size
    const strip = W / lw;
    const start = Math.max(0, Math.floor((center - radius) / strip));
    const end = Math.min(lw, Math.ceil((center + radius) / strip));
    // A stepped clock and whole-pixel offsets give this a digital, wavy cadence.
    const time = Math.floor(now / 55) * 0.055;
    ctx.imageSmoothingEnabled = false;
    for (let i = start; i < end; i++) {
      const x = i * strip;
      const distance = Math.min(1, Math.abs(x + strip / 2 - center) / radius);
      const envelope = (1 - distance * distance) ** 2;
      const mix = envelope * wave.strength;
      const offset = Math.round(Math.sin((x - center) / fs * 12 - time * 8 + wave.y * 3) * fs * 0.055 * mix / cell) * cell;
      ctx.clearRect(x, 0, strip, H);
      ctx.globalAlpha = 1 - mix;
      ctx.drawImage(off, x, 0, strip, H, x, 0, strip, H);
      ctx.globalAlpha = mix;
      ctx.drawImage(pixel, i, 0, 1, lh, x, offset, strip, H);
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
  }

  // Frames run only while the cursor is on the title or the wave is settling.
  function step(now) {
    frame = null;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    drawWave(now, dt);
    if (wave.active || wave.strength) frame = requestAnimationFrame(step);
  }

  function track(event) {
    if (!wave.ready || motion.matches || event.pointerType === "touch") return;
    const rect = canvas.getBoundingClientRect();
    wave.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    wave.y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    wave.active = true;
    if (frame === null) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  }
  const leave = () => { wave.active = false; };

  wrap.addEventListener("pointerenter", track);
  wrap.addEventListener("pointermove", track);
  wrap.addEventListener("pointerleave", leave);
  wrap.addEventListener("pointercancel", leave);
  window.addEventListener("blur", leave);
  motion.addEventListener("change", () => {
    if (!motion.matches || !wave.ready) return;
    wave.active = false;
    wave.strength = 0;
    drawPlain();
  });
  window.addEventListener("resize", () => { if (wave.ready) layout(); });

  const css = getComputedStyle(wrap);
  document.fonts.load(`${css.fontWeight} 100px ${css.fontFamily}`).then(() => {
    layout();
    wave.ready = true;
  }).catch(() => {});
})();
