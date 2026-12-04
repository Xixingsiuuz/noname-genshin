import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as clues from "../character/skills/heizou-clues.js";
import {chooseClueAnswer} from "../ui/heizou-clues.js";
const { sampleQuestion, faceKey, shuffle } = clues;
let seed = 42;
const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const card = (name, number, suit = "spade", position = "c") => ({ name, number, suit, position, physical: true });
const sha1=card("sha",1),sha2=card("sha",2),shan=card("shan",2),wx=card("wuxie",13,"club"),peach=card("tao",6,"heart"),sword=card("cixiong",2),wx2=card("wuxie",12,"diamond");
const all=[sha1,sha2,shan,wx,peach,sword,wx2,card("jiu",3),card("tao",3),card("shan",3),card("sha",4)];
// True card weighting is per physical entity, not name; singleton positives cannot be distractors.
const counts={};
for(let i=0;i<18000;i++){
  const q=sampleQuestion(1,all,[sha1,sha2,shan,wx],random);
  assert.equal(q.options.length,3);assert.equal(new Set(q.options.map(c=>c.name)).size,3);
  assert.equal(q.options.filter(q.correct).length,1);
  const right=q.options.find(q.correct);counts[right.name]=(counts[right.name]||0)+1;
}
assert(Math.abs(counts.sha/18000-0.5)<0.02);assert(Math.abs(counts.shan/18000-0.25)<0.02);
for(let i=0;i<300;i++){
  const q=sampleQuestion(1,all,[peach,sword],random);
  if(q.options.find(q.correct)===peach)assert(!q.options.includes(sword));
}
// False names are uniform regardless of the number of physical Sha.
const large=[card("true",1),...Array.from({length:80},(_,i)=>card("sha",i+1)),card("shan",1),card("tao",1)];
let shaDistractors=0;
for(let i=0;i<15000;i++)shaDistractors+=sampleQuestion(1,large,[large[0]],random).options.some(c=>c.name==="sha");
assert(Math.abs(shaDistractors/15000-2/3)<0.02);
for(const kind of [2,3,4,5]){
  const q=sampleQuestion(kind,all,[],random);assert(q.negative);assert(q.options.every(q.correct));
}
for(const kind of [3,4,5]){
  const q=sampleQuestion(kind,all,all.slice(0,8),random);assert(q.negative);assert.equal(q.options.filter(q.correct).length,1);
}
const marginal=sampleQuestion(1,[sha1,shan,peach],[sha1,shan],()=>0);
assert.equal(marginal.options.filter(marginal.correct).length,2);
const duplicateFace={...sha1};
assert.equal(sampleQuestion(1,[sha1,duplicateFace,shan,peach],[sha1],random).options.filter(c=>c.name==="sha").length,1);
const questionCounts=Array(6).fill(0);
for(let i=0;i<12000;i++)for(const k of shuffle([1,2,3,4,5,6],random).slice(0,3))questionCounts[k-1]++;
assert(questionCounts.every(n=>Math.abs(n/12000-0.5)<0.025));

