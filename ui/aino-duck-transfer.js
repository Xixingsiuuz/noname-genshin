export function duckBackgroundOpacity(value) {
  if (value === undefined || value === null || String(value).trim() === "") return 50;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n) : 50;
}

export function duckAnimationOpacity(value) {
  if (value === undefined || value === null || String(value).trim() === "") return 100;
  const percent = Number(value);
  return Number.isFinite(percent) && percent >= 0 && percent <= 100 ? Math.round(percent) : 100;
}

export function duckSpinSpeed(value) {
  const speed = Number(value);
  return [0.5, 0.75, 1, 1.5, 2, 3].includes(speed) ? speed : 1;
}

export function duckSpinAsset(value) {
  const speed = duckSpinSpeed(value);
  return speed === 1
    ? "duck-windmill-v3-fast.webp"
    : "duck-windmill-v3-spin-" + String(speed).replace(".", "_") + ".webp";
}

export function duckAnimationSize(value) {
  const percent = Number(value);
  return Number.isFinite(percent) && percent >= 50 && percent <= 400 ? Math.round(percent) : 125;
}

export function duckMoveDuration(value) {
  const milliseconds = Number(value);
  return Number.isFinite(milliseconds) && milliseconds >= 200 && milliseconds <= 10000
    ? Math.round(milliseconds)
    : 500;
}

// Use the native equip event's equipment-loss snapshot, never the current owner.
export function duckTransferSource(event, card, target, players) {
  if (!card || event?.name !== "equip" || typeof event.getl !== "function") return null;
  return players.find((source) => source !== target && event.getl(source)?.es?.includes(card)) || null;
}

