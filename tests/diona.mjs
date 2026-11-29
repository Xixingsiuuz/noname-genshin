Array.prototype.sortBySeat=function(){return this.sort((a,b)=>a.playerid.localeCompare(b.playerid))};Array.prototype.addArray=function(xs){for(const x of xs)if(!this.includes(x))this.push(x)};
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
// Exercise the installed engine's textbutton creation method instead of accepting any dialog type.
const createSource=fs.readFileSync('../../noname/ui/create/index.js','utf8');
const textbuttonsSource=createSource.slice(createSource.indexOf('  textbuttons(list, dialog, noclick) {'),createSource.indexOf('  player(position, noclick) {'));
const nativeCreate=new Function('lib','ui','return ({'+textbuttonsSource+'})')({config:{touchscreen:false},element:{Button:class Button{}}},{click:{button(){}}});
function validateChoiceDialogs(list){
 for(const [,dialogArgs,forced] of list){
  assert.equal(forced,true);
  const [labels,type]=dialogArgs[1];
  assert.equal(type,'textbutton','unsupported button preset would crash the native dialog');
  const buttons=[];buttons.add=button=>buttons.push(button);
  const dialog={buttons,add(html){assert(html.includes('textbutton'));return {firstChild:{addEventListener(event,handler){assert.equal(event,'click');assert.equal(typeof handler,'function')}}}}};
  nativeCreate.textbuttons(labels,dialog,false);
  assert.deepEqual(Array.from(dialog.buttons,b=>b.link),['摸牌','不摸']);
 }
}
const chain=result=>({set(){return this},forResult:async()=>result});
let results={},choice={bool:true,targets:[]},accepted=true,order=[],audio=[];
const make=id=>({playerid:id,inside:true,storage:{},isIn(){return this.inside},getStorage(key){return this.storage[key]||[]},draw:async()=>order.push(id),loseHp:async()=>order.push('hp:'+id),addTempSkill(id,expiry){assert.equal(expiry,'phaseAfter')},logSkill(){},chooseButtonOL(list){assert.equal(list.length,3);validateChoiceDialogs(list);return chain(results)},chooseTarget:()=>chain(choice),chooseBool:()=>chain({bool:accepted})});
const p=make('p'),a=make('a'),b=make('b'),c=make('c'),players=[p,a,b,c];
const context={lib:{filter:{targetEnabled2:(card,p,t)=>!t.illegal}},game:{filterPlayer:fn=>players.filter(fn),hasPlayer(fn){assert.equal(typeof fn,'function');return players.some(fn)},trySkillAudio:id=>audio.push(id)},get:{type:c=>c.type,info:c=>c.info||{},attitude:()=>5,effect:()=>1,translation:p=>p.playerid},_status:{}};
vm.createContext(context);vm.runInContext('Array.prototype.sortBySeat=function(){return this.sort((a,b)=>a.playerid.localeCompare(b.playerid))};Array.prototype.addArray=function(xs){for(const x of xs)if(!this.includes(x))this.push(x)};'+fs.readFileSync('character/skills/diona.js','utf8').replace(/^import .*;\r?\n/,'').replace('export default','globalThis.skills='),context);
const skills=context.skills,t=skills.sst_tetiao,extra=t.subSkill.extra,z=skills.sst_zuixiang;
results={a:{links:['摸牌']},b:{links:['不摸']},c:{links:['摸牌']}};
await t.content({}, {},p);assert.deepEqual(order,['a','c']);assert.deepEqual(Array.from(p.storage.sst_tetiao_round,x=>x.playerid),['a','c']);assert.equal(audio[0],'sst_tetiao_choice_voice');
const event={card:{type:'basic'},targets:[b]};assert(extra.filter(event,p));choice={bool:true,targets:[c,a]};await extra.content({},event,p);assert.deepEqual(event.targets.map(x=>x.playerid),['b','a','c']);assert.equal(audio.at(-1),'sst_tetiao_extra_voice');
assert(!extra.filter({card:{type:'delay'},targets:[b]},p));assert(!extra.filter({card:{type:'trick',info:{allowMultiple:false}},targets:[b]},p));
a.illegal=c.illegal=true;assert(!extra.filter({card:{type:'basic'},targets:[b]},p));a.illegal=c.illegal=false;
assert(z.filter({num:2,source:b},p));assert(!z.filter({num:1,source:b},p));assert(!z.filter({num:2,source:p},p));await z.content({}, {source:b},p);assert.equal(order.at(-1),'hp:b');accepted=false;const n=order.length;await z.content({}, {source:a},p);assert.equal(order.length,n);
const chars=fs.readFileSync('character/character.js','utf8');const ids=[...chars.matchAll(/^\s*["']?(sst_\w+)["']?:/gm)].map(x=>x[1]);
for(const file of ['character/title.js','character/intro.js']){const source=fs.readFileSync(file,'utf8');for(const id of ids)assert(source.includes(id+':')||source.includes('"'+id+'":'),file+' '+id)}
console.log('Diona simulated skill flow and metadata checks passed');
