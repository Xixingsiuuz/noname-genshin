import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
let connected=false,config={},legacy=false,uses=[],damages=[];
const status={get connectMode(){return connected;},event:{getParent:()=>phase}};
const game={getExtensionConfig:(ext,key)=>config[key]};const lib={config:{mode:'identity'}};
const balanceSource=read('character/balance.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replaceAll('export function ','function ');
const balance=new Function('lib','game','_status',balanceSource+';return {initializeBalance,legacyNefer,refreshBalanceMenu,installBalanceMenu};')(lib,game,status);
for(const [master,child,online,expected] of [[undefined,undefined,false,false],[true,true,false,false],[false,false,false,false],[false,true,false,true],[false,true,true,false]]){
 config={balance_adjustment:master,balance_nefer:child};connected=online;balance.initializeBalance();assert.equal(balance.legacyNefer(),expected);
}
connected=false;config={balance_adjustment:false,balance_nefer:true};balance.initializeBalance();assert(balance.legacyNefer());connected=true;assert(!balance.legacyNefer());connected=false;
let turn={name:'phase',num:4,phaseList:['phaseZhunbei','phaseJudge','phaseDraw','phaseUse','phaseDiscard','phaseJieshu']};turn.num=5;
let phase={name:'phaseUse',player:null,sst_huanwu:true,getParent:()=>turn};
const get={tag:c=>c.damage};
const src=read('character/skills/nefer.js').replace(/^import .*;\r?\n/gm,'').replace('export default','return');
const skills=new Function('game','get','_status','legacyNefer',src)(game,get,status,()=>legacy);
const p={isIn:()=>true,isPhaseUsing:()=>true,getHistory:(key,fn)=>fn?uses.filter(fn):uses,hasHistory:(key,fn)=>damages.some(fn),getUseValue:()=>5,phaseUse:async()=>calls++};phase.player=p;
const end=skills.sst_huanwu.subSkill.end,ai=skills.sst_huanwu.subSkill.draw.mod.aiOrder;
const ending={name:'phaseJieshu',getParent:()=>turn};let calls=0;
const entry=stage=>({getParent:()=>stage});
uses=[entry(phase),entry(phase),entry(phase)];assert(!end.filter(phase,p));assert(end.filter(ending,p));
await end.content({},ending,p);assert.equal(turn.phaseList.at(-1),'phaseUse|sst_huanwu');assert.equal(calls,0);assert(!end.filter(ending,p));assert.equal(ai(p,{},5),undefined);
delete turn.sst_huanwu_awarded;
for(const n of [0,2,4]){uses=Array.from({length:n},()=>entry(phase));assert(!end.filter(ending,p));}
uses=[entry(phase),entry(phase),entry(phase)];damages=[entry({name:'phaseZhunbei'})];assert(!end.filter(ending,p));assert.equal(ai(p,{},5),undefined);damages=[];
// New edition counts uses outside phaseUse and does not require revealing at phaseUseBegin.
phase.sst_huanwu=false;uses=[entry({}),entry(phase),entry(phase)];assert(end.filter(ending,p));assert.equal(ai(p,{},5),0);
legacy=true;phase.sst_huanwu=true;assert(!end.filter(phase,p));uses=[entry(phase),entry(phase),entry(phase)];assert(end.filter(phase,p));assert(!end.filter(ending,p));await end.content({},phase,p);assert.equal(calls,1);assert(!end.filter(phase,p));
// The real extension menu exposes the switches independently of local developer tools.
const extension=read('extension.js');assert(extension.indexOf('balance_adjustment:')<extension.indexOf('balance_nefer:'));assert(extension.includes('initializeBalance();'));assert(extension.includes('installBalanceMenu();'));assert(extension.includes('sst_huanwu = () => legacyNefer()'));
console.log('Balance simulation passed: defaults, switch combinations, forced online latest, new/old trigger timing, whole-turn history, once-per-turn gate, insertion and AI.');
