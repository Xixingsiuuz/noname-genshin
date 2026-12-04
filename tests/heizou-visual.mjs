// Real browser DOM + local native card/dialog constructors and CSS; no saved game.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile, mkdir, writeFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const {chromium}=await import('file:///C:/Users/22697/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const root=resolve("../.."),out=resolve("docs/heizou-feedback");await mkdir(out,{recursive:true});
const original=await readFile(resolve(root,"index.html"),"utf8");
const map=original.match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
const html=`<!doctype html><meta charset="utf-8">${map}<link rel="stylesheet" href="/layout/default/layout.css"><link rel="stylesheet" href="/theme/simple/style.css"><body><div id="window"><div id="arena"></div></div>`;
const server=createServer(async(req,res)=>{
  try{
    if(req.url==="/fixture"){res.setHeader("Content-Type","text/html;charset=utf-8");res.end(html);return;}
    const file=resolve(root,"."+decodeURIComponent(req.url.split("?")[0]));if(!file.startsWith(root+sep))throw Error("outside root");
    res.setHeader("Content-Type",({".js":"text/javascript",".css":"text/css",".png":"image/png"})[extname(file)]||"application/octet-stream");res.end(await readFile(file));
  }catch{res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1100,height:720}});
  await page.goto(`http://127.0.0.1:${server.address().port}/fixture`);
  await page.evaluate(async()=>{
    const {lib,ui}=await import("/noname.js");await import("/noname/init/polyfill.js");
    lib.config={touchscreen:false,cardtempname:"default",card_style:"default",duration:500};lib.assetURL="/";
    const {default:standard}=await import("/card/standard.js");Object.assign(lib.card,standard.card);Object.assign(lib.translate,standard.translate);
    ui.window=document.getElementById("window");ui.arena=document.getElementById("arena");ui.dialogs=[];ui.update=()=>{};
    const helper=await import("/extension/原神/ui/heizou-clues.js");helper.installClueStyle(document);
    window.fixture={lib,ui,helper};
    window.make=()=>{
      const d=ui.create.dialog("勘破：哪张牌是该角色的起始手牌中的牌？",[[["heart",1,"wanjian"],["spade",13,"dawan"],["diamond",11,"shan"]],"vcard"],"hidden");
      d.classList.add("sst-kanpo-question");d.open();return d;
    };
  });
  for(const correct of [true,false]){
    await page.evaluate(()=>{window.d=window.make()});await page.waitForTimeout(550);
    const before=await page.evaluate(()=>Array.from(d.buttons,c=>{const r=c.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}));
    await page.evaluate(correct=>{window.done=false;window.feedback=fixture.helper.animateClueResult(d,0,correct,{correctIndices:correct?[0]:[1]}).then(()=>{window.done=true})},correct);
    await page.waitForTimeout(650);
    const mid=await page.evaluate(()=>({done,shadow:getComputedStyle(d.buttons[0],"::after").boxShadow,cards:Array.from(d.buttons,c=>getComputedStyle(c).opacity),frames:Array.from(d.querySelectorAll(".sst-kanpo-border"),c=>getComputedStyle(c).opacity),shell:getComputedStyle(document.querySelector(".sst-kanpo-shell")).opacity,rects:Array.from(d.buttons,c=>{const r=c.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})}));
    assert(!mid.done);assert.deepEqual(mid.rects,before,"native cards must not move, stretch or resize");assert(Number(mid.shell)<0.01);
    if(correct){assert(mid.shadow.includes("10, 155, 67"));assert(Number(mid.cards[0])>0);assert(Number(mid.cards[1])<0.01)}
    else{
      assert.equal(mid.frames.length,0,"feedback must retain real card faces, not border-only clones");
      assert(mid.cards.every(n=>Number(n)>0));
      const feedback=await page.evaluate(()=>Array.from(d.buttons,c=>({shadow:getComputedStyle(c,"::after").boxShadow,opacity:getComputedStyle(c,"::after").opacity,timing:c.getAnimations()[0].effect.getTiming()})));
      assert(feedback[0].shadow.includes("255, 0, 0"));assert(feedback[1].shadow.includes("10, 155, 67"));assert(feedback[2].shadow.includes("255, 0, 0"));
      assert(feedback.every(c=>Number(c.opacity)>.99));
      assert(feedback.every(c=>c.timing.duration===1400&&c.timing.delay===350),"all three full cards use correct-answer timing");
    }
    await page.screenshot({path:resolve(out,correct?"correct-mid.png":"wrong-mid.png")});
    await page.evaluate(()=>feedback);assert(await page.evaluate(()=>done));
    assert.equal(await page.locator(".sst-kanpo-shell,.sst-kanpo-border").count(),0);
    await page.evaluate(()=>d.close());await page.waitForTimeout(550);
  }
  // Integrate the actual answer helper: it must not close/return midway through feedback.
  await page.evaluate(()=>{
    const maps=[["heart",1,"wanjian"],["spade",13,"dawan"],["diamond",11,"shan"]];
    const player={chooseButton(dialog,forced){
      if(!forced)throw Error("answer must be mandatory");
      return {set(k,v){this[k]=v;return this},isMine:()=>true,async forResult(){
        if(this.closeDialog!==false||!this.sstKanpoQuestion)throw Error("native auto-close/confirm flags lost");
        dialog.open();await new Promise(resolve=>setTimeout(resolve,550));
        return {bool:true,links:[maps[0]]};
      }};
    }};
    window.answerDone=false;
    window.answerPromise=fixture.helper.chooseClueAnswer(player,"勘破：反馈完成后继续",maps,()=>1,()=>true,fixture.ui).then(result=>{window.answerDone=true;return result});
  });
  await page.waitForTimeout(650);assert.equal(await page.evaluate(()=>answerDone),false);
  assert.equal((await page.evaluate(()=>answerPromise)).index,0);await page.waitForTimeout(550);
  assert.equal(await page.locator(".sst-kanpo-question,.sst-kanpo-border,.sst-kanpo-shell").count(),0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.evaluate(async()=>{const d=window.make();await fixture.helper.animateClueResult(d,0,true);d.close()});
  await writeFile(resolve(out,"validation.json"),JSON.stringify({nativeDOM:true,nativeCSS:true,correctAndWrong:true,geometryPreserved:true,reducedMotion:true,inGameTest:false},null,2));
  console.log("PASS Heizou browser fixture: native card/dialog DOM + CSS, green outline, independent face/frame/background timing, unchanged geometry, completion cleanup and reduced motion. No actual match played.");
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
