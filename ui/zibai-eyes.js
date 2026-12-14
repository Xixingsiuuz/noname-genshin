import irisRegistration from "./zibai-iris-registration.js";
import irisTextures from "./zibai-iris-textures.js";
import anchors from "./zibai-eye-anchors.js";

export const eyeColors = {
  yun: ["#6DBED5", "#D9FAF4"],
  yan: ["#DA7485", "#FFE4C2"],
  ren: ["#EACA66", "#FFF6BF"],
};
const normalize = (mode) => (mode === "full" ? "ren" : eyeColors[mode] ? mode : null);
export const currentEyeMode = (player) =>
  normalize(player.storage?.sst_zibai_complete ? "full" : player.storage?.sst_zibai_form);
export function anchorForImage(image) {
  let path;
  try {
    path = decodeURIComponent(image.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  return Object.entries(anchors).find(([key]) => path.endsWith("/" + key) || path === key)?.[1] || null;
}
// Native setBackground(character) installs [portrait, default-sex-placeholder].
// Split CSS lists outside strings/functions: URLs may themselves contain commas.
export function firstBackgroundLayer(value) {
  let depth = 0,
    quote = null,
    escaped = false;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (c === "\\") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && depth === 0) return value.slice(0, i).trim();
  }
  return value.trim();
}
export function backgroundImageURL(value) {
  const layer = firstBackgroundLayer(value);
  const match = /^url\((.*)\)$/i.exec(layer);
  if (!match) return null;
  const url = match[1].trim();
  return (url[0] === '"' && url.at(-1) === '"') || (url[0] === "'" && url.at(-1) === "'")
    ? url.slice(1, -1)
    : url;
}
// CSS background geometry in local (untransformed) pixels. Unsupported layouts fail closed.
export function backgroundGeometry(w, h, a, size, position) {
  size = firstBackgroundLayer(size);
  position = firstBackgroundLayer(position);
  const length = (value, space) =>
    value.endsWith("%")
      ? (space * parseFloat(value)) / 100
      : /^-?[\d.]+px$/.test(value)
        ? parseFloat(value)
        : NaN;
  let sw, sh;
  if (size === "cover" || size === "contain") {
    const scale = Math[size === "cover" ? "max" : "min"](w / a.width, h / a.height);
    sw = a.width * scale;
    sh = a.height * scale;
  } else {
    const parts = size.split(/\s+/);
    const x = parts[0],
      y = parts[1] || "auto";
    sw = x === "auto" ? NaN : length(x, w);
    sh = y === "auto" ? NaN : length(y, h);
    if (x === "auto" && y === "auto") {
      sw = a.width;
      sh = a.height;
    } else if (x === "auto") sw = (sh * a.width) / a.height;
    else if (y === "auto") sh = (sw * a.height) / a.width;
  }
  const parts = position.trim().split(/\s+/);
  if (parts.length > 2) return null;
  const keywords = { left: "0%", top: "0%", center: "50%", right: "100%", bottom: "100%" };
  let [x, y = "50%"] = parts;
  if (x === "top" || x === "bottom" || y === "left" || y === "right") [x, y] = [y, x];
  const ox = length(keywords[x] || x, w - sw),
    oy = length(keywords[y] || y, h - sh);
  return [sw, sh, ox, oy].every(Number.isFinite) && sw > 0 && sh > 0
    ? { sx: sw / a.width, sy: sh / a.height, x: ox, y: oy }
    : null;
}
export function flashEnvelope(age) {
  if (age < 0 || age >= 900) return 0;
  if (age < 85) return age / 85;
  if (age < 210) return 1;
  const t = (age - 210) / 690;
  return 1 - t * t * (3 - 2 * t);
}

// broadcastAll serializes this function: no module closure or gameplay state changes.
export function signalZibaiEyes(player, kind, mode) {
  if (typeof document === "undefined") return;
  try {
    document.fanZibaiCanvasEyes?.signal(player, kind, mode);
  } catch (error) {
    console.warn("[原神] 兹白瞳光更新失败", error);
  }
}

