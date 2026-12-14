import { collectedPortrait, collectedPortraits, refreshCollectedDetail } from "./collected-portraits.js";

export function hutaoPortrait(lib, kind) {
  return collectedPortrait(lib, "sst_hutao", kind);
}

// Three independent runtime resources; selecting skins uses native persistence.
export function installDetailPortraits(ui, lib, game) {
  installPortraitDialogOpening(ui, lib);
  if (!game.getExtensionConfig("原神", "lisa_skin_number_v2")) {
    const selected = lib.config.skin?.sst_lisa;
    if (selected?.[0] === "1.png") {
      lib.config.skin.sst_lisa = [
        "2.png",
        `${lib.assetURL || ""}extension/原神/image/skin/sst_lisa/arena/2.png`,
      ];
      game.saveConfig("skin", lib.config.skin);
    }
    game.saveExtensionConfig("原神", "lisa_skin_number_v2", true);
  }
  let relocatedSkin = false;
  for (const [id, entry] of Object.entries(collectedPortraits)) {
    const selected = lib.config.skin?.[id];
    const skin = entry.skins[selected?.[0]];
    // Keep native persisted selections valid after moving the arena file.
    // Unknown plugin skins and already-canonical paths are left alone.
    if (skin && selected[1]?.endsWith(`image/skin/${id}/${selected[0]}`)) {
      selected[1] = `${lib.assetURL || ""}extension/原神/${skin.arena}`;
      relocatedSkin = true;
    }
  }
  if (relocatedSkin) game?.saveConfig("skin", lib.config.skin);
  const preset = ui.create?.buttonPresets?.character;
  if (preset && !preset.sstPortraitLayout) {
    const character = function (...args) {
      // Include the offending ID when a scene or another pack supplies malformed data.
      // Do not invent HP: that would silently change the character's rules.
      let node;
      try {
        node = preset.apply(this, args);
      } catch (error) {
        const id = args[0];
        console.error("[原神] 创建武将按钮失败", id, lib.character?.[id], error);
        throw new Error(`创建武将按钮失败：${String(id)}；${error.message}`, { cause: error });
      }
      const image = collectedPortrait(lib, node?.link, "select");
      if (image) {
        node.style.backgroundImage = `url("${image}")`;
        node.classList?.add("sst-collected-character");
      }
      // Native skin selection calls sourcenode.setBackground(character), which
      // uses the arena crop. Keep character buttons on their select crop after
      // that call and after native skin persistence has completed.
      if (node && typeof MutationObserver !== "undefined") {
        const refresh = () => {
          const selectedImage = collectedPortrait(lib, node.link, "select");
          if (!selectedImage) return;
          const value = `url("${selectedImage}")`;
          if (node.style.backgroundImage !== value) node.style.backgroundImage = value;
        };
        const observer = new MutationObserver(refresh);
        observer.observe(node, { attributes: true, attributeFilter: ["style"] });
      }
      return node;
    };
    character.sstPortraitLayout = true;
    ui.create.buttonPresets.character = character;
  }
  if (typeof document !== "undefined" && !document.getElementById("sst-xianyun-detail-style")) {
    const style = document.createElement("style");
    style.id = "sst-xianyun-detail-style";
    style.textContent = `.menubg.charactercard.sst-xianyun-detail { width:min(94vw,800px); height:min(90vh,480px); }
      /* Native skin grids scale .8 -> 1 when .ava gains .scroll.
         Fix both states at their final geometry; keep the opacity fade. */
      .menubg.charactercard.sst-collected-detail > .ava > .avatars,
      .menubg.charactercard.sst-collected-detail > .ava.scroll > .avatars {
        transform: none;
        transition-property: opacity;
      }
      @media (prefers-reduced-motion: reduce) {
        .menubg.charactercard.sst-collected-detail > .ava > .avatars { transition: none; }
      }`;
    document.head.appendChild(style);
  }
  const original = ui.click?.charactercard;
  if (!original || original.sstDetailPortraits) return;
  function characterCard(...args) {
    const entry = collectedPortraits[args[0]];
    if (!entry || typeof document === "undefined") return original.apply(this, args);
    const before = new Set(document.querySelectorAll(".menubg.charactercard"));
    const result = original.apply(this, args);
    for (const dialog of document.querySelectorAll(".menubg.charactercard")) {
      if (before.has(dialog)) continue;
      dialog.classList.add("sst-collected-detail");
      const portrait = dialog.querySelector(".ava > .avatar");
      if (!portrait) continue;
      if (entry.detailWide) dialog.classList.add("sst-xianyun-detail");
      const refresh = () => refreshCollectedDetail(portrait, lib, args[0]);
      refresh();
      const observer = new MutationObserver(refresh);
      observer.observe(portrait, { attributes: true, attributeFilter: ["style"] });
    }
    return result;
  }
  characterCard.sstDetailPortraits = true;
  ui.click.charactercard = characterCard;
}

