import fs from 'node:fs';import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const voices=new Function(read('character/voices.js').replace('export default','return'))();
const lib={skill:{},translate:voices,characterSubstitute:{}};const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
const Audio=new Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio;')(get,lib);get.Audio=Audio;
for(const role of ['aino','sethos']){const text=read('character/skills/'+role+'.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function').replace('export default','return');Object.assign(lib.skill,new Function('game','get','lib','ui','_status',text)({},get,lib,{},{}));}
const wrapper=new Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return installSkillVoices;')();wrapper(get);
for(const [skill,count] of Object.entries({sst_miaoxie:2,sst_chongya:6,sst_yinlu:2,sst_guixian:3})){
 const a=Audio.skill({skill});assert.equal(a.fileList.length,count,skill);assert.equal(a.textList.length,count,skill);
 for(const f of a.fileList){assert(f.endsWith('.ogg'),f);const p=f.replace(/^ext:/,'').replace(/^extension\//,'').replace(/^原神\//,'');assert(fs.existsSync(new URL(p,root)),p);}
}
console.log('Native OGG voice pools, subtitles, detail groups and files passed.');
