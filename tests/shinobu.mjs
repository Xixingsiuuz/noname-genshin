import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import characters from '../character/character.js';
import portraits,{collectedPortraitFiles} from '../ui/collected-portrait-map.js';
const read=p=>fs.readFileSync(p,'utf8');
let history=[],players=[],sounds=[],gains=[],turned=0;
const game={getGlobalHistory(key,fn){assert.equal(key,'cardMove');return fn?history.filter(fn):history;},
 filterPlayer:fn=>players.filter(fn),hasPlayer(fn){assert.equal(typeof fn,'function');return players.some(fn);},countPlayer:fn=>fn?players.filter(fn).length:players.length,
 trySkillAudio(id){sounds.push(id);}};
const get={suit:c=>c.suit,type2:c=>c.type,position:c=>c.position,translation:()=> '牌',value:()=>5,attitude:(p,t)=>t.friend?5:-5,effect:()=>4,recoverEffect:()=>3,name:c=>c.name};
const lib={filter:{cardSavable:c=>!c.disabled},skill:{},translate:{}};
const ui={discardPile:{},selected:{buttons:[],targets:[]}};
const source=read('character/skills/shinobu.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export function ','function ').replace('export default','const skills=');
const {skills,tongcaiPool,tongcaiConditions,gesheValue}=new Function('lib','game','get','ui','_status',source+';return {skills,tongcaiPool,tongcaiConditions,gesheValue}')(lib,game,get,ui,{});
Array.prototype.sortBySeat=function(){return this.sort((a,b)=>a.seat-b.seat)};
const chain=result=>({set(){return this;},async forResult(){return result;}});
const cards=['spade','heart','club','diamond'].map((suit,i)=>({suit,type:['basic','trick','equip','basic'][i],position:'d'}));
history=[{name:'cardsDiscard',cards}];
assert.equal(skills.sst_tongcai.group,'sst_tongcai_record');
assert.equal(skills.sst_tongcai_record.marktext,'才');
assert(skills.sst_tongcai_record.intro.content().includes('♠黑桃'));
assert(skills.sst_tongcai_record.intro.content().includes('乘势条件：已满足'));
const marked=[];const markOwner={markSkill:id=>marked.push(id),unmarkSkill:id=>marked.push('-'+id)};
await skills.sst_tongcai_record.content({triggername:'phaseBegin'}, {},markOwner);
await skills.sst_tongcai_record.content({triggername:'phaseAfter'}, {},markOwner);
assert.deepEqual(marked,['sst_tongcai_record','-sst_tongcai_record']);
assert.deepEqual(tongcaiConditions(tongcaiPool()),[true,true]);
assert.deepEqual(tongcaiConditions(cards.slice(0,3)),[false,true]);
assert.deepEqual(tongcaiConditions(cards.map(c=>({...c,type:'basic'}))),[true,false]);
history=[{name:'lose',position:{},cards}];assert.equal(tongcaiPool().length,0);
history=[{name:'lose',position:ui.discardPile,cards},{name:'cardsDiscard',cards:[cards[0]]}];assert.equal(tongcaiPool().length,4);
const target=(seat,friend=true)=>({seat,friend,isIn:()=>true,countCards:()=>0,isTurnedOver:()=>false,async gain(c){gains.push(seat);c.position='h';},async turnOver(){turned++;},countDiscardableCards:()=>3,async recover(){this.healed=true;}});
const a=target(1),b=target(2);players=[a,b];
let answers=[],cancel=false;
const p={...target(3),storage:{},hp:3,logSkill(){},line(){},chooseButtonTarget:options=>{
 assert.equal(options.manualConfirm,true);assert.equal(options.fanPairedConfirm,true);
 const result=cancel?{bool:false}:answers.shift()||{bool:false};
 ui.selected.buttons=[];ui.selected.targets=[];
 assert.equal(options.filterOk(),false);
 assert.equal(options.filterTarget(null,p,a),false);
 if(result.bool){
  const button={link:result.links[0]};
  assert(options.filterButton(button));
  ui.selected.buttons=[button];
  assert.equal(options.filterOk(),false);
  assert(options.filterTarget(null,p,result.targets[0]));
  for(const t of players)if(options.targetprompt2[0](t)==="已获得过")assert.equal(options.filterTarget(null,p,t),false);
  ui.selected.targets=[result.targets[0]];
  assert(options.filterOk());assert.equal(options.filterButton({link:cards[3]}),false);
  ui.selected.buttons=[];assert.equal(options.filterOk(),false);
 }
 ui.selected.buttons=[];ui.selected.targets=[];
 return chain(result);
},chooseTarget:()=>chain(answers.shift()),changeZhuanhuanji(id){this.storage[id]=!this.storage[id]},async loseHp(){this.hp--;},discardPlayerCard(t,pos,n,forced){assert.equal(pos,'hej');assert(forced);return chain({bool:true,cards:cards.slice(0,n)});},hasCard:()=>false};
answers=[{bool:true,links:[cards[0]],targets:[b]},{bool:true,links:[cards[1]],targets:[a]},{bool:true,targets:[b]}];
await skills.sst_tongcai.content({}, {},p);assert.deepEqual(gains,[2,1]);assert.equal(turned,1);assert.deepEqual(sounds,['sst_tongcai_voice','sst_tongcai_chengshi_voice']);
sounds=[];cancel=true;await skills.sst_tongcai.content({}, {},p);assert.equal(sounds.length,0);cancel=false;
cards.forEach(c=>c.position='h');assert.equal(skills.sst_tongcai.filter(),false);
cards.forEach(c=>c.position='d');answers=[{bool:false}];await skills.sst_tongcai.content({}, {},p);assert.equal(sounds.length,0);
assert.equal(skills.sst_geshe.usable,1);assert.equal(skills.sst_geshe.locked,false);
await skills.sst_geshe.content({targets:[a]}, {},p);assert.equal(p.hp,2);assert.equal(p.storage.sst_geshe,true);assert.equal(sounds.at(-1),'sst_geshe_yang_voice');
await skills.sst_geshe.content({targets:[a]}, {},p);assert.equal(p.hp,2);assert.equal(p.storage.sst_geshe,false);assert(a.healed);assert.equal(sounds.at(-1),'sst_geshe_yin_voice');
const before=sounds.length;a.countDiscardableCards=()=>0;await skills.sst_geshe.content({targets:[a]}, {},p);assert.equal(sounds.length,before);assert.equal(p.storage.sst_geshe,false);
p.hp=1;assert(gesheValue(p,a,false)<0);p.hasCard=()=>true;assert(gesheValue(p,a,false)>-100);
assert.throws(()=>game.hasPlayer());
// Native Audio verifies the real candidate lists and subtitle key convention.
Object.assign(lib.skill,skills);Object.assign(lib.translate,new Function(read('character/voices.js').replace('export default','return'))());get.info=id=>lib.skill[id];get.character=()=>({tempname:[]});
const Audio=new Function('get','lib',read('../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+';return Audio')(get,lib);get.Audio=Audio;
const {installSkillVoices}=new Function(read('ui/skill-voices.js').replace('export const','const').replace('export function','function')+';return {installSkillVoices}')();
for(const [id,n] of [['sst_tongcai_voice',5],['sst_tongcai_chengshi_voice',3],['sst_geshe_yang_voice',3],['sst_geshe_yin_voice',3]]){const audio=Audio.skill({skill:id});assert.equal(audio.fileList.length,n);assert.equal(audio.textList.length,n);}
installSkillVoices(get);assert.equal(Audio.skill({skill:'sst_tongcai'}).textList.length,8);assert.equal(Audio.skill({skill:'sst_geshe'}).textList.length,6);
assert.equal(Audio.die({player:'sst_shinobu',info:{dieAudios:['ext:原神/audio/shinobu/die:3:mp3']}}).textList.length,3);
const sources=JSON.parse(read('audio/shinobu/originals/sources.json'));assert.equal(sources.clips.length,17);
for(const clip of sources.clips){const data=fs.readFileSync(clip.file);assert.equal(data.length,clip.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),clip.sha256);assert.deepEqual(data,fs.readFileSync(clip.original));assert(read('extension.js').includes(JSON.stringify(clip.file)));assert(!/[가-힣ぁ-ゖ]/u.test(clip.text));const duration=execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',clip.file],{encoding:'utf8'});assert(Number(duration)>0);}
assert.deepEqual(characters.sst_shinobu.slice(0,4),['female','qun','3/3/1',['sst_tongcai','sst_geshe']]);
const art=portraits.sst_shinobu;assert.equal(Object.keys(art.skins).length,3);
for(const view of [art,...Object.values(art.skins)])for(const kind of ['select','arena','detail']){assert(fs.existsSync(view[kind]));assert(collectedPortraitFiles.includes(view[kind]));}
const titles=new Function(read('character/title.js').replace('export default','return'))(),intros=new Function(read('character/intro.js').replace('export default','return'))();
for(const id of Object.keys(characters)){assert(titles[id]?.trim(),id+' title');assert(intros[id]?.trim(),id+' intro');}
console.log('Shinobu simulations and native Audio passed: turn discard history, OR/AND conditions, immediate sequential distribution, cancel, conversion, resource checks, AI, 17 media files, profile coverage and 12 portrait views.');
