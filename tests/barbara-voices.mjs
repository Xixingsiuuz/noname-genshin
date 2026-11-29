import fs from 'node:fs';import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8');
const lib={skill:{},translate:new Function(read('character/voices.js').replace('export default','return'))()};
const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
lib.skill=new Function('game','get','_status',read('character/skills/barbara.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export const','const').replaceAll('export function','function').replace('export default','return'))({},get,{});
const Audio=new Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio')(get,lib);get.Audio=Audio;
const {installSkillVoices}=new Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return {installSkillVoices}')();
for(const [skill,count] of [['sst_yanchang_link_voice',3],['sst_yanchang_heal_voice',3],['sst_anke',4]]){const a=Audio.skill({skill});assert.equal(a.fileList.length,count);assert.equal(a.textList.length,count);for(const file of a.fileList)assert(fs.existsSync('audio/'+file.replace(/^ext:原神\/audio\//,''))||fs.existsSync(file.replace(/^ext:原神\//,'')),file)}
installSkillVoices(get);assert.equal(Audio.skill({skill:'sst_yanchang'}).textList.length,6);assert.equal(Audio.skill({skill:'sst_anke'}).textList.length,4);
const sources=JSON.parse(read('audio/barbara/originals/sources.json'));assert.equal(Object.keys(sources.clips).length,13);
for(const clip of Object.values(sources.clips)){assert(clip.text);assert(clip.volume.after.true_peak_dbtp<=-1);assert(fs.existsSync(clip.original));assert.equal(fs.statSync(clip.output).size,clip.output_bytes)}
console.log('PASS Barbara native audio pools, 6/4 detail subtitles and previews, 13 preserved sources and calibrated playback.');
