import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
let history=[],draw=0,hurt=0,audio=[];
const game={getGlobalHistory(key,fn){assert.equal(key,'everything');return history.filter(fn)},trySkillAudio(id){audio.push(id)}};
const get={suit:c=>c.suit,value:()=>3};
const source=readFileSync('character/skills/bennett.js','utf8').replace(/^import .*;\r?\n/,'').replaceAll('export function','function').replace('export default','return');
const skills=new Function('game','get','lib',source)(game,get,{});
const p={hp:4,draw:async()=>draw++,isIn:()=>true,damage:async(n,s)=>{assert.equal(s,'nosource');hurt++},chooseToDiscard:()=>({set(){return this},forResult:async()=>({bool:false})})};
for(const suit of ['none',undefined])assert.equal(skills.sst_kaituo.filter({card:{suit}}),false);
const e={name:'useCard',card:{suit:'heart'}};history=[{name:'useCard',card:{suit:'none'}},e];await skills.sst_kaituo.content({},e,p);assert.equal(draw,1);
history.unshift({name:'useCard',card:{suit:'heart'}});await skills.sst_kaituo.content({},e,p);assert.equal(hurt,1);
assert.equal(skills.sst_recheng.usable,1);assert.equal(skills.sst_recheng.getIndex,undefined);assert(skills.sst_recheng.filter());
console.log('Bennett suit filtering, global comparison, branches and damage indexing passed');

// 分批分给多人、最后一张自动绑定、给自己、失效及异常清理。
let pool,queue,gains,dialogs,fail;
const ui={selected:{buttons:[]}};
const distributing=new Function('game','get','lib','ui',source)(game,get,{},ui);
get.cards=n=>{assert.equal(n,3);return pool};get.position=c=>c.pos;
get.attitude=(p,t)=>t.att;get.value=(c,t)=>c.value??2;
game.cardsGotoOrdering=async cards=>cards.forEach(c=>c.pos='o');
game.cardsDiscard=async cards=>cards.forEach(c=>c.pos='d');
const recipient=(name,att=5)=>({name,att,isIn:()=>true,countCards:()=>0,gain({cards,animate}){assert.equal(animate,'draw');gains.push([name,cards.map(c=>c.id)]);cards.forEach(c=>c.pos='h');return Promise.resolve()}});
const a=recipient('ally'),b=recipient('self'),enemy=recipient('enemy',-5);
const owner={...b,line(){},viewCards:async()=>{throw Error("unexpected separate viewing confirmation")},chooseButtonTarget(config){dialogs++;assert(config.forced);assert(config.allowChooseAll);assert(config.selectButton===-1||config.selectButton[0]===1);ui.selected.buttons=[{link:pool[0]}];assert(config.ai2(a)>config.ai2(enemy));if(fail)throw Error('interrupted');return {forResult:async()=>queue.shift()};},chooseTarget(){dialogs++;return {set(){return this},forResult:async()=>queue.shift()};}};
function setup(){pool=[0,1,2].map(id=>({id,pos:'c'}));history=['heart','spade','club'].map(suit=>({name:'useCard',card:{suit}}));gains=[];dialogs=0;fail=false;}
setup();queue=[{bool:true,links:[pool[0],pool[1]],targets:[a]},{bool:true,links:[pool[2]],targets:[owner]}];await distributing.sst_recheng.content({}, {},owner);assert.deepEqual(gains,[['ally',[0,1]],['self',[2]]]);assert.equal(dialogs,2);
setup();queue=[{bool:true,links:pool.slice(),targets:[owner]}];await distributing.sst_recheng.content({}, {},owner);assert.equal(dialogs,1);assert.deepEqual(gains,[['self',[0,1,2]]]);
setup();queue=[{bool:true,links:[pool[0]],targets:[{isIn:()=>false}]}];await distributing.sst_recheng.content({}, {},owner);assert.equal(gains.length,0);assert(pool.every(c=>c.pos==='d'));
setup();fail=true;await assert.rejects(distributing.sst_recheng.content({}, {},owner),/interrupted/);assert(pool.every(c=>c.pos==='d'));
console.log('Bennett distribution: split recipients, single remainder, self, AI, invalid target and exception cleanup passed');

// 当前声明使用的牌已在原生历史里；开拓排除该事件，热诚及标记包含它。
history=[{name:'useCard',card:{suit:'diamond'}}];
assert.equal(skills.sst_bennett_suits.intro.markcount(),1);
assert.match(skills.sst_bennett_suits.intro.content(),/方块/);
assert(skills.sst_kaituo.group.includes('sst_bennett_suits'));
assert(skills.sst_recheng.group.includes('sst_bennett_suits'));
const current=history[0];draw=0;await skills.sst_kaituo.content({},current,p);assert.equal(draw,1);
history.push({name:'useCard',card:{suit:'none'}});assert.equal(skills.sst_bennett_suits.intro.markcount(),1);
history.push({name:'useCard',card:{suit:'diamond'}});assert.equal(skills.sst_bennett_suits.intro.markcount(),1);
history.push({name:'useCard',card:{suit:'spade'}});assert.equal(skills.sst_bennett_suits.intro.markcount(),2);
history=[];assert.equal(skills.sst_bennett_suits.intro.markcount(),0);assert.match(skills.sst_bennett_suits.intro.content(),/无/);
console.log('Declared current card, other-card exclusion, suit mark deduplication and turn reset passed');

// 卖血决策随花色数、已用次数、体力、护甲和合法自救实时变化。
const evaluate=new Function('game','get','lib',source.replace('return {','const skillMap = {')+';return bennettDamageCost;')(game,get,{});
let used=0,rescue=false;
const aiPlayer={hp:3,hujia:0,hasSkillTag:()=>false,hasSkill:()=>true,getStat:key=>{assert.equal(key,'triggerSkill');return {sst_recheng:used}},getCards:()=>rescue?[{name:'tao'}]:[],canSaveCard:()=>rescue};
get.name=c=>c.name;
history=['spade','heart','club'].map(suit=>({name:'useCard',card:{suit}}));
assert(evaluate(aiPlayer)<0);aiPlayer.hp=2;assert(evaluate(aiPlayer)<0);
used=1;assert(evaluate(aiPlayer)>0);used=0;
aiPlayer.hp=1;assert.equal(evaluate(aiPlayer),100);rescue=true;assert(evaluate(aiPlayer)<100);
rescue=false;aiPlayer.hujia=1;assert.equal(evaluate(aiPlayer),2);
aiPlayer.hujia=0;aiPlayer.hp=3;history=[];assert(evaluate(aiPlayer)>0);
assert.equal(skills.sst_recheng.check(),true);
console.log('Bennett proactive damage AI: 3 suits, low HP, spent skill, rescue and armor passed');
