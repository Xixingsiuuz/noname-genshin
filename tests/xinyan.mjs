import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const source=fs.readFileSync('character/skills/xinyan.js','utf8').replace(/^import .*;\r?\n/gm,'').replace('export default','globalThis.skills=');
Array.prototype.sortBySeat=function(){return this;};
const chain=result=>({set(){return this;},async forResult(){return result;}});
let selections,drawn=0;const log=[];
const targets=[0,1,2].map(i=>({playerid:String(i),isIn:()=>true,async draw(){log.push('draw'+i);},async chooseToDiscard(){log.push('discard'+i);}}));
const player={storage:{},isIn:()=>true,chooseBool:()=>chain({bool:true}),logSkill(){},addSkill(){},chooseButtonOL:()=>chain(selections),chooseControl:()=>chain({index:1}),async draw(n){drawn=n;}};
const ctx={rockTracks:[],rockTrackTitles:{},game:{filterPlayer:f=>targets.filter(f),broadcastAll(){},trySkillAudio(){}},get:{rand:()=>1,translation:()=>"辛焱"},lib:{},_status:{currentPhase:player}};vm.createContext(ctx);vm.runInContext('Array.prototype.sortBySeat=function(){return this;};'+source,ctx);ctx.lib.skill=ctx.skills;
for(const [answers,expected] of [[[true,true,false],2],[[false,true,true],0],[[true,true,true],3]]){drawn=0;log.length=0;selections=Object.fromEntries(answers.map((x,i)=>[i,{links:[x?'摸一张牌':'弃置一张牌']}]));await ctx.skills.sst_yaobai.content({},null,player);assert.equal(drawn,expected);assert.equal(log.length,3);}
for(const lost of [0,1,3])assert.equal(ctx.skills.sst_gaoge.mod.cardUsable({name:'sha'},{getDamagedHp:()=>lost},1),lost+1);
assert.equal(ctx.skills.sst_gaoge.filter({card:{name:'sha'}}),true);assert.equal(ctx.skills.sst_gaoge.filter({card:{name:'shan'}}),false);
console.log('Xinyan simulation passed');

// 用可控时钟验证语音结束、回合结束与新旧播放的竞争。
let now=0;const timers=new Map();let timerId=0;const audios=[];
ctx.Date={now:()=>now};ctx.setInterval=fn=>{timers.set(++timerId,fn);return timerId;};ctx.clearInterval=id=>timers.delete(id);
ctx.lib.config={background_speak:true,background_music:'music_default',volumn_background:4};
ctx.game.playAudio=options=>{const listeners={};const audio={options,volume:1,paused:false,removed:false,addEventListener(name,fn){listeners[name]=fn;},emit(name){listeners[name]?.();},pause(){this.paused=true;},remove(){this.removed=true;}};audios.push(audio);return audio;};
const play=ctx.skills.sst_yaobai_music.play;
play(1,'ext:rock1.wav','a');assert.equal(audios.length,1);audios[0].emit('ended');assert.equal(audios.length,2);const song=audios[1];assert.equal(song.volume,.5);
play(null,null,'a');now=500;for(const fn of timers.values())fn();assert.equal(song.volume,.25);now=1000;for(const fn of timers.values())fn();assert.ok(song.paused&&song.removed);
play(2,'ext:rock2.wav','a');const pending=audios.at(-1);play(null,null,'a');const before=audios.length;pending.emit('ended');assert.equal(audios.length,before);
play(1,'ext:old.wav','a');const oldVoice=audios.at(-1);play(3,'ext:new.wav','a');const newVoice=audios.at(-1);oldVoice.emit('ended');assert.equal(audios.at(-1),newVoice);newVoice.emit('ended');assert.equal(audios.at(-1).options.path,'ext:new.wav');
play(null,null,'b');assert.ok(ctx.lib.sstXinyanRock.active);play(null,null,'a');
console.log('Rock playback lifecycle passed');

const prompts=[];let promptObstacles=[];
ctx.getComputedStyle=()=>({display:'block',visibility:'visible',opacity:'1'});
const arenaRect={top:0,left:0,right:1000,bottom:800,width:1000,height:800};
ctx.ui={create:{dialog(){const d={contentContainer:{style:{}},classList:{add(){}},content:{style:{}},style:{},contains(){return false;},getBoundingClientRect(){return {top:370,bottom:430,left:100,right:900,width:800,height:60};},removed:false,remove(){this.removed=true;}};prompts.push(d);return d;},div(cls,parent){const el={textContent:'',style:{}};parent.caption=el;return el;}},arena:{appendChild(){},getBoundingClientRect:()=>arenaRect,querySelectorAll:()=>promptObstacles}};
play(1,'ext:test.wav','a','Border of Life','辛焱');const v=audios.at(-1);assert.equal(prompts.length,0);v.emit('ended');const a=audios.at(-1);a.emit('playing');assert.equal(prompts.at(-1).content.caption.textContent,'辛焱正在演奏《Border of Life》…');
const firstPrompt=prompts.at(-1);play(2,'ext:next.wav','a','Lunar Clock ~ Luna Dial','辛焱');audios.at(-1).emit('ended');audios.at(-1).emit('playing');const secondPrompt=prompts.at(-1);now+=1000;for(const fn of timers.values())fn();assert.ok(firstPrompt.removed);assert.equal(secondPrompt.removed,false);audios.at(-1).emit('ended');now+=500;for(const fn of [...timers.values()])fn();assert.ok(secondPrompt.removed);
console.log('Performance prompt lifecycle passed');

