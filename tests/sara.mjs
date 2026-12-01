import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
let source=readFileSync(new URL('../character/skills/sara.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/m,'').replaceAll('export const','const').replaceAll('export function','function').replace('export default','const skillDefinitions =');
source+=';return {...skillDefinitions, _helpers:{wojieSelfDiscardScore,wojieDiscardTargetScore,wojieChainValue}};';
const sounds=[], logs=[], lib={card:{},translate:{}};
const get={name:c=>c.name,position:c=>c.position,color:c=>c.color,translation:x=>x,type2:c=>c.type,autoViewAs:(card,cards)=>({...card,cards}),subtypes:c=>c.subtypes||[],owner:()=>null,value:()=>3,equipValue:()=>4,attitude:()=>5};
const ui={selected:{buttons:[]},discardPile:{appendChild(){}}};
let lastDialog;
ui.create={dialog(title,cards,hidden){
 assert.equal(hidden,'hidden');
 const make=link=>({link,classList:{add(name){this[name]=true;}},style:{}});
 lastDialog={title,buttons:cards.map(make),add([slots,type]){assert.equal(type,'tdnodes');this.buttons.push(...slots.map(([slot])=>make(slot)));}};
 lastDialog.cardButtons=lastDialog.buttons.slice();return lastDialog;
}};
const game={trySkillAudio:(id,p)=>sounds.push([id,p]),broadcastAll:(fn,...args)=>fn(...args),finishCard(){},log:(...args)=>logs.push(args)};
const status={};
const skills=new Function('lib','game','get','ui','_status',source)(lib,game,get,ui,status);
let nativeRenders=0;
lib.element={Player:{prototype:{$addVirtualEquip(){nativeRenders++;return 'native-render';}}}};
get.strNumber=number=>String(number);
skills.sst_yanzhen.init();
const render=lib.element.Player.prototype.$addVirtualEquip;
skills.sst_yanzhen.init();assert.equal(lib.element.Player.prototype.$addVirtualEquip,render,'name renderer installed once');
const material={name:'sha',nature:'thunder',suit:'spade',number:7,isCard:true};
const faceClasses=new Set(['fullskin']);
const layer=(image)=>({image,cloneNode(deep){assert.equal(deep,true);return layer(this.image);},replaceWith(next){this.replacement=next;}});
material.node={image:layer('native-thunder-sha'),background:layer('native-background')};
material.classList={contains:name=>faceClasses.has(name)};
material.style={backgroundImage:'',backgroundSize:'',backgroundPosition:'',backgroundRepeat:''};
const display={name:'sst_yanzhen_basic',cards:[material],suit:'spade',number:7,node:{name2:{innerHTML:'spade7 [我界]'}}};
const displayClasses=new Set(['fakeequip']);
display.node.image=layer('missing-wojie-image');display.node.background=layer('old-background');
display.style={transform:'scale(0.5)'};
display.classList={toggle(name,on){if(on)displayClasses.add(name);else displayClasses.delete(name);}};
const other={name:'bagua',node:{name2:{innerHTML:'八卦阵'}}};
const wearer={node:{equips:{childNodes:[display,other]}}};
get.translation=item=>{
 if(item===material)return '雷杀【spade7】';
 if(item&&typeof item==='object'){
  assert.deepEqual(item,{name:'sha',nature:'thunder'},'name-only descriptor excludes suit, number and isCard');
  return '雷杀';
 }
 return item;
};
assert.equal(render.call(wearer,{name:'sst_yanzhen_basic'},[material]),'native-render');
assert.equal(display.node.name2.innerHTML,'spade7 [雷杀]');assert.equal(other.node.name2.innerHTML,'八卦阵');
assert.equal(display.node.image.image,'native-thunder-sha');assert.notEqual(display.node.image,material.node.image,'clone visual layers without moving the real card');
assert(displayClasses.has('fullskin'));assert(displayClasses.has('fakeequip'));
assert.equal(display.name,'sst_yanzhen_basic');assert.equal(display.style.transform,'scale(0.5)','native placement and scaling preserved');
display.node.name2.innerHTML='spade7 [我界]';render.call(wearer,{name:'sst_yanzhen_basic'},[material]);assert.equal(display.node.name2.innerHTML,'spade7 [雷杀]','native redraw restores original name');
render.call(wearer,{name:'bagua'},[material]);assert.equal(nativeRenders,3,'other native renderers still run');
get.translation=x=>x;
const choice=result=>({settings:{},set(k,v){this.settings[k]=v;return this;},async forResult(){return result;}});
const black={name:'sha',color:'black',position:'d',type:'basic',parentNode:{}},red={name:'sha',color:'red',position:'d',type:'trick',parentNode:{}};
let empty=true,equipped=[],used=[],buttonResult={bool:false},move=false;
const p={storage:{},addTempSkill(){},hasEmptySlot:i=>empty&&(i===1||i===5),isIn:()=>true,getCards:()=>[],logSkill(){},
 chooseButton(dialog,count,forced){if(dialog?.cardButtons)assert.equal(forced,true);const c=choice(buttonResult);const original=c.forResult;c.forResult=async()=>{if(move)black.parentNode={};return original();};return c;},
 async equip(card){equipped.push(card);},
 chooseUseTarget(...args){used.push(args);return {set(key,fn){assert.equal(key,'oncard');if(buttonResult.use)fn(args[0],p);return Promise.resolve();}};}};
const loss=(hs=[],es=[])=>({getl:()=>({player:p,hs,es})});
assert(!skills.sst_yanzhen_place.filter(loss([red]),p));
const blackTrick={...black,name:'wuxie'},blackShan={...black,name:'shan'};
assert(!skills.sst_yanzhen_place.filter(loss([blackTrick,blackShan]),p),'black non-Sha hand cards cannot be placed');
assert(skills.sst_wojie.filter(loss([], [blackTrick]),p),'equipment-loss discard effect still accepts any black card');
for(const nature of [undefined,'fire','thunder'])assert(skills.sst_yanzhen_place.filter(loss([{...black,nature}]),p),'black Sha qualifies regardless of normal/fire/thunder nature');
const snapshotEvent={getl:()=>({hs:[blackShan],es:[],vcard_map:new Map([[blackShan,{name:'sha',color:'black'}]])})};
assert(skills.sst_yanzhen_place.filter(snapshotEvent,p),'hand-state snapshot preserves a modified Sha name after loss');
assert(!skills.sst_yanzhen_place.filter({getl:()=>({hs:[black],es:[],vcard_map:new Map([[black,{name:'shan',color:'black'}]])})},p),'physical Sha modified into another name does not qualify');
assert(skills.sst_yanzhen_place.filter(loss([black]),p));
const attachedLossSkills=held=>held.flatMap(id=>[id,...(typeof skills[id].group==='string'?[skills[id].group]:skills[id].group||[])])
 .filter(id=>skills[id].trigger?.player==='loseAfter');
assert.deepEqual(attachedLossSkills(['sst_yanzhen']),['sst_yanzhen_place'],'holding Yanzhen attaches the moved placement trigger');
assert.deepEqual(attachedLossSkills(['sst_wojie']),['sst_wojie'],'holding Wojie no longer attaches placement');
assert(!skills.sst_wojie.filter(loss([black]),p),'hand loss does not activate Wojie');
assert(!skills.sst_yanzhen_place.filter(loss([], [black]),p),'equipment loss alone does not activate Yanzhen placement');
empty=false;assert(skills.sst_yanzhen_place.filter(loss([black]),p));assert(skills.sst_wojie.filter(loss([], [black]),p));empty=true;
buttonResult={bool:true,links:[black,5]};
await skills.sst_yanzhen_place.content({},loss([black]),p);
assert.equal(equipped.length,1);assert.deepEqual(equipped[0].cards,[black]);assert.deepEqual(equipped[0].subtypes,['equip5']);assert.equal(lib.card.sst_yanzhen_basic.derivation,'sst_sara');
assert(lastDialog.cardButtons[0].classList.selected,'single material is visibly selected');
assert.equal(lastDialog.cardButtons[0].style.pointerEvents,'none');
assert(lastDialog.buttons.every(button=>typeof button.link==='number'),'only the unknown slot remains selectable');
assert.equal(lib.card.sst_yanzhen_basic.onLose,undefined,'native gain must not be intercepted by a discard callback');
const before=sounds.length;move=true;
await skills.sst_yanzhen_place.content({},loss([black]),p);assert.equal(equipped.length,1);assert.equal(sounds.length,before);move=false;
buttonResult={bool:false};await skills.sst_yanzhen_place.content({},loss([black]),p);assert.equal(equipped.length,1);assert.equal(sounds.length,before);
let equipmentCount=0,targetResult={bool:false},asked,discarded=[];
p.countCards=area=>{assert.equal(area,'e');return equipmentCount;};
p.chooseTarget=(prompt,range,filter)=>{asked={prompt,range,filter};const next=choice(targetResult);const set=next.set;next.set=function(key,value){if(key==='ai')asked.ai=value;return set.call(this,key,value);};return next;};
const makeTarget=(seat,score)=>({seat,score,alive:true,remaining:1,card:{},getCards(){return [];},getDiscardableCards(user,area){assert.equal(user,p);assert.equal(area,'he');return this.remaining?[this.card]:[];},isIn(){return this.alive;},countDiscardableCards(user,area){assert.equal(user,p);assert.equal(area,'he');return this.remaining;}});
const enemy=makeTarget(1,4),friend=makeTarget(2,-4),judgedAlly=makeTarget(3,3),emptyTarget=makeTarget(4,0);emptyTarget.remaining=0;
const judgmentOnly={countDiscardableCards(user,area){assert.equal(area,'he');return 0;}};
get.attitude=(user,target)=>target.score>0?-5:5;
get.effect=(target,card,user,viewer)=>{assert.equal(card.name,'guohe');assert.equal(user,p);assert.equal(viewer,p);return target.score;};
let removeSecond=false;
p.discardPlayerCard=(target,area,forced)=>{assert.equal(area,'he');assert(forced);discarded.push(target);target.remaining--;if(removeSecond)judgedAlly.alive=false;return {set(){return Promise.resolve();}};};
const nativeSort=Array.prototype.sortBySeat;
Array.prototype.sortBySeat=function(start){assert.equal(start,status.currentPhase||p);return this.sort((a,b)=>a.seat-b.seat);};
await skills.sst_wojie.content({},loss([], [black,black]),p);assert.deepEqual(asked.range,[1,1]);assert.equal(sounds.length,before,'cancel emits no audio');
assert.equal(p.storage.sst_wojie_count,undefined,'cancellation does not consume an activation');
assert(asked.filter(null,p,enemy));assert(!asked.filter(null,p,emptyTarget));assert(asked.ai(enemy)>0);assert(asked.ai(friend)<0);assert(asked.ai(judgedAlly)>0,'AI recognizes positive discard benefit');
assert(!asked.filter(null,p,judgmentOnly),'judgment-only characters are not valid targets');
p.storage.sst_wojie_count=2;equipmentCount=2;targetResult={bool:true,targets:[judgedAlly,enemy]};status.currentPhase=friend;
await skills.sst_wojie.content({},loss([], [black]),p);assert.deepEqual(asked.range,[1,3]);assert.deepEqual(discarded,[enemy,judgedAlly]);assert.equal(sounds.at(-1)[0],'sst_wojie_discard_voice');
assert.equal(p.storage.sst_wojie_count,3);
enemy.remaining=1;judgedAlly.remaining=1;discarded=[];removeSecond=true;
await skills.sst_wojie.content({},loss([], [black]),p);assert.deepEqual(discarded,[enemy],'departed targets are rechecked');removeSecond=false;
const audioCount=sounds.length;p.storage.sst_wojie_count=0;equipmentCount=0;enemy.remaining=1;targetResult={bool:true,targets:[enemy,friend]};
await skills.sst_wojie.content({},loss([], [black]),p);assert.equal(sounds.length,audioCount,'over-limit selection rejected');
assert.equal(used.length,0,'discard branch creates no useCard and cannot alter use-card drills');
if(nativeSort)Array.prototype.sortBySeat=nativeSort;else delete Array.prototype.sortBySeat;
let rewards=0;const owner={};
Object.assign(p,{storage:{zhengsu_leijin:true,zhengsu_bianzhen:false,sst_yanzhen_reward:[{owner,name:'zhengsu_leijin'},{owner:p,name:'zhengsu_bianzhen'}]},getStorage:key=>p.storage[key]||[],popup(){},async chooseDrawRecover(n,prompt,forced){assert.equal(n,2);assert(forced);rewards++;}});
await skills.sst_yanzhen.subSkill.reward.content({}, {},p);assert.equal(rewards,1);assert.equal(sounds.at(-1)[0],'sst_yanzhen_other_voice');
p.storage.sst_yanzhen_reward=[{owner:p,name:'zhengsu_leijin'}];await skills.sst_yanzhen.subSkill.reward.content({}, {},p);assert.equal(sounds.at(-1)[0],'sst_yanzhen_self_voice');assert.equal(rewards,2);
await skills.sst_yanzhen.subSkill.reward.content({}, {},p);assert.equal(rewards,2,'processed reward cannot repeat');
const clips=JSON.parse(readFileSync(new URL('../audio/sara/originals/sources.json',import.meta.url)));
assert.equal(clips.length,20);for(const c of clips){assert(!c.error);assert(existsSync(c.output));assert(existsSync(c.original));assert(c.url?.startsWith('https://static.wikia.nocookie.net/') || c.source_file?.includes('九条裟罗'));assert(c.text);}
const groups=readFileSync(new URL('../ui/skill-voices.js',import.meta.url),'utf8');
assert(groups.includes('sst_yanzhen:["sst_yanzhen_place_voice","sst_yanzhen","sst_yanzhen_other_voice","sst_yanzhen_self_voice","sst_yanzhen_full_voice","sst_yanzhen_overflow_voice"]'));
assert(groups.includes('sst_wojie:["sst_wojie_discard_voice"]'));
assert.equal(clips.filter(clip=>clip.id.startsWith('sst_yanzhen_place_voice')).length,3,'all three placement clips move to Yanzhen');
const grant=[],equipment={color:'black'}, ally={isIn:()=>true,hasSkill:()=>false,getCards:()=>[],needsToDiscard:()=>0,
 async gain(card,from,animation){assert.equal(card,equipment);assert.equal(from,owner);assert.equal(animation,'give');},
 addTempSkill:(id,expiry)=>grant.push([id,expiry]),markAuto:(id,entries)=>grant.push([id,entries]),popup(){}};
Object.assign(owner,{countCards:()=>1,getCards:()=>[equipment],logSkill(){},chooseCard(){return choice({bool:true,cards:[equipment]});},chooseButton(){return choice({bool:true,links:[['','','zhengsu_leijin']]});}});
assert(skills.sst_yanzhen.filter({player:ally},owner));
await skills.sst_yanzhen.content({}, {player:ally},owner);
assert(grant.some(([id])=>id==='zhengsu_leijin'));assert(grant.some(([id])=>id==='sst_yanzhen_reward'));
const record=grant.find(([id,value])=>id==='sst_yanzhen_reward'&&Array.isArray(value));assert.equal(record[1][0].owner,owner);
grant.length=0;owner.chooseCard=()=>choice({bool:false});await skills.sst_yanzhen.content({}, {player:ally},owner);assert.equal(grant.length,0,'cancelled grant attaches no drills');
// Multi-card allocation must be all-or-nothing at activation and confirmation.
const oneSlot=p.hasEmptySlot;
p.hasEmptySlot=slot=>slot===1||slot===5;
const secondSha={...black,parentNode:{}};
const thirdSha={...black,parentNode:{}};
assert(skills.sst_yanzhen_place.filter(loss([black,secondSha,thirdSha]),p),'overflow triggers only the Easter egg');
assert(skills.sst_yanzhen_place.filter(loss([black,secondSha]),p));
let allocationMode='valid',allocationSettings;
p.chooseToMove=(prompt,forced)=>{assert.equal(forced,true);
 assert(prompt.includes('全部'));
 const next=choice({});allocationSettings=next.settings;
 next.forResult=async()=>{
  const initial=next.settings.list.map(row=>row[1]);
  assert(!next.settings.filterOk(initial),'undistributed cards cannot confirm');
  assert(next.settings.filterMove({link:black},1,initial),'empty slot accepts one card');
  assert(!next.settings.filterMove({link:secondSha},1,[[],[black],[]]),'occupied slot cannot receive another card');
  if(allocationMode==='cancel')return {bool:false};
  if(allocationMode==='partial')return {bool:true,moved:[[secondSha],[black],[]]};
  if(allocationMode==='stale'){secondSha.parentNode={};return {bool:true,moved:[[],[black],[secondSha]]};}
  const moved=next.settings.processAI(next.settings.list);
  assert(next.settings.filterOk(moved),'AI assigns all materials to distinct empty slots');
  return {bool:true,moved};
 };
 return next;
};
const previousEquips=equipped.length,previousSounds=sounds.length;
allocationMode='cancel';await skills.sst_yanzhen_place.content({},loss([black,secondSha]),p);assert.equal(equipped.length,previousEquips);assert.equal(sounds.length,previousSounds);
allocationMode='partial';await skills.sst_yanzhen_place.content({},loss([black,secondSha]),p);assert.equal(equipped.length,previousEquips,'forged partial allocation rejected');
allocationMode='stale';await skills.sst_yanzhen_place.content({},loss([black,secondSha]),p);assert.equal(equipped.length,previousEquips,'changed material prevents the whole allocation');
allocationMode='valid';await skills.sst_yanzhen_place.content({},loss([black,secondSha]),p);
assert.equal(p.storage.sst_wojie_count,undefined,'placement does not increase the discard-branch counter');
assert.equal(equipped.length,previousEquips+2);assert.equal(sounds.length,previousSounds+1,'one placement voice for entire allocation');
assert.deepEqual(new Set(equipped.slice(-2).flatMap(card=>card.cards)),new Set([black,secondSha]));
assert.deepEqual(new Set(equipped.slice(-2).flatMap(card=>card.subtypes)),new Set(['equip1','equip5']));
p.hasEmptySlot=oneSlot;
const native=readFileSync(new URL('../../../noname/library/element/content.js',import.meta.url),'utf8');
// Run the actual local gain expansion step: a selected virtual display card must
// resolve into its physical materials before insertion into the recipient hand.
const gainStart=native.search(/\n  gain: \[\r?\n/);
assert(gainStart>=0,'native gain definition located');
const gainSecond=native.indexOf('    async (event, trigger, player) => {',native.indexOf('    async (event, trigger, player) => {',gainStart)+1);
const gainThird=native.indexOf('    async (event, trigger, player) => {',gainSecond+1);
const gainStep=new Function('game','lib','get','_status','return ('+native.slice(gainSecond,gainThird).trim().replace(/,$/,'')+');')(game,lib,get,{});
const real={willBeDestroyed(){return false;}};const wrapper={isViewAsCard:true,cards:[real]};
const gainEvent={cards:[wrapper],finish(){throw new Error('gain unexpectedly emptied');}};
let gained;
await gainStep(gainEvent,null,{getHistory(name){assert.equal(name,'gain');return {push(event){gained=event.cards;}};}});
assert.deepEqual(gained,[real],'recipient gains real card rather than virtual equipment display');
assert(native.includes('next.oncard = event.oncard;'),'native chooseUseTarget forwards committed-use callback');
assert(native.includes('event.addCount !== false && !lib.filter.cardUsable'),'native chooseUseTarget retains card usage checks');
// Locked status uses the actual local native inference, not a test-only flag.
const isSource=readFileSync(new URL('../../../noname/get/is.js',import.meta.url),'utf8');
const lockedMethod=isSource.match(/  locked\(skill, player\) \{[\s\S]*?\n  \}/)?.[0];
assert(lockedMethod);
lib.skill=skills;
const locked=new Function('lib','return ({'+lockedMethod+'}).locked;')(lib);
assert(locked('sst_yanzhen'));assert(locked('sst_yanzhen_place'));assert(!locked('sst_wojie'));
assert.equal(skills.sst_yanzhen_place.forced,true);assert.equal(skills.sst_yanzhen.direct,true,'gift remains an optional selection');
const normalSlots=p.hasEmptySlot;
const originalChoose=p.chooseButton;
let askedUnexpectedly=false;
p.hasEmptySlot=slot=>slot===5;
p.chooseButton=()=>{askedUnexpectedly=true;throw new Error('unique slot must be bound automatically');};
const equipsBeforeUnique=equipped.length;
await skills.sst_yanzhen_place.content({},loss([black]),p);
assert(!askedUnexpectedly);assert.equal(equipped.length,equipsBeforeUnique+1,'equal material/slot count must place');
p.hasEmptySlot=()=>false;
const fullSound=sounds.length;
await skills.sst_yanzhen_place.content({},loss([black]),p);
assert.equal(sounds.length,fullSound+1);assert.equal(sounds.at(-1)[0],'sst_yanzhen_full_voice');
p.hasEmptySlot=slot=>slot===5;
await skills.sst_yanzhen_place.content({},loss([black,secondSha]),p);
assert.equal(sounds.at(-1)[0],'sst_yanzhen_overflow_voice');assert.equal(equipped.length,equipsBeforeUnique+1,'overflow places no partial subset');
assert(!skills.sst_yanzhen_place.filter(loss([red,blackShan]),p),'red Sha and black non-Sha do not trigger Easter eggs');
p.hasEmptySlot=normalSlots;p.chooseButton=originalChoose;
assert.equal(clips.filter(clip=>clip.source_file).length,2);
assert(clips.find(clip=>clip.id==='sst_yanzhen_full_voice1').trim_seconds[0]===1.3);
assert(clips.find(clip=>clip.id==='sst_yanzhen_overflow_voice1').trim_seconds===null);
// A black equipment discard recursively resolves the next activation before
// the outer activation continues with its remaining targets.
const stages=[],ranges=[],hitCounts=[];
const chainEnemies=Array.from({length:5},(_,index)=>({seat:index+1,remaining:20,isIn:()=>true,countDiscardableCards(user,area){assert.equal(user,chainPlayer);assert.equal(area,'he');return this.remaining;}}));
const chainEquipment=Array.from({length:4},()=>({...black}));
const chainPlayer={seat:0,storage:{},isIn:()=>true,getCards:area=>area==='e'?chainEquipment:[],hasEmptySlot:()=>false,
 logSkill(){},addTempSkill(id,expiry){assert.equal(id,'sst_wojie_count');assert.deepEqual(expiry,{global:'phaseAfter'});},
 countDiscardableCards(user,area){assert.equal(user,this);assert.equal(area,'he');return chainEquipment.length;},
 chooseTarget(prompt,range){ranges.push(range[1]);return choice({bool:true,targets:chainEquipment.length?[this,...chainEnemies.slice(0,range[1]-1)]:chainEnemies.slice(0,range[1])});},
 discardPlayerCard(target,area,forced){assert.equal(area,'he');assert(forced);return {set(){return {then(resolve,reject){(async()=>{
   if(target===chainPlayer){const card=chainEquipment.shift();await skills.sst_wojie.content({}, {getl:who=>({player:who,hs:[],es:[card]})},chainPlayer);}
   else {target.remaining--;hitCounts.push(target);}
 })().then(resolve,reject);}};}};}
};
const previousSeatSort=Array.prototype.sortBySeat;
Array.prototype.sortBySeat=function(start){assert.equal(start,chainPlayer);return this.sort((a,b)=>a.seat-b.seat);};
status.currentPhase=chainPlayer;
const savedAudio=game.trySkillAudio;
game.trySkillAudio=(id,player)=>{if(id==='sst_wojie_discard_voice'&&player===chainPlayer)stages.push(player.storage.sst_wojie_count);};
await skills.sst_wojie.content({}, {getl:()=>({hs:[],es:[{...black}]})},chainPlayer);
assert.deepEqual(stages,[1,2,3,4,5]);assert.deepEqual(ranges,[1,2,3,4,5]);assert.equal(hitCounts.length,11,'five activations discard 15 cards: four self discards plus eleven enemy cards after the initial loss');
assert.equal(chainEquipment.length,0);assert.equal(skills.sst_wojie_count.onremove,true,'native temp-skill removal clears its matching storage key');
delete chainPlayer.storage.sst_wojie_count;
chainPlayer.chooseTarget=(prompt,range)=>{assert.equal(range[1],1,'next turn starts at one');return choice({bool:false});};
await skills.sst_wojie.content({}, {getl:()=>({hs:[],es:[{...black}]})},chainPlayer);
assert.equal(chainPlayer.storage.sst_wojie_count,undefined,'cancel after reset does not increment');
if(previousSeatSort)Array.prototype.sortBySeat=previousSeatSort;else delete Array.prototype.sortBySeat;
game.trySkillAudio=savedAudio;
// AI considers actual opponent resources and self-equipment costs.
get.value=card=>card.value??3;get.attitude=(owner,target)=>target.hostile?-5:5;
const ownCards=[];
const aiOwner={hasSkill:()=>true,getCards:area=>area==='e'||area==='he'?ownCards:[],getDiscardableCards:(user,area)=>ownCards};
const enemyCards=Array.from({length:15},()=>({}));
const aiEnemy={hostile:true,countDiscardableCards:()=>enemyCards.length,getDiscardableCards:()=>enemyCards,getCards:()=>[]};
let world=[aiOwner,aiEnemy];game.filterPlayer=filter=>world.filter(filter);
ownCards.push({color:'black',value:2});
assert(skills._helpers.wojieSelfDiscardScore(aiOwner,ownCards[0],1)<skills._helpers.wojieDiscardTargetScore(aiOwner,aiEnemy,1),'one low-value equipment prefers immediate enemy discard over unnecessary chaining');
ownCards.push(...Array.from({length:3},()=>({color:'black',value:1})));
world=[aiOwner,...Array.from({length:4},()=>({...aiEnemy}))];
assert(skills._helpers.wojieDiscardTargetScore(aiOwner,aiOwner,1)>skills._helpers.wojieDiscardTargetScore(aiOwner,aiEnemy,1),'enough black equipment and opposing cards justify self discard');
ownCards[0].value=100;
assert(skills._helpers.wojieSelfDiscardScore(aiOwner,ownCards[0],1)<0,'expensive self equipment is not sacrificed blindly');
enemyCards.length=0;
assert(skills._helpers.wojieDiscardTargetScore(aiOwner,aiOwner,1)<0,'no opposing resources means no speculative self discard');
console.log('Sara: allocation, native visuals/gain, he-only discard, five nested activations, counter/reset/cancel, AI resources/costs and assets passed (simulation).');
