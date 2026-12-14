/* Ruzhen summon V1. Standalone canvas effect; no dependencies. */
"use strict";
const clamp = (x) => Math.max(0, Math.min(1, x));
export function playRuzhenSummon(target, opts = {}) {
  if (
    !target ||
    !target.getBoundingClientRect ||
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  )
    return () => {};
  const duration = opts.duration || 720,
    canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const host = opts.host || target.closest("#arena") || document.body;
  Object.assign(canvas.style, {
    position: "absolute",
    pointerEvents: "none",
    zIndex: String(opts.zIndex ?? 3),
    overflow: "visible",
  });
  canvas.className = "sst-ruzhen-summon-fx";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  let raf = 0,
    dead = false,
    start = performance.now();
  const rand = (a, b) => a + Math.random() * (b - a);
  const feathers = Array.from({ length: 10 }, (_, i) => ({
    a: (i * Math.PI * 2) / 10 + rand(-0.18, 0.18),
    r: rand(52, 105),
    s: rand(10, 22),
    spin: rand(-1.2, 1.2),
  }));
  const bolts = Array.from({ length: 7 }, (_, i) => ({
    a: (i * 6.283) / 7 + rand(-0.25, 0.25),
    r: rand(65, 108),
    j: Array.from({ length: 5 }, () => rand(-10, 10)),
  }));
  const sparks = Array.from({ length: 13 }, () => ({ a: rand(0, 6.283), r: rand(45, 110), s: rand(1, 3) }));
  function stop() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    canvas.remove();
  }
  function draw(now) {
    if (dead) return;
    if (!target.isConnected || (opts.isActive && !opts.isActive())) {
      stop();
      return;
    }
    const t = clamp((now - start) / duration);
    if (t >= 1) {
      stop();
      return;
    }
    const r = target.getBoundingClientRect(),
      hr = host.getBoundingClientRect(),
      sx = hr.width / host.offsetWidth,
      sy = hr.height / host.offsetHeight;
    if (!r.width || !r.height || !sx || !sy) {
      stop();
      return;
    }
    const rw = r.width / sx,
      rh = r.height / sy,
      w = rw * 2.05,
      h = rh * 1.65,
      dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.style.left = (r.left - hr.left) / sx + host.scrollLeft + (rw - w) / 2 + "px";
    canvas.style.top = (r.top - hr.top) / sy + host.scrollTop + (rh - h) / 2 + "px";
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform((w * dpr) / 260, 0, 0, (h * dpr) / 260, (w * dpr) / 2, (h * dpr) / 2);
    ctx.clearRect(-130, -130, 260, 260);
    const burst = clamp(1 - Math.abs(t - 0.18) / 0.23),
      fade = Math.pow(1 - t, 1.5),
      expand = 1 - Math.pow(1 - t, 3);
    function glow(x, y, rad, alpha, inner, outer) {
      let q = ctx.createRadialGradient(x, y, 0, x, y, rad);
      q.addColorStop(0, inner);
      q.addColorStop(0.38, outer);
      q.addColorStop(1, "rgba(55,0,100,0)");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = q;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      ctx.globalAlpha = 1;
    }
    glow(0, 0, 92, fade * 0.85, "rgba(130,54,245,.55)", "rgba(60,12,135,.42)");
    glow(0, 0, 49, burst * 0.9, "rgba(255,243,255,.98)", "rgba(182,75,255,.66)");
    // Broken elliptical arcs, swept around the summoning point.
    ctx.save();
    ctx.rotate(-0.24 + t * 0.48);
    ctx.scale(1, 0.74);
    for (let k = 0; k < 4; k++) {
      let rad = 22 + expand * (70 + k * 5),
        a = k * 1.57 + t * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, rad, a, a + 0.85);
      ctx.strokeStyle = `rgba(161,82,255,${fade * 0.55})`;
      ctx.lineWidth = 5;
      ctx.shadowBlur = 13;
      ctx.shadowColor = "#a94bff";
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = `rgba(234,195,255,${fade * 0.9})`;
      ctx.stroke();
    }
    ctx.restore();
    // Jagged branching lightning, thin brilliant core rather than a solid flash.
    for (const b of bolts) {
      const a = b.a,
        reach = b.r * (0.28 + 0.72 * expand),
        alpha = fade * clamp((t - 0.025) * 15) * (0.68 + 0.32 * Math.sin(t * 43 + b.a));
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(8, 0);
      for (let i = 0; i < 5; i++) ctx.lineTo(8 + (reach * (i + 1)) / 5, b.j[i] * (0.6 + expand * 0.4));
      ctx.strokeStyle = `rgba(142,48,255,${alpha})`;
      ctx.lineWidth = 4;
      ctx.shadowColor = "#b54cff";
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = `rgba(245,215,255,${alpha})`;
      ctx.stroke();
      ctx.restore();
    }
    // Individual tapered raven-feather silhouettes, no bird or full wing.
    for (const f of feathers) {
      let p = clamp((t - 0.06) / 0.94),
        dist = 18 + f.r * (1 - Math.pow(1 - p, 2));
      ctx.save();
      ctx.translate(Math.cos(f.a) * dist, Math.sin(f.a) * dist * 0.84);
      ctx.rotate(f.a + 0.7 + f.spin * p);
      ctx.globalAlpha = clamp(p * 8) * Math.pow(1 - p, 1.4);
      let s = f.s;
      let gr = ctx.createLinearGradient(-s, 0, s, 0);
      gr.addColorStop(0, "#31154f");
      gr.addColorStop(0.5, "#8044ce");
      gr.addColorStop(1, "#e2b5ff");
      ctx.fillStyle = gr;
      ctx.shadowBlur = 7;
      ctx.shadowColor = "#a44fff";
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, 0);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.48, s, 0);
      ctx.quadraticCurveTo(s * 0.3, s * 0.36, -s * 0.7, 0);
      ctx.fill();
      ctx.strokeStyle = "#d5a4ff";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(-s * 0.65, 0);
      ctx.lineTo(s * 0.8, 0);
      ctx.stroke();
      ctx.restore();
    }
    for (const s of sparks) {
      let d = 12 + s.r * expand;
      ctx.save();
      ctx.translate(Math.cos(s.a) * d, Math.sin(s.a) * d);
      ctx.rotate(s.a);
      ctx.globalAlpha = fade;
      ctx.fillStyle = "#dfb9ff";
      ctx.shadowBlur = 8;
      ctx.shadowColor = "#b36bff";
      ctx.fillRect(-s.s, -s.s * 0.35, s.s * 2, s.s * 0.7);
      ctx.restore();
    }
    // fleeting four-point electro glint
    if (burst > 0) {
      ctx.save();
      ctx.globalAlpha = burst * 0.8;
      ctx.fillStyle = "#fff1ff";
      ctx.shadowBlur = 22;
      ctx.shadowColor = "#bd66ff";
      let z = 24 * burst;
      ctx.beginPath();
      ctx.moveTo(0, -z * 1.35);
      ctx.lineTo(z * 0.15, -z * 0.14);
      ctx.lineTo(z, 0);
      ctx.lineTo(z * 0.15, z * 0.14);
      ctx.lineTo(0, z * 1.35);
      ctx.lineTo(-z * 0.15, z * 0.14);
      ctx.lineTo(-z, 0);
      ctx.lineTo(-z * 0.15, -z * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);
  return stop;
}
