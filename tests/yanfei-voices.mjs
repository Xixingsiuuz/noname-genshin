import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(p,'utf8');
const lib={skill:{},translate:new Function(read('character/voices.js').replace('export default','return'))()};
const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
lib.skill=new Function('game','get','ui','_status',read('character/skills/yanfei.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function').replace('export default','return'))({},get,{},{});
const Audio=new Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio')(get,lib);get.Audio=Audio;
for(const [skill,count] of [['sst_danhuo_cover_voice',3],['sst_danhuo_burn_voice',3],['sst_fashou_voice',5]]){
 const audio=Audio.skill({skill});assert.equal(audio.fileList.length,count);assert.equal(audio.textList.length,count);
 for(const file of audio.fileList)assert(fs.existsSync(file.replace(/^ext:原神\//,'')),file);
}
const {installSkillVoices}=new Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return {installSkillVoices}')();installSkillVoices(get);
assert.equal(Audio.skill({skill:'sst_danhuo'}).textList.length,6);assert.equal(Audio.skill({skill:'sst_fashou'}).textList.length,5);
const rows=JSON.parse(read('audio/yanfei/originals/sources.json'));assert.equal(rows.length,14);
for(const r of rows){assert.equal(fs.statSync(r.original).size,r.bytes);assert(fs.existsSync(r.file));if(r.url.startsWith('https:')){assert.equal(r.trim,null);assert.equal(createHash('sha256').update(fs.readFileSync(r.original)).digest('hex'),createHash('sha256').update(fs.readFileSync(r.file)).digest('hex'));}}
assert.deepEqual(rows[1].trim.retained_intervals_seconds.slice(0,2),[[0,1.85],[2.05,3.25]]);
console.log('PASS Yanfei native audio: 3/3/5 pools, 11 detail subtitles, 14 preserved originals, Wiki bytes unchanged, local-only trim.');
