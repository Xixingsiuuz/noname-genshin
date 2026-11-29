import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const card={name:'wuxie'},pile=[{},card];let enabled=true,held=true,used=[],created;
const player={hasSkill:()=>held,useResult:r=>{used.push(r);return {};}};
const lib={skill:{}};
const ctx={lib,game:{},get:{},ui:{cardPile:{childNodes:pile}},_status:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('character/skills/fischl.js','utf8').replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replaceAll('export function ','function ').replace('export default','globalThis.skills=')+'\nglobalThis.make=pileBackup;',ctx);
const source=fs.readFileSync('../../card/standard.js','utf8');
function nativeStep(marker){const i=source.indexOf(marker);assert(i>=0);const start=source.lastIndexOf('async (event, trigger, player, result) => {',i);const end=source.indexOf('\n        }',i);assert(end>start);return source.slice(start,end+10);}
let parent;
const game={online:false,createEvent(name){created={name,getParent:()=>parent,setContent(fn){this.content=fn;return this;},set(key,value){this[key]=value;return this;}};return created;}};
const get={info:id=>lib.skill[id]};
const pre=Function('game','get','lib','return ('+nativeStep('event.wuxieresult2._sendskill')+');')(game,get,lib);
const after=Function('game','get','lib','return ('+nativeStep('if (event?.wuxieresult2?.cancel)')+');')(game,get,lib);
async function run(mode){
 enabled=mode!=='disabled';held=mode!=='lostSkill';used=[];
 const choice={name:'chooseToUse',id:'request1',player,nouse:true,filterCard(c,p,event){assert.equal(this,choice);assert.equal(event,choice);return enabled&&c===card;}};
 const backup=ctx.make(card,choice);choice.filterCard=()=>false; // Native backup replaces selection filter.
 lib.skill.sst_ruzhen_direct=backup;
 parent={name:'_wuxie',id:mode==='differentRequest'?'request2':'request1',wuxieresult:player,wuxieresult2:{bool:true,skill:'sst_ruzhen_direct'},goto(step){this.nextStep=step;},triggername:'phaseJudge'};
 if(mode==='moved')pile.pop();
 await pre(parent,{},player);assert.equal(created.getParent(),parent);await created.content(created,{},player);await after(parent,{},player);
 if(mode==='valid'){assert.equal(used.length,1);assert.equal(used[0].card,card);assert.equal(used[0].cards[0],card);assert.equal(used[0].skill,undefined);}
 else{assert.equal(used.length,0,mode);assert.equal(parent.wuxieresult2.cancel,true,mode);assert.equal(parent.nextStep,0,mode);}
 if(mode==='moved')pile.push(card);
}
for(const mode of ['valid','disabled','lostSkill','differentRequest','moved'])await run(mode);
held=true;const missing=ctx.make(card,null),result={bool:true};await missing.precontent({result,getParent:()=>({name:'_wuxie'})},{},player);assert.equal(result.cancel,true);
console.log('PASS native _wuxie deferred precontent/useResult: captured chooseToUse filter, real card binding, live denial, missing context, stale request/material and skill loss.');
