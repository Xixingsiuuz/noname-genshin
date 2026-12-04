import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as helpers from "../character/skills/heizou-clues.js";
const read=path=>readFileSync(path,"utf8");
const folder="../../noname/library/element/GameEvent/compilers/";
const strip=source=>source.replace(/^import .*;\r?\n/gm,"").replace(/export\s*\{[\s\S]*?\};?\s*$/,"");
const load=(file,name,args={})=>new Function(...Object.keys(args),strip(read(folder+file))+`;return ${name};`)(...Object.values(args));
const game={players:[],dead:[]},status={},lib={};
const Base=load("ContentCompilerBase.js","ContentCompilerBase",{game,_status:status});
const ArrayCompiler=load("ArrayCompiler.js","ArrayCompiler",{ContentCompilerBase:Base});
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const GeneratorFunction=Object.getPrototypeOf(function*(){}).constructor;
const AsyncGeneratorFunction=Object.getPrototypeOf(async function*(){}).constructor;
let compiler;
const bridge={compile:content=>compiler.compile(content)};
const AsyncCompiler=load("AsyncCompiler.js","AsyncCompiler",{AsyncFunction,compiler:bridge,ContentCompilerBase:Base});
const StepCompiler=load("StepCompiler.js","StepCompiler",{
  AsyncFunction,GeneratorFunction,AsyncGeneratorFunction,ContentCompilerBase:Base,compiler:bridge,
  // No browser sandbox is installed in Node; preserve its native Function recompile.
  security:{getIsolatedsFrom:()=>[undefined,undefined,Function],isSandboxRequired:()=>false},
  ErrorManager:{setCodeSnippet(){}},CodeSnippet:class{},ui:{},lib,get:{},game,ai:{},_status:status,
});
compiler=load("ContentCompiler.js","compiler",{ArrayCompiler,AsyncCompiler,StepCompiler,lib});
const engineEvent=read("../../noname/library/element/gameEvent.js");
const steps=engineEvent.slice(engineEvent.indexOf("  #step = 0;"),engineEvent.indexOf("  goto(step)"));
const Event=new Function(`return class {${steps}
  finished=false; getDefaultHandlerType(){return 'test'} callHandler(){} clearStepCache(){}
  finish(){this.finished=true} async waitNext(){}
}`)();
const get={itemtype:card=>card?.physical?"card":undefined};
const ui={cardPile:{childNodes:[]},discardPile:{childNodes:[]}};
const skillText=read("character/skills/heizou.js").replace(/^import .*;\r?\n/gm,"").replaceAll("export function ","function ").replace("export default","return");
const skills=new Function("lib","game","get","ui","_status",...Object.keys(helpers),skillText)(lib,game,get,ui,status,...Object.values(helpers));
const recorder=skills.sst_kanpo.subSkill.pool;
assert.equal(skills.sst_kanpo.group,"sst_kanpo_pool");
// Reproduce the former failure through the actual StepCompiler, not direct invocation.
const oldContent=new Function("pool","return function content(event,trigger){pool();}")(()=>{});
const broken=compiler.compile(oldContent);assert.equal(broken.type,"step");
await assert.rejects(()=>broken(new Event()),/pool is not defined/);
const first={name:"sha",physical:true},second={name:"shan",physical:true};
const dispatch=async triggername=>{
  assert(recorder.trigger.global.includes(triggername));
  const event=new Event();event.name=skills.sst_kanpo.group;event.triggername=triggername;event._trigger={name:"gameDraw"};
  const compiled=compiler.compile(recorder.content);assert.equal(compiled.type,"async");
  await compiled(event);assert(event.finished);
};
status.sst_kanpo_pool=[{name:"stale",physical:true}];ui.cardPile.childNodes=[first];
await dispatch("gameDrawBefore");assert.deepEqual(status.sst_kanpo_pool,[first]);
ui.cardPile.childNodes=[];game.players=[{_start_cards:[first],getCards:()=>[first,second],getAllHistory:()=>[]}];
await dispatch("gameDrawAfter");assert.deepEqual(status.sst_kanpo_pool,[first,second]);
for(const skill of [skills.sst_kanpo,skills.sst_luxin,recorder])assert.equal(compiler.compile(skill.content).type,"async");
console.log("PASS Heizou native compiler regression: previous StepCompiler closure failure reproduced; grouped gameDrawBefore/After recorder dispatch through real AsyncCompiler/ArrayCompiler succeeds, stale pool resets and initial cards retained; all Heizou content functions use async compilation.");
