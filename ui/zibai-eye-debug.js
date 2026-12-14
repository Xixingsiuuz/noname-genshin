// Local developer panel. All overrides affect rendering only; never character storage.
export function openZibaiEyeDebug() {
  const previous = document.getElementById("fan-zibai-eye-debug");
  if (previous) {
    previous.fanClose?.();
    return;
  }
  const panel = document.createElement("div");
  panel.id = "fan-zibai-eye-debug";
  panel.style.cssText =
    "position:fixed;transition:none;animation:none;right:12px;top:12px;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;padding:12px;background:#172331f2;color:#fff;border:1px solid #7cd5ff;border-radius:8px;z-index:10000;font:14px/1.6 sans-serif;pointer-events:auto;";
  const header = document.createElement("div");
  header.style.cssText =
    "position:relative;display:flex;align-items:center;justify-content:space-between;flex:0 0 auto;gap:8px";
  panel.append(header);
  const title = document.createElement("strong");
  title.textContent = "兹白瞳光调试";
  header.append(title);
  const closeButton = document.createElement("button");
  closeButton.textContent = "关闭并恢复";
  closeButton.style.cssText = "position:relative;flex:0 0 auto;padding:6px;cursor:pointer";
  header.append(closeButton);
  const content = document.createElement("div");
  content.style.cssText =
    "position:relative;flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain";
  panel.append(content);
  const info = document.createElement("div");
  info.style.cssText =
    "position:relative;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-height:160px;overflow:auto;margin:8px 0";
  content.append(info);
  const manager = () => document.fanZibaiCanvasEyes;
  const report = () => {
    const api = manager();
    if (!api) {
      info.textContent = "渲染器未安装或对局已结束。";
      return;
    }
    const rows = api.inspect();
    info.textContent =
      rows
        .map(
          (r, i) =>
            `${i + 1}. ${r.node.className}\n${r.width}×${r.height} z=${r.zIndex} 帧=${r.frames}\n${r.reason} ${r.state} 爆发=${r.bursting}\n锚点=${JSON.stringify(r.projectedEyes)}\n减少动态=${r.reducedMotion}`,
        )
        .join("\n") || "当前没有可识别的兹白头像。";
  };
  function button(label, action) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "margin:4px;padding:4px 8px;cursor:pointer";
    b.onclick = () => {
      action();
    };
    content.append(b);
  }
  const row = () => content.append(document.createElement("br"));
  row();
  for (const [label, mode] of [
    ["常态蓝", "yun"],
    ["常态红", "yan"],
    ["常态金", "ren"],
  ])
    button(label, () => manager()?.debug("mode", mode));
  row();
  for (const [label, mode] of [
    ["幽蓝闪光", "yun"],
    ["赤焰闪光", "yan"],
    ["璨金闪光", "ren"],
  ])
    button(label, () => manager()?.debug("flash", mode));
  row();
  let bounds = false,
    logging = false,
    animate = false;
  button("层边界/锚点", () => {
    bounds = !bounds;
    manager()?.debug("bounds", bounds);
  });
  button("持续帧日志", () => {
    logging = !logging;
    manager()?.debug("log", logging);
  });
  button("调试强制动画", () => {
    animate = !animate;
    manager()?.debug("animate", animate);
  });
  row();
  const label = document.createElement("label");
  label.textContent = "流光长度 ";
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = ".3";
  slider.max = "3";
  slider.step = ".1";
  slider.value = "1";
  slider.oninput = () => manager()?.debug("trailLength", slider.value);
  label.append(slider);
  content.append(label);
  const lightSliders = [];
  for (const [text, key] of [
    ["灵光亮度", "effectBrightness"],
    ["外围柔光", "effectGlow"],
    ["高亮核心", "effectCore"],
  ]) {
    row();
    const label = document.createElement("label");
    label.textContent = text + " ";
    const input = document.createElement("input");
    input.type = "range";
    input.min = ".3";
    input.max = "1.5";
    input.step = ".05";
    input.value = "1";
    input.oninput = () => manager()?.debug(key, input.value);
    label.append(input);
    content.append(label);
    lightSliders.push(input);
  }
  row();
  button("输出节点与尺寸", report);
  button("重新扫描", () => {
    manager()?.discover();
    report();
  });
  button("恢复真实状态", () => {
    manager()?.debug("reset");
    bounds = logging = animate = false;
    slider.value = "1";
    lightSliders.forEach((input) => (input.value = "1"));
    report();
  });
  let closed = false;
  const fit = () => {
    let zoom = 1;
    for (let node = document.body; node; node = node.parentElement) {
      const z = getComputedStyle(node).zoom;
      const n = parseFloat(z);
      if (n > 0) zoom *= z.endsWith("%") ? n / 100 : n;
    }
    panel.style.zoom = String(1 / zoom);
    const width = window.visualViewport?.width || window.innerWidth,
      height = window.visualViewport?.height || window.innerHeight;
    panel.style.width = Math.max(120, Math.min(360, width - 24)) + "px";
    panel.style.maxHeight = Math.max(80, height - 24) + "px";
  };
  const escape = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    }
  };
  const observer = new MutationObserver(fit);
  function close() {
    if (closed) return;
    closed = true;
    manager()?.debug("reset");
    observer.disconnect();
    window.removeEventListener("resize", fit);
    window.visualViewport?.removeEventListener("resize", fit);
    document.removeEventListener("keydown", escape, true);
    panel.remove();
  }
  panel.fanClose = close;
  closeButton.onclick = close;
  observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
  window.addEventListener("resize", fit);
  window.visualViewport?.addEventListener("resize", fit);
  document.addEventListener("keydown", escape, true);
  fit();
  document.body.append(panel);
  report();
}
