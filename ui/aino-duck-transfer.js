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
  return speed === 1 ? "duck-windmill-v3-fast.webp" : "duck-windmill-v3-spin-" + String(speed).replace(".", "_") + ".webp";
}

export function duckAnimationSize(value) {
  const percent = Number(value);
  return Number.isFinite(percent) && percent >= 50 && percent <= 400 ? Math.round(percent) : 125;
}

export function duckMoveDuration(value) {
  const milliseconds = Number(value);
  return Number.isFinite(milliseconds) && milliseconds >= 200 && milliseconds <= 10000 ? Math.round(milliseconds) : 400;
}

// Use the native equip event's equipment-loss snapshot, never the current owner.
export function duckTransferSource(event, card, target, players) {
  if (!card || event?.name !== "equip" || typeof event.getl !== "function") return null;
  return players.find(source => source !== target && event.getl(source)?.es?.includes(card)) || null;
}

// Serialized by broadcastAll: no dependencies on module closures.
export function playDuckTransfer(source, target, imageURL, posterURL, duration = 400, sizePercent = 125, opacityPercent = 100, backgroundPercent = 50) {
  if (typeof document === "undefined" || !document.body || !source || !target || source === target) return;
  if ([target.name, target.name1, target.name2].includes("sst_aino")) return;
  duration = Number.isFinite(Number(duration)) && Number(duration) >= 200 && Number(duration) <= 10000 ? Math.round(Number(duration)) : 400;
  sizePercent = Number.isFinite(Number(sizePercent)) && Number(sizePercent) >= 50 && Number(sizePercent) <= 400 ? Math.round(Number(sizePercent)) : 125;
  opacityPercent = opacityPercent !== null && String(opacityPercent).trim() !== "" && Number.isFinite(Number(opacityPercent)) && Number(opacityPercent) >= 0 && Number(opacityPercent) <= 100 ? Math.round(Number(opacityPercent)) : 100;
  backgroundPercent = backgroundPercent !== null && String(backgroundPercent).trim() !== "" && Number.isFinite(Number(backgroundPercent)) && Number(backgroundPercent) >= 0 && Number(backgroundPercent) <= 100 ? Number(backgroundPercent) : 50;
  // Match the selected sprite loop (33 frames at 60 fps for the base speed).
  // Keep this calculation inside the renderer because broadcastAll serializes it.
  const speedMatch = String(imageURL).match(/-spin-(0_5|0_75|1_5|2|3)\.webp(?:[?#]|$)/);
  const backgroundSpeed = speedMatch ? Number(speedMatch[1].replace("_", ".")) : 1;
  const backgroundPeriod = Math.round(98 / (3 * backgroundSpeed)) * 1000 / 60;
  const fadeIn = Math.min(200, duration / 3), fadeOut = Math.min(250, duration / 3), total = duration;
  const portrait = player => {
    const avatar = player.node?.avatar;
    const rect = avatar?.getBoundingClientRect?.();
    return rect?.width > 0 && rect.height > 0 ? avatar : player;
  };
  const from = portrait(source), to = portrait(target);
  if (!from.getBoundingClientRect || !to.getBoundingClientRect) return;
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = "fan-duck-transfer";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden;contain:strict;transition:none!important;animation:none!important;";
  const image = document.createElement("img");
  image.alt = "";
  image.draggable = false;
  image.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;object-fit:contain;max-width:none;max-height:none;opacity:0;transition:none!important;animation:none!important;will-change:transform,opacity;";
  // Local vector VFX: tapered electro arcs, transparent outside the vortex.
  const background = document.createElement("img");
  background.alt = "";
  background.draggable = false;
  background.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;max-width:none;max-height:none;opacity:0;transition:none!important;animation:none!important;will-change:transform,opacity;";
  background.src = posterURL.replace(/[^/]*$/, "duck-vortex-a.svg");
  const atmosphere = document.createElement("img");
  atmosphere.alt = "";
  atmosphere.draggable = false;
  atmosphere.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;max-width:none;max-height:none;opacity:0;transition:none!important;animation:none!important;will-change:transform,opacity;";
  atmosphere.src = posterURL.replace(/[^/]*$/, "duck-atmosphere-a.svg");
  layer.appendChild(atmosphere);
  const outer = document.createElement("img");
  outer.alt = "";
  outer.draggable = false;
  outer.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;max-width:none;max-height:none;opacity:0;transition:none!important;animation:none!important;will-change:transform,opacity;";
  outer.src = posterURL.replace(/[^/]*$/, "duck-outer-brush.svg");
  const outerVolume = document.createElement("img");
  outerVolume.alt = "";
  outerVolume.draggable = false;
  outerVolume.style.cssText = outer.style.cssText;
  outerVolume.src = outer.src;
  layer.appendChild(background);
  layer.appendChild(image);
  // The broad translucent sweep crosses the body in the foreground.
  layer.appendChild(outerVolume);
  layer.appendChild(outer);
  document.body.appendChild(layer);
  let raf = 0, stopped = false;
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
  let start = null, geometry = null;
  const draw = now => {
    if (stopped) return;
    if (!layer.isConnected || source.isConnected === false || target.isConnected === false) return cleanup();
    if (start === null) start = now;
    geometry = {
      a: from.getBoundingClientRect(), b: to.getBoundingClientRect(), host: layer.getBoundingClientRect(),
      width: layer.clientWidth, height: layer.clientHeight,
    };
    const { a, b, host, width, height } = geometry;
    if (!a.width || !a.height || !b.width || !b.height || !host.width || !host.height) return cleanup();
    const elapsed = Math.max(0, now - start);
    const t = Math.min(1, Math.max(0, elapsed / duration));
    const u = t; // Constant travel speed; fading does not ease the position.
    // Convert viewport coordinates to CSS pixels even with the engine's zoom.
    const sx = width / host.width, sy = height / host.height;
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    // Clamp in logical game pixels, then scale back into viewport coordinates.
    // A fixed viewport cap would cancel the game's zoom at larger portrait sizes.
    const zoom = host.width / width;
    const baseSize = Math.max(40, Math.min(170, Math.min(a.width, b.width) / zoom * 1.35)) * zoom;
    const size = Math.min(baseSize * sizePercent / 100, host.width * .8, host.height * .8);
    const x = (ax + (bx - ax) * u - host.left) * sx;
    const y = (ay + (by - ay) * u - host.top) * sy;
    image.style.width = `${size * sx}px`;
    image.style.height = `${size * sy}px`;
    image.style.transform = `translate(${x - size * sx / 2}px,${y - size * sy / 2}px)`;
    // Broad, slow cloud field gives the fast foreground vortex a separate backdrop.
    const cloudSize = size * 1.6;
    const cloudPulse = reduced ? 1 : 1 + .025 * Math.sin(elapsed / 1100);
    atmosphere.style.width = `${cloudSize * sx}px`;
    atmosphere.style.height = `${cloudSize * sy}px`;
    atmosphere.style.transform = `translate(${x - cloudSize * sx / 2}px,${y - cloudSize * sy / 2}px) scale(${cloudPulse})`;
    atmosphere.style.opacity = String(backgroundPercent / 100 * Math.max(0, Math.min(1, elapsed / fadeIn, (total - elapsed) / fadeOut)));
    // Wide tapered ribbons extend the silhouette beyond the compact punching ring.
    const outerSize = size * 1.19;
    const outerPulse = 1;
    outer.style.width = `${outerSize}px`;
    outer.style.height = `${outerSize}px`;
    // Perspective is applied before the fixed orbit tilt: the ribbons rotate in
    // the punching plane, with depth-dependent size rather than a flat spin.
    const orbitTurn = reduced ? 0 : elapsed * 360 / backgroundPeriod;
    const orbitTransform = `translate(-50%,-50%) scale(${sx},${sy}) rotateZ(19deg) scaleY(.83) scale(${outerPulse})`;
    outer.style.transform = `${orbitTransform} rotateZ(${orbitTurn}deg)`;
    outerVolume.style.width = `${outerSize}px`;
    outerVolume.style.height = `${outerSize}px`;
    outerVolume.style.left = `${x}px`;
    outerVolume.style.top = `${y}px`;
    outerVolume.style.transformOrigin = "50% 50%";
    outerVolume.style.transform = `${orbitTransform} translateY(${size * .022}px) rotateZ(${orbitTurn}deg)`;
    outerVolume.style.filter = "blur(1px) brightness(.7) saturate(1.1)";
    outerVolume.style.opacity = String(.3 * Math.min(1, .35 + backgroundPercent / 100) * Math.max(0, Math.min(1, elapsed / fadeIn, (total - elapsed) / fadeOut)));
    outer.style.opacity = String(Math.min(1, .35 + backgroundPercent / 100) * Math.max(0, Math.min(1, elapsed / fadeIn, (total - elapsed) / fadeOut)));
    for (const effect of [background, outer]) {
      effect.style.left = `${x}px`;
      effect.style.top = `${y}px`;
      effect.style.transformOrigin = "50% 50%";
    }
    background.style.width = `${size}px`;
    background.style.height = `${size}px`;
    background.style.transform = `translate(-50%,-50%) scale(${sx},${sy}) rotate(19deg) scale(1.12,.83) rotate(${reduced ? 0 : elapsed * 360 / backgroundPeriod}deg)`;
    background.style.opacity = "0"; // Disable extra hard-edged ring.
    const unusedBackgroundOpacity = String(backgroundPercent / 100 * .65 * Math.max(0, Math.min(1, elapsed / fadeIn, (total - elapsed) / fadeOut)));
    image.style.opacity = String(opacityPercent / 100 * (reduced ? .85 : 1) * Math.max(0, Math.min(1, elapsed / fadeIn, (total - elapsed) / fadeOut)));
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
      "duck-windmill-v3.png", "duck-atmosphere-a.svg", "duck-outer-brush.svg",
    ];
    game.sstDuckPreloadedImages = assets.map(asset => {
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
      const config = key => game.getExtensionConfig("原神", "developer_duck_" + key);
      asset = duckSpinAsset(config("spin_speed"));
      duration = duckMoveDuration(config("move_duration"));
      size = duckAnimationSize(config("animation_size"));
      opacity = duckAnimationOpacity(config("animation_opacity"));
      background = duckBackgroundOpacity(config("background_opacity"));
    }
    const source = game.playerMap[seat];
    const base = lib.assetURL + "extension/原神/image/effects/aino/";
    if (source && target) playDuckTransfer(source, target, base + asset, base + "duck-windmill-v3.png", duration, size, opacity, background);
  };
}
