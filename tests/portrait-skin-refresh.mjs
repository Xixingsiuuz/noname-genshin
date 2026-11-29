import assert from 'node:assert/strict';
import {installDetailPortraits} from '../ui/detail-portraits.js';
import {collectedPortrait,collectedPortraits} from '../ui/collected-portraits.js';
const callbacks=new Map();
globalThis.MutationObserver=class {constructor(fn){this.fn=fn}observe(node){callbacks.set(node,this.fn)}};
const lib={config:{skin:{}},assetURL:''};
const ui={create:{buttonPresets:{character(id){return {link:id,style:{backgroundImage:'native'}}}}},click:{}};
installDetailPortraits(ui,lib,{});
let count=0;
for(const [id,entry] of Object.entries(collectedPortraits)){
 const node=ui.create.buttonPresets.character(id);
 const expected=()=>`url("${collectedPortrait(lib,id,'select')}")`;
 assert.equal(node.style.backgroundImage,expected());
 // Native right-click selecting default replaces source with arena image.
 node.style.backgroundImage=`url("${entry.arena}")`;callbacks.get(node)();assert.equal(node.style.backgroundImage,expected(),id);
 for(const [skin,variant] of Object.entries(entry.skins)){
  lib.config.skin[id]=[skin,variant.arena];node.style.backgroundImage=`url("${variant.arena}")`;callbacks.get(node)();assert.equal(node.style.backgroundImage,expected(),`${id}/${skin}`);
 }
 delete lib.config.skin[id];node.style.backgroundImage='native default arena';callbacks.get(node)();assert.equal(node.style.backgroundImage,expected());
 lib.config.skin[id]=['unknown-plugin.png','plugin'];node.style.backgroundImage='plugin';callbacks.get(node)();assert.equal(node.style.backgroundImage,'plugin');delete lib.config.skin[id];count++;
}
console.log(`Portrait refresh simulation passed for ${count} characters and all registered skins.`);
delete globalThis.MutationObserver;
