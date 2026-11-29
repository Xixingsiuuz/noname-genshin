import {chromium} from 'file:///C:/Users/22697/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';
const source=fs.readFileSync('character/skills/xinyan.js','utf8').replace(/^import .*;\r?\n/gm,'').replace('export default','return');
const css=fs.readFileSync('../../layout/default/layout.css','utf8')+fs.readFileSync('../../layout/long2/layout.css','utf8');
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{const page=await browser.newPage();await page.setContent(`<style>div{position:absolute}${css}</style><div id="arena" style="position:absolute;left:0;top:0;width:1000px;height:800px"></div>`);
const result=await page.evaluate(({source})=>{
 const arena=document.querySelector('#arena');const ui={arena,create:{dialog(){const d=document.createElement('div');d.className='dialog';d.innerHTML='<div class="content-container"><div class="content"></div></div>';d.contentContainer=d.firstChild;d.content=d.firstChild.firstChild;return d;},div(cls,parent){const d=document.createElement('div');d.className=cls.slice(1);parent.appendChild(d);return d;}}};
 const lib={config:{background_speak:false,background_music:'music_default'}};let audio;const game={playAudio(){audio=new EventTarget();audio.volume=1;return audio;}};
 const skills=new Function('ui','lib','game',source)(ui,lib,game);lib.skill=skills;skills.sst_yaobai_music.play(1,'ext:test','a','Border of Life','辛焱');audio.dispatchEvent(new Event('playing'));
 const d=lib.sstXinyanRock.prompt;const rect=d.getBoundingClientRect();return {height:rect.height,right:1000-rect.right,bottom:800-rect.bottom,opacity:d.style.opacity,top:d.style.top};
},{source});assert.ok(result.height>0);assert.equal(result.right,16);assert.equal(result.bottom,16);assert.equal(result.top,'auto');assert.equal(result.opacity,'0');console.log(result);

}finally{await browser.close();}

