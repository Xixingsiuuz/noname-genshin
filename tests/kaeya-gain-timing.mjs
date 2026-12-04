import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
// Run the installed engine's trigger collection AND trigger arrangement, rather
// than calling Cangfeng after a mocked gain has already finished.
for (const [name,fn] of Object.entries({
 sortBySeat(start){const result=[];let p=start;do{if(this.includes(p))result.push(p);p=p.nextSeat;}while(p!==start);return result;},
 remove(item){const i=this.indexOf(item);if(i>=0)this.splice(i,1);return this;},
 unique(){return [...new Set(this)];},
})) Object.defineProperty(Array.prototype,name,{value:fn,configurable:true});
const eventCode=read('../../noname/library/element/gameEvent.js');
const triggerCode=eventCode.slice(eventCode.indexOf('  trigger(name) {'),eventCode.indexOf('  // @todo 奇怪的参数',eventCode.indexOf('  trigger(name) {')));
const contentCode=read('../../noname/library/element/content.js');
const a=contentCode.indexOf('  async arrangeTrigger(event, trigger, player) {');
const arrangeCode=contentCode.slice(a,contentCode.indexOf('  async createTrigger(',a)).trim().replace(/,$/,'');
for (const first of ['kaeya','skirk']) {
 const trace=[], voices=[], phase={name:'phaseUse'};
 const cards=Array.from({length:4},(_,id)=>({id,pos:'c'}));
 const status={gameDrawed:true};
 const lib={skill:{},hook:{globalskill:{}},hookmap:{gainAfter:true},relatedTrigger:{},inpile:['sha'],inpile_nature:['fire','thunder'],filter:{cardEnabled:()=>true},translate:{}};
 const get={priority:()=>0,itemtype:p=>p?.playerid?'player':null,position:c=>c.pos,cards:()=>cards,idDialog:()=>null,value:()=>3,attitude:()=>-5,effect:()=>-2};
 const choice=result=>({set(){return this;},async forResult(){return result;}});
 const kai={playerid:'kaeya',skills:['sst_cangfeng'],additionalSkills:{},tempSkills:{},isIn:()=>true,
  showCards:()=>({set(){return this;},then(resolve){resolve();}}),chooseTarget:()=>choice({bool:true,targets:[skirk]}),
  chooseButton:args=>choice({bool:true,links:args[0].includes('秘密')?[cards[0]]:[['基本','','sha']]}),
  canUse:()=>true,async useCard(){trace.push('cangfeng-sha');},async gain(rest){trace.push('owner-gain');rest.forEach(c=>c.pos='h');}};
 const skirk={playerid:'skirk',skills:['sst_jianliu'],additionalSkills:{},tempSkills:{},storage:{},hand:[],history:[],isIn:()=>true,
  getCards(){return this.hand.slice();},getHistory(type,filter){return this.history.filter(filter);},hasUseTarget:()=>true,
  chooseButton:()=>choice({bool:true,links:[cards[0]]}),
  async discard(list){trace.push('discard');this.hand=this.hand.filter(c=>!list.includes(c));list.forEach(c=>c.pos='d');},
  chooseToUse(){trace.push('jianliu-use');return {backup(){},then(resolve){resolve();}};},
  gain(list){
   let promise;
   const gain={name:'gain',player:this,getParent:predicate=>typeof predicate==='function'?predicate(phase)&&phase:null,getg:p=>p===this?list:[],
    then(resolve,reject){return (promise??=Promise.resolve().then(async()=>{
     this.player.hand.push(...list);list.forEach(c=>c.pos='h');this.player.history.push(this);trace.push('gain');
     // Secret data must never become a serializable property of the gain event.
     assert.ok(!Object.keys(this).some(k=>/secret|cangfeng/i.test(k)));
     await nativeTrigger.call(this,'gainAfter');
    })).then(resolve,reject);}};
   return gain;
  }};
 kai.nextSeat=skirk;skirk.nextSeat=kai;
 status.currentPhase=first==='kaeya'?kai:skirk;
 const game={players:[kai,skirk],dead:[],checkMod:()=> 'unchanged',broadcastAll(){},trySkillAudio:id=>voices.push(id),
  async cardsGotoOrdering(list){list.forEach(c=>c.pos='o');},async cardsDiscard(list){list.forEach(c=>c.pos='d');},
  createEvent(name,unused,parent){let promise;const event={setContent(){},then(resolve,reject){return (promise??=Promise.resolve().then(()=>arrange(event,parent))).then(resolve,reject);}};return event;},
  createTrigger(name,skill,player,gain){return {async forResult(){trace.push(skill);await lib.skill[skill].content({triggername:name},gain,player);}};}};
 const load=path=>new Function('game','get','lib','_status',read(path).replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function').replace('export default','return'))(game,get,lib,status);
 Object.assign(lib.skill,load('character/skills/kaeya.js'),load('character/skills/skirk.js'));
 // Build the hooks from skills actually held, expanding the main skill's group.
 const expanded=new Map();
 for(const p of game.players){const ids=p.skills.flatMap(id=>[id,...(typeof lib.skill[id].group==='string'?[lib.skill[id].group]:lib.skill[id].group||[])]);expanded.set(p,ids);
  for(const id of ids){const skill=lib.skill[id];for(const [role,names] of Object.entries(skill.trigger||{})){for(const name of [].concat(names)){const key=p.playerid+'_'+role+'_'+name;(lib.hook[key]??=[]).push(id);}}}}
 lib.filter.filterTrigger=(gain,p,name,id)=>expanded.get(p)?.includes(id)&&(!lib.skill[id].filter||lib.skill[id].filter(gain,p,name));
 const nativeTrigger=new Function('lib','game','get','_status',`return ({${triggerCode}}).trigger;`)(lib,game,get,status);
 const arrange=new Function('lib','game','get',`return ({${arrangeCode}}).arrangeTrigger;`)(lib,game,get);
 await lib.skill.sst_cangfeng.content({},null,kai);
 if(first==='kaeya'){
  assert.ok(trace.indexOf('discard')<trace.indexOf('sst_jianliu'),trace.join(','));
  assert.ok(!trace.includes('jianliu-use'),'Skirk cannot use cards already discarded by Cangfeng');
 }else{
  assert.ok(trace.indexOf('jianliu-use')<trace.indexOf('discard'),'native seat order is retained, without a hardcoded Kaeya priority');
 }
 assert.ok(trace.indexOf('cangfeng-sha')<trace.indexOf('owner-gain'));
 assert.deepEqual(voices,['sst_cangfeng_start_voice','sst_cangfeng_sha_voice']);
 console.log(first+' first: '+trace.join(' -> '));
}
