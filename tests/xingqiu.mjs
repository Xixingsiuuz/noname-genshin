import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get={distance:(p,t)=>t.distance??1,attitude:(p,t)=>t.att??1,type:c=>c.type,value:c=>c.value??3};
const skills=new Function('get',readFileSync('character/skills/xingqiu.js','utf8').replace(/^import .*;\r?\n/,'').replace('export default','return'))(get);
let cards=[],draws=0,gives=0,shows=0,uses=0;
const card={type:'equip'};
const target={isIn:()=>true,draw:async()=>draws++,getCards:()=>cards,chooseUseTarget:async c=>{assert.equal(c,card);uses++}};
const player={isIn:()=>true,countCards:()=>1,getCards:()=>[card],chooseCard:()=>({set(){return this},forResult:async()=>({cards:[card]})}),showCards:async()=>shows++,give:async(c,t)=>{cards.push(c);gives++}};
assert(skills.sst_kaikang.filter({card:{name:'sha'},player:target},player));target.distance=2;assert(!skills.sst_kaikang.filter({card:{name:'sha'},player:target},player));target.distance=1;
await skills.sst_kaikang.content({}, {player:target},player);assert.deepEqual([draws,gives,shows,uses],[1,1,1,1]);
assert.equal(skills.sst_kaikang.trigger.global,'useCardToPlayer');
for(const n of [0,3,4,6])assert.equal(skills.sst_yulian.filter({}, {countCards:()=>n}),n<4);
let fill;await skills.sst_yulian.content({}, {},{drawTo:async n=>fill=n});assert.equal(fill,4);
console.log('Xingqiu range, give/reveal/equip and refill simulation passed');

// 自己出杀：摸牌后不得再选牌、展示、交牌或使用装备。
for(const handCount of [0,1,4]) {
 let selfDraws=0;
 const forbidden=()=>{throw new Error("Self benefit must stop after drawing");};
 const self={isIn:()=>true,draw:async()=>selfDraws++,countCards:()=>handCount,
 chooseCard:forbidden,showCards:forbidden,give:forbidden,chooseUseTarget:forbidden};
 assert.equal(skills.sst_kaikang.check({player:self},self),true);
 await skills.sst_kaikang.content({}, {player:self},self);
 assert.equal(selfDraws,1);
}
console.log('Self attacker draws only; no selection, reveal, transfer or equipment use');

// 距离具有方向性：目标的防御马影响行秋至出杀者，反向距离不能替代。
const owner={},attacker={isIn:()=>true};
get.distance=(from,to)=>from===owner&&to===attacker?2:1;
assert.equal(skills.sst_kaikang.filter({card:{name:'sha'},player:attacker},owner),false);
get.distance=(from,to)=>from===owner&&to===attacker?1:2;
assert.equal(skills.sst_kaikang.filter({card:{name:'sha'},player:attacker},owner),true);
assert.equal(skills.sst_kaikang.check({player:{att:-1}},player),false);
assert.equal(skills.sst_kaikang.check({player:{att:1}},player),true);
console.log('Directed distance and ally/enemy decisions passed');

// Verify native stage order and dispatch only the skill's mounted stage.
const native=readFileSync('../../noname/library/element/content.js','utf8');
assert(native.indexOf('event._triggerTo("useCardToPlayer",')<native.indexOf('event._triggerTo("useCardToPlayered",'));
let activations=0;
get.distance=()=>1;
for(const stage of ['useCardToPlayer','useCardToPlayered']) {
 if(skills.sst_kaikang.trigger.global===stage&&skills.sst_kaikang.filter({card:{name:'sha'},player:target},player))activations++;
}
assert.equal(activations,1);
// Multiple target dispatches each qualify; no unique-target restriction.
for(const recipient of [{},{}])assert(skills.sst_kaikang.filter({card:{name:'sha'},player:target,target:recipient},player));
assert.equal(skills.sst_yulian.trigger.global,'phaseEnd');
console.log('Native stage ordering and per-target eligibility passed (simulation).');
