import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const status={},lib={},get={distance:(a,b)=>(b.seat-a.seat+8)%8},game={addVideo(){},trySkillAudio(){}};
const engine=readFileSync(new URL('../../../noname/library/index.js',import.meta.url),'utf8');
const comparator=engine.match(/seat: (function\(a, b\) \{[\s\S]*?\n    \}),\r?\n    position:/)[1];
lib.sort={seat:new Function('lib','_status','game','get',`return (${comparator})`)(lib,status,game,get)};
const polyfill=readFileSync(new URL('../../../noname/init/polyfill.js',import.meta.url),'utf8');
const start=polyfill.indexOf('Object.defineProperty(Array.prototype, "sortBySeat",');
const end=polyfill.indexOf('Object.defineProperty(Array.prototype,',start+1);
new Function('lib',polyfill.slice(start,end))(lib);
const source=readFileSync(new URL('../character/skills/furina.js',import.meta.url),'utf8');
const skills=new Function('game','get','_status','setHuanyanEffect',source.replace(/^import .*;\r?\n/gm,'').replace('export default','return'))(game,get,status,()=>{});
let draws=[];
const players=Array.from({length:8},(_,i)=>({seat:i+1,alive:true,storage:{},isIn(){return this.alive},async draw(n){draws.push([this.seat,n]);}}));
const owner=players[3];game.me=owner;
owner.storage.sst_huanyan_targets=[players[0],players[2],players[7],players[5]];
status.currentPhase=owner;
await skills.sst_shanyao.content({}, {name:'recover'},owner);
assert.deepEqual(draws,[[4,2],[6,2],[8,2],[1,2],[3,2]]);
assert.deepEqual(owner.storage.sst_huanyan_targets.map(p=>p.seat),[1,3,8,6]);
draws=[];status.currentPhase=players[6];owner.storage.sst_zhongyu_state='success';
await skills.sst_shanyao.content({}, {name:'recover'},owner);
assert.deepEqual(draws,[[4,3],[8,3],[1,3],[3,3],[6,3]]);
draws=[];delete status.currentPhase;players[7].alive=false;
await skills.sst_shanyao.content({}, {name:'damage'},owner);
assert.deepEqual(draws,[[4,2],[6,2],[1,2],[3,2]]);
console.log('欢宴顺序检查通过：本地引擎排序、乱序选择、跨座次起点、回合外回退、离场排除及成功后摸牌数');

const voices=[];game.trySkillAudio=(id)=>voices.push(id);
delete owner.storage.sst_zhongyu_state;
for(const name of ['loseHp','damage','recover']) await skills.sst_shanyao.content({}, {name},owner);
owner.storage.sst_zhongyu_state='success';
for(const name of ['loseHp','damage','recover']) await skills.sst_shanyao.content({}, {name},owner);
assert.deepEqual(voices,['sst_shanyao_loss','sst_shanyao_loss','sst_shanyao_heal','sst_shanyao_loss_success','sst_shanyao_loss_success','sst_shanyao_heal_success']);
assert.equal(skills.sst_shanyao.audio,false);
console.log('PASS: Furina loss/damage/heal audio routing before and after success');

assert(skills.sst_zhongyu.group.includes('sst_zhongyu_guard'));
const guard=skills.sst_zhongyu.subSkill.guard;
assert.equal(guard.trigger.player,'damageBegin4');assert.equal(guard.locked,false);
for(const state of [undefined,'success','failure']) {
 owner.storage.sst_zhongyu_state=state;
 for(const num of [0,1,2,3]) {
  let prevented=false;const damage={num,cancel(){prevented=true;}};
  assert.equal(guard.filter(damage,owner),!state&&num>1);
  await guard.content({},damage,owner);
  assert.equal(prevented,!state&&num>1);
 }
}
get.tag=card=>card.damage;get.event=()=>({});
owner.storage.sst_zhongyu_state=undefined;
assert.equal(skills.sst_zhongyu.ai.effect.target({damage:2},{},owner),'zeroplayertarget');
assert.equal(skills.sst_zhongyu.ai.effect.target({damage:1},{},owner),undefined);
owner.storage.sst_zhongyu_state='success';assert.equal(skills.sst_zhongyu.ai.effect.target({damage:2},{},owner),undefined);
console.log('PASS: grouped guard, damage thresholds, both resolved states and AI');

const expire=skills.sst_huanyan.subSkill.expire;
assert.ok(expire.trigger.player.includes('phaseBegin'));
assert.ok(!expire.trigger.player.includes('phaseZhunbeiBegin'));
owner.storage.sst_huanyan_targets=[players[0]];
owner.unmarkSkill=()=>{};owner.dataset={position:'0'};
game.broadcastAll=()=>{};
await expire.content({}, {name:'phase'},owner);
assert.equal(owner.storage.sst_huanyan_targets,undefined);
draws=[];
await skills.sst_shanyao.content({}, {name:'recover'},owner);
assert.deepEqual(draws,[[4,3]],'回合开始清除后，准备阶段回复仅自己摸牌');
console.log('PASS Furina: Huanyan expires at phaseBegin before preparation and clears shared draw');
