import assert from "node:assert/strict";
import loadedCharacters from '../character/character.js';
import { readFileSync, readdirSync } from "node:fs";
const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const voices = new Function(read("character/voices.js").replace("export default", "return"))();
const lib = { skill: {}, filter: { filterTarget() { throw new Error("Audio inspection must not select targets"); } }, translate: { ...voices }, characterSubstitute: {} };
const get = { info: id => lib.skill[id], character: () => ({ tempname: [] }) };
const Audio = new Function("get", "lib", read("../../noname/get/audio.js")
  .replace(/^import .*;\r?\n/gm, "").replace(/export\s*\{[\s\S]*?\};?\s*$/, "") + "\nreturn Audio;")(get, lib);
get.Audio = Audio;
const { skillVoiceGroups, installSkillVoices } = new Function(read("ui/skill-voices.js")
  .replace("export const", "const").replace("export function", "function")
  + "\nreturn {skillVoiceGroups,installSkillVoices};")();
function collect(skills, prefix = "") {
  for (const [key, skill] of Object.entries(skills)) {
    const id = prefix ? prefix + "_" + key : key;
    lib.skill[id] = skill;
    if (skill.subSkill) collect(skill.subSkill, id);
  }
}
const roles = [...new Set(JSON.parse(read("audio/catalog.json")).map(entry => entry.role || entry.path?.split("/")[1]).filter(Boolean))];
const mechanisms = new Function('return ' + read('card/xianyun.js').match(/export const mechanisms = (\[[\s\S]*?\n\]);/)[1])();
for (const role of new Set([...roles, "alhaitham", "venti", "linnea", "sp_sandrone", "cyno", "tighnari"])) {
  const source = read("character/skills/" + role + ".js");
  collect(new Function("lib", "get", "game", "ui", "_status", "mechanisms", "standard", source
    .replace(/^import .*;\r?\n/gm, "").replace(/export async function/g, "async function").replace(/export function/g, "function").replace(/export const/g, "const")
    .replace("export default", "return"))(lib, get, {}, {}, {}, mechanisms, lib.skill));
}
// Native shared audio remains the existing source of Venti's derived skill.
const nativeVoices = new Function(read("../../src/character/mobile/voices.js").replace("export default", "return"))();
Object.assign(lib.translate, nativeVoices);
lib.skill.rejiushi = { audio: 2 };
const original = Audio.skill;
const before = Object.fromEntries(Object.keys(lib.skill).map(id => [id, original.call(Audio, { skill: id }).fileList]));
installSkillVoices(get);
assert.equal(Audio.skill({ skill: "sst_bowu" }).textList.length, 4);
assert.equal(Audio.skill({ skill: "sst_xunlin" }).textList.length, 6);
assert.equal(Audio.skill({ skill: "sst_zhaohuan" }).textList.length, 18);
assert.equal(Audio.skill({ skill: "sst_zhaohuan" }).fileList.length, 18);
assert.deepEqual(skillVoiceGroups.sst_huanwu, ["sst_huanwu", "sst_huanwu_use_voice"]);
for (const [skill, count] of [["sst_zhengyan", 5], ["sst_jipin", 4], ["sst_huanwu", 6], ["sst_miwen", 3], ["sst_wenbu", 3], ["sst_tongxuan", 3], ["sst_shiqi", 3]]) {
  assert.equal(Audio.skill({ skill }).fileList.length, count, skill + " detail pool count");
  assert.equal(Audio.skill({ skill }).textList.length, count, skill + " detail subtitle count");
}
for (const [id, count] of [["sst_huaqiu", 5], ["sst_wenshou", 8], ["sst_huanjing", 3]]) {
  assert.equal(Audio.skill({ skill: id }).fileList.length, count, id + " preview count");
  assert.ok(!Audio.skill({ skill: id }).textList.includes("此技能暂无语音。"));
}
assert.deepEqual(Audio.skill({ skill: "sst_lanyin" }).textList, ["此技能暂无语音。"]);
assert.deepEqual(skillVoiceGroups.sst_yinyou, ["sst_yinyou"]);
assert.deepEqual(skillVoiceGroups.sst_qingzhan, ["sst_qingzhan", "sst_qingzhan_success"]);
assert.deepEqual(skillVoiceGroups.sst_songshi, ["sst_songshi_voice"]);
for (const [id, count] of [["sst_yinyou", 3], ["sst_qingzhan", 4], ["sst_jiushi", 2], ["sst_songshi", 3], ["sst_bowen", 7], ["sst_shizhi", 5]]) {
  assert.equal(Audio.skill({skill:id}).textList.length, count);
  assert(!Audio.skill({skill:id}).textList.includes("此技能暂无语音。"));
}
const installed = Audio.skill;
installSkillVoices(get);
assert.equal(Audio.skill, installed, "installation is idempotent");
for (const [id, group] of Object.entries(skillVoiceGroups)) {
  assert(lib.skill[id], id);
  const lines = Audio.skill({ skill: id }).textList;
  assert(lines.length, id + " has native detail text");
  const expected = group.flatMap(skill => {
    assert(lib.skill[skill], skill);
    const audio = original.call(Audio, { skill });
    assert(audio.fileList.length, skill + " has playback files");
    assert.equal(audio.textList.length, audio.fileList.length, skill + " has every subtitle");
    return audio.textList;
  });
  const seenText = new Set(), seenFile = new Set(), expectedFiles = [];
  for (const skill of group) {
    const branch = original.call(Audio, { skill });
    branch.fileList.forEach((file, index) => {
      const text = branch.textList[index];
      if (seenFile.has(file) || (text && seenText.has(text))) return;
      seenFile.add(file); if (text) seenText.add(text); expectedFiles.push(file);
    });
  }
  assert.deepEqual(Audio.skill({ skill: id }).fileList, expectedFiles, id + " detail preview order");
  assert.deepEqual(lines, expected.length ? [...new Set(expected)] : ["此技能暂无语音。"], id);
  assert.deepEqual(Audio.skill({ skill: id, args: [] }).textList,
    original.call(Audio, { skill: id, args: [] }).textList, "playback arguments bypass display aggregation");
}
for (const [id, files] of Object.entries(before)) {
  assert.deepEqual(Audio.skill({ skill: id, info: undefined, args: undefined }).fileList, files, id + " playback unchanged");
}
const characters = loadedCharacters;
for (const role of [...roles, "alhaitham", "venti", "linnea"]) {
  const characterId = role === "zhongli_rework" ? "sst_re_zhongli" : "sst_" + role;
  for (const id of characters[characterId][3]) assert(id in skillVoiceGroups, role + ":" + id);
  const die = characters[characterId][4].find(tag => tag.startsWith("die:"));
  if (die) {
    const audio = Audio.die({ player: characterId, info: die.slice(4) });
    assert.equal(audio.textList.length, audio.fileList.length, role + " death subtitles");
  }
}
assert.deepEqual(Audio.skill({ skill: "sst_zhenyue" }).fileList, []);
assert.equal(Audio.skill({skill:'sst_yanjian'}).fileList.length,8);
assert.equal(Audio.skill({skill:'sst_yanjian'}).textList.filter(line=>line==='黄毛小儿！').length,1);
assert(!Audio.skill({skill:'sst_yanjian'}).fileList.some(file=>file.includes('sst_yanjian_full_damage3')));
assert(original.call(Audio,{skill:'sst_yanjian_full_damage',args:[]}).textList.includes('黄毛小儿！'));
assert.deepEqual(Audio.skill({ skill: "sst_sanxiang" }).textList, ["此技能暂无语音。"]);
for (const [skill, voice] of [["sst_yunjian", "sst_sanxiang_leave_yun"],
  ["sst_yanjian", "sst_sanxiang_leave_yan"], ["sst_renjian", "sst_sanxiang_leave_ren"]]) {
  for (const line of original.call(Audio, { skill: voice }).textList) {
    assert(Audio.skill({ skill }).textList.includes(line), skill + " includes its form farewell");
    for (const other of ["sst_yunjian", "sst_yanjian", "sst_renjian"].filter(id => id !== skill)) {
      assert(!Audio.skill({ skill: other }).textList.includes(line), other + " excludes another form's farewell");
    }
  }
}
assert.deepEqual(Audio.skill({ skill: "sst_langhua", info: false }).textList, []);
assert("sst_shanyao" in skillVoiceGroups, "Furina now has audio");
console.log(`PASS: native Audio detail text for ${Object.keys(skillVoiceGroups).length} skills across ${roles.length + 1} characters; branch/death subtitles, silent skills, idempotence and unchanged playback (no live UI test).`);



