import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import characters from '../character/character.js';
const read=p=>fs.readFileSync(p,'utf8');
const lib={skill:{},translate:Function(read('character/voices.js').replace('export default','return'))()};
const get={info:id=>lib.skill[id],character:()=>({sex:'female',tempname:[],dieAudios:[characters.sst_lanyan[4].find(t=>t.startsWith('die:')).slice(4)]})};
const skills=Function('lib','game','get','ui','_status',read('character/skills/lanyan.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function').replace('export default','return'))(lib,{},get,{},{});
Object.assign(lib.skill,skills);for(const [id,skill] of Object.entries(skills))for(const [key,sub] of Object.entries(skill.subSkill||{}))lib.skill[id+'_'+key]=sub;
const Audio=Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio')(get,lib);get.Audio=Audio;
Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return installSkillVoices')()(get);
const packaged=read('extension.js');
for(const [id,n] of [['sst_yinling',7],['sst_pixie',3],['sst_yinling_give_voice',4],['sst_yinling_use_voice',3],['sst_pixie_voice',3],['die',3]]){
 const audio=id==='die'?Audio.die({player:'sst_lanyan'}):Audio.skill({skill:id});
 assert.equal(audio.fileList.length,n,id);assert.equal(audio.textList.length,n,id);
 for(const text of audio.textList)assert(text);
 for(const file of audio.fileList){const path=file.replace(/^ext:原神\//,'');assert(packaged.includes('"'+path+'"'),path);assert(fs.existsSync(path),path);}
}
const sources=JSON.parse(read('audio/lanyan/originals/sources.json'));
assert.equal(Object.keys(sources.clips).length,13);
for(const clip of Object.values(sources.clips)){
 const original=fs.readFileSync(clip.original);assert.equal(original.length,clip.bytes);assert.equal(crypto.createHash('sha256').update(original).digest('hex'),clip.sha256);
 execFileSync('ffmpeg',['-v','error','-i',clip.output,'-f','null','NUL']);
 if(!clip.trim_seconds&&clip.original.endsWith('.ogg'))assert(original.equals(fs.readFileSync(clip.output)));
}
assert(characters.sst_lanyan[3].includes('sst_pixie'));assert(!packaged.includes('sst_zhenxie'));
console.log('蓝砚语音：13段原声/字幕、原生分支随机池、详情7+3句及3句阵亡、打包路径和解码检查通过。');
