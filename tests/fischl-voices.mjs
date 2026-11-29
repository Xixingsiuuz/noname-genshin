import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const read=p=>fs.readFileSync(p,'utf8');
const lib={skill:{},translate:Function(read('character/voices.js').replace('export default','return'))()};
const character={sex:'female',tempname:[],dieAudios:['ext:原神/audio/fischl/die:3:ogg']};
const get={info:id=>lib.skill[id],character:()=>character};
const code=read('character/skills/fischl.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replaceAll('export function ','function ').replace('export default','return');
lib.skill=Function('lib','game','get','ui','_status',code)(lib,{},get,{},{});
for(const [id,skill] of Object.entries({...lib.skill}))for(const [key,value] of Object.entries(skill.subSkill||{}))lib.skill[id+'_'+key]=value;
const Audio=Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio')(get,lib);get.Audio=Audio;
const install=Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return installSkillVoices')();install(get);
for(const [id,n] of [['sst_yexun',4],['sst_sihuan',7],['sst_ruzhen',5],['sst_yexun_voice',4],['sst_sihuan_draw_voice',3],['sst_sihuan_success_voice',2],['sst_sihuan_failure_voice',2],['sst_ruzhen_use_voice',5],['die',3]]){
 const a=id==='die'?Audio.die({player:'sst_fischl'}):Audio.skill({skill:id});assert.equal(a.fileList.length,n,id);assert.equal(a.textList.length,n,id);
 for(const file of a.fileList){assert(file.endsWith('.ogg'),file);assert(fs.existsSync(file.replace(/^ext:原神\//,'')),file);}for(const text of a.textList)assert(text);
}
const sources=JSON.parse(read('audio/fischl/originals/sources.json'));assert.equal(sources.errors.length,0);assert.equal(sources.clips.length,19);
for(const clip of sources.clips){const b=fs.readFileSync(clip.file);const source=fs.readFileSync(clip.original);assert.equal(source.length,clip.bytes);assert.equal(crypto.createHash('sha256').update(source).digest('hex'),clip.sha256);if(clip.volume){assert.equal(b.length,clip.volume.output_bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),clip.volume.output_sha256);assert(clip.volume.after.true_peak_dbtp<=-1);}else assert(b.equals(source));const i=b.indexOf(Buffer.from([1,...Buffer.from('vorbis')]));assert(i>=0);const rate=b.readUInt32LE(i+12);const last=b.lastIndexOf('OggS');const seconds=Number(b.readBigInt64LE(last+6))/rate;assert(seconds>.1&&seconds<60,clip.id+' duration');console.log(clip.id,seconds.toFixed(2)+'s');}
console.log('PASS native Fischl audio: combat pools, detail pools, death subtitles, 19 valid Ogg streams with source hashes and calibrated playback verified.');
