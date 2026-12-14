import { elements, characterElements } from "../character/elements.js";

// Rebuild from all buttons: native pagination also uses nodisplay for off-page cards.
export function matchesCharacterFilter(button, dialog, element, search, lib, get) {
  const id = button.link;
  if (element && characterElements[id] !== element) return false;
  if (dialog.currentcapt && button.capt !== dialog.getCurrentCapt(id, button.capt)) return false;
  if (dialog.currentcapt2 && button.capt !== dialog.getCurrentCapt(id, button.capt, true)) return false;
  const group = dialog.currentgroup;
  if (
    group === "double"
      ? !button._changeGroup
      : group === "ye"
        ? button.group !== "ye"
        : group && (button._changeGroup || button.group !== group)
  )
    return false;
  if (!search) return true;
  let regex;
  try {
    regex = new RegExp(search);
  } catch {
    return false;
  }
  const skills = lib.character[id]?.skills || lib.character[id]?.[3] || [];
  return (
    regex.test(get.translation(id)) ||
    regex.test(get.translation(id + "_ab")) ||
    skills.some((skill) => skill === search || regex.test(lib.translate[skill] || ""))
  );
}

export function attachElementFilter(dialog, lib, get, fixedPack = null) {
  if (!dialog?.buttons?.some((button) => characterElements[button.link]) || dialog.sstElementFilter) return;
  const caption = dialog.querySelector(".caption.pointerspan");
  if (!caption) return;
  const doc = caption.ownerDocument;
  if (!doc.getElementById("sst-element-filter-style")) {
    const style = doc.createElement("style");
    style.id = "sst-element-filter-style";
    style.textContent = `.sst-element-caption{transition:none!important;margin-bottom:0!important}.sst-element-filter{transition:none!important;display:flex!important;justify-content:center;align-items:center;flex-wrap:wrap;padding:0!important;position:relative!important;text-align:center;margin:0;width:100%;height:auto}.sst-element-filter[hidden]{display:none!important}.sst-element-filter>[data-element]{cursor:pointer}.sst-element-filter .sst-element-label{visibility:hidden}.sst-element-filter img{position:absolute;left:50%;top:50%;width:1em;height:1em;transform:translate(-50%,-50%);object-fit:contain;pointer-events:none}.sst-element-filter>[data-element]:focus-visible{outline:2px solid white;outline-offset:2px}`;
    doc.head.appendChild(style);
  }
  const bar = doc.createElement("div");
  // Native .caption:not(.normal) > div forces each direct child onto a full row.
  bar.className = "caption normal sst-element-filter";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "原神角色元素筛选；再次点击取消筛选");
  caption.after(bar);
  let selected = null;
  const factionButton = [...caption.querySelectorAll(".tdnode")].find((node) =>
    ["wei", "shu", "wu", "qun", "jin", "ye"].includes(node.link),
  );
  const syncSpacing = () => {
    if (bar.hidden || !factionButton) return;
    const alphabet = [...caption.children].find((node) => node.alphabet);
    const firstCard = dialog.buttons.find(
      (button) => !button.classList.contains("nodisplay") && button.style.display !== "none",
    );
    if (!alphabet || !bar.offsetWidth || !bar.firstChild) return;
    const scale = bar.getBoundingClientRect().width / bar.offsetWidth;
    if (!scale) return;
    bar.style.marginTop = "0px";
    bar.style.marginBottom = "0px";
    const gap = factionButton.getBoundingClientRect().top - alphabet.getBoundingClientRect().bottom;
    if (gap < 0) return;
    // The pack chooser expands inside the caption. Its height must remain in flow;
    // aligning back to the faction row would cancel that height with a negative margin.
    const packChooser = caption.querySelector(".pointernode");
    const anchorBottom = Math.max(
      factionButton.getBoundingClientRect().bottom,
      packChooser?.getClientRects().length ? packChooser.getBoundingClientRect().bottom : -Infinity,
    );
    const currentTop = bar.firstChild.getBoundingClientRect().top - anchorBottom;
    bar.style.marginTop = (gap - currentTop) / scale + "px";
    if (firstCard) {
      const elementBottom = Math.max(...[...bar.children].map((node) => node.getBoundingClientRect().bottom));
      const currentBottom = firstCard.getBoundingClientRect().top - elementBottom;
      bar.style.marginBottom = (gap - currentBottom) / scale + "px";
    }
  };
  if (doc.defaultView?.ResizeObserver) {
    new doc.defaultView.ResizeObserver(syncSpacing).observe(caption);
  }
  const refresh = () => {
    const scroller = dialog.contentContainer;
    const scrollTop = scroller?.scrollTop;
    const scrollLeft = scroller?.scrollLeft;
    // v1.11.6 addCharacterPack registers extensions under their package name.
    const active = (fixedPack || dialog.currentcapt2) === "原神";
    bar.hidden = !active;
    caption.classList.toggle("sst-element-caption", active);
    if (!active) selected = null;
    // 筛选时读取当前输入，不能保留此前搜索词；清空输入后切换卡包也须恢复。
    const search = dialog.querySelector(".searcher input")?.value || "";
    const allowed = dialog.buttons.filter((button) =>
      matchesCharacterFilter(button, dialog, selected, search, lib, get),
    );
    const accepted = new Set(allowed);
    for (const button of dialog.buttons) button.classList.toggle("nodisplay", !accepted.has(button));
    const container = dialog.content?.querySelector(".buttons");
    const pagination = dialog.paginationMap?.get(container);
    const count = dialog.paginationMaxCount?.get("character");
    if (pagination && count) {
      pagination.state.data = allowed;
      pagination.setTotalPageCount(Math.ceil(allowed.length / count));
      // Explicitly apply page one even when the native renderer has zero pages.
      allowed.forEach((button, index) => button.classList.toggle("nodisplay", index >= count));
    }
    syncSpacing();
    if (scroller) {
      scroller.scrollTop = scrollTop;
      scroller.scrollLeft = scrollLeft;
    }
    for (const button of bar.children) {
      const pressed = button.dataset.element === selected;
      button.setAttribute("aria-pressed", String(pressed));
      button.classList.toggle("thundertext", pressed);
    }
  };
  for (const { id, name } of elements) {
    const button = doc.createElement("div");
    button.className = factionButton?.className || "tdnode pointerdiv shadowed reduce_radius reduce_margin";
    button.classList.remove("thundertext");
    button.setAttribute("role", "button");
    button.tabIndex = 0;
    // A real one-character label gives the same intrinsic box as the native faction.
    const label = doc.createElement("span");
    label.className = "sst-element-label";
    label.textContent = factionButton?.textContent || "魏";
    button.appendChild(label);
    button.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        button.click();
      }
    });
    button.dataset.element = id;
    button.title = name + "元素；再次点击显示全部";
    button.setAttribute("aria-label", name + "元素");
    button.setAttribute("aria-pressed", "false");
    const icon = doc.createElement("img");
    icon.src = `${lib.assetURL || ""}extension/原神/image/ui/elements/${id}.png`;
    icon.alt = name;
    button.appendChild(icon);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      selected = selected === id ? null : id;
      refresh();
    });
    bar.appendChild(button);
  }
  // Native caption handlers stop bubbling; listen on the same nodes after them.
  const eventType = lib.config.touchscreen ? "touchend" : "click";
  for (const node of caption.querySelectorAll("*")) {
    if (node.link != null) node.addEventListener(eventType, refresh);
    if (node.touchlink) node.touchlink.addEventListener(eventType, refresh);
  }
  const input = dialog.querySelector(".searcher input");
  const find = dialog.querySelector(".searcher .button");
  const commitSearch = () => refresh();
  find?.addEventListener("click", commitSearch);
  input?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") commitSearch();
  });
  dialog.sstElementFilter = { refresh, bar };
  refresh();
}

export function installElementFilter(ui, lib, get) {
  const native = ui.create.characterDialog;
  if (native.sstElementFilter) return;
  const wrapped = function (...args) {
    const dialog = native.apply(this, args);
    if (!args.includes("thisiscard")) {
      const onlypack = args.find((arg) => typeof arg === "string" && arg.startsWith("onlypack:"));
      attachElementFilter(dialog, lib, get, onlypack?.slice(9));
    }
    return dialog;
  };
  wrapped.sstElementFilter = true;
  ui.create.characterDialog = wrapped;
}
