import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const chain=r=>({set(){return this},forResult:async()=>r});
let control='距离-1',accept=true,voices=[],order=[],expiry;const status={};
const make=(id,d,attitude)=>({id,d,attitude,hp:2,maxHp:3,linked:false,inside:true,storage:{},marks:0,isIn(){return this.inside},isDamaged(){return this.hp<this.maxHp},isLinked(){return this.linked},async link(){this.linked=true;order.push('link'+id)},async draw(){order.push('draw'+id)},async recover(){this.hp++;order.push('recover'+id)},hasSkill:()=>true,countCards:()=>1,chooseBool:()=>chain({bool:accept}),chooseCard:()=>chain({cards:[card]}),getCards:()=>[card],async give(cards,p){order.push('give'+id)},chooseControl:()=>chain({control}),logSkill(){},addTempSkill(id,e){expiry=e},addMark(id,n){this.marks+=n},countMark(){return this.marks}});
const card={};const p=make('p',0,5),enemy=make('e',2,-5),ally=make('a',1,5),outer=make('o',3,-5);const players=[p,ally,enemy,outer];
const game={filterPlayer:fn=>Object.assign(players.filter(fn),{sortBySeat(){return this.sort((a,b)=>a.id.localeCompare(b.id))}}),hasPlayer(fn){assert.equal(typeof fn,'function');return players.some(fn)},trySkillAudio:id=>voices.push(id)};
const get={distance:(from,to)=>Math.max(0,to.d-from.marks),attitude:(from,to)=>to.attitude,translation:t=>t.id,recoverEffect:()=>2,value:()=>1};
const c={game,get,_status:status};vm.createContext(c);vm.runInContext('Array.prototype.sortBySeat=function(){return this.sort((a,b)=>a.id.localeCompare(b.id))};'+fs.readFileSync('character/skills/barbara.js','utf8').replace(/^import .*;\r?\n/,'').replaceAll('export const','const').replaceAll('export function','function').replace('export default','globalThis.skills=' )+';globalThis.scores=barbaraEncoreScores;',c);
const y=c.skills.sst_yanchang,a=c.skills.sst_anke;
// Reuse the native damage unlink handler: cancelling unlink must not suppress propagation.
const nativeSource=fs.readFileSync('../../noname/library/skill.js','utf8');
const nativeUnlink=new Function('return '+nativeSource.slice(nativeSource.indexOf('  _lianhuan4: {')+14,nativeSource.indexOf('  //休整',nativeSource.indexOf('  _lianhuan4: {'))).trim().replace(/,$/,''))();
const damage={name:'damage',hasNature:()=>true,notLink:()=>true};
const hpChange={getParent:()=>damage};
assert(nativeUnlink.filter(hpChange,ally)===false);ally.linked=true;
assert(nativeUnlink.filter(hpChange,ally));
const originalLink=ally.link;ally.link=()=>{const e={name:'link',player:ally,getParent:name=>name==='_lianhuan4'?{name:'_lianhuan4'}:{},cancel(){this.cancelled=true}};assert(y.filter(e,p));y.content({},e,p);assert(e.cancelled)};
await nativeUnlink.content({},hpChange,ally);assert(damage.lianhuanable);assert(ally.linked);ally.link=originalLink;ally.linked=false;
assert.deepEqual(voices,['sst_yanchang_link_voice'],'Elemental damage maintenance plays existing skill pool');voices=[];
assert.throws(()=>game.hasPlayer());assert(y.group==='sst_yanchang_heal');
// Expand the actual owner's group, rather than calling an unmounted recorder.
const mounted=[y,y.subSkill.heal];assert(mounted[1].trigger.global==='phaseUseBegin');
assert(y.filter({name:'phase'},p));await y.content({}, {name:'phase'},p);assert(p.linked&&ally.linked&&!enemy.linked);assert.equal(voices.length,1);
let cancelled=false;const link={name:'link',player:ally,getParent:()=>({}),cancel(){cancelled=true}};assert(y.filter(link,p));await y.content({},link,p);assert(cancelled);assert(ally.linked);assert.equal(voices.length,1,'Non-damage unlink stays silent');
ally.d=4;assert(!y.filter(link,p));assert(ally.linked,'Leaving radius preserves link');ally.d=1;
assert(c.scores(p).distance>0,'enemy expansion has proactive value');
control='cancel2';await a.content({}, {},p);assert.equal(p.marks,0);assert.equal(voices.length,1);
control='距离-1';await a.content({}, {},p);assert.equal(p.marks,1);assert(enemy.linked);assert.equal(expiry.player,'phaseBegin');
await a.content({}, {},p);assert.equal(p.marks,2);assert(outer.linked);assert.equal(a.subSkill.distance.mod.globalFrom(p,outer,3),1);
assert(a.subSkill.distance.onremove,'engine removes mark storage at expiration');p.marks=0;assert.equal(a.subSkill.distance.mod.globalFrom(p,outer,3),3);
control='各摸一张';order=[];await a.content({}, {},p);assert.deepEqual(order,['drawa','drawp']);
ally.inside=false;order=[];await a.content({}, {},p);assert.deepEqual(order,['drawp']);ally.inside=true;
accept=false;order=[];await y.subSkill.heal.content({}, {player:ally},p);assert.equal(order.length,0);
accept=true;await y.subSkill.heal.content({}, {player:ally},p);assert.deepEqual(order,['recovera','givea']);
order=[];await y.subSkill.heal.content({}, {player:p},p);assert.deepEqual(order,['recoverp'],'Self does not create a self-transfer');
const chars=fs.readFileSync('character/character.js','utf8');const ids=[...chars.matchAll(/^\s*["']?(sst_\w+)["']?\s*:/gm)].map(m=>m[1]);
for(const file of ['title','intro']){const context={};vm.createContext(context);vm.runInContext(fs.readFileSync('character/'+file+'.js','utf8').replace('export default','globalThis.data='),context);for(const id of ids)assert(context.data[id]?.trim(),file+':'+id)}
const art={};vm.createContext(art);vm.runInContext(fs.readFileSync('ui/collected-portrait-map.js','utf8').replace('export default','globalThis.art=').replace('export const','const'),art);assert.equal(Object.keys(art.art.sst_barbara.skins).length,5);
console.log('Barbara: chain lock, radius exit, cancellation, stacked distance, expiration, seat order, departures, recovery/give, AI, metadata and 5 skins passed (simulation).');


