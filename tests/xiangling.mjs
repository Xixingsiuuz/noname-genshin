import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let count=4,audio=[],shots=[],quota=1;
const p={storage:{},isIn:()=>true,countCharge:max=>max?4-count:count,removeCharge:n=>count-=n,addCharge:n=>count=Math.min(4,count+n),canUse:(card,t,d)=>{assert.equal(d,false);return t.legal;},useCard(card,targets,add){assert.equal(card.nature,'fire');assert.equal(add,false);shots.push([...targets]);return Promise.resolve();}};
const a={id:'a',legal:true,isIn:()=>true},b={id:'b',legal:false,isIn:()=>true},c={id:'c',legal:true,isIn:()=>true};
Array.prototype.sortBySeat=function(){return this.sort((x,y)=>x.id.localeCompare(y.id))};
const context=vm.createContext({game:{roundNumber:1,hasPlayer(fn){assert.equal(typeof fn,'function');return [a,b,c].some(fn)},trySkillAudio(id){audio.push(id)}},get:{effect:(t,card,owner,viewer)=>t===a?3:-3,value:()=>2,suit:card=>card.suit},lib:{filter:{cardDiscardable:()=>true}},ui:{selected:{targets:[]}},_status:{event:{player:p}}});
vm.runInContext('Array.prototype.sortBySeat=function(){return this.sort((x,y)=>x.id.localeCompare(y.id))};'+fs.readFileSync('character/skills/xiangling.js','utf8').replace(/^import .*;\r?\n/,'').replace('export default','globalThis.skills='),context);
const s=context.skills,fire=s.sst_xuanhuo_fire;
assert.equal(s.sst_xuanhuo.chargeSkill,4);assert.equal(fire.usable,undefined);
for(const auto of [true,false]){
 count=3;assert.equal(fire.filter({},p),false);context.ui.selected.targets=[a];assert.equal(fire.filterOk(),false);
 await fire.content({targets:[a]},null,p);assert.equal(count,3);
 count=4;assert.equal(fire.filter({},p),true);assert.equal(fire.filterTarget(null,p,p),false);assert.equal(fire.filterTarget(null,p,b),false);
 context.ui.selected.targets=[];assert.equal(fire.filterOk(),false);context.ui.selected.targets=[c,a];assert.equal(fire.filterOk(),true);
 await fire.content({targets:[c,a]},null,p);assert.equal(count,0);assert.equal(shots.at(-1).length,2);assert.deepEqual(shots.at(-1).map(t=>t.id),['a','c']);assert.equal(quota,1);
}
assert.equal(audio.length,2);assert(audio.every(id=>id==='sst_xuanhuo_fire_voice'));
count=4;await fire.content({targets:[b]},null,p);assert.equal(count,4);
const charge=s.sst_xuanhuo_charge;let offered;
p.hasCard=fn=>[{suit:'heart'},{suit:'club'}].some(fn);
p.chooseToDiscard=(zone,n,prompt,filter)=>{offered=filter;return {set(){return this},async forResult(){return {bool:true,cards:[{suit:'heart'}]}}}};p.logSkill=()=>{};
count=0;assert(charge.filter({},p));await charge.content({},null,p);assert.equal(count,1);assert.equal(offered({suit:'heart'}),false);assert.equal(offered({suit:'club'}),true);
context.game.roundNumber++;assert.equal(offered({suit:'heart'}),true);
const feast=s.sst_dachu;context.ui.selected.targets=[{group:'wei'}];assert.equal(feast.filterTarget(null,p,{group:'wei'}),false);assert.equal(feast.filterTarget(null,p,{group:'shu'}),true);
assert.equal(s.sst_dachu_voice.audio,'ext:原神/audio/xiangling/skill:4');
for(const id of ['sst_dachu_voice','sst_xuanhuo_fire_voice','sst_xuanhuo_charge_voice'])for(let i=1;i<=(id==='sst_dachu_voice'?4:3);i++)assert(fs.existsSync('audio/xiangling/skill/'+id+i+'.mp3'));
console.log('Xiangling simulated: full-charge gates, invalid/cancelled selection, one multi-target Sha, full payment, repeat after refill, suit-per-round, distinct factions and audio resources passed.');

// Dachu settles in seat order, ignores departed targets, cleans leftover cards.
let selections=[],discarded=[],gained=[];count=0;
const pile=[{id:1,pos:'o'},{id:2,pos:'o'},{id:3,pos:'o'}];
context.get.cards=n=>{assert.equal(n,3);return pile};context.get.position=card=>card.pos;
context.game.cardsGotoOrdering=async()=>{};context.game.cardsDiscard=async cards=>{discarded=cards;};p.showCards=async()=>{};
const recipient=(id,accept)=>({id,isIn:()=>true,chooseButton(){selections.push(id);return {set(){return this},async forResult(){return {bool:accept,links:[pile.find(c=>c.pos==='o')]}}}},async gain(card){gained.push(card);card.pos='h'}});
await feast.content({targets:[recipient('c',false),recipient('a',true),{id:'b',isIn:()=>false}]},null,p);
assert.deepEqual(selections,['a','c']);assert.equal(gained.length,1);assert.equal(count,1);assert.equal(discarded.length,2);assert.equal(audio.at(-1),'sst_dachu_voice');
console.log('Dachu seat order, decline, leaving play, cleanup and gain-charge passed (simulation).');