// Native Dialog.open forces a .8 -> 1 scale with a layout flush in between.
// Keep that opening on a fixed geometry, retaining the native opacity fade.
export function installPortraitDialogOpening(ui, lib) {
  const proto = lib.element?.dialog?.prototype || lib.element?.dialog;
  const original = proto?.open;
  if (typeof original !== "function" || original.sstStablePortraits) return;
  if (typeof document !== "undefined" && !document.getElementById("sst-stable-portrait-opening")) {
    const style = document.createElement("style");
    style.id = "sst-stable-portrait-opening";
    style.textContent = `.dialog.sst-stable-portrait-opening {
      transform: var(--sst-dialog-opening-position, none) !important;
      transition-property: opacity !important;
    }
    .button.character.sst-collected-character { transition-property: opacity, box-shadow, filter; }`;
    document.head.appendChild(style);
  }
  function open(...args) {
    const stable = !this.noopen && this.querySelector?.(".sst-collected-character");
    if (!stable) return original.apply(this, args);
    const position =
      lib.config.remember_dialog && lib.config.dialog_transform && !this.classList.contains("fixed")
        ? `translate(${lib.config.dialog_transform[0]}px,${lib.config.dialog_transform[1]}px)`
        : "none";
    this.style.setProperty("--sst-dialog-opening-position", position);
    this.classList.add("sst-stable-portrait-opening");
    clearTimeout(this._sstPortraitOpeningTimer);
    try {
      return original.apply(this, args);
    } finally {
      this._sstPortraitOpeningTimer = setTimeout(() => {
        this.classList.remove("sst-stable-portrait-opening");
        this.style.removeProperty("--sst-dialog-opening-position");
      }, 550);
    }
  }
  open.sstStablePortraits = true;
  proto.open = open;
}

// Change presentation only: native skin callbacks retain their arena URLs.
export function installSkinSelectPreviews(get, lib) {
  const original = get.nodeintro;
  if (typeof original !== "function" || original.sstSelectPreviews) return;
  const replacements = [];
  for (const entry of Object.values(collectedPortraits)) {
    for (const variant of [entry, ...Object.values(entry.skins)]) {
      if (variant.arena && variant.select) replacements.push([variant.arena, variant.select]);
    }
  }
  function nodeintro(...args) {
    const result = original.apply(this, args);
    const dialog = args[3] || result;
    if (!dialog?.querySelectorAll || typeof MutationObserver === "undefined" || dialog._sstSkinSelectObserver)
      return result;
    const refresh = () => {
      for (const button of dialog.querySelectorAll(".buttons .button.character.pointerdiv, .avatars > div")) {
        const background = button.style.backgroundImage;
        for (const [arena, select] of replacements) {
          if (!background.includes(`extension/原神/${arena}`)) continue;
          const image = `${lib.assetURL || ""}extension/原神/${select}`;
          const value = `url("${image}")`;
          if (button.style.backgroundImage !== value) button.style.backgroundImage = value;
          break;
        }
      }
    };
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(dialog, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style"],
    });
    dialog._sstSkinSelectObserver = observer;
    return result;
  }
  nodeintro.sstSelectPreviews = true;
  get.nodeintro = nodeintro;
}
