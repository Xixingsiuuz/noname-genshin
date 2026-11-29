import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
let history=[];
const game={players:[],dead:[],getGlobalHistory:()=>history};
const status={currentPhase:{}};
const source=readFileSync(new URL('../character/skills/sucrose.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/,'').replaceAll('export const ','const ').replace('export default ','const skills = ');
const {skills,neighbors,count}=new Function('game','get','lib','_status',source+';return {skills,neighbors:sucroseNeighbors,count:sucroseDamageCount};')(game,{translation:()=>"目标",cnNumber:n=>String(n)}, {},status);
const a={isIn:()=>true,getHistory:()=>[{num:1,hasNature:()=>true}]},b={isIn:()=>true,getHistory:()=>[]};
game.players=[a,b];game.dead=[];
assert.equal(count(),1);
assert.deepEqual(neighbors({getPrevious:()=>a,getNext:()=>a},b),[a]);
assert.deepEqual(neighbors({getPrevious:()=>null,getNext:()=>b},b),[b]);
const damage={name:'damage',num:1,hasNature:()=>true,player:a};
a.isLinked=()=>true;
assert.equal(skills.sst_shikong.trigger.global,"damageEnd");
assert.equal(skills.sst_huifeng.trigger.global,"damageBegin4");
const hp={num:-1,player:a,getParent:()=>damage};
assert.equal(skills.sst_shikong.subSkill.snapshot.filter(hp),true);
skills.sst_shikong.subSkill.snapshot.content({},hp);
// 扣血后原生解除连环，仍读取扣血前快照；首个受伤者已写入历史，X=1。
a.isLinked=()=>false;
assert.equal(count(),1);
assert.equal(skills.sst_shikong.filter(damage),true);
damage.sst_shikong_linked=false;
assert.equal(skills.sst_shikong.filter(damage),false);
assert.equal(skills.sst_shikong.filter({...damage,num:0}),false);
assert.equal(skills.sst_shikong.filter({...damage,hasNature:()=>false}),false);
const p={storage:{}};const e={num:1,hasNature:()=>true,player:{getPrevious:()=>a,getNext:()=>b}};
assert.equal(skills.sst_huifeng.filter(e,p),true);
p.storage={sst_huifeng_turn:status.currentPhase,sst_huifeng_history:history,sst_huifeng_used:2};
assert.equal(skills.sst_huifeng.filter(e,p),false);
history=[];assert.equal(skills.sst_huifeng.filter(e,p),true);
console.log('Sucrose simulation checks passed');

Array.prototype.sortBySeat=function(){return this;};
const actions=[];game.trySkillAudio=id=>actions.push(id);
let linkedA=true,linkedB=true;
a.isLinked=()=>linkedA;b.isLinked=()=>linkedB;
a.damage=async()=>{actions.push('damageA');linkedA=false;linkedB=false;};
b.damage=async()=>actions.push('damageB');
a.link=async()=>{actions.push('linkA');linkedA=true;};
b.link=async()=>{actions.push('linkB');linkedB=true;};
let accepted=true;
const owner={storage:{},isIn:()=>true,logSkill(){},chooseBool(){return {set(){return this;},async forResult(){return {bool:accepted};}};}};
const trig={nature:'fire',player:{getPrevious:()=>a,getNext:()=>b}};
await skills.sst_huifeng.content({},trig,owner);
assert.deepEqual(actions,['sst_huifeng_damage_voice','damageA','linkB']);
assert.equal(owner.storage.sst_huifeng_used,1);
accepted=false;await skills.sst_huifeng.content({},trig,owner);
assert.equal(owner.storage.sst_huifeng_used,1);
accepted=true;await skills.sst_huifeng.content({},trig,owner);
assert.equal(owner.storage.sst_huifeng_used,2);
const before=actions.length;await skills.sst_huifeng.content({},trig,owner);
assert.equal(actions.length,before);
delete Array.prototype.sortBySeat;
console.log('New Huifeng: live state, cancellation, two-use cap and single voice passed');

// 失控：先尝试弃X张，再摸一张；不再选择或获得弃牌。
for(const discarded of [[],[{name:'sha'}]]){
 const order=[];
 const victim={isIn:()=>true,chooseToDiscard(prompt,zone,n,forced){
  assert.equal(zone,'he');assert.equal(n,1);assert.equal(forced,true);
  order.push('discard');return {async forResult(){return {cards:discarded};}};
 }};
 const owner={isIn:()=>true,async draw(n){assert.equal(n,1);order.push('draw');},
  chooseButton(){throw Error('Must not choose discarded cards');},gain(){throw Error('Must not gain discarded cards');}};
 await skills.sst_shikong.content({},{player:victim},owner);
 assert.deepEqual(order,['discard','draw']);
}
console.log('Shikong draw after discard, including empty discard, passed');