// A single continuous ribbon: sample the tangent, offset both edges along its normal.
export function energyRibbon(length, radius, width, direction, time, mode) {
  const points = [],
    speed = mode === "yan" ? 1.05 : mode === "ren" ? 0.8 : 0.65;
  const center = (u) => [
    direction * length * u,
    -radius * u * 2.8 +
      radius * u * (Math.sin(u * 4.3 - time * speed) * 1.4 + Math.sin(u * 7.1 - time * speed * 0.63) * 0.22),
  ];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48,
      [x, y] = center(u),
      before = center(Math.max(0, u - 0.001)),
      after = center(Math.min(1, u + 0.001));
    const dx = after[0] - before[0],
      dy = after[1] - before[1],
      norm = Math.hypot(dx, dy) || 1;
    const half =
      width *
      Math.pow(1 - u, 0.85) *
      (1 + 0.12 * Math.sin(u * 5 - time * (mode === "yan" ? 1.1 : mode === "ren" ? 0.9 : 0.8)));
    points.push({ x, y, nx: -dy / norm, ny: dx / norm, half, u });
  }
  return points;
}
function fillRibbon(ctx, points, expansion) {
  ctx.beginPath();
  points.forEach((p, i) => {
    const x = p.x + p.nx * p.half * expansion,
      y = p.y + p.ny * p.half * expansion;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i];
    ctx.lineTo(p.x - p.nx * p.half * expansion, p.y - p.ny * p.half * expansion);
  }
  ctx.closePath();
  ctx.fill();
}
// Retarget from the currently displayed mixture, including interrupted transitions.
const smoothEye = (t) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
export function eyeTransition(state, target, now, duration = 420) {
  const sample = () => {
    const u = smoothEye((now - state.at) / duration);
    return Object.fromEntries(
      Object.keys(eyeColors).map((k) => [k, (state.from[k] || 0) * (1 - u) + (k === state.target ? u : 0)]),
    );
  };
  if (!state.target) {
    state.target = target;
    state.at = now - duration;
    state.from = { [target]: 1 };
  }
  let weights = sample();
  if (target !== state.target) {
    state.from = weights;
    state.at = now;
    state.target = target;
    weights = sample();
  }
  return weights;
}
export function skillEyeEnvelope(age) {
  return smoothEye(age / 240) * smoothEye((1500 - age) / 480);
}
const irisMixBuffers = new WeakMap();
const irisImages = new Map();
export function irisProfile(a) {
  const path = Object.entries(anchors).find(([, value]) => value === a)?.[0];
  const binding = irisRegistration[path];
  if (!binding) return [];
  const [[sx, kx, tx], [ky, sy, ty]] = binding.matrix;
  return irisTextures[binding.profile].eyes.map((eye) => ({
    eye,
    x: sx * eye.patch.x + kx * eye.patch.y + tx,
    y: ky * eye.patch.x + sy * eye.patch.y + ty,
    w: eye.patch.w * sx,
    h: eye.patch.h * sy,
  }));
}
export function paintEyes(ctx, a, mode, time, flash = 0, reduced = false, options = {}) {
  if (!eyeColors[mode] || typeof Image === "undefined") return;
  const weights = options.weights || { [mode]: 1 };
  for (const { eye, x, y, w, h } of irisProfile(a)) {
    let buffer = irisMixBuffers.get(eye);
    if (!buffer) {
      buffer = document.createElement("canvas");
      buffer.width = eye.patch.w;
      buffer.height = eye.patch.h;
      irisMixBuffers.set(eye, buffer);
    }
    const mix = buffer.getContext("2d");
    mix.clearRect(0, 0, buffer.width, buffer.height);
    mix.globalCompositeOperation = "lighter";
    // Blend premultiplied RGBA in isolation: the iris remains opaque at midpoint.
    for (const [key, state] of Object.entries({ yun: "blue", yan: "red", ren: "gold" })) {
      const url = eye.textures[state];
      let image = irisImages.get(url);
      if (!image) {
        image = new Image();
        image.src = url;
        irisImages.set(url, image);
      }
      if (!image.complete || !image.naturalWidth) continue;
      mix.globalAlpha = weights[key] || 0;
      mix.drawImage(image, 0, 0);
    }
    mix.globalAlpha = 1;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.drawImage(buffer, x, y, w, h);
    ctx.restore();
  }
}

