import assert from "node:assert/strict";
import { installDetailPortraits, hutaoPortrait } from "../ui/detail-portraits.js";
const dialogs=[],observers=[];let writes=0;
const lib={config:{skin:{}},assetURL:""};
globalThis.document={getElementById:()=>true,querySelectorAll:()=>dialogs};
globalThis.MutationObserver=class { constructor(callback){this.callback=callback;observers.push(this);}observe(node,options){this.node=node;assert.deepEqual(options.attributeFilter,["style"]);} };
const ui={create:{buttonPresets:{character(id){return {link:id,style:{}};}}},click:{charactercard(){
  const style=new Proxy({}, {set(target,key,value){writes++;target[key]=value;return true;}});
  const portrait={style};const dialog={portrait,querySelector:()=>portrait,classList:{add(){}}};dialogs.push(dialog);return dialog;
}}};
installDetailPortraits(ui,lib);const wrapped=ui.click.charactercard;installDetailPortraits(ui,lib);assert.equal(ui.click.charactercard,wrapped);
const dialog=ui.click.charactercard("sst_hutao");assert(dialog.portrait.style.backgroundImage.includes("detail/sst_hutao.png"));
assert(ui.create.buttonPresets.character("sst_hutao").style.backgroundImage.includes("select/sst_hutao.png"));
for(const [skin,name] of [["1.png","hutao-skin1"],["2.png","hutao-skin2"]]) {
  lib.config.skin.sst_hutao=[skin,"extension/原神/image/skin/sst_hutao/"+skin];
  // Native skin click saves config and changes the main portrait. The observer only substitutes its detail crop.
  dialog.portrait.style.backgroundImage="native-avatar";observers[0].callback();
  assert(dialog.portrait.style.backgroundImage.includes("sst_hutao/detail/"+skin));
  assert(ui.create.buttonPresets.character("sst_hutao").style.backgroundImage.includes("sst_hutao/select/"+skin));
  assert.equal(dialog.portrait.style.backgroundSize,"cover");
  assert.equal(dialog.portrait.style.backgroundPosition,"center center");
  const before=writes;observers[0].callback();assert.equal(writes,before,"no MutationObserver feedback loop");
}
delete lib.config.skin.sst_hutao;observers[0].callback();assert(hutaoPortrait(lib,"detail").endsWith("detail/sst_hutao.png"));
assert.equal(ui.create.buttonPresets.character("other").style.backgroundImage,undefined);
console.log("PASS: Hu Tao native skin config selects independent small/detail crops; live-style refresh is idempotent (DOM simulation, no game UI).");