let live=[],audio=[],gains=[],logs=[],answers=0,wrongAt=0,moveOnFinish=null;
const ui={cardPile:{childNodes:[]},discardPile:{childNodes:[]},selected:{targets:[]},create:{dialog(...args){return Object.assign(args,{classList:{add(){}},close(){}})}}};
const status={};
const game={players:live,dead:[],trySkillAudio(id){audio.push(id)},log(...args){logs.push(args)}};
const nativeGame=readFileSync(new URL("../../../noname/game/index.js",import.meta.url),"utf8");
const hasPlayer=nativeGame.slice(nativeGame.indexOf("  hasPlayer(func, includeOut) {"),nativeGame.indexOf("  /**",nativeGame.indexOf("  hasPlayer(func, includeOut) {")));
game.hasPlayer=new Function("game",`return ({${hasPlayer}}).hasPlayer`)(game);
const get={itemtype:c=>c?.physical?"card":null,type2:c=>["wuxie","lebu"].includes(c.name)?"trick":"basic",position:c=>c.position,owner:c=>c.owner,suit:c=>c.suit,translation:()=>"角色",cnNumber:String,attitude:(p,t)=>t.attitude??-5,value:()=>5,effect:()=>-4};
const lib={filter:{canBeDiscarded:c=>!c.protected}};
lib.suits=["spade","heart","club","diamond"];
game.checkMod=(...args)=>args[args.length-2]==="suit"?(args[0].suitOverride||args[1]):args[2];
const nativeGet=readFileSync(new URL("../../../noname/get/index.js",import.meta.url),"utf8");
const suitMethod=nativeGet.slice(nativeGet.indexOf("  suit(card, player) {"),nativeGet.indexOf("  /**",nativeGet.indexOf("  suit(card, player) {")));
get.suit=new Function("get","game","lib",`return ({${suitMethod}}).suit`)(get,game,lib);
const source=readFileSync(new URL("../character/skills/heizou.js",import.meta.url),"utf8").replace(/^import .*;\r?\n/gm,"").replaceAll("export function ","function ").replace("export default","const skills =");
// Fix the quiz order to 2/3/4 for stop tests; type 6 can legitimately have all true
// options if its only false name equals the sampled true name. Sampling is tested above.
const runtime=new Function("lib","game","get","ui","_status","chooseClueAnswer",...Object.keys(clues),source+";return {skills,makeQuestion,responseCards,obtainable,luxinScore};")(lib,game,get,ui,status,chooseClueAnswer,...Object.entries(clues).map(([key,value])=>key==="shuffle"?(items=>value(items,()=>0)):value));
const {skills}=runtime;
const chain=result=>({settings:{},isMine:()=>false,set(k,v){this.settings[k]=v;return this},async forResult(){return typeof result==="function"?result(this):result}});
const makePlayer=()=>({storage:{},cards:[],records:{},isIn:()=>true,isOut:()=>false,getCards(pos,filter){return this.cards.filter(c=>pos.includes(c.position)&&(!filter||filter(c)))},countCards(pos){return this.getCards(pos).length},getAllHistory(type){return this.records[type]||[]},logSkill(id){if(id==="sst_luxin")audio.push(id)}});
const player=makePlayer(),target=makePlayer();game.players=[player,target];
assert.throws(()=>game.hasPlayer(),TypeError);assert(game.hasPlayer(p=>p===target));
const phase1={name:"phaseUse"};const use={name:"useCard",getParent(name,forced){assert.equal(name,"phaseUse");return phase1}};status.currentPhase=player;
player.chooseTarget=()=>chain({bool:true,targets:[target]});
player.chooseButton=dialog=>chain(()=>{
  answers++;assert.equal(gains.length,0,"no gain before entire quiz ends");
  const prompt=dialog[0],maps=dialog[1][0];
  assert(!prompt.includes("该角色"));assert(prompt.includes('<span class="greentext">'));assert(!/[()]/.test(prompt));
  const kind=prompt.includes("起始")?1:prompt.includes("手牌")?2:prompt.includes("使用")?3:prompt.includes("弃置")?4:prompt.includes("响应")?5:6;
  const q=runtime.makeQuestion(kind,target);
  // Build truth from the complete condition, independent of the resampled options.
  const known=kind===1?target._start_cards:kind===2?target.getCards("h"):kind===3?(target.records.useCard||[]).flatMap(e=>e.cards):kind===4?(target.records.lose||[]).flatMap(e=>e.cards):kind===5?runtime.responseCards(target):ui.cardPile.childNodes;
  const truth=new Set(known.map(faceKey));
  const valid=map=>{const positive=truth.has(JSON.stringify([map[2],map[0],map[1],map[3]||""]));return q.negative?!positive:positive};
  const chosen=maps.find(map=>wrongAt===answers?!valid(map):valid(map));
  assert(chosen,"quiz must have a matching test answer");
  if(moveOnFinish&&answers===3)moveOnFinish(chosen);
  return {bool:true,links:[chosen]};
});
player.gain=cards=>{gains.push(cards);for(const c of cards){c.owner=player;c.position="h"}return Object.assign(Promise.resolve(),{getg:p=>p===player?cards.slice():[]})};
function reset(){
  audio=[];gains=[];logs=[];answers=0;wrongAt=0;moveOnFinish=null;player.storage={};player.sst_kanpo_phase=null;target.cards=[];
  for(const c of all){c.position="c";c.owner=null}ui.cardPile.childNodes=all.slice();ui.discardPile.childNodes=[];
  target._start_cards=[sha1,peach];target.records={useCard:[{cards:[sha1]}],lose:[{type:"discard",cards:[peach]}],respond:[{respondTo:[player,wx]}]};
  // Hand and starting questions remain genuinely mixed.
  target.cards=[sha1];sha1.position="h";sha1.owner=target;ui.cardPile.childNodes=all.filter(c=>c!==sha1);
  status.sst_kanpo_pool=all.slice();
}
reset();
// Dispatch only a recorder reached from the registered owning skill's group.
assert.equal(skills.sst_kanpo.group,"sst_kanpo_pool");
const recorder=skills.sst_kanpo.subSkill.pool;
assert(recorder.trigger.global.includes("gameDrawAfter"));await recorder.content({triggername:"gameDrawAfter"},{name:"gameDraw"});
assert(status.sst_kanpo_pool.includes(sha1));
assert(skills.sst_kanpo.filter(phase1,player));await skills.sst_kanpo.content({},phase1,player);
assert.equal(answers,3);assert.equal(gains.length,1);assert.equal(player.storage.sst_kanpo_count,3);
assert.deepEqual(logs.find(args=>args.includes("#g【勘破】")).at(-1),gains[0],"pause history contains all actual gained cards");
assert(audio.includes("sst_kanpo_start_voice")&&audio.includes("sst_kanpo_success_voice"));assert(!audio.includes("sst_kanpo_failure_voice"));
reset();wrongAt=2;await skills.sst_kanpo.content({},phase1,player);assert.equal(answers,2);assert.equal(gains.length,1);assert.equal(player.storage.sst_kanpo_count,1);assert(audio.includes("sst_kanpo_failure_voice"));
reset();wrongAt=1;await skills.sst_kanpo.content({},phase1,player);assert.equal(answers,1);assert.equal(gains.length,0);assert.equal(player.storage.sst_kanpo_count,0);
reset();player.chooseTarget=()=>chain({bool:false});await skills.sst_kanpo.content({},phase1,player);assert.equal(audio.length,0);assert.equal(answers,0);player.chooseTarget=()=>chain({bool:true,targets:[target]});
reset();moveOnFinish=()=>{for(const c of all)c.position="o"};await skills.sst_kanpo.content({},phase1,player);assert.equal(player.storage.sst_kanpo_count,3);assert.equal(gains.length,0,"unavailable successes still count");assert(!logs.some(args=>args.includes("#g【勘破】")),"no false gained-card record");
reset();const equip=card("armor",5);target.records.respond=[{respondTo:[player,wx]},{respondTo:[player,{name:"sha",cards:[sha2]}]},{respondTo:[player,{name:"sha",cards:[equip]}]}];
assert.deepEqual(runtime.responseCards(target),[wx,sha2,equip]);
for(let i=0;i<100;i++)assert(runtime.makeQuestion(5,target).options.every(c=>c.name==="sha"||get.type2(c)==="trick"));
for(const pos of ["c","d"]){wx.position=pos;assert(runtime.obtainable(wx,player))}
for(const pos of ["o",null]){wx.position=pos;assert(!runtime.obtainable(wx,player))}
wx.position="h";wx.owner=player;player.cards=[wx];assert(!runtime.obtainable(wx,player));
wx.owner=target;target.cards=[wx];assert(runtime.obtainable(wx,player));
reset();
// Native useCard timing, one default use, then four uses after three successes.
assert(skills.sst_luxin.filter(use,player));
const h=card("shan",7,"heart","h"),e=card("armor",8,"heart","e"),j=card("lebu",9,"heart","j"),protectedCard=card("tao",10,"heart","h"),other=card("sha",11,"club","h");protectedCard.protected=true;
target.cards=[h,e,j,protectedCard,other];for(const c of target.cards)c.owner=target;
let viewed=0,discarded=[],afterView=null,discardAI;
target.showCards=()=>assert.fail("Luxin must not reveal cards publicly");
player.viewHandcards=()=>assert.fail("no separate viewing window");
player.discardPlayerCard=()=>assert.fail("no second discarding window");
player.viewCards=async(title,cards)=>{assert(title.includes("无可弃置"));assert.deepEqual(cards,[h,protectedCard,other]);viewed++};
game.addCardKnower=(cards,knower)=>{assert.equal(knower,player);assert.deepEqual(cards,[h,protectedCard,other]);viewed++};
let handWindows=0;
player.chooseButton=(dialog,forced)=>{
  handWindows++;assert.equal(forced,true);assert.deepEqual(dialog[1],[target.getCards("h"),"card"],"same window displays all hand cards including protected ones");
  return chain(event=>{
    const settings=event.settings;assert.equal(settings.sstLuxinHand,true);assert.deepEqual(settings.selectButton,[0,1]);
    assert(!settings.filterButton({link:protectedCard}));assert(!settings.filterButton({link:e}));
    ui.selected.buttons=[];assert(!settings.filterOk());discardAI=settings.ai;afterView?.();
    const legal=target.getCards("h").filter(c=>settings.filterButton({link:c}));
    if(!legal.length)return {bool:false};
    ui.selected.buttons=[{link:legal[0]}];assert(settings.filterOk());
    return {bool:true,links:[legal[0]]};
  });
};
target.discard=cards=>{discarded=cards;return {set(k,v){assert.equal(k,"discarder");assert.equal(v,player);return Promise.resolve()}}};
use.card=card("sha",4,"club");
await skills.sst_luxin.content({},use,player);assert.equal(viewed,1);assert.equal(handWindows,1);assert.deepEqual(discarded,[h],"any hand card regardless of used-card suit; no equipment/judgement");assert(!skills.sst_luxin.filter(use,player));
player.storage.sst_luxin_count=0;use.card={name:"sha",cards:[]};
await skills.sst_luxin.content({},use,player);assert.deepEqual(discarded,[h],"suitless use still permits discarding any hand card");
player.storage.sst_luxin_count=0;discarded=[];afterView=()=>{h.protected=true;other.protected=true};
await skills.sst_luxin.content({},use,player);assert.equal(discarded.length,0,"recheck hand discardability after viewing");assert.equal(player.storage.sst_luxin_count,1);afterView=null;h.protected=false;other.protected=false;
player.storage.sst_luxin_count=0;const viewedBefore=viewed,audioBefore=audio.length;player.chooseTarget=()=>chain({bool:false});
await skills.sst_luxin.content({},use,player);assert.equal(viewed,viewedBefore);assert.equal(audio.length,audioBefore);assert.equal(player.storage.sst_luxin_count,0);
player.chooseTarget=()=>chain({bool:true,targets:[target]});
player.storage.sst_kanpo_count=3;assert(skills.sst_luxin.filter(use,player));player.storage.sst_luxin_count=4;assert(!skills.sst_luxin.filter(use,player));
const phase2={name:"phaseUse"};const nextUse={name:"useCard",getParent:()=>phase2};assert(skills.sst_luxin.filter(nextUse,player));assert.equal(player.storage.sst_kanpo_count,0);assert.equal(player.storage.sst_luxin_count,0);
assert(!skills.sst_luxin.filter({name:"useCard",getParent:()=>undefined},player));
target.attitude=-5;assert(runtime.luxinScore(player,target)>0);assert(discardAI({link:h})>0);
target.attitude=5;assert(runtime.luxinScore(player,target)<0);assert(discardAI({link:h})<0);
target.cards=[h,j];get.effect=()=>-100;assert(runtime.luxinScore(player,target)<0,"friendly judgement is no longer discardable by Luxin");
console.log("PASS Heizou: sampling, quiz stop/batch gain, response originals, phase quotas, private full-hand view, exactly one hand discard, suitless use, no public reveal, cancellation and revised AI.");
