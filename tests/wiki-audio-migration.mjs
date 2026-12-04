import assert from 'node:assert/strict';
import loadedCharacters from '../character/character.js';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8');
const migratedRoles=["arlecchino", "ayaka", "beidou", "chasca", "chiori", "chongyun", "citlali", "clorinde", "columbina", "dehya", "diona", "durin", "emilie", "escoffier", "eula", "flins", "furina", "ganyu", "gorou", "hutao", "ineffa", "itto", "keqing", "kinich", "kirara", "klee", "kokomi", "lauma", "mavuika", "mizuki", "mualani", "nahida", "navia", "nefer", "neuvillette", "nicole", "nilou", "raiden", "razor", "sandrone", "shenhe", "shinobu", "sigewinne", "skirk", "sucrose", "tighnari", "varesa", "venti", "wanderer", "wriothesley", "xiangling", "xianyun", "xiao", "xilonen", "yaemiko", "yelan", "yoimiya", "zhongli", "zhongli_rework", "zibai"];
const catalog=JSON.parse(read('audio/catalog.json')).filter(c=>migratedRoles.includes(c.path.split('/')[1]));
for(const entry of catalog){const data=readFileSync(new URL(entry.path,root));assert.equal(data.length,entry.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256,entry.path)}
const lib={filter:{filterTarget(){throw new Error('Audio inspection must not select targets')}},card:{ying:{}},skill:{},translate:new Function(read("character/voices.js").replace("export default","return"))(),characterSubstitute:{}};
const get={info:id=>lib.skill[id],character:()=>({tempname:[]})};
const audioSource=readFileSync(new URL('../../noname/get/audio.js',root),'utf8');
const Audio=new Function('get','lib',audioSource.replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+'\nreturn Audio;')(get,lib);
const roles=migratedRoles,referenced=new Set();
const mechanisms = new Function('return ' + read('card/xianyun.js').match(/export const mechanisms = (\[[\s\S]*?\n\]);/)[1])();
function checkAudioFile(file,role){
 assert.ok(file.startsWith('ext:原神/audio/'+role+'/'),file);
 const path=file.replace('ext:原神/','');assert.ok(existsSync(new URL(path,root)),path);referenced.add(path);
}
function collect(skills,prefix,role){for(const [key,skill] of Object.entries(skills)){
 const id=prefix?prefix+'_'+key:key;lib.skill[id]=skill;
 if((typeof skill.audio==='string'&&skill.audio.startsWith('ext:原神/')) || (Array.isArray(skill.audio)&&skill.audio.every(item=>typeof item==='string'&&item.startsWith('ext:原神/')))){
  const parsed=Audio.skill({skill:id,info:skill});const files=parsed.fileList;
  assert.equal(parsed.textList.length,files.length,"missing subtitle: "+id);assert.ok(files.length);files.forEach(file=>checkAudioFile(file,role));
 }
 if(skill.subSkill)collect(skill.subSkill,id,role);
}}
const characters=loadedCharacters;
for(const role of roles){
 const source=read('character/skills/'+role+'.js');
 const skills=new Function('lib','get','game','ui','_status','mechanisms',source.replace(/^import .*;\r?\n/gm,'').replace(/export async function/g,'async function').replace(/export function/g,'function').replace(/export const/g,'const').replace('export default','return'))(lib,get,{}, {},{},mechanisms);
 collect(skills,'',role);
 const character=role==='citlali'?'sst_citlali_revised':role==='zhongli_rework'?'sst_re_zhongli':'sst_'+role,die=characters[character][4].filter(tag=>tag.startsWith('die:'));
 if(!['zibai','hutao'].includes(role))assert.ok(die,character);
 if(die.length)Audio.die({player:character,info:die.map(tag=>tag.slice(4))}).fileList.forEach(file=>checkAudioFile(file,role));
}

if(process.env.WIKI_AUDIO_CAPTURE)writeFileSync(new URL('../tools/.global-wiki-native-references.json',import.meta.url),JSON.stringify([...referenced]));
const packaged=new Set([...read('extension.js').matchAll(/"(audio\/[^" ]+\.(?:mp3|ogg|wav))"/g)].map(m=>m[1]));
for(const file of referenced)assert(packaged.has(file),'not packaged: '+file);
console.log('Migrated roles: catalog hashes, native audio paths, death pools and packaging passed',roles.length,referenced.size);
