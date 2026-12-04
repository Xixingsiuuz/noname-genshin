import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const voices=new Function(read('character/voices.js').replace('export default','return'))();
const lib={skill:{},translate:voices};const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
const Audio=new Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+'\nreturn Audio;')(get,lib);get.Audio=Audio;
const skills=new Function('game','get','_status',read('character/skills/kazuha.js').replace(/^import .*;\r?\n/gm,'').replace('export const','const').replace('export default','return'))({},get,{});Object.assign(lib.skill,skills);
const {installSkillVoices}=new Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+'\nreturn {installSkillVoices};')();
for(const [id,count] of [['sst_jilv',3],['sst_jilv_give_voice',3],['sst_zhenxiu',2],['sst_huanlei',3]]){
 const audio=Audio.skill({skill:id});assert.equal(audio.fileList.length,count);assert.equal(audio.textList.length,count);assert(audio.textList.every(Boolean));
}
installSkillVoices(get);
assert.equal(Audio.skill({skill:'sst_jilv'}).fileList.length,6);
assert.equal(Audio.skill({skill:'sst_zhenxiu'}).fileList.length,2);
const death=Audio.die({player:'sst_kazuha',info:'ext:原神/audio/kazuha/die:3:ogg'});assert.equal(death.textList.length,3);assert(death.textList.every(Boolean));
const sources=JSON.parse(read('audio/kazuha/originals/kazuha-sources.json'));
for(const clip of Object.values(sources.clips)){assert(existsSync(new URL('../'+clip.output,import.meta.url)));assert.equal(readFileSync(new URL('../'+clip.output,import.meta.url)).length,clip.output_bytes);}
console.log('Kazuha native audio parser: 14 clips, branch pools, details and death subtitles passed');
