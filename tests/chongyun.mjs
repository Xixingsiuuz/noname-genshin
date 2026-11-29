import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const chain=r=>({set(){return this},forResult:async()=>r});let charge=0,paid=false,sound=0,damage=0,loss=0,chosen=true,red=true;
const target={isIn:()=>true,hasSkill:()=>false,getDiscardableCards:()=>Array.from({length:4},()=>({isKnownBy:()=>false})),countDiscardableCards:()=>4,damage:async()=>damage++};
const source={chooseToDiscard:()=>chain({bool:paid}),getCards:()=>[]};
const p={getCards:()=>[],hp:4,isIn:()=>true,hasSkill:()=>true,countCharge:()=>charge,addCharge:n=>charge=Math.min(4,charge+n),removeCharge:n=>charge-=n,chooseTarget:()=>chain({targets:chosen?[target]:[]}),chooseControl:()=>chain({control:'4'}),logSkill:()=>sound++,discardPlayerCard:()=>chain({bool:true,cards:[{red}]}),loseHp:async()=>loss++};
const game={filterPlayer:fn=>[p,target].filter(fn),hasPlayer(fn){assert.equal(typeof fn,'function');return [p,target].some(fn)},trySkillAudio:()=>sound++};
const get={distance:()=>1,type:()=> 'basic',effect:()=>1,damageEffect:()=>1,attitude:()=>-1,mode:()=>"identity",color:c=>c.red?'red':'black'};
const c={game,get,lib:{filter:{cardDiscardable:()=>true}}};vm.createContext(c);vm.runInContext(fs.readFileSync('character/skills/chongyun.js','utf8').replace(/^import .*;\r?\n/,'').replaceAll('export function','function').replace('export default','globalThis.skills='),c);
const q=c.skills.sst_quxie,x=c.skills.sst_xingluo;
assert.throws(()=>game.hasPlayer(),/function/);
const parent={excluded:new Set};const t={card:{name:'sha'},player:source,target,getParent:()=>parent};
assert(q.filter(t,p));await q.content({},t,p);assert(parent.excluded.has(target));assert.equal(charge,1);
parent.excluded.clear();paid=true;await q.content({},t,p);assert.equal(parent.excluded.size,0);assert.equal(charge,2);
await q.content({},t,p);await q.content({},t,p);await q.content({},t,p);assert.equal(charge,4);
assert(!q.filter({...t,player:p},p),"Chongyun own Sha is exempt");
assert(q.filter({...t,target:p},p),"Other players attacking Chongyun trigger protection");
const evaluate=c.skills.sst_quxie_ai.ai.effect.target;
assert.equal(evaluate(t.card,p,target),undefined,"AI exempts owner own Sha");
assert.equal(evaluate(t.card,source,target),"zerotarget","AI protects nearby targets against other players");
assert.equal(evaluate(t.card,source,p),"zerotarget","AI protects Chongyun himself");
assert(x.filter({},p));
chosen=false;await x.content({},null,p);assert.equal(charge,4);assert.equal(sound,0);
chosen=true;await x.content({},null,p);assert.equal(charge,0);assert.equal(loss,1);assert.equal(damage,1);assert.equal(sound,2);
charge=3;red=false;await x.content({},null,p);assert.equal(charge,0);assert.equal(loss,1);assert.equal(damage,2);
const chars=fs.readFileSync('character/character.js','utf8');const ids=[...chars.matchAll(/^\s*["']?(sst_\w+)["']?\s*:/gm)].map(m=>m[1]);
for(const f of ['character/title.js','character/intro.js']){const z={};vm.createContext(z);vm.runInContext(fs.readFileSync(f,'utf8').replace('export default','globalThis.data='),z);for(const id of ids)assert(z.data[id]?.trim(),`${f}: ${id}`);}
const manifest=JSON.parse(fs.readFileSync('audio/chongyun/originals/sources.json','utf8'));assert.equal(Object.keys(manifest.clips).length,15);
for(const folder of ['skill','die'])for(const f of fs.readdirSync(`audio/chongyun/${folder}`)){assert(fs.statSync(`audio/chongyun/${folder}/${f}`).size>1000);assert(fs.readFileSync('extension.js','utf8').includes(`audio/chongyun/${folder}/${f}`));}
console.log('Chongyun simulation passed: discard/exclusion, cap, cancellation, 3/4 charge, red loss, black cards, source/target distinction; all enabled title/intro entries and audio packaging checked.');
