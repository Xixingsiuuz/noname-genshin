import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const uiSource = readFileSync(new URL("../ui/aino-duck-transfer.js", import.meta.url), "utf8");
const cardSource = readFileSync(new URL("../card/aino.js", import.meta.url), "utf8");
const context = vm.createContext({});
vm.runInContext(uiSource.replaceAll("export function", "function") + "\nglobalThis.sourceOf = duckTransferSource; globalThis.play = playDuckTransfer;", context);
const card = {}, source = {}, target = {};
const equip = { name: "equip", getl: p => ({ es: p === source ? [card] : [] }) };
assert.equal(context.sourceOf(equip, card, target, [source, target]), source);
assert.equal(context.sourceOf(equip, {}, target, [source]), null);
assert.equal(context.sourceOf({ name: "equip", getl: () => ({ hs: [card], es: [] }) }, card, target, [source]), null);
assert.equal(context.sourceOf(equip, card, source, [source]), null);
assert.equal(context.sourceOf(undefined, card, target, [source]), null);

// Exercise the actual onEquip hook: transfer, target Aino, new creation, removed during the visual delay.
for (const mode of ["transfer", "transfer-fast", "aino", "created", "hand", "same"]) {
  let equipped = true, broadcasts = 0, delays = 0;
  const owner = { dataset: { position: "0" } };
  const receiver = {
    name: mode === "aino" ? "sst_aino" : "other", isIn: () => true,
    getCards: () => equipped ? [duckCard] : [],
  };
  const duckCard = { name: "sst_zhongquanchujiya" };
  const game = {
    addVideo(type, target, data) { assert.equal(type, "fanDuckTransfer"); assert.equal(target, receiver); assert.equal(data[0], "0"); },
    players: [owner, receiver], dead: [],
    getExtensionConfig: (extension, key) => key === "developer_duck_animation_size" ? 250 : 2100,
    broadcastAll(fn, from, to, image, poster, duration, size) {
      if (typeof from === "string") return; // Separate native sound broadcast.
      assert.equal(size, 250);
      assert.equal(duration, 2100);
      assert.equal(from, owner); assert.equal(to, receiver);
      assert.match(image, /duck-windmill-v3-fast\.webp$/); assert.match(poster, /duck-windmill-v3\.png$/);
      broadcasts++;
    },
    async delay(base, ms) { assert.equal(base, 0); assert.equal(ms, mode === "transfer-fast" ? 6300 : 2100); delays++; equipped = false; },
  };
  const c = vm.createContext({ game, lib: { assetURL: "file:///game/", config: { game_speed: mode === "transfer-fast" ? "vvfast" : "normal" } }, ui: {}, get: {}, _status: {} });
  vm.runInContext(uiSource.replaceAll("export function", "function"), c);
  vm.runInContext(cardSource.replace(/^import .*;\r?\n/gm, "").replaceAll("export const", "const") + "\nglobalThis.hook=ainoCards[duck].onEquip;", c);
  const operation = { name: "equip", getl: p => ({ es: mode.startsWith("transfer") && p === owner ? [duckCard] : [] }) };
  // Non-transfers are stopped at the normal next rule operation, after confirming no animation was scheduled.
  receiver.getCards = zone => zone === "e" && equipped ? [duckCard] : [];
  receiver.chooseCard = () => { throw new Error("RULE_CONTINUES"); };
  if (!["transfer", "transfer-fast", "aino"].includes(mode)) {
    c.lib.filter = { cardDiscardable: () => true };
  }
  try { await c.hook({ card: { cards: [duckCard] }, getParent: () => operation }, null, receiver); }
  catch (error) { assert.equal(error.message, "RULE_CONTINUES"); }
  assert.equal(broadcasts, mode.startsWith("transfer") ? 1 : 0, mode);
  assert.equal(delays, broadcasts);
}

// A standalone serialized renderer: zoom-aware start/mid/end, error cleanup and reduced motion.
function renderer(reduced = false) {
  const layers = [], callbacks = new Map(), timers = new Map(); let seq = 0;
  const make = tag => ({ tag, style: {}, isConnected: true, clientWidth: 500, clientHeight: 400,
    setAttribute() {}, appendChild(n) { this.child = n; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }),
    remove() { this.isConnected = false; },
  });
  const c = vm.createContext({ document: { body: { appendChild: n => layers.push(n) }, createElement: make },
    performance: { now: () => 0 }, matchMedia: () => ({ matches: reduced }),
    requestAnimationFrame: fn => { callbacks.set(++seq, fn); return seq; },
    cancelAnimationFrame: id => callbacks.delete(id),
    setTimeout: fn => { timers.set(++seq, fn); return seq; }, clearTimeout: id => timers.delete(id),
  });
  vm.runInContext(`globalThis.play = ${context.play.toString()}`, c);
  const actor = x => ({ isConnected: true, node: { avatar: { getBoundingClientRect: () => ({ left: x, top: 100, width: 100, height: 150 }) } } });
  const a = actor(100), b = actor(700);
  const tick = time => { const work = [...callbacks.values()]; callbacks.clear(); work.forEach(fn => fn(time)); };
  return { c, layers, timers, a, b, tick };
}
const r = renderer();
r.c.play(r.a, r.b, "animated.webp", "poster.png", 1000, 100);
const layer = r.layers[0]; layer.child.onload(); r.tick(0);
assert.equal(layer.child.style.transform, "translate(41.25px,53.75px)");
r.tick(100); assert.equal(Number(layer.child.style.opacity), .5);
r.tick(250); assert.equal(layer.child.style.transform, "translate(116.25px,53.75px)");
r.tick(500); assert.equal(layer.child.style.transform, "translate(191.25px,53.75px)");
r.tick(875); assert.equal(Number(layer.child.style.opacity), .5);
r.tick(999); assert.equal(layer.child.style.transform, "translate(340.95px,53.75px)");
assert.ok(Number(layer.child.style.opacity) < .01);
r.tick(1000); assert.equal(layer.isConnected, false); assert.equal(r.timers.size, 0);
const reduced = renderer(true); reduced.c.play(reduced.a, reduced.b, "animated.webp", "poster.png");
assert.equal(reduced.layers[0].child.src, "poster.png");
reduced.layers[0].child.onerror(); assert.equal(reduced.layers[0].isConnected, false);
const removed = renderer(); removed.c.play(removed.a, removed.b, "a", "b"); removed.layers[0].child.onload(); removed.b.isConnected = false; removed.tick(100);
assert.equal(removed.layers[0].isConnected, false);
console.log("Duck transfer: native equipment snapshot, onEquip conditions, broadcast, zoom, endpoints and cleanup passed (simulated).");

