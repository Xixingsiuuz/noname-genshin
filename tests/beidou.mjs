import fs from 'node:fs';import assert from 'node:assert/strict';
let voices=[],accept=false,damage=0;
const skills=new Function('game','get',fs.readFileSync('character/skills/beidou.js','utf8').replace(/^\uFEFF?import .*;\r?\n/,'').replace('export default','return'))({trySkillAudio:id=>voices.push(id)},{damageEffect:t=>t.value});
const target={isIn:()=>true,value:2,async damage(n,nature){assert.equal(nature,'thunder');damage+=n}};
const p={charge:0,isIn:()=>true,hasSkill:()=>true,countCharge(empty){return empty?2-this.charge:this.charge},addCharge(n){this.charge=Math.min(2,this.charge+n)},removeCharge(n){assert(this.charge>=n);this.charge-=n},chooseTarget(){return {set(){return this},forResult:async()=>({bool:accept,targets:accept?[target]:[]})}},logSkill(){}};
const s=skills.sst_talang;assert.equal(s.locked,false);assert.equal(s.chargeSkill,2);
async function dispatch(e){if(s.trigger.player.includes(e.name==='phaseUse'?'phaseUseBegin':e.name+'After')&&s.filter(e,p))await s.content({},e,p)}
await dispatch({name:'phaseUse'});assert.equal(p.charge,1);
await dispatch({name:'respond',respondTo:[p,{}]});assert.equal(p.charge,1);
await dispatch({name:'respond',respondTo:[target,{}]});assert.equal(p.charge,2);assert.equal(damage,0);
const count=voices.length;accept=true;await dispatch({name:'respond',respondTo:[target,{}]});assert.equal(voices.length,count);
p.charge=0;await dispatch({name:'useCard',respondTo:[target,{}]});assert.equal(p.charge,0);assert.equal(damage,1);
await dispatch({name:'useCard'});assert.equal(p.charge,0);assert.equal(voices.length,4);
console.log('PASS Beidou triggers, cap, response ownership, cancel, spend and thunder damage.');
const oldChoose=p.chooseTarget;
p.chooseTarget=function(){return {set(key,value){if(key==='ai'){assert(value({value:3})>0);assert(value({value:-3})<0)}return this},forResult:async()=>({bool:false})}};
p.charge=0;await dispatch({name:'respond',respondTo:[target,{}]});assert.equal(p.charge,2);p.chooseTarget=oldChoose;
console.log('PASS enemy/ally damage AI and cancelled choice retains charge.');
// 从实际主技能分组找到主动入口：取消响应后的询问仍可在出牌阶段发动。
assert.equal(s.group,'sst_talang_release');const active=skills[s.group];assert.equal(active.enable,'phaseUse');assert.equal(active.usable,undefined);
assert(active.filter({},p));assert(active.filterTarget(null,p,target));
let beforeDamage=damage,beforeVoice=voices.length;
// 原生主动界面取消不会调用content，资源和语音保持原值。
assert.equal(p.charge,2);assert.equal(voices.length,beforeVoice);
await active.content({targets:[target]},null,p);assert.equal(p.charge,0);assert.equal(damage,beforeDamage+1);assert.equal(voices.length,beforeVoice+1);assert.equal(voices.at(-1),'sst_talang_release_voice');assert(!active.filter({},p));
// 重新获得蓄力后，同一阶段仍可再次主动发动。
p.charge=2;assert(active.filter({},p));await active.content({targets:[target]},null,p);assert.equal(damage,beforeDamage+2);
p.charge=1;await active.content({targets:[target]},null,p);assert.equal(damage,beforeDamage+2);assert.equal(p.charge,1);
p.charge=2;await active.content({targets:[{isIn:()=>false}]},null,p);assert.equal(p.charge,2);
const originalHasSkill=p.hasSkill;p.hasSkill=()=>false;assert(!active.filter({},p));await active.content({targets:[target]},null,p);assert.equal(p.charge,2);p.hasSkill=originalHasSkill;
assert(active.ai.result.target(p,{value:3})>0);assert(active.ai.result.target(p,{value:-3})<0);
console.log('PASS active phase timing, cancel then activate, repeated gain/spend, stale target/resource/skill checks and AI.');
