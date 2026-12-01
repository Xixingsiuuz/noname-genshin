import assert from 'node:assert/strict';
import fs from 'node:fs';
import characters from '../character/character.js';
import portraits,{collectedPortraitFiles} from '../ui/collected-portrait-map.js';
import intro from '../character/intro.js';
import titles from '../character/title.js';
import voices from '../character/voices.js';
import {skillVoiceGroups} from '../ui/skill-voices.js';
const read=p=>fs.readFileSync(p,'utf8');
let used=[], calls=[],players=[],buttonResults=[],targetResults=[],discardResult={bool:true,cards:[{}]};
const lib={card:{sha:{type:'basic'},tao:{type:'basic'},wuzhong:{type:'trick'},shan:{type:'basic'},lebu:{type:'delay'},zhuge:{type:'equip'}}},ui={selected:{buttons:[]}};
const game={getGlobalHistory:key=>{assert.equal(key,'useCard');return used;},filterPlayer:()=>players,hasPlayer:fn=>{assert.equal(typeof fn,'function');return players.some(fn);},trySkillAudio:id=>calls.push(id)};
const get={type:name=>lib.card[name]?.type,translation:value=>Array.isArray(value)?value.join('、'):({thunder:'雷',fire:'火'}[value.nature]||'')+({sha:'杀',wuzhong:'无中生有'}[value.name]||value.name),attitude:(p,t)=>t.friend?5:-5,value:c=>c.value??3};
const chain=result=>({set(key,value){this[key]=value;return this;},forResult:async()=>typeof result==='function'?result():result});
const src=read('character/skills/yunjin.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replace('export default','return');
const skills=new Function('lib','game','get','ui',src)(lib,game,get,ui);
function make(id){return {id,friend:true,storage:{sst_zhuanqu:[]},gains:[],alive:true,hand:[{},{}],
 getStorage(k){return this.storage[k]||[];},getHistory(k){assert.equal(k,'gain');return this.gains;},
 isIn(){return this.alive;},getDiscardableCards(who,zone){assert.equal(who,this);assert.equal(zone,'he');return this.hand;},
 hasUseTarget(card,distance,count){assert.equal(count,true);return !this.blocked?.includes(card.name)&&(!this.nature||this.nature.includes(card.nature));},
 getUseValue(card){return this.friend?8:1;},logSkill(){},line(){},
 markAuto(k,names){this.storage[k].push(...names);},unmarkAuto(k,names){this.storage[k]=this.storage[k].filter(n=>!names.includes(n));},
 chooseControl(){return chain(()=>{const r=buttonResults.shift();return {control:r.links[0]==='弃牌演义'?'选项一':'选项二'};});},chooseButton(){return chain(()=>buttonResults.shift());},chooseTarget(){return chain(()=>({targets:[targetResults.shift()]}));},
 chooseToDiscard(){return chain(discardResult);},chooseUseTarget(args){assert.equal(args.prompt,`演义：使用${get.translation(args.card)}，请选择目标`);assert.equal(args.prompt2,false);calls.push([this.id,args.card.name,args.card.nature]);return Promise.resolve();},
 draw(n){assert.equal(n,1);const p=this;const evt={then(resolve){if(!p.noGain)p.gains.push({cards:[{}],getParent:k=>{assert.equal(k,'draw');return evt;}});calls.push(['draw',p.id]);resolve();}};return evt;}
};}
const p=make('yun'),q=make('ally');players=[p,q];
// Equipment and delayed tricks cannot trigger recording or bypass the final validation.
used=[{card:{name:'lebu'}},{card:{name:'zhuge'}}];
assert(!skills.sst_zhuanqu.filter({},p));
for(const name of ['lebu','zhuge']){
 buttonResults=[{bool:true,links:[['','',name]]}];
 await skills.sst_zhuanqu.content({}, {},p);
 assert.deepEqual(p.storage.sst_zhuanqu,[]);assert.deepEqual(calls,[]);
}
used=[{card:{name:'wuzhong'}}];assert(skills.sst_zhuanqu.filter({},p));
used=[{card:{name:'sha',nature:'fire'}},{card:{name:'sha',nature:'thunder'}},{card:{name:'tao'}}];
assert(skills.sst_zhuanqu.filter({},p));
buttonResults=[{bool:false}];await skills.sst_zhuanqu.content({}, {},p);assert.deepEqual(p.storage.sst_zhuanqu,[]);assert.deepEqual(calls,[]);
buttonResults=[{bool:true,links:[['basic','','sha']]}];await skills.sst_zhuanqu.content({}, {},p);assert.deepEqual(p.storage.sst_zhuanqu,['sha']);assert.equal(calls.length,1);
used=[{card:{name:'sha',nature:'fire'}}];assert(!skills.sst_zhuanqu.filter({},p));
assert.equal(skills.sst_yanyi.locked,true);assert.equal(skills.sst_zhuanqu.locked,false);
for(const n of [1,2,3,4]){
 p.storage.sst_zhuanqu=Array.from({length:n},(_,i)=>'n'+i);calls=[];buttonResults=[{links:['轮流摸牌']}];targetResults=[q];
 await skills.sst_yanyi.content({}, {},p);
 assert.deepEqual(calls.filter(Array.isArray),Array.from({length:n},(_,i)=>['draw',i%2?'ally':'yun']));assert.deepEqual(p.storage.sst_zhuanqu,[]);
}
assert(!skills.sst_yanyi.filter({},p));
// Full payment, ordinary/fire/thunder choice, record order and fresh legality.
p.storage.sst_zhuanqu=['sha','wuzhong'];discardResult={bool:true,cards:[{},{}]};calls=[];
buttonResults=[{links:['弃牌演义']},{links:[['basic','','sha','thunder']]}];targetResults=[q];
await skills.sst_yanyi.content({}, {},p);
assert.deepEqual(calls,['sst_yanyi_use_voice',['ally','sha','thunder'],['ally','wuzhong',undefined]]);assert.deepEqual(p.storage.sst_zhuanqu,[]);
// Short payment must not play voice, use cards, or leave the record behind.
p.storage.sst_zhuanqu=['sha','wuzhong'];discardResult={bool:true,cards:[{}]};calls=[];buttonResults=[{links:['弃牌演义']}];
await skills.sst_yanyi.content({}, {},p);assert.deepEqual(calls,[]);assert.deepEqual(p.storage.sst_zhuanqu,[]);
// Target leaving, no other player and completely blocked draws all terminate and clear.
for(const situation of ['left','alone','noGain']){
 p.storage.sst_zhuanqu=['sha'];calls=[];buttonResults=[{links:['轮流摸牌']}];targetResults=[q];
 q.alive=situation!=='left';players=situation==='alone'?[p]:[p,q];p.noGain=q.noGain=situation==='noGain';
 await skills.sst_yanyi.content({}, {},p);assert.deepEqual(p.storage.sst_zhuanqu,[]);
}
q.alive=true;players=[p,q];p.noGain=q.noGain=false;
// Unusable current card is skipped, and finally also runs after an exception.
p.storage.sst_zhuanqu=['sha'];q.blocked=['sha'];calls=[];discardResult={bool:true,cards:[{}]};buttonResults=[{links:['弃牌演义']}];targetResults=[q];await skills.sst_yanyi.content({}, {},p);assert(!calls.some(Array.isArray));
p.storage.sst_zhuanqu=['sha'];p.chooseControl=()=>{throw Error('interrupted');};await assert.rejects(()=>skills.sst_yanyi.content({}, {},p),/interrupted/);assert.deepEqual(p.storage.sst_zhuanqu,[]);
assert.deepEqual(characters.sst_yunjin.slice(0,4),['female','shu','4/4/1',['sst_zhuanqu','sst_yanyi']]);
assert.equal(Object.keys(portraits.sst_yunjin.skins).length,5);
for(const art of [portraits.sst_yunjin,...Object.values(portraits.sst_yunjin.skins)])for(const kind of ['select','arena','detail']){assert(fs.existsSync(art[kind]));assert(collectedPortraitFiles.includes(art[kind]));}
for(const id of Object.keys(characters)){assert(titles[id]?.trim(),id+' title');assert(intro[id]?.trim(),id+' intro');}
const sources=JSON.parse(read('audio/yunjin/originals/sources.json'));assert.equal(sources.length,22);
for(const row of sources){assert.equal(fs.statSync(row.file).size,row.output_bytes);assert(fs.existsSync(row.original));const key='#ext:原神/'+row.file.replace(/\.[^.]+$/,'')+(row.file.includes('/die/')?':die':'');assert.equal(voices[key],row.subtitle);assert(read('extension.js').includes(JSON.stringify(row.file)));}
assert.deepEqual(skillVoiceGroups.sst_yanyi,['sst_yanyi_use_voice','sst_yanyi_draw_voice']);
console.log('Yun Jin: records, choices, forced clearing, draw order, payment, virtual uses, departures, audio and roster checks passed (simulation).');
