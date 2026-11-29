import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import characters, { originalPortraits } from "../character/character.js";
import portraits, { collectedPortraitFiles } from "../ui/collected-portrait-map.js";
import { collectedPortrait } from "../ui/collected-portraits.js";
import { installDetailPortraits } from "../ui/detail-portraits.js";

const baseline = JSON.parse(readFileSync(new URL("../tools/portrait-current-audit.json", import.meta.url)));
for (const id of Object.keys(characters)) {
  assert.deepEqual(characters[id].slice(0, 4), baseline.characters[id].slice(0, 4), `${id}: gameplay unchanged`);
  if (!portraits[id]) assert.deepEqual(characters[id], baseline.characters[id], `${id}: existing wish art untouched`);
}
for (const path of collectedPortraitFiles) assert(existsSync(new URL("../" + path, import.meta.url)), path);
for (const [id, art] of Object.entries(portraits)) {
  assert.equal(originalPortraits[id], art.arena);
  for (const skin of Object.values(art.skins)) {
    for (const kind of ["arena", "select", "detail"]) assert(collectedPortraitFiles.includes(skin[kind]), `${id}: bundled legacy ${kind}`);
  }
  if (Object.keys(art.skins).length) assert(characters[id][4].includes(`skinPath:ext:原神/image/skin/${id}/arena/`));
}
assert(!portraits.sst_iansan.skins["1.png"], "same-pose introduction is not duplicated as a skin");
assert.deepEqual(portraits.sst_clorinde.skins, {}, "Clorinde has no duplicate skin");
assert(!existsSync(new URL("../image/skin/sst_clorinde/1.png", import.meta.url)), "duplicate Clorinde skin is outside enumeration");
assert.deepEqual(portraits.sst_skirk.skins, {}, "Skirk has no duplicate skin");
assert(!existsSync(new URL("../image/skin/sst_skirk/1.png", import.meta.url)), "duplicate Skirk skin archived outside native skin enumeration");
assert.deepEqual(Object.keys(portraits.sst_hutao.skins), ["3.png", "1.png", "2.png"], "old default and both existing skins retained");

const dialogs = [], observers = [];
globalThis.document = { getElementById: () => true, querySelectorAll: () => dialogs };
globalThis.MutationObserver = class {
  constructor(callback) { this.callback = callback; observers.push(this); }
  observe(node, options) { this.node = node; assert.deepEqual(options.attributeFilter, ["style"]); }
};
let writes = 0, saved = 0;
const lib = { assetURL: "", config: { skin: {} }, characterSubstitute: {} };
const ui = {
  create: { buttonPresets: { character(id) { return { link: id, style: { backgroundImage: "native-selected-image" } }; } } },
  click: { charactercard() {
    const style = new Proxy({}, { set(target, key, value) { writes++; target[key] = value; return true; } });
    const portrait = { style };
    const dialog = { portrait, querySelector: () => portrait, classList: { add() {}, toggle() {} } };
    dialogs.push(dialog); return dialog;
  } },
};
lib.config.skin.sst_skirk=["1.png","extension/原神/image/skin/sst_skirk/1.png"];
lib.config.skin.sst_clorinde=["1.png","extension/原神/image/skin/sst_clorinde/1.png"];
let migrated=0;
installDetailPortraits(ui, lib, {saveConfig(key,value){assert.equal(key,"skin");assert.equal(value,lib.config.skin);migrated++;}});
assert.equal(migrated,2);assert(!lib.config.skin.sst_clorinde);assert(!lib.config.skin.sst_skirk,"duplicate selection migrates to restored original");
// Move only a recognized persisted native path, and persist it once.
lib.config.skin.sst_kaeya=["1.png","extension/原神/image/skin/sst_kaeya/1.png"];
let relocated=0;
installDetailPortraits(ui,lib,{saveConfig(){relocated++;}});
assert.equal(relocated,1);
assert.equal(lib.config.skin.sst_kaeya[1],"extension/原神/image/skin/sst_kaeya/arena/1.png");
installDetailPortraits(ui,lib,{saveConfig(){relocated++;}});
assert.equal(relocated,1,"canonical skin path is not repeatedly persisted");
delete lib.config.skin.sst_kaeya;
const installed = ui.click.charactercard;
installDetailPortraits(ui, lib);
assert.equal(installed, ui.click.charactercard, "one installation only");

// Execute the local v1.11.6 skin button callback, including native config save
// and reset. A DOM stub is used; this is not an actual game-window test.
const native = readFileSync(new URL("../../../noname/ui/click/index.js", import.meta.url), "utf8");
const marker = "const button = ui.create.div(avatars, function() {";
const begin = native.indexOf(marker, native.indexOf("if (lib.config.change_skin)"));
assert(begin >= 0);
const start = native.indexOf("function() {", begin), end = native.indexOf("\n            });", start);
assert(end > start);
const body = native.slice(start, end + "\n            }".length);
const makeCallback = new Function("lib", "game", "playerbg", "bg", "sourcenode", "avatar", "nameskin", "nameskin2", "gzbool", "audioName", "refreshSkin", "applyViewMode", `return (${body});`);
for (const [id, art] of Object.entries(portraits)) {
  const dialog = ui.click.charactercard(id), observer = observers.at(-1);
  dialog.portrait.setBackground = function(name) { this.style.backgroundImage = `url("${collectedPortrait(lib, name, "arena")}")`; };
  assert(dialog.portrait.style.backgroundImage.includes(art.detail));
  assert(ui.create.buttonPresets.character(id).style.backgroundImage.includes(art.select));
  const node = () => ({ style: {}, setBackground(name) { this.style.backgroundImage = `url("${collectedPortrait(lib, name, "arena")}")`; } });
  const source = node(), arena = node();
  const callback = makeCallback(lib, { saveConfig(key, value) { assert.equal(key, "skin"); assert.equal(value, lib.config.skin); saved++; } }, { classList: { remove() {} } }, dialog.portrait, source, arena, id, id, false, "", null, null);
  for (const [file, skin] of Object.entries(art.skins)) {
    callback.call({ _link: `extension/原神/${skin.arena}`, _skinName: file, style: { backgroundImage: "native-skin-image" } });
    observer.callback();
    assert.equal(lib.config.skin[id][0], file);
    assert(dialog.portrait.style.backgroundImage.includes(skin.detail));
    assert(ui.create.buttonPresets.character(id).style.backgroundImage.includes(skin.select));
    const before = writes; observer.callback(); assert.equal(writes, before, "no observer feedback loop");
    callback.call({}); observer.callback();
    assert(!lib.config.skin[id]);
    assert(dialog.portrait.style.backgroundImage.includes(art.detail));
    assert(ui.create.buttonPresets.character(id).style.backgroundImage.includes(art.select));
  }
  lib.config.skin[id] = ["third-party.png", "plugin/custom.png"];
  assert.equal(collectedPortrait(lib, id, "detail"), null);
  assert.equal(ui.create.buttonPresets.character(id).style.backgroundImage, "native-selected-image");
  delete lib.config.skin[id];
}
assert(saved > 0);
console.log(`PASS: ${Object.keys(portraits).length} portrait bindings, legacy skins, three-view refresh, native skin save/reset; DOM simulation, not game UI.`);
