import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let count=4,shots=[],audio=0,refill=0;
const p={storage:{},isIn:()=>true,countCharge:max=>max?4-count:count,removeCharge:n=>count-=n,canUse:(card,t,d)=>{assert.equal(d,false);return t.legal;},useCard(card,t,add){assert.equal(card.nature,'fire');assert.equal(add,false);shots.push(t.id);if(refill-->0)count++;return Promise.resolve();}};
const a={id:'a',legal:true,isIn:()=>true},b={id:'b',legal:false,isIn:()=>true},c={id:'c',legal:true,isIn:()=>true};
const seats=[p,a,b,c];for(let i=0;i<4;i++){seats[i].next=seats[(i+1)%4];seats[i].previous=seats[(i+3)%4];}
const context={game:{roundNumber:1,trySkillAudio(){audio++;}},get:{effect:t=>t===a?1:-1},lib:{},ui:{selected:{targets:[]}},_status:{}};vm.createContext(context);
vm.runInContext(fs.readFileSync('character/skills/xiangling.js','utf8').replace(/^import .*;\r?\n/,'').replace('export function','function').replace('export default','globalThis.skills='),context);
const skill=context.skills.sst_baiwei_pyronado;
assert(skill.filter({},p));await skill.chooseButton.backup(['next']).content({},null,p);assert.deepEqual(shots,['a','c','a','c']);assert.equal(count,0);assert.equal(audio,1);
count=4;shots=[];refill=2;await skill.chooseButton.backup(['previous']).content({},null,p);assert.deepEqual(shots,['c','a','c','a','c','a']);assert.equal(audio,2);
a.legal=false;c.legal=false;count=4;shots=[];await skill.chooseButton.backup(['next']).content({},null,p);assert.equal(shots.length,0);assert.equal(count,4);
console.log('Xiangling simulation: wrap, both directions, illegal/self skip, exhaustion, damage-time refill, no legal target and single activation audio passed');

// Native useSkill animates the generated backup ID, not only its source skill.
const translations={nativeGet:{},lib:{translate:{}}};
vm.createContext(translations);
vm.runInContext(fs.readFileSync('character/translate.js','utf8')
  .replace(/^import .*;\r?\n/,'')
  .replace('export const characterTranslate','const characterTranslate')
  .replace('export function createSkillTranslate','function createSkillTranslate')
  +'\nglobalThis.skillTranslations=createSkillTranslate();',translations);
for(const [id,name] of [['sst_baiwei_feast','百味①'],['sst_baiwei_pyronado','百味②'],['sst_baiwei_pyronado_backup','百味②']]){
  assert.equal(translations.skillTranslations[id],name,`native activation popup: ${id}`);
}
console.log('Xiangling activation names: both branches and generated backup resolve to Chinese');


// Exercise the installed global hook, including native discard prompts that are not strings.
context.lib.hooks={checkEnd:[]};
context.skills.sst_baiwei.init();context.skills.sst_baiwei.init();
assert.equal(context.lib.hooks.checkEnd.length,1);
const promptHook=context.lib.hooks.checkEnd[0];
for(const prompt of [false,true,undefined,null,()=>"火攻",{},42,"火攻"]){
  const event={name:'chooseToDiscard',prompt,dialog:{animate(){throw Error('unrelated discard dialog animated');}}};
  assert.doesNotThrow(()=>promptHook(event));
}
let animated=0;
const dialog={animate(){animated++;return {};}};
promptHook({name:'chooseToDiscard',fanXianglingPrompt:true,prompt:false,dialog});
assert.equal(animated,1);
promptHook({skill:'sst_baiwei_feast',dialog:{animate(){animated++;return {};}}});
assert.equal(animated,2);
assert.doesNotThrow(()=>promptHook(undefined));
console.log('Xiangling installed prompt hook: native non-string prompts ignored, own prompts animated, initialization idempotent');
