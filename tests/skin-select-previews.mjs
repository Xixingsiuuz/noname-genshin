import assert from 'node:assert/strict';
import {installSkinSelectPreviews} from '../ui/detail-portraits.js';
import {collectedPortraits} from '../ui/collected-portraits.js';
let callback;globalThis.MutationObserver=class{constructor(fn){callback=fn}observe(){}};
let buttons=[];const dialog={querySelectorAll:()=>buttons};const get={nodeintro:()=>dialog},lib={assetURL:'file:///game/'};
installSkinSelectPreviews(get,lib);const fn=get.nodeintro;installSkinSelectPreviews(get,lib);assert.equal(fn,get.nodeintro);
get.nodeintro({});let count=0;
for(const entry of Object.values(collectedPortraits))for(const v of [entry,...Object.values(entry.skins)]){
 if(!v.arena||!v.select)continue;
 buttons=[{style:{backgroundImage:`url("file:///game/extension/原神/${v.arena}")`}}];callback();assert.equal(buttons[0].style.backgroundImage,`url("file:///game/extension/原神/${v.select}")`);callback();count++;
}
buttons=[{style:{backgroundImage:'url("other-pack.png")'}}];callback();assert.equal(buttons[0].style.backgroundImage,'url("other-pack.png")');
console.log(`Skin preview simulation passed: ${count} default/skin images; unrelated images unchanged.`);
delete globalThis.MutationObserver;
