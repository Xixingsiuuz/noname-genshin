import fs from 'node:fs'; import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const lib={skill:{},translate:Function(read('character/voices.js').replace('export default','return'))()};
const character={sex:'male',tempname:[],dieAudios:['ext:原神/audio/razor/die:3:ogg']};
const get={info:id=>lib.skill[id],character:()=>character};
lib.skill=Function('lib',read('character/skills/razor.js').replace(/^import .*;\r?\n/gm,'').replace('export default','return'))(lib);
const Audio=Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio')(get,lib);get.Audio=Audio;
const {installSkillVoices}=Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return {installSkillVoices}')();installSkillVoices(get);
for(const [id,n] of [['sst_gangji',8],['sst_gangji_blade',8],['sst_jie',4],['sst_jie_heal_voice',2],['sst_jie_sha_voice',2],['die',3]]){
 const a=id==='die'?Audio.die({player:'sst_razor'}):Audio.skill({skill:id});
 assert.equal(a.fileList.length,n,id);assert.equal(a.textList.length,n,id);
 for(const file of a.fileList){assert(file.endsWith('.ogg'),file);assert(fs.existsSync(file.replace(/^ext:原神\//,'')),file);}
 for(const text of a.textList)assert(text);
}
console.log('PASS native Razor audio parsing: skill previews 8/3, combat 8/3, death files and subtitles 3.');
const jie3=fs.readFileSync('audio/razor/skill/sst_jie3.ogg');
for(let i=1;i<=3;i++)assert(!jie3.equals(fs.readFileSync(`audio/razor/die/sst_razor${i}.ogg`)),'Hunger must not contain a death recording');
const sources=JSON.parse(read('audio/razor/originals/sources.json'));
assert(sources.sst_jie3.url.includes('VO_ZH_Razor_Ally_at_Low_HP_02.ogg'));
assert.equal(jie3.length,sources.sst_jie3.bytes);
assert(jie3.equals(fs.readFileSync(sources.sst_jie3.original)));