vm.runInContext("globalThis.durationOf = duckMoveDuration", context);
for (const value of [undefined, null, "", "bad", 0, -20, Infinity, 10001]) assert.equal(context.durationOf(value), 1250);
assert.equal(context.durationOf("2300"), 2300);
assert.equal(context.durationOf(200), 200);
assert.equal(context.durationOf(10000), 10000);
const developerSource = readFileSync(new URL("../developer-mode.local.js", import.meta.url), "utf8");
vm.runInContext(developerSource.replace(/^import .*;\r?\n/gm, "").replace("export function install", "function install") + "\nglobalThis.installDeveloper = install;", context);
const config = {}, saved = [];
context.installDeveloper(config, {}, { getExtensionConfig: () => 1250, saveExtensionConfig: (...args) => saved.push(args) }, {});
const field = { innerText: "2600" };
config.developer_duck_move_duration.onblur({ target: field });
assert.equal(saved[0][2], 2600);
field.innerText = "bad"; config.developer_duck_move_duration.onblur({ target: field });
assert.equal(field.innerText, "1250"); assert.equal(saved.length, 1);
console.log("Independent fade-in / fixed travel time / fade-out and developer input passed (simulated).");

assert.match(layer.child.style.cssText, /transition:none!important/);
console.log("Continuous linear travel with overlapping fades and disabled CSS easing passed (simulated).");

vm.runInContext("globalThis.sizeOf = duckAnimationSize", context);
for (const value of [undefined, null, "", 0, 49, 401, "bad"]) assert.equal(context.sizeOf(value), 200);
assert.equal(context.sizeOf("300"), 300);
const settings = {}, sizeSaves = [];
context.installDeveloper(settings, {}, { getExtensionConfig: () => 200, saveExtensionConfig: (...args) => sizeSaves.push(args) }, {});
const sizeField = { innerText: "300" };
settings.developer_duck_animation_size.onblur({target:sizeField});
assert.equal(sizeSaves[0][1], "developer_duck_animation_size");assert.equal(sizeSaves[0][2],300);
sizeField.innerText="999";settings.developer_duck_animation_size.onblur({target:sizeField});assert.equal(sizeField.innerText,"200");assert.equal(sizeSaves.length,1);
assert.match(settings.developer_duck_move_duration.name,/fan-duck-setting/);
assert.match(settings.developer_duck_animation_size.name,/fan-duck-setting/);
assert.ok(settings.developer_duck_section);
const big=renderer();big.c.play(big.a,big.b,"a","b",1000);big.layers[0].child.onload();big.tick(0);assert.equal(big.layers[0].child.style.width,"135px");
console.log("Duck settings group, saved size, larger default and zoom-safe sizing passed (simulated).");

vm.runInContext("globalThis.spinOf = duckSpinSpeed; globalThis.spinAsset = duckSpinAsset", context);
for (const v of [undefined, "bad", 0, 4, Infinity]) assert.equal(context.spinOf(v),1);
for (const v of [.5,.75,1,1.5,2,3]) assert.equal(context.spinOf(String(v)),v);
assert.equal(context.spinAsset(1),"duck-windmill-v3-fast.webp");
assert.equal(context.spinAsset(2),"duck-windmill-v3-spin-2.webp");
assert.match(settings.developer_duck_spin_speed.name,/fan-duck-setting/);
settings.developer_duck_spin_speed.onclick("1.5");assert.equal(sizeSaves.at(-1)[1],"developer_duck_spin_speed");assert.equal(sizeSaves.at(-1)[2],"1.5");
console.log("Spin settings and independent asset selection passed (simulated).");

vm.runInContext("globalThis.opacityOf = duckAnimationOpacity", context);
for (const v of [undefined,null,"","bad",-1,101]) assert.equal(context.opacityOf(v),100);
for (const v of [0,25,50,100]) assert.equal(context.opacityOf(String(v)),v);
const faded=renderer();faded.c.play(faded.a,faded.b,"a","b",1000,100,40);faded.layers[0].child.onload();faded.tick(0);faded.tick(500);assert.equal(Number(faded.layers[0].child.style.opacity),.4);
const invisible=renderer();invisible.c.play(invisible.a,invisible.b,"a","b",1000,100,0);invisible.layers[0].child.onload();invisible.tick(0);invisible.tick(500);assert.equal(Number(invisible.layers[0].child.style.opacity),0);
assert.match(settings.developer_duck_animation_opacity.name,/fan-duck-setting/);
const opacityField={innerText:"60"};settings.developer_duck_animation_opacity.onblur({target:opacityField});assert.equal(sizeSaves.at(-1)[1],"developer_duck_animation_opacity");assert.equal(sizeSaves.at(-1)[2],60);
console.log("V3 opacity input, stored setting, fade multiplication and zero opacity passed (simulated).");

