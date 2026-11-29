import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const clean=s=>s.replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'');
const path='../../../noname/library/element/GameEvent/compilers/';
const lib={skill:{}},game={},get={},ui={},status={},played=[];
const Base=new Function('game','_status',clean(read(path+'ContentCompilerBase.js'))+'\nreturn ContentCompilerBase;')(game,status);
const ArrayCompiler=new Function('ContentCompilerBase',clean(read(path+'ArrayCompiler.js'))+'\nreturn ArrayCompiler;')(Base);
const array=new ArrayCompiler();
const compiler={compile:content=>array.compile(content)};
const AsyncFunction=(async()=>{}).constructor,GeneratorFunction=(function*(){}).constructor,AsyncGeneratorFunction=(async function*(){}).constructor;
const AsyncCompiler=new Function('AsyncFunction','compiler','ContentCompilerBase',clean(read(path+'AsyncCompiler.js'))+'\nreturn AsyncCompiler;')(AsyncFunction,compiler,Base);
// The security adapter selects the standard isolated Function constructor here;
// StepParser and compiler execution below are the unchanged local method bodies.
const security={getIsolatedsFrom:()=>[null,null,Function],isSandboxRequired:()=>false};
const StepCompiler=new Function('AsyncFunction','GeneratorFunction','AsyncGeneratorFunction','ContentCompilerBase','compiler','security','ErrorManager','CodeSnippet','ui','lib','get','game','ai','_status',
 clean(read(path+'StepCompiler.js'))+'\nreturn StepCompiler;')(AsyncFunction,GeneratorFunction,AsyncGeneratorFunction,Base,compiler,security,{setCodeSnippet(){}},class {},ui,lib,get,game,{},status);
const step=new StepCompiler(),asyncCompiler=new AsyncCompiler();
function event(player){let current=0,pending=null;return {player,name:'pre_sst_miyan_backup',finished:false,
 get step(){return current;},set step(n){pending=n;},updateStep(){if(pending!==null){current=pending;pending=null;}},
 finish(){this.finished=true;},getDefaultHandlerType(){return 'onNext';},callHandler(){},clearStepCache(){},async waitNext(){},
};}
const skills=new Function('lib','game','get','ui','_status',read('../character/skills/gaming.js').replace(/^import .*;\r?\n/gm,'').replace(/export function/g,'function').replace(/export const/g,'const').replace('export default','return'))(lib,game,get,ui,status);
const owner={isDead:()=>false,isOut:()=>false};
const card={tags:[],addGaintag(tag){this.tags.push(tag);}};
const record=skills.sst_baobiao.subSkill.record;
// Dispatch from the actual main-skill group rather than an unmounted recorder.
assert.equal(skills.sst_baobiao.group,'sst_baobiao_record');
assert(record.trigger.global.includes('showCardsAfter'));
const legacy= new Function('return '+record.content.toString().replace('async content','function content'))();
const broken=event(owner);broken._trigger={cards:[card]};
await assert.rejects(()=>step.compile(legacy)(broken),/tag is not defined/);
assert(asyncCompiler.filter(record.content));assert(!step.filter(record.content));
for(const isFlash of [false,true]){
 const trigger={cards:[card],isFlash};
 if(!record.filter(trigger)) continue;
 const evt=event(owner);evt._trigger=trigger;
 await asyncCompiler.compile(record.content)(evt);
}
assert.deepEqual(card.tags,['sst_baobiao_tag']);
for(const info of Object.values(skills))for(const child of [info,...Object.values(info.subSkill||{})])
 for(const key of ['content','precontent'])if(typeof child[key]==='function')assert(asyncCompiler.filter(child[key]));
console.log('PASS Gaming: reproduced closure failure; mounted recorder via local AsyncCompiler/ArrayCompiler; reveal excluded; event callback audit passed.');
