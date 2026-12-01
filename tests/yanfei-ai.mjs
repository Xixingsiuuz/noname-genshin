import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const lib={skill:{global:[]}},ui={selected:{targets:[]}},status={event:{}};
const game={expandSkills(){}};
const shield={name:'renwang',subtype:'equip2',value:7,suit:'club'};
let equipment=[shield],hands=[],attitude=-5,active=true;
const target={isIn:()=>true,getCards:zone=>[...(zone.includes('e')?equipment:[]),...(zone.includes('h')?hands:[])],
 getSkills:()=>equipment.length?['renwang_skill']:[],hasSkillTag:()=>false,countCards:()=>hands.length,hp:3};
const player={getExpansions:()=>[],getSkills:()=>active?['sst_danhuo']:[],hasSkill:id=>id==='sst_danhuo'&&active,
 hasSkillTag(name,unused,arg){return name==='ignoreSkill'&&active&&skills.sst_danhuo.ai.skillTagFilter(player,name,arg)!==false;}};
const get={attitude:(a,b)=>b===player?5:attitude,value:c=>{assert.notEqual(c.hidden,true,'must not inspect hidden hand value');return c.value;},
 suit:c=>c.suit,subtype:c=>c.subtype,info:c=>typeof c==='string'?lib.skill[c]:c.name==='renwang'?{skills:['renwang_skill']}:{},
 autoViewAs:c=>c,result:()=>({player:0,target:-1,ignoreStatus:true}),tag:()=>false};
let src=read('character/skills/yanfei.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function').replace('export default','return');
const skills=new Function('game','get','ui','_status',src)(game,get,ui,status);Object.assign(lib.skill,skills);
// Read both the actual native armor AI and native effect_use method.
const standard=read('../../card/standard.js');const armor=standard.slice(standard.indexOf('    renwang_skill: {'),standard.indexOf('    zhuge_skill: {'));
lib.skill.renwang_skill=new Function('get','return ({'+armor+'}).renwang_skill')({...get,color:c=>c.color});
const native=read('../../noname/get/index.js');const method=native.slice(native.indexOf('  effect_use(target,'),native.indexOf('  cacheEffect(target,'));
const cache={get,delegate:x=>x};const effect=new Function('CacheContext','get','game','lib','_status','return ({'+method+'}).effect_use')({requireCacheContext:()=>cache},get,game,lib,status);
const black={name:'sha',color:'black'},red={name:'sha',color:'red'};
active=false;assert.equal(effect(target,black,player,player),0,'native shield blocks ordinary black Sha');
active=true;assert(effect(target,black,player,player)>0,'covering armor makes black Sha profitable');
assert(effect(target,red,player,player)>0);
const ai=skills.sst_danhuo.ai;
assert.equal(ai.skillTagFilter(player,'ignoreSkill',{card:black,target,skill:'innate_defense'}),false,'never bypass innate defenses');
assert.equal(ai.skillTagFilter(player,'ignoreSkill',{card:black,target,skill:'renwang_skill',isLink:true}),false,'no cover from linked damage');
equipment=[];assert.equal(ai.skillTagFilter(player,'ignoreSkill',{card:black,target,skill:'renwang_skill'}),false,'recheck after equipment moves');
assert.equal(ai.effect.player(black,player,target),undefined,'no cards, no cover benefit');
hands=[{hidden:true}];assert(ai.effect.player(black,player,target)[1]>0,'hidden hand can be covered without reading contents');
attitude=5;assert.equal(ai.effect.player(black,player,target),undefined,'do not strip ally valuable hand');
hands=[];equipment=[{...shield,value:-2}];assert(ai.effect.player(black,player,target)[1]>0,'help ally remove harmful equipment');
attitude=-5;assert.equal(ai.effect.player(black,player,target),undefined,'do not help enemy remove harmful equipment');
equipment=[shield];const target2={...target};ui.selected.targets=[target,target2];
assert(ai.effect.player(black,player,target));assert.equal(ai.effect.player(black,player,target2),undefined,'multi-target cover benefit counted once');
assert.equal(ai.effect.player(black,player,target,0,true),undefined);
console.log('PASS Yanfei AI with native effect_use and Renwang AI: black/red Sha, equipment movement, innate defense, linked damage, hidden hand, allies, harmful equipment, multi-target once.');
