import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Local 1.11.6 loadExtension calls content BEFORE merging package.skill.skill.
// Reproduce that boundary so a nonexistent global recorder cannot silently pass tests.
const lib = { skill: {}, hooks: {checkEnd: []}, config: { skill_animation_type: "default" }, translate: {}, animate: { skill: {} }, element: { player: {} } }, attempts = [];
const nativeCalls = [];
const game = { videoContent: {}, addGlobalSkill(name) {
  const found = !!lib.skill[name]; attempts.push({ name, found }); return found;
}, callHook(name, args) { nativeCalls.push({ name, args }); }, broadcast(...args) { nativeCalls.push({ name: "broadcast", args }); } };
// Execute the local engine method rather than a permissive animation stub.
const playerSource = readFileSync(new URL("../../../noname/library/element/player.js", import.meta.url), "utf8");
const animateStart = playerSource.indexOf("  trySkillAnimate(");
const animateEnd = playerSource.indexOf("\n  /**", animateStart);
assert(animateStart >= 0 && animateEnd > animateStart, "local native animation method must be located");
const nativeAnimate = new Function("lib", "game", "get", `return ({${playerSource.slice(animateStart, animateEnd)}}).trySkillAnimate;`)
  (lib, game, { skillTranslation: name => lib.translate[name] || name });
lib.element.player.trySkillAnimate = nativeAnimate;
const skillSource = readFileSync(new URL("../character/skills/zibai.js", import.meta.url), "utf8");
const skills = new Function("lib", "game", "get", "ui", "_status", "signalZibaiEyes",
  skillSource.replace(/^import .*;\r?\n/gm, "").replace("export default", "return"))
  (lib, game, {}, {}, {}, () => {});
const source = readFileSync(new URL("../extension.js", import.meta.url), "utf8")
  .replace(/^import .*;\r?\n/gm, "").replace(/^export const type = .*;\r?\n/m, "")
  .replace(/^const localCustomization = .*;\r?\n/m, "const localCustomization = null;\n")
  .replace("export default function", "return function");
const installMechanismCardStyle = () => {};
const fischlSource = readFileSync(new URL("../character/skills/fischl.js", import.meta.url), "utf8")
  .replace(/^import .*;\r?\n/gm, "").replaceAll("export function ", "function ")
  .replaceAll("export const ", "const ").replace("export default", "const fischlSkills =");
const installFischlReplay = new Function("game", "lib", "get", "ui", "_status", fischlSource + ";return installFischlReplay;")(game, lib, {}, {}, {});

const factory = new Function("createCharacterPackage", "createSkillPackage", "createCardPackage", "lib", "game", "ui", "_status", "installSelectionConfirm", "characterTitles", "installZibaiCanvasEyes", "installDetailPortraits", "installZibaiControlPrivacy", "installMoranFrost", "installSkillVoices", "get", "installMechanismCardStyle", "createUpdateChecker", "EXTENSION_VERSION", "installSharedZhinang", "installHuanyanReplay", "characterIntros", "smoothPortraits", "installWandererDeathAudio", "installCynoCardPrompt", "installPoptipStack", "installDerivedEquipSubtitle", "cynoPackArt", "installCynoPackReplay", "collectedPortraitFiles", "installCharacterCategories", "installCrownPath", "installCynoRarity", "installFischlReplay", "installSkinSelectPreviews", source)
  (() => ({}), () => ({ skill: skills }), () => ({}), lib, game, {}, {}, () => {}, {}, () => {}, () => {}, () => {}, () => {}, () => {}, {}, installMechanismCardStyle, () => ({ start() {} }), "0.2.0", () => {}, () => {}, {}, {}, () => {}, () => {}, () => {}, () => {}, [], () => {}, [], () => {}, () => {}, () => {}, installFischlReplay, () => {});
const extension = factory();
extension.content();
const installedAnimate = lib.element.player.trySkillAnimate;
assert.notEqual(installedAnimate, nativeAnimate);
assert.equal(installedAnimate.fanLimitedPublic, true);
const animations = [], popups = [];
const player = { $skill(...args) { animations.push(args); }, popup(...args) { popups.push(args); } };
lib.skill.sst_loading_limited = { limited: true, skillAnimation: true, animationColor: "thunder" };
lib.translate.sst_loading_limited = "加载限定技";
installedAnimate.call(player, "sst_loading_limited", "加载限定技");
assert.deepEqual(animations.pop(), ["加载限定技", true, "thunder", "main"], "default mode delegates to native animation");
assert.equal(nativeCalls.at(-1).name, "checkSkillAnimate");
const hookCount = nativeCalls.length;
lib.config.skill_animation_type = "off";
installedAnimate.call(player, "sst_loading_limited", "加载限定技");
assert.deepEqual(animations.pop(), ["加载限定技", true, "thunder", "main"], "extension limited skills keep their public animation when ordinary animations are off");
assert.equal(nativeCalls.length, hookCount, "public limited animation does not invoke the native fallback twice");
installedAnimate.call(player, "ordinary_skill", "普通技能");
assert.deepEqual(popups.pop(), ["普通技能", "water", false], "ordinary skills still use native popup fallback");
assert.equal(nativeCalls.at(-1).name, "broadcast");
game.online = true;
lib.config.skill_animation_type = "default";
installedAnimate.call(player, "sst_loading_limited", "加载限定技");
assert.deepEqual(animations.pop(), ["加载限定技", true, "thunder", "main"], "online limited animation uses the public display");
game.online = false;
const hookLength = lib.hooks.checkEnd.length;
extension.content();
assert.equal(lib.element.player.trySkillAnimate, installedAnimate, "repeated installation must not wrap the native method again");
assert.equal(lib.hooks.checkEnd.length, hookLength, "repeated loading must not duplicate submission hooks");
delete lib.skill.sst_loading_limited;
delete lib.translate.sst_loading_limited;
assert.equal(typeof game.videoContent.sstRuzhenView,"function");
assert.equal(typeof game.videoContent.sstRuzhenSuccess,"function");
assert(!lib.skill.sst_zibai_record, "skill package has not yet been merged at this point");
assert.deepEqual(attempts.filter(item => !item.found), [], "content must not register globals whose definitions are still in package.skill");
Object.assign(lib.skill, extension.package.skill.skill);
assert(lib.skill.sst_renjian.group.includes("sst_zibai_record"));
assert.equal(lib.skill.sst_zibai_record.trigger.player, "useCard1");
assert.equal(lib.skill.sst_renjian.subSkill.give.trigger.global, "cardsDiscardAfter");
console.log("Extension loading: native animation delegation, limited public display, idempotent installation, content-before-package order, existing globals and attached Renjian recorder passed (simulation).");
