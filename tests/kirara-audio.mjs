import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const calls=[];
const game={trySkillAudio:(...args)=>calls.push(args)};
const skills=new Function('game','lib','get','ui','_status',read('../character/skills/kirara.js').replace(/^import .*;\r?\n/gm,'').replace('export default','return'))(game,{}, {}, {}, {});
const voices=new Function(read('../character/voices.js').replace('export default','return'))();
const lib={skill:skills,translate:voices,characterSubstitute:{}};
const get={info:id=>skills[id],character:()=>({tempname:[]})};
const Audio=new Function('get','lib',read('../../../noname/get/audio.js').replace(/^import .*;\r?\n/gm,'').replace(/export\s*\{[\s\S]*?\};?\s*$/,'')+'\nreturn Audio;')(get,lib);
const clips=Audio.skill({skill:'sst_bupa_voice'}).audioList;
assert.equal(clips.length,2);
for(const clip of clips){
 const path=new URL('../'+clip.file.replace(/^ext:原神\//,''),import.meta.url);assert.ok(fs.existsSync(path),clip.file);
 assert.equal(fs.readFileSync(path).subarray(0,4).toString(),'RIFF');assert.ok(clip.text);
}
const owner={},attacker={};
async function dispatch(evt){
 // 从拥有者技能的 trigger 契约派发，不能直接调用内容来掩盖挂载错误。
 const skill=skills.sst_bupa;
 for(const [role,name] of Object.entries(skill.trigger)){
  if(name==='useCardToTargeted'&&evt[role]===owner&&skill.filter(evt,owner))await skill.content({},evt,owner);
 }
}
await dispatch({player:attacker,target:owner,card:{name:'sha'},targets:[owner]});assert.equal(calls.length,1);
assert.equal(calls[0][0],'sst_bupa_voice');
await dispatch({player:attacker,target:owner,card:{name:'sha'},targets:[owner,attacker]});
await dispatch({player:owner,target:attacker,card:{name:'sha'},targets:[attacker]});
await dispatch({player:attacker,target:owner,card:{name:'juedou'},targets:[owner]});assert.equal(calls.length,1);
console.log('Kirara target-side trigger dispatch, sole-target exclusions, native audio paths/subtitles and WAV headers passed');