export function installZibaiCanvasEyes(ui, game, lib, status) {
  if (typeof document === "undefined" || document.fanZibaiCanvasEyes) return;
  const images = new Map();
  const instances = new Map(),
    flashes = new WeakMap(),
    states = new WeakMap(),
    details = new Map();
  let frame = 0,
    scanTimer = 0,
    stopped = false,
    totalFrames = 0,
    lastLog = 0;
  const debug = {
    mode: null,
    flash: null,
    flashAt: 0,
    bounds: false,
    log: false,
    trailLength: 1,
    animate: false,
    effectBrightness: 1,
    effectGlow: 1,
    effectCore: 1,
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const isZibai = (p) => p && [p.name, p.name1, p.name2].includes("sst_zibai");
  const alive = (p) =>
    !p || (!p.isDead?.() && !p.classList?.contains("dead") && (game.players || []).includes(p));
  const ownerOf = (node) => {
    if (node === ui.fakeme) return game.me;
    const parent = node?.closest?.(".player");
    const id = node?.closest?.("[data-playerid]")?.dataset.playerid;
    return (
      node?.fanZibaiOwner ||
      (node?.link?.storage ? node.link : null) ||
      (isZibai(parent) ? parent : null) ||
      (id ? game.players.find((p) => p.playerid === id) : null)
    );
  };
  const modeOf = (p) => {
    const raw = currentEyeMode(p),
      state = states.get(p);
    if (state && raw === state.raw) return state.mode;
    states.delete(p);
    return raw;
  };
  function remove(node) {
    instances.get(node)?.canvas.remove();
    instances.delete(node);
  }
  function add(node, player) {
    if (!node || node.closest?.(".button.character")) return;
    const existing = instances.get(node);
    if (existing && existing.player === player && existing.canvas.parentNode === node) return;
    if (existing) remove(node);
    const canvas = document.createElement("canvas");
    canvas.className = "fan-zibai-canvas-eyes";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;border-radius:inherit;max-width:none;max-height:none;";
    node.appendChild(canvas);
    instances.set(node, {
      canvas,
      player,
      ctx: canvas.getContext("2d"),
      lastMode: null,
      switchAt: -10000,
      mode: null,
      anchor: null,
      geometry: null,
      time: 0,
      bursting: false,
      frames: 0,
      reason: "pending",
    });
  }
  function discover() {
    scanTimer = 0;
    if (stopped || status.over) return;
    const desired = new Map();
    for (const p of game.players || [])
      if (isZibai(p) && alive(p)) {
        if (p.name === "sst_zibai" || p.name1 === "sst_zibai") desired.set(p.node?.avatar, p);
        if (p.name2 === "sst_zibai") desired.set(p.node?.avatar2, p);
      }
    // The local hand area uses a separate image copy, not player.node.avatar.
    if (isZibai(game.me) && alive(game.me) && ui.fakeme?.isConnected) desired.set(ui.fakeme, game.me);
    // Selection, history and plugin panels can own independent avatar surfaces.
    for (const node of document.querySelectorAll('.avatar,.avatar2,.avatarbg,[data-character="sst_zibai"]')) {
      if (node.closest(".button.character") || node.closest(".menubg.charactercard") || desired.has(node))
        continue;
      const panelOwner = ownerOf(node);
      if (node.closest(".player") && (!isZibai(panelOwner) || !alive(panelOwner))) continue;
      const image = getComputedStyle(node).backgroundImage;
      const url = backgroundImageURL(image);
      if (!url || !anchorForImage(url)) continue;
      const owner = panelOwner;
      if (!owner || (isZibai(owner) && alive(owner))) desired.set(node, owner || null);
    }
    for (const [node, p] of details) {
      if (!node.isConnected || !alive(p)) details.delete(node);
      else desired.set(node, p);
    }
    for (const [node] of instances)
      if (!desired.has(node) || !node.isConnected || node.closest(".button.character")) remove(node);
    for (const [node, p] of desired) if (node?.isConnected) add(node, p);
    if (instances.size && !frame) frame = requestAnimationFrame(tick);
  }
  function queueScan() {
    if (!stopped && !scanTimer) scanTimer = setTimeout(discover, 40);
  }
  function tick(now) {
    frame = 0;
    if (stopped || status.over) {
      dispose();
      return;
    }
    for (const [node, item] of instances) {
      const { player: p, canvas, ctx } = item;
      if (!node.isConnected || !alive(p) || (p && !isZibai(p))) {
        remove(node);
        continue;
      }
      if (canvas.parentNode !== node) {
        remove(node);
        queueScan();
        continue;
      }
      const css = getComputedStyle(node),
        w = node.clientWidth,
        h = node.clientHeight;
      const url = backgroundImageURL(css.backgroundImage);
      const a = url && anchorForImage(url);
      let image = url && images.get(url);
      if (url && a && !image) {
        const bitmap = new Image();
        image = { loaded: false, width: 0, height: 0 };
        images.set(url, image);
        bitmap.onload = () => {
          image.loaded = true;
          image.width = bitmap.naturalWidth;
          image.height = bitmap.naturalHeight;
          bitmap.onload = bitmap.onerror = null;
        };
        bitmap.onerror = () => {
          image.error = true;
          bitmap.onload = bitmap.onerror = null;
        };
        bitmap.src = url;
      }
      const imageMatches = image?.loaded && image.width === a?.width && image.height === a?.height;
      const geometry = a && backgroundGeometry(w, h, a, css.backgroundSize, css.backgroundPosition);
      const base = debug.mode || (p ? modeOf(p) : "ren");
      const visible = !!(
        ctx &&
        a &&
        imageMatches &&
        geometry &&
        base &&
        w &&
        h &&
        css.visibility !== "hidden" &&
        css.display !== "none"
      );
      item.anchor = a || null;
      item.geometry = geometry || null;
      item.image = url;
      item.imageSize = image && [image.width, image.height];
      item.mode = base;
      item.time = now;
      item.reason = visible
        ? "rendering"
        : !a
          ? "unknown image"
          : !imageMatches
            ? image?.error
              ? "image failed"
              : image?.loaded
                ? "image dimensions differ from anchors"
                : "image loading"
            : !geometry
              ? "unsupported background geometry"
              : !base
                ? "no personality state"
                : "zero size or hidden";
      canvas.hidden = !visible;
      canvas.style.outline = debug.bounds ? "1px solid #00ffcc" : "";
      if (!visible) continue;
      if (base !== item.lastMode) {
        if (item.lastMode) item.switchAt = now;
        item.lastMode = base;
      }
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (document.hidden) continue;
      const flash =
        debug.flash && now - debug.flashAt < 1500
          ? { mode: debug.flash, at: debug.flashAt }
          : p && flashes.get(p);
      const amount = flash ? skillEyeEnvelope(now - flash.at) : 0;
      if (p && flash && now - flash.at >= 1500) flashes.delete(p);
      item.bursting = amount > 0;
      item.frames++;
      ctx.save();
      // Clip to the rendered image and the avatar; never paint over neighboring UI.
      ctx.beginPath();
      ctx.rect(
        Math.max(0, geometry.x),
        Math.max(0, geometry.y),
        Math.min(w, geometry.x + a.width * geometry.sx) - Math.max(0, geometry.x),
        Math.min(h, geometry.y + a.height * geometry.sy) - Math.max(0, geometry.y),
      );
      ctx.clip();
      ctx.translate(geometry.x, geometry.y);
      ctx.scale(geometry.sx, geometry.sy);
      const quiet = reduced.matches && !debug.animate;
      const weights = eyeTransition((item.eyeTransition ||= {}), base, now);
      // Only the completed form temporarily changes iris color for copied skills.
      if (amount > 0 && (p?.storage?.sst_zibai_complete || debug.flash)) {
        if (item.eyeFlash !== flash.at) {
          item.eyeFlash = flash.at;
          item.eyeFlashFrom = { ...(item.displayedEyes || weights) };
        }
        const age = now - flash.at,
          enter = smoothEye(age / 240),
          release = smoothEye((age - 1020) / 480);
        for (const key of Object.keys(weights)) {
          const active = (item.eyeFlashFrom[key] || 0) * (1 - enter) + (key === flash.mode ? enter : 0);
          weights[key] = active * (1 - release) + weights[key] * release;
        }
      }
      item.displayedEyes = { ...weights };
      paintEyes(ctx, a, base, now, amount, quiet, { weights });
      if (debug.bounds) {
        ctx.strokeStyle = "#00ffcc";
        ctx.lineWidth = 1 / geometry.sx;
        for (const [x, y] of a.eyes) {
          ctx.beginPath();
          ctx.moveTo(x - 5 / geometry.sx, y);
          ctx.lineTo(x + 5 / geometry.sx, y);
          ctx.moveTo(x, y - 5 / geometry.sy);
          ctx.lineTo(x, y + 5 / geometry.sy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    totalFrames++;
    if (debug.log && now - lastLog > 2000) {
      lastLog = now;
      console.info("[兹白瞳光] rAF持续刷新", {
        totalFrames,
        instances: instances.size,
        reducedMotion: reduced.matches,
      });
    }
    if (instances.size) frame = requestAnimationFrame(tick);
  }
  const observer = new MutationObserver((records) => {
    if (records.some((record) => !record.target.classList?.contains("fan-zibai-canvas-eyes"))) queueScan();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["style", "class"],
  });
  const original = ui.click.charactercard;
  function characterCard(...args) {
    if (args[0] !== "sst_zibai") return original.apply(this, args);
    const before = new Set(document.querySelectorAll(".menubg.charactercard"));
    const result = original.apply(this, args),
      source = args[4] || args[1];
    const owner =
      ownerOf(source) ||
      [...(game.players || []), ...(game.dead || [])].find(
        (p) => p.node?.avatar === source || p.node?.avatar2 === source,
      );
    for (const dialog of document.querySelectorAll(".menubg.charactercard"))
      if (!before.has(dialog)) {
        const node = dialog.querySelector(".ava > .avatar");
        if (node && alive(owner)) details.set(node, owner || null);
      }
    discover();
    return result;
  }
  if (original) ui.click.charactercard = characterCard;
  function dispose() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    clearTimeout(scanTimer);
    observer.disconnect();
    for (const node of instances.keys()) remove(node);
    details.clear();
    images.clear();
    if (ui.click.charactercard === characterCard) ui.click.charactercard = original;
    delete document.fanZibaiCanvasEyes;
  }
  document.fanZibaiCanvasEyes = {
    signal(p, kind, mode) {
      if (!isZibai(p) || !alive(p)) return;
      if (kind === "state") states.set(p, { raw: currentEyeMode(p), mode: normalize(mode) });
      else if (kind === "flash" && normalize(mode))
        flashes.set(p, { mode: normalize(mode), at: performance.now() });
      discover();
    },
    inspect() {
      const rows = [...instances].map(([node, i]) => {
        const css = getComputedStyle(node),
          cc = getComputedStyle(i.canvas);
        return {
          node,
          player: i.player,
          canvas: i.canvas,
          width: i.canvas.width,
          height: i.canvas.height,
          zIndex: cc.zIndex,
          frames: i.frames,
          state: i.mode,
          bursting: i.bursting,
          reason: i.reason,
          image: i.image,
          loadedImageSize: i.imageSize,
          sourceSize: i.anchor && [i.anchor.width, i.anchor.height],
          anchors: i.anchor?.eyes,
          projectedEyes: i.anchor?.eyes.map(
            ([x, y]) => i.geometry && [i.geometry.x + x * i.geometry.sx, i.geometry.y + y * i.geometry.sy],
          ),
          overflow: css.overflow,
          clip: css.clip,
          clipPath: css.clipPath,
          mask: css.maskImage,
          ancestors: (() => {
            const chain = [];
            for (let parent = node.parentElement; parent && chain.length < 6; parent = parent.parentElement) {
              const style = getComputedStyle(parent);
              chain.push({
                node: parent,
                display: style.display,
                visibility: style.visibility,
                opacity: style.opacity,
                zIndex: style.zIndex,
                overflow: style.overflow,
                clip: style.clip,
                clipPath: style.clipPath,
                mask: style.maskImage,
              });
            }
            return chain;
          })(),
          rect: (() => {
            const r = node.getBoundingClientRect();
            return {
              x: r.left,
              y: r.top,
              left: r.left,
              top: r.top,
              right: r.right,
              bottom: r.bottom,
              width: r.width,
              height: r.height,
            };
          })(),
          reducedMotion: reduced.matches,
        };
      });
      console.table(rows);
      return rows;
    },
    debug(action, value) {
      if (action === "mode") debug.mode = normalize(value);
      if (action === "flash") {
        debug.flash = normalize(value);
        debug.flashAt = performance.now();
      }
      if (["bounds", "log", "animate"].includes(action)) debug[action] = !!value;
      if (action === "trailLength") debug.trailLength = Math.max(0.3, Math.min(3, Number(value) || 1));
      if (["effectBrightness", "effectGlow", "effectCore"].includes(action))
        debug[action] = Math.max(0.3, Math.min(1.5, Number(value) || 1));
      if (action === "reset")
        Object.assign(debug, {
          mode: null,
          flash: null,
          bounds: false,
          log: false,
          animate: false,
          trailLength: 1,
          effectBrightness: 1,
          effectGlow: 1,
          effectCore: 1,
        });
      discover();
    },
    attach(node, player) {
      if (isZibai(player) && alive(player)) {
        details.set(node, player);
        discover();
      }
    },
    discover,
    dispose,
  };
  lib.onover.push(dispose);
  discover();
}