// Serialized by broadcastAll: no dependencies on module closures.
export function playDuckTransfer(
  source,
  target,
  imageURL,
  posterURL,
  duration = 500,
  sizePercent = 125,
  opacityPercent = 100,
  backgroundPercent = 50,
) {
  if (typeof document === "undefined" || !document.body || !source || !target || source === target) return;
  if ([target.name, target.name1, target.name2].includes("sst_aino")) return;
  duration =
    Number.isFinite(Number(duration)) && Number(duration) >= 200 && Number(duration) <= 10000
      ? Math.round(Number(duration))
      : 500;
  sizePercent =
    Number.isFinite(Number(sizePercent)) && Number(sizePercent) >= 50 && Number(sizePercent) <= 400
      ? Math.round(Number(sizePercent))
      : 125;
  opacityPercent =
    opacityPercent !== null &&
    String(opacityPercent).trim() !== "" &&
    Number.isFinite(Number(opacityPercent)) &&
    Number(opacityPercent) >= 0 &&
    Number(opacityPercent) <= 100
      ? Math.round(Number(opacityPercent))
      : 100;
  backgroundPercent =
    backgroundPercent !== null &&
    String(backgroundPercent).trim() !== "" &&
    Number.isFinite(Number(backgroundPercent)) &&
    Number(backgroundPercent) >= 0 &&
    Number(backgroundPercent) <= 100
      ? Number(backgroundPercent)
      : 50;
  // Each WebP loop contains two counterclockwise glove revolutions.
  // Keep this calculation inside the renderer because broadcastAll serializes it.
  const speedMatch = String(imageURL).match(/-spin-(0_5|0_75|1_5|2|3)\.webp(?:[?#]|$)/);
  const backgroundSpeed = speedMatch ? Number(speedMatch[1].replace("_", ".")) : 1;
  const loopMs = Math.round((Math.round(98 / (3 * backgroundSpeed)) * 1000) / 60);
  const fadeIn = Math.min(200, duration / 3),
    fadeOut = Math.min(250, duration / 3),
    total = duration;
  const portrait = (player) => {
    const avatar = player.node?.avatar;
    const rect = avatar?.getBoundingClientRect?.();
    return rect?.width > 0 && rect.height > 0 ? avatar : player;
  };
  const from = portrait(source),
    to = portrait(target);
  if (!from.getBoundingClientRect || !to.getBoundingClientRect) return;
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = "fan-duck-transfer";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden;contain:strict;transition:none!important;animation:none!important;";
  const image = document.createElement("img");
  image.alt = "";
  image.draggable = false;
  image.style.cssText =
    "position:absolute;left:0;top:0;pointer-events:none;object-fit:contain;max-width:none;max-height:none;opacity:0;transition:none!important;animation:none!important;will-change:transform,opacity;";
  // Keep both passes inside the function sent to remote players.
  const makePass = () => {
    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;left:0;top:0;pointer-events:none;transition:none!important;animation:none!important;";
    layer.appendChild(canvas);
    return canvas.getContext("2d");
  };
  // Key the baked magenta trail out of the animated sprite. Keep the
  // original frame clock and protect neutral metal and warm gold pixels.
  const filterId = "duckWind" + Math.random().toString(36).slice(2);
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.innerHTML =
    '<filter id="' +
    filterId +
    '" color-interpolation-filters="sRGB">' +
    '<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2 9 -7 0 1.65"/>' +
    '<feComponentTransfer><feFuncA type="linear" slope=".84" intercept=".16"/></feComponentTransfer>' +
    '<feComposite in="SourceGraphic" operator="in"/></filter>';
  layer.appendChild(defs);
  image.style.filter = "url(#" + filterId + ")";
  const back = makePass();
  layer.appendChild(image);
  const front = makePass();
  // Reuse one transparent snapshot for both passes. Never sample the sprite.
  const trail = document.createElement("canvas").getContext("2d");
  const tau = 2 * Math.PI;
  const paintWind = (x, y, size, sx, sy, elapsed, fade) => {
    if (!back || !front) return;
    const side = size * 1.8;
    const pixels = Math.min(768, Math.ceil(side * (window.devicePixelRatio || 1)));
    const turns = reduced ? 0 : (-2 * elapsed) / loopMs;
    // The first pair of gloves starts at about 39 degrees in the orbit plane.
    const angle = 0.68 + turns * tau;
    for (const ctx of [back, front]) {
      const canvas = ctx.canvas;
      if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
      canvas.style.width = side * sx + "px";
      canvas.style.height = side * sy + "px";
      const softness = ctx === back ? 0.0038 : 0.002;
      canvas.style.filter = "blur(" + Math.min(6, size * sx * softness) + "px)";
      canvas.style.transform = "translate(" + (x - (side * sx) / 2) + "px," + (y - (side * sy) / 2) + "px)";
      canvas.style.opacity = String(
        fade *
          Math.min(1, ((ctx === back ? 1.85 : 1) * backgroundPercent) / 100 + (ctx === front ? 0.35 : 0)),
      );
      ctx.setTransform(pixels / 360, 0, 0, pixels / 360, pixels / 2, pixels / 2);
      ctx.clearRect(-180, -180, 360, 360);
      ctx.rotate((19 * Math.PI) / 180);
      ctx.scale(1.06, 0.74);
      ctx.globalCompositeOperation = "source-over";
    }
    // Broad brush strokes orbit in the punching plane. Trace both edges
    // independently so the taper and ripples travel with each stroke.
    function sweep(ctx, head, length, radius, width, color, phase, height = 0) {
      ctx.beginPath();
      for (const edge of [1, -1]) {
        for (let j = 0; j <= 64; j++) {
          const t = edge === 1 ? j / 64 : 1 - j / 64;
          const a = head + length * t;
          const pulse = Math.sin(3 * a - angle + phase);
          const taper = Math.pow(Math.sin(Math.PI * t), 0.54) * (1.32 - 0.76 * t);
          const depth = Math.sin(a);
          const perspective = 1 / (1 - 0.11 * depth);
          // Continuous noise follows the wake, with less displacement on fine highlights.
          const drift = a - angle * 0.72 + phase + edge;
          const noise = Math.sin(11 * drift + Math.sin(5 * a)) + 0.48 * Math.sin(23 * drift + phase);
          const r =
            radius +
            2.4 * pulse +
            Math.sin(5 * a + phase) +
            noise * Math.min(2.6, width * 0.07) * taper +
            edge * width * 0.5 * taper * (1 + 0.26 * depth + 0.06 * Math.cos(9 * a + phase));
          // Keep the orbit centred while projecting the raised and lower edges.
          ctx.lineTo(r * Math.cos(a) * perspective, (r * depth + height * taper) * perspective - 9);
        }
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (let i = 0; i < 2; i++) {
      const head = angle + i * Math.PI;
      const phase = i * 2.3;
      sweep(back, head + 0.45, 5, 84, 39, "#38138b68", phase, 12);
      sweep(back, head + 0.34, 4.4, 91, 17, "#642ace65", phase, 13);
      sweep(back, head + 0.8, 5.3, 81, 56, "#6332ef38", phase);
      sweep(back, head + 0.52, 4.9, 81, 43, "#4215bea8", phase);
      sweep(back, head + 0.36, 4.5, 85, 32, "#6321ddea", phase);
      sweep(back, head + 0.2, 3.8, 73, 12, "#34109ed9", phase);
      sweep(back, head, 3.5, 92, 9, "#b879ffac", phase);
      sweep(back, head - 0.1, 3.1, 82, 13, "#914efacf", phase);
      sweep(back, head + 0.35, 2.7, 78, 5, "#e1adffd9", phase);
      // A translucent lip passes in front of the fists.
      sweep(front, head + 0.24, 3.95, 83, 32, "#7022e057", phase, 5);
      sweep(front, head, 2.5, 88, 13, "#bb78ff89", phase, 6);
      sweep(front, head + 0.1, 1.38, 87, 7, "#ffd5ffea", phase, 4);
    }
    for (let i = 0; i < 2; i++) {
      const head = angle + i * Math.PI;
      const phase = i * 2.3;
      // Project the gold breaks between adjacent gloves onto the same orbit.
      const a = head + 0.78;
      const depth = Math.sin(a);
      const scale = 1 / (1 - 0.11 * depth);
      const pulse = reduced ? 0.65 : 0.82 + 0.18 * Math.cos(elapsed / 74 + phase);
      for (const ctx of [back, front]) {
        ctx.save();
        ctx.translate(86 * scale * Math.cos(a), 86 * scale * depth - 9);
        ctx.rotate(a + Math.PI / 2);
        ctx.scale(scale, scale * (1 + 0.18 * depth));
        ctx.globalAlpha = pulse * (ctx === back ? 0.92 - 0.47 * depth : 0.9);
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 43);
        glow.addColorStop(0, "#fffac9");
        glow.addColorStop(0.33, "#ffc563af");
        glow.addColorStop(0.68, "#ea99ff65");
        glow.addColorStop(1, "#be72ff00");
        ctx.fillStyle = glow;
        ctx.fillRect(-43, -43, 86, 86);
        ctx.shadowColor = "#ffc458";
        ctx.shadowBlur = pixels * 0.034;
        const flare = ctx.createLinearGradient(-32, 0, 27, 0);
        flare.addColorStop(0, "#ffae4100");
        flare.addColorStop(0.45, "#fff597");
        flare.addColorStop(0.65, "#ffda6fdf");
        flare.addColorStop(1, "#ffad4400");
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.moveTo(-32, 7);
        ctx.lineTo(-6, -7);
        ctx.lineTo(-9, -1);
        ctx.lineTo(27, -8);
        ctx.lineTo(5, 3);
        ctx.lineTo(11, 5);
        ctx.lineTo(-15, 11);
        ctx.lineTo(-9, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffec";
        ctx.beginPath();
        ctx.moveTo(-23, 4);
        ctx.lineTo(-2, -2);
        ctx.lineTo(-1, -11);
        ctx.lineTo(2, -3);
        ctx.lineTo(17, -5);
        ctx.lineTo(2, 1);
        ctx.lineTo(0, 9);
        ctx.lineTo(-3, 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      sweep(front, a - 0.25, 0.61, 100, 8 * pulse, "#ffdf75", phase);
      sweep(front, a - 0.41, 0.46, 69, 4 * pulse, "#fff3b6", phase);
    }
    // The far arc recedes behind the sprite. Blend across the sides
    // so highlights do not pop when they cross the plane of the gloves.
    for (const ctx of [back, front]) {
      // Short angular exposure in the tilted orbit plane, before depth masking.
      if (trail && !reduced) {
        if (trail.canvas.width !== pixels) trail.canvas.width = trail.canvas.height = pixels;
        trail.globalCompositeOperation = "copy";
        trail.drawImage(ctx.canvas, 0, 0);
        const exposure = Math.min(0.15, (5 * tau * 2) / loopMs);
        const orbit = ctx.getTransform();
        const inverse = orbit.inverse();
        ctx.clearRect(-180, -180, 360, 360);
        ctx.globalCompositeOperation = "lighter";
        for (const [offset, weight] of [
          [0, 0.72],
          [0.25, 0.16],
          [0.58, 0.08],
          [1, 0.04],
        ]) {
          ctx.save();
          ctx.rotate(exposure * offset);
          ctx.transform(inverse.a, inverse.b, inverse.c, inverse.d, inverse.e, inverse.f);
          ctx.globalAlpha = weight;
          ctx.drawImage(trail.canvas, 0, 0);
          ctx.restore();
        }
      }
      // Fade across the width of the projected orbit without blurring its highlights.
      const rim = ctx.createRadialGradient(0, 5, 0, 0, 5, 128);
      rim.addColorStop(0.36, "#0000");
      rim.addColorStop(0.47, "#0003");
      rim.addColorStop(0.56, "#000c");
      rim.addColorStop(0.62, "#000f");
      rim.addColorStop(0.69, "#000f");
      rim.addColorStop(0.77, "#000a");
      rim.addColorStop(0.86, "#0003");
      rim.addColorStop(0.98, "#0000");
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = rim;
      ctx.fillRect(-180, -180, 360, 360);
      if (ctx === back) {
        const haze = ctx.createRadialGradient(0, 3, 42, 0, 3, 132);
        haze.addColorStop(0, "#ae77ff00");
        haze.addColorStop(0.45, "#995aff45");
        haze.addColorStop(0.72, "#975aff22");
        haze.addColorStop(1, "#ae77ff00");
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = haze;
        ctx.fillRect(-140, -140, 280, 280);
        ctx.globalCompositeOperation = "destination-in";
      }
      const mask = ctx.createLinearGradient(0, -90, 0, 75);
      mask.addColorStop(0, ctx === front ? "#0000" : "#000a");
      mask.addColorStop(0.48, ctx === front ? "#0002" : "#000e");
      mask.addColorStop(1, "#000");
      ctx.fillStyle = mask;
      ctx.fillRect(-180, -180, 360, 360);
    }
  };
  document.body.appendChild(layer);
  let raf = 0,
    stopped = false;
  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    clearTimeout(timeout);
    image.onload = image.onerror = null;
    layer.remove();
  };
  // 冷缓存首次加载不能占用动画本身的播放时间。
  let timeout = setTimeout(cleanup, 30000);
  let start = null,
    geometry = null;
  const draw = (now) => {
    if (stopped) return;
    if (!layer.isConnected || source.isConnected === false || target.isConnected === false) return cleanup();
    if (start === null) start = now;
    geometry = {
      a: from.getBoundingClientRect(),
      b: to.getBoundingClientRect(),
      host: layer.getBoundingClientRect(),
      width: layer.clientWidth,
      height: layer.clientHeight,
    };
    const { a, b, host, width, height } = geometry;
    if (!a.width || !a.height || !b.width || !b.height || !host.width || !host.height) return cleanup();
    const elapsed = Math.max(0, now - start);
    const t = Math.min(1, Math.max(0, elapsed / duration));
    const u = t; // Constant travel speed; fading does not ease the position.
    // Convert viewport coordinates to CSS pixels even with the engine's zoom.
    const sx = width / host.width,
      sy = height / host.height;
    const ax = a.left + a.width / 2,
      ay = a.top + a.height / 2;
    const bx = b.left + b.width / 2,
      by = b.top + b.height / 2;
    // Clamp in logical game pixels, then scale back into viewport coordinates.
    // A fixed viewport cap would cancel the game's zoom at larger portrait sizes.
    const zoom = host.width / width;
    const baseSize = Math.max(40, Math.min(170, (Math.min(a.width, b.width) / zoom) * 1.35)) * zoom;
    const size = Math.min((baseSize * sizePercent) / 100, host.width * 0.8, host.height * 0.8);
    const x = (ax + (bx - ax) * u - host.left) * sx;
    const y = (ay + (by - ay) * u - host.top) * sy;
    image.style.width = `${size * sx}px`;
    image.style.height = `${size * sy}px`;
    image.style.transform = `translate(${x - (size * sx) / 2}px,${y - (size * sy) / 2}px)`;
    paintWind(
      x,
      y,
      size,
      sx,
      sy,
      elapsed,
      Math.max(0, Math.min(1, elapsed / fadeIn, (total - elapsed) / fadeOut)),
    );
    image.style.opacity = String(
      (opacityPercent / 100) *
        (reduced ? 0.85 : 1) *
        Math.max(0, Math.min(1, elapsed / fadeIn, (total - elapsed) / fadeOut)),
    );
    if (elapsed >= total) return cleanup();
    raf = requestAnimationFrame(draw);
  };
  image.onerror = cleanup;
  image.onload = () => {
    if (stopped || start !== null) return;
    clearTimeout(timeout);
    timeout = setTimeout(cleanup, total + 2000);
    raf = requestAnimationFrame(draw);
  };
  image.src = reduced ? posterURL : imageURL;
}

// Replay uses recorded seats and relative assets; never rerun equipment effects.
export function installDuckTransferReplay(game, lib) {
  // 在首次装备转移前预热当前转速资源，保留节点以减少冷启动解码开销。
  if (typeof Image !== "undefined") {
    const base = lib.assetURL + "extension/原神/image/effects/aino/";
    const assets = [
      duckSpinAsset(game.getExtensionConfig("原神", "developer_duck_spin_speed")),
      "duck-windmill-v3.png",
    ];
    game.sstDuckPreloadedImages = assets.map((asset) => {
      const image = new Image();
      image.src = base + asset;
      if (typeof image.decode === "function") image.decode().catch(() => {});
      return image;
    });
  }
  game.videoContent.fanDuckTransfer = (target, content) => {
    let [seat, asset, duration, size, opacity, background, useCurrentSettings] = content;
    // Reconstructed old recordings have no historical visual configuration.
    if (useCurrentSettings) {
      const config = (key) => game.getExtensionConfig("原神", "developer_duck_" + key);
      asset = duckSpinAsset(config("spin_speed"));
      duration = duckMoveDuration(config("move_duration"));
      size = duckAnimationSize(config("animation_size"));
      opacity = duckAnimationOpacity(config("animation_opacity"));
      background = duckBackgroundOpacity(config("background_opacity"));
    }
    const source = game.playerMap[seat];
    const base = lib.assetURL + "extension/原神/image/effects/aino/";
    if (source && target)
      playDuckTransfer(
        source,
        target,
        base + asset,
        base + "duck-windmill-v3.png",
        duration,
        size,
        opacity,
        background,
      );
  };
}
