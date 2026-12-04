import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
const skill=read("character/skills/heizou.js");
assert.equal((skill.match(/set\("selectTarget", \[0, 1\]\)/g)||[]).length,2);
assert(read("ui/heizou-clues.js").includes('set("selectButton",[0,1])'));
const content=read("../../noname/library/element/content.js");
const checkSource=read("../../noname/game/check.js");
const hookSource=read("../../noname/library/hooks/index.js");
const selection=checkSource.slice(checkSource.indexOf("  processSelection("),checkSource.indexOf("\n  button("));
const autoHook=hookSource.slice(hookSource.indexOf("    function autoConfirm("),hookSource.indexOf("    function createChooseAll(")).trim().replace(/,$/,"");
const node=()=>({link:["heart",6,"tao"],addTempClass(){},classList:{set:new Set(),add(c){this.set.add(c)},remove(c){this.set.delete(c)},contains(c){return this.set.has(c)}}});
const oldAdd=Array.prototype.add;
Array.prototype.add=function(item){if(!this.includes(item))this.push(item);return this};
try {
for(const auto of [false,true])for(const type of ["button","target"]){
  let paused=false,submits=0,closed=0,phase="initial";
  const item=node(),ui={selected:{buttons:[],targets:[]},create:{buttonChooseAll(){}},click:{ok(){submits++;paused=false;event.result={bool:true,links:[item.link],targets:[item]}}}};
  const get={select:r=>r,info:()=>({}),itemtype:item=>item===event.dialog?"dialog":undefined},lib={filter:{cardAiIncluded:()=>true},skill:{global:[]},config:{auto_confirm:auto}},status={};
  const event={selectButton:[0,1],selectTarget:[0,1],closeDialog:true,forced:type==="button",prompt:false,filterButton:()=>true,filterOk:()=>ui.selected[type+"s"].length===1,isMine:()=>true,
    dialog:{buttons:[item],style:{},open(){},close(){closed++}},resume(){paused=false}};
  const game={callHook(){},pause(){paused=true},expandSkills(){},check(){
    const result=process({type,items:[item],event,useCache:false,isSelectable:()=>true});
    const ok=result.ok&&event.filterOk();
    assert.equal(result.auto,false,"variable selection range suppresses native automatic submission");
    hook(event,{ok,auto:result.auto,autoConfirm:lib.config.auto_confirm});
    if(phase==="initial")assert(!ok);else assert(ok);
  }};
  const process=new Function("ui","get","lib","game",`return ({${selection}}).processSelection`)(ui,get,lib,game);
  const hook=new Function("get","ui","_status",`return (${autoHook})`)(get,ui,status);
  const player={getSkills:()=>[]};
  const start=content.indexOf(`  choose${type==="button"?"Button":"Target"}: [`);
  const end=type==="button"?content.indexOf("  async chooseCardOL",start):content.indexOf("  chooseCardTarget:",start);
  const segment=content.slice(start,end).trim().replace(/,$/,"");
  const steps=new Function("game","get","ui","lib","_status",`return ({${segment}}).choose${type==="button"?"Button":"Target"}`)(game,get,ui,lib,status);
  await steps[0](event,null,player);
  assert(paused);assert.equal(submits,0,"native initial check followed by pause must remain waiting");
  phase="selected";ui.selected[type+"s"].push(item);game.check();assert.equal(submits,0);assert(paused);
  ui.click.ok();assert.equal(submits,1);assert(!paused);
  await steps[1](event,null,player);assert(!paused);assert(closed>0);
}
} finally {if(oldAdd)Array.prototype.add=oldAdd;else delete Array.prototype.add}
console.log("PASS Heizou UI: local native chooseButton/chooseTarget initial check-and-pause, manual submission, cleanup, both auto-confirm settings; simulation, not an in-game visual test.");
