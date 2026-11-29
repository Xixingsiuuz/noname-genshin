import fs from 'node:fs';import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8');
const lib={skill:{},translate:new Function(read('character/voices.js').replace('export default','return'))()};
const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
lib.skill=new Function('game','get','_status',read('character/skills/beidou.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export const','const').replaceAll('export function','function').replace('export default','return'))({},get,{});
const Audio=new Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio')(get,lib);get.Audio=Audio;
const {installSkillVoices}=new Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return {installSkillVoices}')();
for(const [skill,count] of [['sst_talang_gain_voice',2],['sst_talang_response_voice',3],['sst_talang_release_voice',3]]){const a=Audio.skill({skill});assert.equal(a.fileList.length,count);assert.equal(a.textList.length,count);for(const file of a.fileList)assert(fs.existsSync(file.replace(/^ext:原神\//,'')),file)}
installSkillVoices(get);assert.equal(Audio.skill({skill:'sst_talang'}).textList.length,8);
const sources=JSON.parse(read('audio/beidou/originals/sources.json'));assert.equal(Object.keys(sources.clips).length,11);
for(const clip of Object.values(sources.clips)){assert(clip.text);assert(fs.existsSync(clip.original));assert.equal(fs.statSync(clip.output).size,clip.output_bytes)}
console.log('PASS Beidou native audio pools, 8 detail subtitles and previews, 11 preserved sources.');
