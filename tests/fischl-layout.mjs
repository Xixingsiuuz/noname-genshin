import { chromium } from 'file:///C:/Users/22697/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8');
const source=read('character/skills/fischl.js').replace(/^import .*;\r?\n/gm,'').replaceAll('export function ','function ').replaceAll('export const ','const ').replace('export default','const skills =')+'\nreturn {startView,stopView,skills,installFischlReplay};';
const fxSource=read('ui/effects/ruzhen/summon.js').replace('export function ','function ')+'\nreturn playRuzhenSummon;';
const standard=read('../../card/standard.js');
const nativeZhangba=standard.slice(standard.indexOf('    zhangba_skill: {'),standard.indexOf('    guanshi_skill: {'));
const native=read('../../noname/ui/index.js');
const updatehl=native.slice(native.indexOf('  updatehl() {')+2,native.indexOf('  updateh(compute) {'));
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try {
 for(const {width,zoom} of [{width:1920,zoom:1},{width:900,zoom:1},{width:1280,zoom:1.5}]){
 const viewportWidth=Math.round(width*zoom);
 const page=await browser.newPage({viewport:{width:viewportWidth,height:1080}});
 await page.setContent(`<style>${read('../../layout/default/layout.css')}${read('../../layout/newlayout/global.css')}${read('../../layout/long2/layout.css').replace(/@import[^;]+;/g,'')}</style><div id="arena" class="single-handcard" style="display:block;left:0;top:0;width:${width}px;height:${1080/zoom}px;transform:scale(${zoom});transform-origin:top left"><div id="me"><div id="handcards1"><div class="handcards"></div></div><div id="handcards2"><div class="handcards"></div></div></div></div>`);
 const result=await page.evaluate(async({source,updatehl,nativeZhangba,fxSource})=>{
 const makeCard=()=>{const c=document.createElement('div');c.className='card';c.innerHTML='<div class="image"></div><div class="info"><span></span></div><div class="name"></div><div class="gaintag"></div>';c.node={info:c.children[1],name:c.children[2]};c.init=info=>{c.name=info[2];c.dataset.name=info[2];return c;};c.addGaintag=tag=>{c.querySelector(".gaintag").textContent=tag;};return c;};
 const h1=document.querySelector('#handcards1 .handcards'),h2=document.querySelector('#handcards2 .handcards');
 const hand=h1;
 const ordinary=makeCard(),bell=makeCard();bell.classList.add('glows');hand.append(ordinary,bell);
 const proto={*iterableGetCards(position='h',filter){for(const c of [...h1.children,...h2.children]){if((position.includes('s')&&c.classList.contains('glows')||position.includes('h')&&!c.classList.contains('glows'))&&(!filter||filter(c)))yield c;}}};
 const player=Object.assign(document.createElement('div'),proto,{storage:{},node:{handcards1:h1,handcards2:h2},isIn:()=>true,hasSkill:()=>true});
 player.marks={};player.markSkill=(id)=>{player.marks[id]={text:"真"};};player.className="player";player.node.count=document.createElement("div");player.node.count.className="count";player.append(player.node.count);document.querySelector("#arena").append(player);
 const recipient={};const given=[],thrown=[];player.$give=(...args)=>given.push(args);player.$throw=(...args)=>thrown.push(args);
 const videoEntries=[];const game={videoContent:{},addVideo:(type,owner,infos)=>videoEntries.push({type,owner,infos}),me:player,filterPlayer:fn=>[player,recipient].filter(fn)};const pile=document.createElement('div');for(let i=0;i<8;i++){const c=makeCard();c.name='sha';pile.append(c);}const original=[...pile.children];
 const ui={selected:{cards:[]},cardPile:pile,create:{card:makeCard},handcards1Container:h1.parentNode,handcards2Container:h2.parentNode,refresh(){},getSpreadOffset:()=>({spreadLeft:0,spreadRight:0}),updateh(){}};
 const lib={skill:{zhangba_skill:{viewAs:{name:"sha"}}},config:{fold_card:true},hooks:{checkBegin:[],checkEnd:[],uncheckEnd:[]},filter:{cardRespondable:()=>true,cardEnabled:()=>true,cardUsable:()=>true}};const get={cardsInfo:cards=>cards.map(c=>[c.suit,c.number,c.name,c.nature]),infoCards:infos=>infos.map(info=>makeCard().init(info)),is:{singleHandcard:()=>true},position:card=>card.parentNode===pile?"c":card.position||"h"};
 ui.updatehl=new Function('ui','game','lib','return ({'+updatehl+'}).updatehl;')(ui,game,lib);
 const status={event:{player,name:'chooseToRespond',isMine:()=>true,filterCard:()=>true}};
 ui.arena=document.querySelector('#arena');
 const playFX=new Function(fxSource)();
 const view=new Function('lib','game','get','ui','_status','playRuzhenSummon',source)(lib,game,get,ui,status,playFX);
 view.startView(player);await new Promise(r=>setTimeout(r,120));
 const firstDisplayFX=document.querySelectorAll('.sst-ruzhen-summon-fx').length;
 await new Promise(r=>setTimeout(r,750));
 const copies=[...hand.querySelectorAll('.sst-ruzhen-preview')];
 const bounds=copies.map(c=>{const r=c.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};});
 const normalShadow=getComputedStyle(ordinary).boxShadow;
 const purpleStyle=copies.every(c=>getComputedStyle(c).boxShadow.includes('170, 131, 237')&&c.querySelector('.gaintag').textContent==='牌堆底'&&getComputedStyle(c.querySelector('.gaintag')).color==='rgb(238, 225, 255)');
 const shape=shadow=>shadow.replace(/rgba?\([^)]+\)/g,'COLOR');
 const nativeGlowShape=shape(getComputedStyle(bell).boxShadow)===shape(getComputedStyle(copies[0]).boxShadow);
 const noHoverRule=!document.querySelector('#sst-ruzhen-card-style').textContent.includes(':hover');
 copies[0].classList.add('selected');ordinary.classList.add('selected');
 const nativeSelected=getComputedStyle(copies[0],'::after').boxShadow===getComputedStyle(ordinary,'::after').boxShadow;
 copies[0].classList.remove('selected');ordinary.classList.remove('selected');
 const facts={nativeGlowShape,noHoverRule,nativeSelected,purpleStyle,firstDisplayFX,copies:copies.length,ruleCards:[...player.iterableGetCards('hs')].length,ordinaryCards:[...player.iterableGetCards('h')].length,bell:[...player.iterableGetCards('s')].length,tail:[...hand.children].slice(-4).every(c=>copies.includes(c)),unchanged:original.every((c,i)=>pile.children[i]===c),bounds};
 facts.selectable=copies.every(c=>c.classList.contains('selectable'));
 status.event.skill='zhangba_skill';status.event.position='hs';status.event.filterCard=()=>true;
 lib.hooks.checkEnd.forEach(fn=>fn());
 facts.materials=[...player.iterableGetCards('hs')].filter(c=>original.includes(c)).length===4;
 const zhangba=new Function('get','return ({'+nativeZhangba+'}).zhangba_skill;')(get);
 player.countCards=(position,filter)=>[...player.iterableGetCards(position,filter)].length;
 facts.nativeZhangba=zhangba.position==='hs'&&zhangba.selectCard===2&&zhangba.filter(status.event,player);

 ui.selected.cards.push(ordinary,original.at(-1));lib.hooks.checkEnd.forEach(fn=>fn());
 facts.mixedSelected=copies[0].classList.contains('selected')&&ui.selected.cards.length===2;
 ui.selected.cards.length=0;delete status.event.skill;

 // chooseToUse also covers Shan, Wuxie and rescue windows: they must not require
 // an ordinary proactive-use target. Target selection remains native afterward.
 status.event.name='chooseToUse';player.hasUseTarget=()=>false;
 lib.hooks.checkEnd.forEach(fn=>fn());facts.useWindowSelectable=copies.every(c=>c.classList.contains('selectable'));
 status.event.name='chooseToRespond';lib.hooks.checkEnd.forEach(fn=>fn());

 status.event.filterCard=()=>false;lib.hooks.checkEnd.forEach(fn=>fn());facts.disabled=copies.every(c=>!c.classList.contains('selectable'));
 status.event.filterCard=()=>true;lib.hooks.checkEnd.forEach(fn=>fn());
 // A hostile DOM reorder must be repaired without moving any real pile cards.
 hand.prepend(...copies.toReversed());await new Promise(r=>setTimeout(r,50));
 facts.orderRestored=[...hand.children].filter(c=>!c.classList.contains('removing')).slice(-4).every((c,i)=>c===copies[i]);
 pile.removeChild(original.at(-1));await new Promise(r=>setTimeout(r,60));
 const incoming=[...hand.querySelectorAll('.sst-ruzhen-preview')].at(-1);
 const firstFX=[...document.querySelectorAll('.sst-ruzhen-summon-fx')];
 facts.singleFX=firstFX.length===1&&firstFX[0].style.pointerEvents==='none'&&firstFX[0].style.zIndex==='3';
 if(firstFX.length){const a=firstFX[0].getBoundingClientRect(),b=incoming.getBoundingClientRect();facts.singleFXAligned=Math.abs((a.left+a.right-b.left-b.right)/2)<2&&Math.abs((a.top+a.bottom-b.top-b.bottom)/2)<2;}
 facts.entryAtRight=Math.abs(incoming.getBoundingClientRect().left-bounds.at(-1).left)<2;
 const entryOpacity=Number(getComputedStyle(incoming).opacity);
 facts.entryFading=entryOpacity>0&&entryOpacity<1;
 facts.noCustomFade=hand.querySelectorAll('.sst-ruzhen-preview.removing').length===0;
 const movement=view.skills.sst_ruzhen.subSkill.movement;
 const gain={name:'gain',getg:target=>target===recipient?[original.at(-1)]:[]};
 await movement.content({},gain,player);await movement.content({},gain,player);
 facts.given=given.length===1&&given[0][1]===recipient&&given[0][2]===false&&given[0][3]===false;

 await new Promise(r=>setTimeout(r,700));facts.appearanceRestored=[...hand.querySelectorAll('.sst-ruzhen-preview')].every(c=>c.style.opacity==='1');
 facts.leftMoved=copies[1].getBoundingClientRect().left < bounds[1].left-30;
 facts.refreshed=hand.querySelectorAll('.sst-ruzhen-preview').length===4;
 const discarded=original.at(-2);pile.removeChild(discarded);discarded.position='d';
 await movement.content({},{name:'cardsDiscard',cards:[discarded]},player);
 await movement.content({},{name:'cardsDiscard',cards:[discarded]},player);
 facts.discarded=thrown.length===1&&thrown[0][2]===false;
 await new Promise(r=>setTimeout(r,800));
 const batch=[pile.lastChild,pile.lastChild.previousSibling];batch.forEach(c=>pile.removeChild(c));
 await new Promise(r=>setTimeout(r,120));
 const batchFX=[...document.querySelectorAll('.sst-ruzhen-summon-fx')];
 const finalSlots=[...hand.querySelectorAll('.sst-ruzhen-preview')].slice(-2);
 facts.batchFX=batchFX.length===2&&batchFX.every((fx,i)=>{const a=fx.getBoundingClientRect(),b=finalSlots[i].getBoundingClientRect();return Math.abs((a.left+a.right-b.left-b.right)/2)<2;});
 view.stopView(player);facts.fxCleaned=document.querySelectorAll('.sst-ruzhen-summon-fx').length===0;facts.cleaned=hand.children.length===2&&player.iterableGetCards===proto.iterableGetCards;
 facts.videoRecorded=videoEntries.some(e=>e.type==='sstRuzhenView'&&e.owner===player&&e.infos.length===4);
 status.video=true;view.installFischlReplay();
 const snapshot=[['spade',1,'sha'],['heart',2,'shan'],['club',3,'tao'],['diamond',4,'wuxie']];
 game.videoContent.sstRuzhenView(player,snapshot);await new Promise(r=>setTimeout(r,100));
 facts.replayCards=[...hand.querySelectorAll('.sst-ruzhen-preview')].map(c=>c.dataset.name).join(',')==='sha,shan,tao,wuxie';
 facts.publicBadge=player.classList.contains('sst-ruzhen-awakened')&&player.marks.sst_ruzhen?.text==='真'&&!player.querySelector('.sst-ruzhen-success');
 facts.publicCounter=getComputedStyle(player.node.count).boxShadow.includes('170, 131, 237');
 const other=document.createElement('div');game.me=other;await new Promise(r=>setTimeout(r,130));
 facts.replayPrivate=hand.querySelectorAll('.sst-ruzhen-preview').length===0;
 view.stopView(player);return facts;
 },{source,updatehl,nativeZhangba,fxSource});
 assert.ok(result.purpleStyle&&result.nativeGlowShape&&result.noHoverRule&&result.nativeSelected);assert.equal(result.firstDisplayFX,4);assert.equal(result.copies,4);assert.equal(result.ruleCards,6);assert.equal(result.ordinaryCards,1);assert.equal(result.bell,5);assert.ok(result.tail&&result.unchanged&&result.refreshed&&result.cleaned&&result.selectable&&result.materials&&result.nativeZhangba&&result.mixedSelected&&result.useWindowSelectable&&result.disabled&&result.orderRestored&&result.noCustomFade&&result.appearanceRestored&&result.entryAtRight&&result.entryFading&&result.given&&result.discarded&&result.leftMoved&&result.singleFX&&result.singleFXAligned&&result.batchFX&&result.fxCleaned&&result.videoRecorded&&result.replayCards&&result.publicBadge&&result.publicCounter&&result.replayPrivate);
 for(let i=1;i<result.bounds.length;i++)assert.ok(result.bounds[i].left-result.bounds[i-1].left>=30,"native cards must have visible spacing");
 for(const b of result.bounds){assert.ok(b.right>b.left && b.bottom>b.top);assert.ok(b.left>=0&&b.right<=viewportWidth+1,JSON.stringify(b));assert.ok(b.top>=0&&b.bottom<=1081,JSON.stringify(b));}
 console.log(`${width} @ ${zoom}`,JSON.stringify(result));await page.close();
 }
} finally {await browser.close();}