for (const [skill, count] of Object.entries({sst_shanyao_loss:3,sst_shanyao_heal:3,sst_shanyao_loss_success:5,sst_shanyao_heal_success:5,sst_huanyan:3,sst_zhongyu_guard:2,sst_zhongyu_success:1,sst_zhongyu_failure:1,sst_duqi:2})) {
 assert.equal(Audio.skill({skill,args:[]}).fileList.length,count,skill+' actual pool');
}
console.log('PASS: Furina native audio pool sizes');

assert.deepEqual(Audio.skill({skill:"sst_pianzhuan"}).textList.slice(4),["嘿！","呀！","哈！"]);
assert.equal(Audio.skill({skill:"sst_pianzhuan"}).textList.length,7);
assert.equal(original.call(Audio,{skill:"sst_pianzhuan_guard_voice"}).fileList.length,3,"hidden detail voices remain playable");

// Native Audio regression: logAudio suppression requires an explicit args array.
for (const id of ["sst_baie", "sst_huohua", "sst_taopao"]) {
  assert(original.call(Audio, {skill: id}).fileList.length > 0, id + " manual pool stays playable");
  assert.deepEqual(original.call(Audio, {skill: id, args: []}).fileList, [], id + " explicit log args suppress duplicate playback");
}
for (const [path, call] of [
  ["albedo", 'player.logSkill("sst_baie", target, null, null, []);'],
  ["klee", 'owner.logSkill(skill, targets, null, null, []);'],
  ["klee", 'player.logSkill("sst_taopao", target, null, null, []);'],
]) assert(read("character/skills/" + path + ".js").includes(call), path + " passes explicit suppression args");
console.log("PASS: Albedo and Klee native log/manual audio deduplication; manual pools retained.");

assert.deepEqual(original.call(Audio, {skill: "sst_ruyue"}).fileList, [], "Arlecchino main log is already silent");

