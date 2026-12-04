import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const ui={discardPile:{},selected:{buttons:[],targets:[]}};
const status={};let moves=[],voices=[],config,reply;
const game={players:[],dead:[],getGlobalHistory:key=>{assert.equal(key,'cardMove');return moves;},hasNature:e=>!!e.nature,filterPlayer:()=>game.players,trySkillAudio:id=>voices.push(id)};
const get={position:c=>c.pos,suit:c=>c.suit,attitude:(p,t)=>t.enemy?-5:5,value:c=>c.value||2};
const lib={filter:{cardDiscardable:(c,t,skill)=>{assert.equal(skill,'sst_pixie');return !c.protected;}}};
const skills=Function('lib','game','get','ui','_status',read('character/skills/lanyan.js').replace(/^\uFEFF/,'').replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function').replace('export default','return'))(lib,game,get,ui,status);
const a={suit:'heart',pos:'d'},b={suit:'heart',pos:'d'},c={suit:'spade',pos:'d'},d={suit:'heart',pos:'h'};
moves=[{name:'cardsDiscard',cards:[a,c,d]},{name:'lose',position:ui.discardPile,cards:[b,a]},{name:'gain',cards:[d]}];
const owner={storage:{},isIn:()=>true,logSkill(){},chooseButtonTarget(c){config=c;return {forResult:async()=>reply};},removeGaintag(){}};
const target={storage:{},hand:[],enemy:false,isIn:()=>true,countCards:()=>0,getCards(){return this.hand;},async gain(cards){this.hand.push(...cards);for(const c of cards)c.pos='h';},addGaintag(){},removeGaintag(tag,cards){this.removed=cards;}};
game.players=[owner,target];
// 从实际触发器配置派发，不能仅直接调用 filter 掩盖全局时机错误。
const atTurnEnd = actor => {
  const trigger = skills.sst_yinling.trigger;
  return (trigger.global === "phaseEnd" || trigger.player === "phaseEnd" && actor === owner)
    && skills.sst_yinling.filter({ name: "phase", player: actor }, owner);
};
assert(atTurnEnd(owner), '蓝砚自己回合结束且有同花色牌时可发动');
assert(!atTurnEnd(target), '其他角色回合结束时不能发动银翎');
const savedMoves = moves;
moves = [{ name: "cardsDiscard", cards: [a, c] }];
assert(!atTurnEnd(owner), '自己回合结束仍须满足同花色牌条件');
moves = savedMoves;
assert(skills.sst_yinling.filter());
reply={bool:false};await skills.sst_yinling.content({}, {}, owner);assert.equal(voices.length,0);assert(!owner.storage.sst_yinling_records);
ui.selected.targets=[target];ui.selected.buttons=[];assert(config.filterTarget(null,owner,target));assert(!config.filterOk());
ui.selected.buttons=[{link:a}];assert(config.filterButton({link:b}));assert(!config.filterButton({link:c}));assert(!config.filterOk());
ui.selected.buttons.push({link:b});assert(config.filterOk());ui.selected.targets=[];assert(!config.filterOk());
ui.selected.targets=[owner];assert(config.filterOk(),'可交给自己');ui.selected.targets=[target];
reply={bool:true,links:[a,b],targets:[target]};await skills.sst_yinling.content({}, {}, owner);
assert.equal(voices.at(-1),'sst_yinling_give_voice');assert.equal(target.hand.length,2);
const draw=skills.sst_yinling.subSkill.draw;
assert(draw.filter({player:target,cards:[a,b]},owner));assert(draw.filter({player:owner,cards:[a]},owner),'转手后其他角色也触发');assert(!draw.filter({player:target,cards:[c]},owner));
assert.equal(draw.trigger.global.join(','),'useCard,respond');
const pixie=skills.sst_pixie;
assert(pixie.locked);let cancelled=false,paid=0;
target.chooseCard=()=>({set(){return this;},forResult:async()=>({bool:true,cards:[a]})});
target.discard=async card=>{paid++;target.hand=target.hand.filter(c=>c!==card);card.pos='d';};
const damage={num:1,nature:'fire',player:target,cancel(){cancelled=true;}};
assert(pixie.filter(damage,owner));assert(!pixie.filter({...damage,nature:undefined},owner));
a.protected=b.protected=true;assert(!pixie.filter(damage,owner));a.protected=b.protected=false;
await pixie.content({},damage,owner);assert(cancelled);assert.equal(paid,1);assert.equal(voices.at(-1),'sst_pixie_voice');
// 素材失效不能换另一张或防伤。
cancelled=false;target.chooseCard=()=>({set(){return this;},forResult:async()=>({bool:true,cards:[a]})});await pixie.content({},damage,owner);assert(!cancelled);assert.equal(paid,1);
assert(!skills.sst_yinling.group.includes('sst_yinling_return'));
assert.equal(skills.sst_yinling.subSkill.expire.trigger.player,'phaseBegin');
await skills.sst_yinling.subSkill.expire.content({}, {}, owner);assert(!draw.filter({cards:[b]},owner));assert(!pixie.filter(damage,owner));assert(target.removed.includes(b));
// 最终确认时弃牌已被移走，整次交牌取消，不换素材也不播音。
a.pos=b.pos='d';reply={bool:true,links:[a,b],targets:[target]};owner.chooseButtonTarget=c=>({forResult:async()=>{b.pos='h';return reply;}});const n=voices.length;await skills.sst_yinling.content({}, {}, owner);assert.equal(voices.length,n);
console.log('蓝砚规则与AI选择模拟检查通过：弃牌快照、联合选择、自己/友敌目标、转手翎、辟邪足额弃牌、失效素材、到期清理。');
// 按实际选牌回调检查敌友与当前状态，而非仅核对固定评分。
a.pos=b.pos='d';target.hand=[];owner.chooseButtonTarget=c=>{config=c;return {forResult:async()=>({bool:false})};};
await skills.sst_yinling.content({}, {}, owner);
ui.selected.buttons=[{link:a},{link:b}];ui.selected.targets=[];
target.enemy=false;assert(config.ai2(target)>0);target.enemy=true;assert(config.ai2(target)<0);
ui.selected.buttons=[];ui.selected.targets=[target];assert.equal(config.ai1({link:a}),0,'敌方目标不主动送资源');
target.enemy=false;assert(config.ai1({link:a})>0,'友方优先高收益同花色牌');
b.pos='h';assert.equal(config.ai1({link:a}),0,'唯一同花色搭档被移走后不选孤牌');
assert.equal(config.manualConfirm,true);assert.equal(config.fanPairedConfirm,true);
assert.equal(config.forced,false);assert.equal(config.filterOk(),false);
console.log('蓝砚AI回归通过：友敌变化、搭档牌失效、联合选择取消与手动确认配置。');
// 弃置被拦截时不能免费防伤。
owner.storage.sst_yinling_records=[{cards:[a,b]}];target.hand=[a];a.pos='h';a.protected=false;
target.chooseCard=()=>({set(){return this;},forResult:async()=>({bool:true,cards:[a]})});target.discard=async()=>{};
cancelled=false;const before=voices.length;await pixie.content({},damage,owner);assert(!cancelled);assert.equal(voices.length,before);
