import assert from 'node:assert/strict';
import fs from 'node:fs';
let charge=3, hand=[], calls=[];
const game={trySkillAudio:id=>calls.push(id)};
const get={damageEffect:()=>-1,attitude:()=>5,name:card=>card.name,value:()=>5};
const current={isIn:()=>true,damage:async()=>calls.push('counter')};
const status={currentPhase:current};
const source=fs.readFileSync('character/skills/ningguang.js','utf8').replace(/import [^;]+;\s*/,'').replace('export default','return');
const skills=new Function('game','get','_status',source)(game,get,status);
const player={storage:{},isIn:()=>true,countCharge:()=>charge,getMaxCharge:()=>3,addCharge:n=>charge=Math.min(3,charge+n),removeCharge:n=>charge-=n,getCards:()=>hand,getDiscardableCards:()=>hand,canSaveCard:card=>!card.disabled,countCards:()=>hand.length,logSkill:()=>{},discard:async()=>{hand=[];calls.push('discard');},draw:async n=>calls.push(['draw',n]),chooseBool:()=>({set(){return this;},forResult:async()=>({bool:true})})};
const target={hp:2,hujia:0,hasSkillTag:()=>false,isIn:()=>true};
const hit={num:2,player:target,cancel:()=>calls.push('cancel')};
assert(skills.sst_yizhi.filter(hit,player));
await skills.sst_yizhi.content({},hit,player);
assert.equal(charge,0);assert.deepEqual(calls,['sst_yizhi','cancel','counter']);
assert(!skills.sst_yizhi.filter(hit,player));
charge=2; calls=[];await skills.sst_tianquan.content({}, {},player);assert.deepEqual(calls,['sst_tianquan_open',['draw',3]]);
calls=[];await skills.sst_tianquan.content({}, {},player);assert.deepEqual(calls,['sst_tianquan_full',['draw',3]]);
charge=3;hand=[{}];calls=[];await skills.sst_yizhi.content({},hit,player);assert.deepEqual(calls,['sst_yizhi','discard','cancel','counter']);
charge=3;assert(!skills.sst_yizhi.filter({...hit,num:1},player));
assert.equal(skills.sst_tianquan.mod.maxHandcard(player,3),6);
console.log('Ningguang skill flow simulations passed');

target.hujia=1;assert(!skills.sst_yizhi.filter(hit,player));assert(skills.sst_yizhi.filter({...hit,nohujia:true},player));

// Capture the actual choice supplied to the native prompt.
let decision;
player.chooseBool=()=>({set(key,value){if(key==="choice") decision=value;return this;},forResult:async()=>({bool:false})});
charge=3;target.hujia=0;hand=[{name:"tao"}];
await skills.sst_yizhi.content({},hit,player);assert.equal(decision,false,"one legal peach rescues a 0 HP ally");
hand=[{name:"tao",disabled:true}];await skills.sst_yizhi.content({},hit,player);assert.equal(decision,true,"unusable peach cannot replace prevention");
hand=[{name:"tao"}];await skills.sst_yizhi.content({},{...hit,num:3},player);assert.equal(decision,true,"one peach cannot rescue -1 HP");
hand=[{name:"tao"},{name:"tao"}];await skills.sst_yizhi.content({},{...hit,num:3},player);assert.equal(decision,false,"enough peaches prefer rescue");
hand=Array.from({length:4},()=>({name:"sha"}));await skills.sst_yizhi.content({},hit,player);assert.equal(decision,false,"valuable hand plus charge is expensive");
console.log("Ningguang peach rescue AI simulations passed");
