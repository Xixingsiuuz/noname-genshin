import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const players = [], sounds = [];
const context = vm.createContext({
  lib: { skill: {} }, _status: {},
  game: { filterPlayer: fn => vm.runInContext('Array.from([])', context).concat(players.filter(fn)), trySkillAudio: (...args) => sounds.push(args) },
  get: { type: card => card.type, translation: value => String(value), attitude: (a,b) => a === b ? 5 : -5 },
});
vm.runInContext('Array.prototype.sortBySeat = function(){ return this.sort((a,b)=>a.seat-b.seat); };', context);
const code = readFileSync(new URL('../character/skills/gorou.js', import.meta.url), 'utf8')
  .replace(/^import .*;\r?\n/gm, '').replaceAll('export function', 'function').replace('export default', 'globalThis.skills =');
vm.runInContext(code+'\nglobalThis.api={advance,formations};',context);
const { skills, api } = context;Object.assign(context.lib.skill, skills);
function player(id,seat) {
  return { playerid:id, seat, storage:{}, additional:{}, native:new Set(['sbjizhi','mbshanjia','potjixi','repojun']),
    isIn:()=>true, markSkill(){},unmarkSkill(){},
    addAdditionalSkill(key,value){this.additional[key]=value;}, removeAdditionalSkill(key){delete this.additional[key];},
  };
}
const owner=player('g',2), ally=player('a',1), enemy=player('e',3);players.push(owner,ally,enemy);
owner.storage.sst_quanzhen={stage:0,targets:vm.runInContext('[]',context)};
owner.storage.sst_quanzhen.targets.push(owner,ally);
assert.equal(skills.sst_quanzhen_jizhi.filter({card:{type:'trick'}},ally),true);
assert.equal(skills.sst_quanzhen_jizhi.filter({card:{type:'delay'}},ally),false);
assert.equal(skills.sst_quanzhen_jizhi.filter({card:{type:'trick'}},enemy),false);
assert.equal(api.advance(owner,0),true);
assert.equal(ally.additional.sst_quanzhen_g,'sst_quanzhen_shanjia');
assert.equal(owner.additional.sst_quanzhen_g,'sst_quanzhen_shanjia');
assert.equal(api.advance(owner,0),false);
assert.equal(skills.sst_quanzhen_jizhi.filter({card:{type:'trick'}},ally),false);
assert.equal(skills.sst_quanzhen_shanjia.filter({},ally),true);
api.advance(owner,1);api.advance(owner,2);
assert.equal(ally.additional.sst_quanzhen_g,'sst_quanzhen_pojun');
assert.equal(api.advance(owner,3),false);
assert.equal(owner.storage.sst_quanzhen.stage,3);
await skills.sst_quanzhen.subSkill.clear.content({}, {}, owner);
assert.deepEqual(ally.additional,{});assert.equal(owner.storage.sst_quanzhen,undefined);
assert.equal(ally.native.size,4);
assert.equal(skills.sst_quanzhen.group,'sst_quanzhen_clear');
assert.equal(skills.sst_quanzhen_jizhi_mark,undefined); // Engine expands subSkill on registration.
assert.equal(skills.sst_quanzhen_jizhi.subSkill.mark.mod.ignoredHandcard({hasGaintag:t=>t==='sst_quanzhen_jizhi'}),true);
// Run the actual optional activation content after the trigger filter accepts it.
owner.storage.sst_quanzhen={stage:0,targets:vm.runInContext('[]',context)};
owner.storage.sst_quanzhen.targets.push(ally);
const tags=[],temp=[];let draws=0;
ally.draw=()=>{draws++;return {gaintag:{add:tag=>tags.push(tag)}};};
ally.addTempSkill=id=>temp.push(id);
await skills.sst_quanzhen_jizhi.content({}, {card:{type:'trick'}}, ally);
assert.equal(draws,1);assert.equal(owner.storage.sst_quanzhen.stage,1);
assert.deepEqual(tags,['sst_quanzhen_jizhi']);
assert.deepEqual(temp,['sst_quanzhen_jizhi_mark']);
assert.equal(sounds[0][1],owner);
await skills.sst_quanzhen_jizhi.content({}, {card:{type:'trick'}}, ally);
assert.equal(draws,1,'stale queued trigger cannot activate a second time');
// Cancel formation selection: no state changes or audio.
owner.chooseTarget=()=>({set(){return this;},forResult:async()=>({bool:false})});
const oldState=owner.storage.sst_quanzhen,soundCount=sounds.length;
await skills.sst_quanzhen.content({}, {}, owner);
assert.equal(owner.storage.sst_quanzhen,oldState);assert.equal(sounds.length,soundCount);
console.log('Gorou shared progression, target eligibility, native-skill isolation, persistent final stage and cleanup passed (simulation).');
// Native compiler selection must preserve the module closure for cleanup.
// Earlier direct invocation passed while StepCompiler reconstructed the function
// with new Function and lost `clear` in the real game.
const compilerRoot = new URL('../../../noname/library/element/GameEvent/compilers/', import.meta.url);
const nativeAsync = readFileSync(new URL('AsyncCompiler.js', compilerRoot), 'utf8')
  .replace(/^import .*;\r?\n/gm, '').replace(/export\s*\{[\s\S]*?\};/, '')
  + '\nglobalThis.NativeAsyncCompiler=AsyncCompiler;';
context.AsyncFunction=vm.runInContext('(async function(){}).constructor',context);
context.ContentCompilerBase=class {};
let captured;
context.compiler={compile:contents=>{captured=contents;return async event=>contents[0](event,event._trigger,event.player);}};
vm.runInContext(nativeAsync,context);
const nativeCompiler=new context.NativeAsyncCompiler();
const cleanup=skills.sst_quanzhen.subSkill.clear.content;
assert.equal(nativeCompiler.filter(cleanup),true,'cleanup must use AsyncCompiler, never StepCompiler');
const compiled=nativeCompiler.compile(cleanup);
assert.equal(captured[0],cleanup,'native async route preserves the original closure');
await compiled({player:owner,_trigger:{name:'phaseBegin'}});
assert.equal(owner.storage.sst_quanzhen,undefined);
assert.deepEqual(ally.additional,{});
await compiled({player:owner,_trigger:{name:'phaseBegin'}});
console.log('Native AsyncCompiler routing and closure-preserving cleanup passed (compiler dependency harness).');
