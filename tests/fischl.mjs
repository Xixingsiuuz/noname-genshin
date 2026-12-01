import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const pile=[{name:'sha',suit:'spade',number:7},{name:'shan'},{name:'tao'},{name:'wuxie'},{name:'jiu'}];
const played=[];
const ctx={ui:{cardPile:{childNodes:pile}},lib:{},game:{addVideo(){},broadcast(){},trySkillAudio:(id)=>played.push(id)},get:{},_status:{}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('character/skills/fischl.js','utf8').replace(/^import .*;\r?\n/gm,'').replaceAll('export const ','const ').replaceAll('export function ','function ').replace('export default','globalThis.skills =')+'\nglobalThis.backup=pileBackup;globalThis.top=bottomFour;',ctx);
vm.runInContext("showRuzhenSuccess = () => {};",ctx);
const skills=ctx.skills;
let marks=0, acquired=[];
const player={storage:{},hp:4,countCards:()=>0,getHandcardLimit:()=>Math.max(0,4-marks),addSkill:s=>acquired.push(s),addMark:(s,n)=>marks+=n,countMark:()=>marks,awakenSkill(){},hasSkill:()=>true};
const mission=skills.sst_sihuan;
for(let i=0;i<4;i++){
 const draw={num:2};await mission.content({},draw,player);assert.equal(draw.num,6-i);assert.equal(marks,i);
 await mission.subSkill.reduce.content({},draw,player);assert.equal(marks,i+1);
}
assert.equal(player.getHandcardLimit(),0);
assert.equal(mission.subSkill.success.filter({},player),true);
await mission.subSkill.success.content({}, {},player);
assert.equal(player.storage.sst_sihuan_result,'success');assert.ok(acquired.includes('sst_ruzhen'));
assert.equal(mission.filter({},player),false);assert.equal(mission.subSkill.failure.filter({},player),false);
assert.equal(mission.subSkill.limit.mod.maxHandcard(player,4),0);
player.storage={};acquired=[];
await mission.subSkill.failure.content({}, {},player);
assert.equal(mission.filter({},player),false);assert.equal(mission.subSkill.success.filter({},player),false);
assert.equal(mission.subSkill.limit.mod.maxHandcard(player,4),0);assert.equal(acquired.length,0);
assert.deepEqual(Array.from(ctx.top()),pile.slice(-4).reverse());
const original=pile.at(-1),backup=ctx.backup(original);
let result={bool:true,skill:'sst_ruzhen_backup'};
const choice={filterCard:()=>false,_backup:{filterCard:()=>true}};
await backup.precontent({result,getParent:()=>choice},{},player);
assert.equal(result.card,original);assert.equal(result.cards[0],original);assert.equal(result.skill,undefined);
assert.equal(pile.at(-1),original);assert.equal(pile.length,5);
pile.pop();result={bool:true};await backup.precontent({result,getParent:()=>choice},{},player);
assert.equal(result.bool,false);assert.equal(result.cancel,true);assert.equal(backup.filterOk(),false);
const fresh=ctx.backup(pile.at(-1));choice._backup.filterCard=()=>false;result={bool:true};await fresh.precontent({result,getParent:()=>choice},{},player);assert.equal(result.bool,false);
let checked;
const owner={canUse:(card,target,distance,quota)=>{checked=[distance,quota];return true;}};
const target={isIn:()=>true};
assert.equal(skills.sst_yexun.filter({card:{name:'sha',isCard:true},cards:[{}],target},owner),true);
assert.deepEqual(checked,[true,false]);
assert.equal(skills.sst_yexun.filter({card:{name:'sha',isCard:true},cards:[],target},owner),false);
assert.equal(skills.sst_yexun.filter({card:{name:'sha'},cards:[{}],target},owner),false);
console.log('Fischl simulations passed: draw-before-reduction, permanent limit on both outcomes, mission exclusivity, real pile materials, stale/illegal card rejection, physical Sha and distance checks.');

assert.equal(skills.sst_ruzhen.filter({isMine:()=>true,filterCard:()=>true},player),false);
assert.equal(skills.sst_ruzhen.filter({isMine:()=>false,filterCard:()=>true},player),true);
assert.equal(skills.sst_ruzhen.filter({isMine:()=>false,filterCard:()=>false},player),false);
console.log('Ruzhen: human skill button disabled; native AI entry retained.');

// Voice branches: pending draw only with actual cards and a positive extra amount.
player.storage={};
const drawVoice=mission.subSkill.draw_voice;
const phase={name:'phaseDraw',sst_sihuan_extra:0};
const drawEvent={name:'draw',getParent:()=>phase};
const gain={getParent:()=>drawEvent,getg:()=>[{}]};
assert.equal(drawVoice.filter(gain,player),false);
phase.sst_sihuan_extra=2;assert.equal(drawVoice.filter(gain,player),true);
await drawVoice.content({},gain,player);assert.equal(played.at(-1),'sst_sihuan_draw_voice');
assert.equal(drawVoice.filter(gain,player),false);
phase.sst_sihuan_voice_played=false;gain.getg=()=>[];assert.equal(drawVoice.filter(gain,player),false);
const record=skills.sst_ruzhen.subSkill.voice_record,voice=skills.sst_ruzhen.subSkill.voice;
const actual={cards:[pile.at(-1),pile.at(-2)]};
assert.ok(record.filter(actual));await record.content({},actual,player);
pile.pop();pile.pop(); // Actual use/respond moves materials after the Before snapshot.
assert.ok(voice.filter(actual));const before=played.length;await voice.content({},actual,player);
assert.equal(played.length,before+1);assert.equal(played.at(-1),'sst_ruzhen_use_voice');assert.equal(voice.filter(actual),false);
assert.equal(record.filter({cards:[{}]}),false);
assert.ok(played.includes('sst_sihuan_success_voice'));assert.ok(played.includes('sst_sihuan_failure_voice'));
console.log('Fischl voice branches: zero extra/no cards silent, actual draw once, mission outcomes, two bottom materials one voice, unrelated cards silent.');

assert.equal(skills.sst_ruzhen.mark,true);assert.equal(skills.sst_ruzhen.marktext,"真");assert.equal(skills.sst_ruzhen.intro.content,"菲谢尔可以如手牌般使用或打出牌堆底的四张牌。");

// Mission preparation affects AI ordering only, reevaluated from the current hand.
ctx.get.tag=(card,tag)=>tag==='damage'&&!!card.damage;
const attack={damage:true},setup={damage:false},blocked={damage:false};
let hand=[attack,setup];player.getCards=()=>hand;player.getHandcardLimit=()=>0;
player.hasUseTarget=card=>card!==blocked;player.getUseValue=()=>1;player.storage={};
const order=skills.sst_sihuan.mod.aiOrder;
assert.equal(order(player,setup,5),15);assert.equal(order(player,attack,6),1.5);
hand=[attack];assert.equal(order(player,attack,6),16);
hand=[attack,blocked];assert.equal(order(player,attack,6),undefined);
hand=[attack,setup];player.getUseValue=()=>-1;assert.equal(order(player,attack,6),undefined);assert.equal(order(player,setup,5),undefined);
player.getUseValue=()=>1;assert.equal(order(player,setup,0),undefined);
player.storage.sst_sihuan_result='success';assert.equal(order(player,setup,5),undefined);
player.storage.sst_sihuan_result='failure';assert.equal(order(player,setup,5),undefined);
player.storage={};player.getHandcardLimit=()=>1;assert.equal(order(player,setup,5),undefined);
console.log('Fischl AI order: useful setup before damage, last-material attack, blocked/negative cards, nonpositive order and mission/limit state guards passed.');