// 原生BGM淡出后暂停，恢复使用同一节点，不改变进度。
const bgm={src:'native.mp3',volume:.5,paused:false,currentTime:42,playCalls:0,pause(){this.paused=true;},play(){this.paused=false;this.playCalls++;return Promise.resolve();}};ctx.ui.backgroundMusic=bgm;
const tick=ms=>{now+=ms;for(const fn of [...timers.values()])fn();};
play(1,'ext:rock.wav','a','Rock','辛焱');audios.at(-1).emit('ended');const rock=audios.at(-1);rock.emit('playing');tick(500);assert.equal(bgm.volume,.25);tick(500);assert.equal(bgm.volume,0);assert.ok(bgm.paused);assert.equal(bgm.currentTime,42);
play(2,'ext:rock2.wav','a','Rock2','辛焱');tick(1000);assert.ok(bgm.paused);assert.equal(bgm.playCalls,0);audios.at(-1).emit('ended');audios.at(-1).emit('playing');tick(1000);
play(null,null,'a');tick(1000);assert.equal(bgm.paused,false);assert.equal(bgm.currentTime,42);assert.equal(bgm.src,'native.mp3');tick(500);assert.equal(bgm.volume,.25);tick(500);assert.equal(bgm.volume,.5);assert.equal(ctx.lib.sstXinyanBgm,undefined);
console.log('Native BGM fade, pause, resume and repeated performance passed');


play(1,'ext:fixed.wav','a','Fixed','辛焱');audios.at(-1).emit('ended');audios.at(-1).emit('playing');const fixed=prompts.at(-1);assert.equal(fixed.style.right,'16px');assert.equal(fixed.style.bottom,'16px');assert.equal(fixed.style.top,'auto');assert.equal(fixed.style.opacity,'0');tick(225);assert.equal(fixed.style.opacity,'0.5');tick(225);assert.equal(fixed.style.opacity,'1');audios.at(-1).emit('ended');assert.equal(fixed.removed,false);tick(225);assert.equal(fixed.style.opacity,'0.5');tick(225);assert.ok(fixed.removed);console.log('Fixed bottom-right prompt fade-in and fade-out passed');

// 回合结束与阵亡的停止条件；覆盖低于、等于、高于一半的门槛。
for(const [draw,total,keep] of [[1,3,false],[2,4,true],[2,3,true]]){
 player.storage.sst_yaobai_full_track=draw*2>=total;
 let stops=0;ctx.game.broadcastAll=()=>{stops++};player.removeSkill=()=>{};
 await ctx.skills.sst_yaobai_music.content({}, {name:"phase"},player);
 assert.equal(stops,keep?0:1);assert.equal(player.storage.sst_yaobai_full_track,undefined);
}
player.storage.sst_yaobai_full_track=true;let deathStops=0;ctx.game.broadcastAll=()=>deathStops++;
await ctx.skills.sst_yaobai_music.content({}, {name:"die"},player);assert.equal(deathStops,1);
console.log('Half-threshold, turn-end continuation and death cleanup passed');

// 曲库全部听过后恢复完整随机池；未实际开始的音乐不记入。
ctx.rockTracks=['track-a','track-b','track-c'];ctx.get.rand=()=>0;
ctx._status.sstXinyanPlayedTracks=['track-a'];let selected;
ctx.game.broadcastAll=(fn,index,path)=>{selected=path};
await ctx.skills.sst_yaobai.content({},null,player);assert.equal(selected,'track-b');
ctx._status.sstXinyanPlayedTracks=['track-a','track-b'];
await ctx.skills.sst_yaobai.content({},null,player);assert.equal(selected,'track-c');
ctx._status.sstXinyanPlayedTracks=['track-a','track-b','track-c'];
await ctx.skills.sst_yaobai.content({},null,player);assert.equal(selected,'track-a');
delete ctx._status.sstXinyanPlayedTracks;
await ctx.skills.sst_yaobai.content({},null,player);assert.equal(selected,'track-a');
play(1,'track-new','a');assert.equal(ctx._status.sstXinyanPlayedTracks,undefined);
audios.at(-1).emit('ended');audios.at(-1).emit('playing');assert.ok(ctx._status.sstXinyanPlayedTracks.includes('track-new'));
console.log('Unplayed-track priority, full-pool fallback and actual-play recording passed');
