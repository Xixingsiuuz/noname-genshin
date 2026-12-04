import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import characters from '../character/character.js';
import texts from '../character/voices.js';
import {skillVoiceGroups,installSkillVoices} from '../ui/skill-voices.js';
const read=p=>fs.readFileSync(p,'utf8');
const skills=new Function('game','get','lib',read('character/skills/kaeya.js').replace(/^import .*;\r?\n/,'').replaceAll('export function','function').replace('export default','return'))({}, {}, {});
const lib={skill:skills,translate:texts,characterSubstitute:{}};
const get={info:id=>skills[id],character:()=>({tempname:[]})};
const source=read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'');
const Audio=new Function('get','lib',source+'\nreturn Audio;')(get,lib);
get.Audio=Audio;installSkillVoices(get);
assert.deepEqual(skillVoiceGroups.sst_cangfeng,['sst_cangfeng_start_voice','sst_cangfeng_sha_voice']);
const all=[];
for(const skill of ['sst_lengren',...skillVoiceGroups.sst_cangfeng]){const parsed=Audio.skill({skill});assert.equal(parsed.fileList.length,3);assert.equal(parsed.textList.length,3);all.push(...parsed.fileList);}
assert.equal(Audio.skill({skill:'sst_cangfeng'}).fileList.length,6,'detail preview includes both branches');
const die=characters.sst_kaeya[4].filter(x=>x.startsWith('die:')).map(x=>x.slice(4));
const death=Audio.die({player:'sst_kaeya',info:die});assert.equal(death.fileList.length,3);assert.equal(death.textList.length,3);all.push(...death.fileList);
const clips=JSON.parse(read('audio/kaeya/originals/sources.json')).clips;
assert.equal(clips.length,12);
for(const file of all){const path=file.replace('ext:原神/','');assert.ok(read('extension.js').includes('"'+path+'"'),path);assert.ok(clips.some(c=>c.file===path));}
for(const clip of clips){
 const original=fs.readFileSync(clip.original),data=fs.readFileSync(clip.file);
 assert.deepEqual(original,data);assert.equal(data.subarray(0,4).toString(),'OggS');assert.equal(data.length,clip.source_bytes);
 assert.equal(createHash('sha256').update(data).digest('hex'),clip.sha256);
 assert.ok(clip.url.startsWith('https://static.wikia.nocookie.net/gensin-impact/'));
 execFileSync('ffmpeg',['-v','error','-i',clip.file,'-f','null','-'],{stdio:'pipe'});
}
console.log('Kaeya: 12 original Wiki OGGs decode; native branch/death resolution, subtitles, detail previews and package references passed.');
