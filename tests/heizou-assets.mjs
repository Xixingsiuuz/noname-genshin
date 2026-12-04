import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import characters from "../character/character.js";
import portraits,{collectedPortraitFiles} from "../ui/collected-portrait-map.js";
import * as helpers from "../character/skills/heizou-clues.js";
const read=p=>fs.readFileSync(p,"utf8");
const lib={skill:{},translate:new Function(read("character/voices.js").replace("export default","return"))()};
const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
lib.skill=new Function("lib","game","get","ui","_status",...Object.keys(helpers),read("character/skills/heizou.js").replace(/^import .*;\r?\n/gm,"").replaceAll("export function ","function ").replace("export default","return"))(lib,{},get,{}, {},...Object.values(helpers));
const Audio=new Function("get","lib",read("../../noname/get/audio.js").replace(/^import .*;\r?\n/gm,"").replace(/export\s*\{[\s\S]*?\};?\s*$/,"")+";return Audio")(get,lib);get.Audio=Audio;
const {installSkillVoices,skillVoiceGroups}=new Function(read("ui/skill-voices.js").replace("export const","const").replace("export function","function")+";return {installSkillVoices,skillVoiceGroups}")();
for(const skill of ["sst_kanpo_start_voice","sst_kanpo_success_voice","sst_kanpo_failure_voice","sst_luxin"]){
  const a=Audio.skill({skill});assert.equal(a.fileList.length,3);assert.equal(a.textList.length,3);
  for(const file of a.fileList)assert(fs.existsSync(file.replace(/^ext:原神\//,"")),file);
}
installSkillVoices(get);assert.equal(Audio.skill({skill:"sst_kanpo"}).textList.length,9);assert.equal(Audio.skill({skill:"sst_luxin"}).textList.length,3);
const death=Audio.die({player:"sst_heizou",info:{dieAudios:["ext:原神/audio/heizou/die:3:ogg"]}});
assert.equal(death.fileList.length,3);assert.equal(death.textList.length,3);
for(const file of death.fileList)assert(fs.existsSync(file.replace(/^ext:原神\//,"")),file);
assert.deepEqual(skillVoiceGroups.sst_kanpo,["sst_kanpo_start_voice","sst_kanpo_success_voice","sst_kanpo_failure_voice"]);
const sources=JSON.parse(read("audio/heizou/originals/sources.json"));assert.equal(sources.clips.length,15);assert.equal(sources.errors.length,0);
const extension=read("extension.js");
for(const clip of sources.clips){
  const data=fs.readFileSync(clip.file);assert.equal(data.length,clip.bytes);assert.equal(createHash("sha256").update(data).digest("hex"),clip.sha256);assert.deepEqual(data,fs.readFileSync(clip.original));assert(clip.text);assert(extension.includes(JSON.stringify(clip.file)));
  const result=JSON.parse(execFileSync("ffprobe",["-v","error","-show_entries","format=duration:stream=codec_name,sample_rate","-of","json",clip.file],{encoding:"utf8"}));
  assert(Number(result.format.duration)>0);assert.equal(result.streams[0].codec_name,"vorbis");
  if(clip.id.startsWith("sst_heizou"))assert.equal(lib.translate["#ext:原神/"+clip.file.slice(0,-4)+":die"],clip.text);
}
const title=new Function(read("character/title.js").replace("export default","return"))();
const intro=new Function(read("character/intro.js").replace("export default","return"))();
for(const id of Object.keys(characters)){
  if(characters[id][4]?.includes("unseen"))continue;
  assert(title[id]?.trim(),id+" missing title");assert(intro[id]?.trim(),id+" missing intro");
}
assert.equal(title.sst_heizou,"心朝乂安");assert(intro.sst_heizou.includes("<br>昵称："));
assert.equal(characters.sst_heizou[2],"3/3/1");assert.deepEqual(characters.sst_heizou[3],["sst_kanpo","sst_luxin"]);
const art=portraits.sst_heizou;assert.deepEqual(Object.keys(art.skins),["1.png","2.png"]);
for(const entry of [art,...Object.values(art.skins)])for(const kind of ["select","arena","detail"]){
  assert(fs.existsSync(entry[kind]));assert(collectedPortraitFiles.includes(entry[kind]));
  const data=fs.readFileSync(entry[kind]);assert.equal(data.subarray(1,4).toString(),"PNG");
  const w=data.readUInt32BE(16),h=data.readUInt32BE(20),ratio={select:5/6,arena:2/3,detail:5/7}[kind];assert(Math.abs(w/h-ratio)<0.0001);
}
console.log("PASS Heizou assets: 15 decoded original OGGs/hashes, native 3/3/3/3 pools, 9-line Kanpo detail preview, death subtitles, packaging, all enabled character titles/intros, three portrait sets and fixed aspect ratios.");
