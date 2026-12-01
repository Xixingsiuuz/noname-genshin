import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import characters from '../character/character.js';
import titles from '../character/title.js';
import intros from '../character/intro.js';
import portraits,{collectedPortraitFiles} from '../ui/collected-portrait-map.js';
import voices from '../character/voices.js';
const root=new URL('../',import.meta.url);
for(const id of Object.keys(characters)){assert(titles[id]?.trim(),id+' title');assert(intros[id]?.trim(),id+' intro');}
const art=portraits.sst_gorou;
for(const view of ['select','arena','detail'])for(const path of [art[view],art.skins['1.png'][view]]){assert(existsSync(new URL(path,root)),path);assert(collectedPortraitFiles.includes(path));}
const manifest=JSON.parse(readFileSync(new URL('audio/gorou/originals/sources.json',root),'utf8'));
assert.equal(Object.keys(manifest).length,12);
const extension=readFileSync(new URL('extension.js',root),'utf8');
for(const [id,row]of Object.entries(manifest)){
 const folder=id.startsWith('sst_gorou')?'die':'skill';
 const ext=id.match(/^sst_quanzhen[12]$/)?'wav':id.includes('jizhi_voice')?'mp3':'ogg';
 const path=`audio/gorou/${folder}/${id}.${ext}`;const data=readFileSync(new URL(path,root));
 assert.equal(data.length,row.bytes);assert(extension.includes(path),path+' packaged');
 assert.equal(voices[`#ext:原神/audio/gorou/${folder}/${id}${folder==='die'?':die':''}`],row.text);
 if(ext==='ogg')assert.equal(data.subarray(0,4).toString(),'OggS');
}
console.log('All enabled character titles/intros and Gorou portraits/audio/subtitles/package references passed.');
