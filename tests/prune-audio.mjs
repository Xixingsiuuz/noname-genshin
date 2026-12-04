import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const voices=new Function(read('character/voices.js').replace('export default','return'))();
const lib={skill:{},translate:voices};const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
const Audio=new Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+'\nreturn Audio;')(get,lib);get.Audio=Audio;
const skills=new Function('game','get','_status',read('character/skills/prune.js').replace(/^import .*;\r?\n/gm,'').replace('export const','const').replace('export default','return'))({},get,{});Object.assign(lib.skill,skills);
const {installSkillVoices}=new Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+'\nreturn {installSkillVoices};')();
for(const [id,count] of [['sst_liemo_start_voice',3],['sst_liemo_damage_voice',6],['sst_liemo_gain_voice',3],['sst_rumo_discard_voice',3],['sst_rumo_draw_voice',4]]){
 const audio=Audio.skill({skill:id});assert.equal(audio.fileList.length,count);assert.equal(audio.textList.length,count);assert(audio.textList.every(Boolean));
}
installSkillVoices(get);
assert.equal(Audio.skill({skill:'sst_liemo'}).fileList.length,12);
assert.equal(Audio.skill({skill:'sst_rumo'}).fileList.length,7);
const death=Audio.die({player:'sst_prune',info:'ext:原神/audio/prune/die:3:ogg'});assert.equal(death.textList.length,3);assert(death.textList.every(Boolean));
const sources=JSON.parse(read('audio/prune/originals/sources.json'));
for(const clip of sources.clips){assert(existsSync(new URL('../'+clip.file,import.meta.url)));assert.equal(readFileSync(new URL('../'+clip.file,import.meta.url)).length,clip.bytes);}
console.log('Prune native audio parser: 22 clips, branch pools, details and death subtitles passed');
