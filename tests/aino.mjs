import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const pile={}, moves=[];
const context=vm.createContext({ui:{discardPile:pile,selected:{buttons:[]}},_status:{},lib:{filter:{cardDiscardable:c=>!c.protected}},get:{position:c=>c.position,type:c=>c.type,subtype:c=>c.subtype,value:c=>c.value,damageEffect:p=>p.damageScore??-2,attitude:(p,q)=>q.attitude||0,distance:()=>1},game:{getGlobalHistory:key=>{assert.equal(key,"cardMove");return moves;},findPlayer:()=>null}});
const strip=s=>s.replace(/^import .*;\r?\n/gm,"");
vm.runInContext(strip(readFileSync(new URL('../card/aino.js',import.meta.url),'utf8')).replaceAll('export const','const')+'\nglobalThis.weapon=ainoCards[duck];globalThis.duckChoice=duckDiscardChoice;',context);
vm.runInContext(strip(readFileSync(new URL('../character/skills/aino.js',import.meta.url),'utf8')).replace('export default','globalThis.skills=')+'\nglobalThis.pool=roundDiscardedEquips;',context);
const {weapon,skills}=context;
const equipMove={type:'equip',getParent:()=>({name:'equip'})};
assert.equal(weapon.destroy({},'equip'),false);assert.equal(weapon.destroy({},'special',null,equipMove),false);assert.equal(weapon.destroy({},'handcard'),true);assert.equal(weapon.destroy({},'ordering'),true);assert.equal(weapon.destroy({sst_duck_creatingUse:true},'ordering'),false);assert.equal(weapon.destroy({sst_duck_creatingUse:true},'discardPile'),true);
const card=(name,value=4)=>({name,value,type:'equip',subtype:'equip1',position:'d'});
const a=card('a'),b=card('b'),c=card('c'),gone={...card('gone'),position:'h'},destroyed={...card('destroyed'),_selfDestroyed:true},basic={...card('basic'),type:'basic'},blocked=card('blocked');
moves.push({name:'lose',position:pile,cards:[a,gone,destroyed,basic,blocked]},{name:'cardsDiscard',cards:[b,c,a]},{name:'lose',position:{},cards:[card('notDiscard')]});
const used=[],player={isIn:()=>true,hasUseTarget:c=>c!==blocked,getUseValue:c=>c.value,logSkill:s=>assert.equal(s,'sst_miaoxie'),chooseButton(dialog,range){assert.equal(dialog[1][1],'card');assert.equal(range[0],1);return{set(){return this},async forResult(){return{bool:true,links:[b,a,c]}}}},async chooseUseTarget(options){assert.equal(options.forced,true);assert.equal(options.nopopup,true);assert.equal(options.card.position,'d');used.push(options.card);options.card.position='e';if(options.card===b)c.position='h';}};
assert.deepEqual(Array.from(context.pool(player)),[a,b,c]);assert.equal(skills.sst_miaoxie.trigger.player,'phaseUseEnd');assert.equal(skills.sst_miaoxie.locked,false);await skills.sst_miaoxie.content({},null,player);assert.deepEqual(used,[b,a]);
// Cancellation performs no gain or use, and a fresh current-turn history excludes old cards.
a.position='d';moves.splice(0,moves.length,{name:'cardsDiscard',cards:[a]});player.chooseButton=()=>({set(){return this},async forResult(){return{bool:false,links:[a]}}});await skills.sst_miaoxie.content({},null,player);assert.equal(used.length,2);moves.length=0;assert.equal(skills.sst_miaoxie.filter({},player),false);
const hand=[{value:4},{value:5},{value:8,protected:true}];const ai={hp:4,hujia:0,isIn:()=>true,isMin:()=>false,canEquip:()=>true,getNext:()=>({attitude:0,isIn:()=>true,isMin:()=>false,canEquip:()=>true}),getCards:(zone,filter)=>hand.filter(filter)};
assert.equal(context.duckChoice(ai,1)[0],hand[0]);ai.hp=2;assert.equal(context.duckChoice(ai,2).length,2);ai.damageScore=0;assert.equal(context.duckChoice(ai,1).length,0);ai.damageScore=2;assert.equal(context.duckChoice(ai,1).length,1);ai.hp=4;assert.equal(context.duckChoice(ai,1).length,0);ai.damageScore=-2;assert.equal(context.duckChoice(ai,3).length,0);
// Preparation uses a new physical card directly, even with an occupied weapon slot.
const generated={name:'sst_zhongquanchujiya'};context.game.createCard=()=>generated;
const prep={isIn:()=>true,isMin:()=>false,canEquip:(card,replace)=>{assert.equal(replace,true);return true},hasUseTarget:()=>true,async chooseUseTarget(options){assert.equal(options.card,generated);assert.equal(generated.sst_duck_creatingUse,true)}};
assert.equal(skills.sst_chongya.filter({},prep),true);await skills.sst_chongya.content({},null,prep);assert.equal('sst_duck_creatingUse' in generated,false);
prep.chooseUseTarget=async()=>{throw new Error('cancelled')};await assert.rejects(skills.sst_chongya.content({},null,prep),/cancelled/);assert.equal('sst_duck_creatingUse' in generated,false);
console.log('Aino: current-turn discard pool, click order, invalidated cards, cancellation, direct equipment use, occupied weapon replacement, destruction and two-damage AI passed (simulated).');
// A damage choice resets the next hand-payment base, but forced equipment discards still count.
context.duckTransferSource=()=>null;context.game.players=[];context.game.dead=[];
for(const equipmentCount of [0,2]){
 const d={name:'sst_zhongquanchujiya'}, others=Array.from({length:equipmentCount},(_,i)=>({name:'equip'+i}));let current=[d,...others],carry=-1;
 const next={isIn:()=>true,isMin:()=>false,canEquip:()=>true,async equip(card){carry=card.sst_duck_previousDiscard}};
 const holder={name:'other',hp:4,isIn:()=>true,getCards(zone,filter){const cards=zone==='e'?current:[];return filter?cards.filter(filter):cards},discard(cards){current=current.filter(c=>!cards.includes(c));return Object.assign(Promise.resolve(),{es:cards})},chooseCard(options){assert.equal(options.selectCard[1],1);return{async forResult(){return{control:'受到2点伤害并判定',cards:[]}}}},async damage(n){assert.equal(n,2)},judge(){return{async forResult(){return{color:'red'}}}},getNext:()=>next};
 await weapon.onEquip({card:{cards:[d]},getParent:()=>null},null,holder);
 assert.equal(carry,equipmentCount);assert.equal(d.sst_duck_previousDiscard,undefined);
}
console.log('Duck chain: damage-only passes zero; actual forced equipment losses are counted and transfer metadata is cleaned.');

// Human target-first selection and live progress, with AI card-first preserved.
const move=skills.sst_chongya.subSkill.move;
const label={textContent:""};
context.ui.selected.cards=[];context.ui.selected.targets=[];
context._status.event={player:ai,isMine:()=>true,skillDialog:{querySelector:()=>label}};
assert.equal(move.filterCard(hand[0],ai),false);
move.selectCard();assert.match(label.textContent,/请选择一名其他角色/);
context.ui.selected.targets=[{}];move.selectCard();assert.match(label.textContent,/0\/1/);
assert.equal(move.filterCard(hand[0],ai),true);
context.ui.selected.cards=[hand[0]];move.selectCard();assert.match(label.textContent,/1\/1/);
assert.equal(move.filterOk(),true);
let cleared=false;hand[0].classList={remove:()=>{cleared=true}};
context.ui.selected.targets=[];move.selectCard();assert.equal(cleared,true);assert.equal(context.ui.selected.cards.length,0);assert.equal(move.filterOk(),false);
context._status.event.isMine=()=>false;assert.equal(move.filterCard(hand[0],ai),true);
console.log("Aino target-first selection and prompt progress passed (simulated).");
