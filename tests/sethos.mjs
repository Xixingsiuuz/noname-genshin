import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const status={}; const game={roundNumber:2,hasPlayer(f){assert.equal(typeof f,'function');return f(other)}};
const other={}; const get={suit:c=>c.suit,position:c=>c.pos};
const src=readFileSync(new URL('../character/skills/sethos.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function').replace('export default','return');
const skills=new Function('game','get','_status',src)(game,get,status);
const phase={sst_yinlu_suits:['heart']};let stat={sha:2};
const player={storage:{},getStat:()=>stat,getHistory:()=>[{card:{suit:'spade'}}],countDiscardableCards:()=>3,hasHistory:(type,f)=>damage.some(f)};
let damage=[];phase.player=player;status.currentPhase=player; status.event={getParent:name=>name==='phase'?phase:{player}};
assert.equal(skills.sst_yinlu_effect.mod.cardUsable({suit:'heart'},player),Infinity);
assert.equal(skills.sst_yinlu_effect.mod.cardUsable({suit:'spade'},player),undefined);
const use={addCount:true,card:{name:'sha',suit:'heart'}};
await skills.sst_yinlu_effect.content({},use,player);assert.equal(use.addCount,false);assert.equal(stat.sha,1);
await skills.sst_yinlu_effect.content({},use,player);assert.equal(stat.sha,1);
status.currentPhase=other;assert.equal(skills.sst_yinlu_effect.mod.cardUsable({suit:'heart'},player),undefined);
const material={pos:'o'};const used={name:'useCard',player,card:{name:'sha'},cards:[material]};const ordering={name:'orderingDiscard',relatedEvent:used};const discard={cards:[material],getParent:()=>ordering};
assert(!skills.sst_guixian.filter(discard,player));material.pos='d';assert(skills.sst_guixian.filter(discard,player));
damage=[{card:used.card}];assert(!skills.sst_guixian.filter(discard,player));damage=[];
material.pos='h';assert(!skills.sst_guixian.filter(discard,player));
const target={isIn:()=>true,getHistory:player.getHistory};assert(skills.sst_yinlu.filter({player:target},player));player.storage.sst_yinlu_round=2;assert(!skills.sst_yinlu.filter({player:target},player));
console.log('sethos: suit exemption, counter refund, phase ownership, actual discard timing, damage and round limit passed (simulation)');
// The marker starts with its own extra turn, shows its immutable suit snapshot,
// and uses native skill removal for end-of-turn/unmark/storage cleanup.
const effect=skills.sst_yinlu_effect;
assert(effect.group.includes('sst_yinlu_effect_start'));
assert.equal(effect.marktext,'路');assert.equal(effect.onremove,true);
assert(!effect.subSkill.start.filter({}));
const extra={sst_yinlu_suits:['heart','club']};
let marks=0,syncs=0,unmarks=0,removed='';
const marked={storage:{},unmarkSkill(id){assert.equal(id,'sst_yinlu_effect');unmarks++},syncStorage(id){assert.equal(id,'sst_yinlu_effect');syncs++},markSkill(id){assert.equal(id,'sst_yinlu_effect');marks++},removeSkill(id){removed=id}};
get.translation=suit=>({heart:'红桃',club:'梅花',spade:'黑桃',diamond:'方块'})[suit];
assert(effect.subSkill.start.filter(extra));
await effect.subSkill.start.content({},extra,marked);
assert.equal(marks,1);assert.equal(syncs,1);
assert.deepEqual(marked.storage.sst_yinlu_effect,['heart','club']);
extra.sst_yinlu_suits.push('spade');
const tip=effect.intro.content(marked.storage.sst_yinlu_effect);
assert(tip.includes('红桃、梅花'));assert(!tip.includes('黑桃'));
assert(effect.subSkill.clear.filter(extra));
await effect.subSkill.clear.content({},extra,marked);assert.equal(removed,'sst_yinlu_effect');
console.log('sethos: 路 marker lifecycle and suit tooltip simulation passed');

await effect.subSkill.start.content({}, {sst_yinlu_suits:[]}, marked);
assert.equal(marks,1);assert.equal(unmarks,1);
assert.deepEqual(marked.storage.sst_yinlu_effect,[]);
assert(effect.subSkill.clear.filter({sst_yinlu_suits:[]}));
console.log('sethos: no 路 marker for empty exemption suits passed');

// The last normal turn survives intervening extra turns, including an empty normal turn.
const normalPlayer={storage:{},getHistory:()=>[{card:{suit:'club'}}]};
assert(skills.sst_yinlu_normal_record.filter({player:normalPlayer}));
assert(!skills.sst_yinlu_normal_record.filter({player:normalPlayer,skill:'other_extra'}));
await skills.sst_yinlu_normal_record.content({}, {player:normalPlayer});
assert.deepEqual(normalPlayer.storage.sst_yinlu_normal_suits,['club']);
normalPlayer.getHistory=()=>[{card:{suit:'heart'}}];
const candidate={...normalPlayer,isIn:()=>true};
const payer={storage:{},countDiscardableCards:()=>3};
assert(skills.sst_yinlu.filter({player:candidate,skill:'other_extra'},payer));
normalPlayer.getHistory=()=>[];
await skills.sst_yinlu_normal_record.content({}, {player:normalPlayer});
assert.deepEqual(normalPlayer.storage.sst_yinlu_normal_suits,[]);
// Exemption covers non-play phases inside the granted turn, but not another player's turn.
status.currentPhase=player;status.event={getParent:name=>name==='phase'?phase:null};
assert.equal(skills.sst_yinlu_effect.mod.cardUsable({suit:'heart'},player),Infinity);
console.log('Normal-turn snapshot and whole-extra-turn exemption passed.');
