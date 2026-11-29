import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Local 1.11.6 loadExtension calls content BEFORE merging package.skill.skill.
// Reproduce that boundary so a nonexistent global recorder cannot silently pass tests.
const lib = { skill: {}, hooks: {checkEnd: []} }, attempts = [];
const game = { videoContent: {}, addGlobalSkill(name) {
  const found = !!lib.skill[name]; attempts.push({ name, found }); return found;
} };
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
assert.equal(typeof game.videoContent.sstRuzhenView,"function");
assert.equal(typeof game.videoContent.sstRuzhenSuccess,"function");
assert(!lib.skill.sst_zibai_record, "skill package has not yet been merged at this point");
assert.deepEqual(attempts.filter(item => !item.found), [], "content must not register globals whose definitions are still in package.skill");
Object.assign(lib.skill, extension.package.skill.skill);
assert(lib.skill.sst_renjian.group.includes("sst_zibai_record"));
assert.equal(lib.skill.sst_zibai_record.trigger.player, "useCard1");
assert.equal(lib.skill.sst_renjian.subSkill.give.trigger.global, "cardsDiscardAfter");
console.log("Extension loading: content-before-package order, existing global definitions and attached Renjian recorder passed.");
