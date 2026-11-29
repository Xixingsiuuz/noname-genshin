import assert from 'node:assert/strict';
import anchors from '../ui/zibai-eye-anchors.js';
import { anchorForImage, backgroundGeometry, currentEyeMode, flashEnvelope, firstBackgroundLayer, backgroundImageURL, energyRibbon, eyeColors, signalZibaiEyes } from '../ui/zibai-eyes.js';
assert.equal(currentEyeMode({storage:{sst_zibai_complete:true,sst_zibai_form:'yan'}}),'ren');
assert.equal(currentEyeMode({storage:{sst_zibai_form:'yun'}}),'yun');
assert.equal(currentEyeMode({storage:{}}),null);
assert.deepEqual(eyeColors.yan,['#DA7485','#FFE4C2']);
assert.equal(anchorForImage('https://host/image/skin/unknown.png'),null);
assert.equal(anchorForImage('bad%xx'),null);
for(const [path,a] of Object.entries(anchors)){
 assert.equal(anchorForImage('https://host/extension/%E5%8E%9F%E7%A5%9E/'+path),a);
 const g=backgroundGeometry(a.width,a.height,a,'cover','center top');
 assert.deepEqual(g,{sx:1,sy:1,x:0,y:0});
 for(const [x,y,rx,ry] of a.eyes)assert(x>rx&&y>ry&&x+rx<a.width&&y+ry<a.height);
}
const a={width:400,height:560};
assert.deepEqual(backgroundGeometry(200,200,a,'cover','center center'),{sx:.5,sy:.5,x:0,y:-40});
assert.deepEqual(backgroundGeometry(200,280,a,'100% auto','50% 0%'),{sx:.5,sy:.5,x:0,y:0});
assert.deepEqual(backgroundGeometry(200,200,a,'contain','left top'),{sx:200/560,sy:200/560,x:0,y:0});
assert.equal(backgroundGeometry(200,200,a,'cover','right 10px top 20px'),null);
assert.equal(flashEnvelope(0),0);assert.equal(flashEnvelope(100),1);assert.equal(flashEnvelope(900),0);
assert(flashEnvelope(400)>flashEnvelope(700));
// Serialized broadcasts remain standalone and harmless without a renderer/DOM.
new Function('return ('+signalZibaiEyes.toString()+')')()({},'flash','yun');
console.log('zibai eyes: per-image anchors, CSS crop geometry, three-state colors, complete baseline, 900ms envelope and standalone signal passed');

const portrait='https://host/extension/原神/image/character/arena/sst_zibai.png';
assert.equal(backgroundImageURL(`url("${portrait}"), url("https://host/image/character/default/female.jpg")`),portrait);
assert.equal(backgroundImageURL(`url('a,b(c).png'), url('fallback.png')`),'a,b(c).png');
assert.equal(backgroundImageURL('linear-gradient(red,blue), url("known.png")'),null);
assert.equal(firstBackgroundLayer('cover, contain'),'cover');
assert.deepEqual(backgroundGeometry(200,200,a,'cover, auto','50% 50%, 0% 0%'),{sx:.5,sy:.5,x:0,y:-40});
console.log('native multilayer portrait backgrounds: URL, geometry and unknown top-layer handling passed');

const band=energyRibbon(40,5,3,1,0,'yun'), moved=energyRibbon(40,5,3,1,1,'yun');
assert.equal(band.length,49);assert.equal(band.at(-1).half,0);
assert(band.slice(0,-1).every(p=>p.half>0 && Math.abs(Math.hypot(p.nx,p.ny)-1)<1e-8));
assert(band.some((p,i)=>p.y!==moved[i].y && p.half!==moved[i].half));
console.log('continuous energy ribbon: finite normals, uninterrupted interior width, tapered end and evolving shape passed');

assert.deepEqual(eyeColors.yun,["#6DBED5","#D9FAF4"]);

assert.deepEqual(eyeColors.ren,["#EACA66","#FFF6BF"]);
import { irisProfile } from '../ui/zibai-eyes.js';
// Every runtime crop must map a nonempty masked texture for all three forms.
for (const a of Object.values(anchors)) {
 const patches=irisProfile(a);
 assert.equal(patches.length,a.eyes.length);
 for(const p of patches){
  assert(p.w>0&&p.h>0&&[p.x,p.y,p.w,p.h].every(Number.isFinite));
  for(const state of ['blue','red','gold'])assert(p.eye.textures[state].startsWith('data:image/png;base64,'));
 }
}
console.log('six runtime crops: masked iris textures mapped for all three forms');

import { eyeTransition, skillEyeEnvelope } from '../ui/zibai-eyes.js';
const transition={};
assert.equal(eyeTransition(transition,'yun',0).yun,1);
assert.equal(eyeTransition(transition,'yan',10).yun,1);
const halfway=eyeTransition(transition,'yan',220);
assert(Math.abs(halfway.yun-.5)<1e-9 && Math.abs(halfway.yan-.5)<1e-9);
assert.deepEqual(eyeTransition(transition,'ren',220),halfway);
assert.equal(eyeTransition(transition,'ren',640).ren,1);
for(const t of [0,60,120,240,700,1100,1400,1500]) {
 const v=skillEyeEnvelope(t);assert(v>=0&&v<=1);
}
assert.equal(skillEyeEnvelope(0),0);assert.equal(skillEyeEnvelope(1500),0);
assert.equal(skillEyeEnvelope(700),1);
assert(skillEyeEnvelope(120)>0&&skillEyeEnvelope(120)<1);
assert(skillEyeEnvelope(1300)>0&&skillEyeEnvelope(1300)<1);
console.log('iris transition: midpoint, interruption continuity, completion and skill fade in/out passed');
