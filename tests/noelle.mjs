import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
let card={name:'sha'};const ui={selected:{targets:[],buttons:[]}},lib={hooks:{checkBegin:[],checkEnd:[]}};
const p={hasSkill:()=>true,inRange:t=>t.near};const get={select:x=>typeof x==='function'?x():typeof x==='number'?[x,x]:x,card:()=>card};
const ctx={lib,ui,get,game:{},_status:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('character/skills/noelle.js','utf8').replace(/^import .*;\r?\n/,'').replaceAll('export function','function').replace('export default','globalThis.skills='),ctx);
ctx.installNoelleSelection();ctx.installNoelleSelection();assert.equal(lib.hooks.checkBegin.length,1);
for(const max of [1,3]){
 const e={player:p,selectTarget:()=>[1,max],filterTarget:()=>true};lib.hooks.checkBegin[0](e);
 ui.selected.targets=Array(max).fill({near:true});assert.equal(e.selectTarget()[1],max+1);
 ui.selected.targets.push({near:true});assert.equal(e.selectTarget()[1],-1);assert.equal(e.filterTarget(card,p,{near:false}),false);assert.equal(e.filterTarget(card,p,{near:true}),true);
 ui.selected.targets=[];assert.equal(e.selectTarget()[1],max+1);card={name:'tao'};assert.equal(e.selectTarget()[1],max);card={name:'sha'};
}
const sources=JSON.parse(fs.readFileSync('audio/noelle/originals/sources.json','utf8'));assert.equal(Object.keys(sources.clips).length,9);
for(const [name,c] of Object.entries(sources.clips)){const folder=name.startsWith('sst_noelle')?'die':'skill';assert.equal(fs.statSync(`audio/noelle/${folder}/${name}`).size,c.bytes);assert(c.text&&!c.text.includes('<'));}
console.log('Noelle selection and audio checks passed (simulation).');
let outcome={bool:false},draws=0,heals=0,logs=0,request;
let damaged=true;
const t={isDamaged:()=>damaged,isIn:()=>true,draw:async()=>draws++,recover:async()=>heals++};
p.chooseTarget=()=>{request={set(k,v){this[k]=v;return this},forResult:async()=>{request.noelleEffect=outcome.links?.[0];return outcome}};return request;};
get.effect=()=>1;get.recoverEffect=()=>0;p.logSkill=()=>logs++;
await ctx.skills.sst_nvpu.content({}, {},p);assert.equal(logs,0);
outcome={bool:true,targets:[t],links:['draw']};await ctx.skills.sst_nvpu.content({}, {},p);assert.equal(draws,1);
outcome.links=['recover'];await ctx.skills.sst_nvpu.content({}, {},p);assert.equal(heals,1);assert.equal(logs,2);
assert(ctx.skills.sst_nvpu.filter({card:{name:'sha'},num:1}));assert(!ctx.skills.sst_nvpu.filter({card:{name:'sha'},num:0}));
console.log('Noelle maid confirm/cancel checks passed (simulation).');

const controls=[];let submitted=0,cancelled=0;
ui.create={control(label,fn){const c={label,fn,style:{},classList:{toggle(){}},close(){}};controls.push(c);return c;}};
ui.click={ok:()=>submitted++,cancel:()=>cancelled++};
const event={fanNoelleMaid:true,isMine:()=>true};ctx._status.event=event;
ui.selected.targets=[];lib.hooks.checkEnd[0](event);assert.equal(controls.length,3);assert.equal(controls[0].style.pointerEvents,'none');controls[0].fn();assert.equal(submitted,0);
ui.selected.targets=[t];lib.hooks.checkEnd[0](event);assert.equal(controls[0].style.pointerEvents,'');controls[0].fn();assert.equal(submitted,1);assert.equal(event.noelleEffect,'draw');controls[2].fn();assert.equal(cancelled,1);
ctx._status.event={};controls[1].fn();assert.equal(submitted,1);
console.log('Maid native controls: disabled before target, effect submits directly, separate cancel, stale callback rejected.');

// Real native stylesheet hides controls without their explicit opacity value.
const nativeCss=fs.readFileSync('../../layout/default/layout.css','utf8');
assert.match(nativeCss,/\.control\s*\{[^}]*opacity:\s*0;/);
const visibleOpacity=c=>c.style.opacity===''||c.style.opacity===undefined?'0':c.style.opacity;
ctx._status.event=event;
for(const targets of [[t],[],[t]]){
 ui.selected.targets=targets;lib.hooks.checkEnd[0](event);
 for(const c of controls.slice(0,2)){
  assert.equal(visibleOpacity(c),targets.length?'1':'0.4');
  assert.equal(c.style.pointerEvents,targets.length?'':'none');
 }
}
console.log('Native control opacity regression passed: select, deselect, reselect remain visible.');

ui.selected.targets=[t];damaged=false;lib.hooks.checkEnd[0](event);
assert.equal(controls[0].style.pointerEvents,'');assert.equal(controls[1].style.pointerEvents,'none');assert.equal(controls[1].style.opacity,'0.4');
const before=submitted;controls[1].fn();assert.equal(submitted,before);
damaged=true;lib.hooks.checkEnd[0](event);assert.equal(controls[1].style.opacity,'1');assert.equal(controls[1].style.pointerEvents,'');
// Recheck current HP at click time, even before another UI refresh.
damaged=false;controls[1].fn();assert.equal(submitted,before);
outcome={bool:true,targets:[t],links:['recover']};const previousHeals=heals,previousLogs=logs;
await ctx.skills.sst_nvpu.content({}, {},p);assert.equal(heals,previousHeals);assert.equal(logs,previousLogs);
console.log('Full-health recovery: disabled, click-time and resolution rechecks passed.');
