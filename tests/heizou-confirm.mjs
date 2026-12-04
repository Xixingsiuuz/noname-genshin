import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const text=readFileSync("ui/confirm.js","utf8");
const body=text.slice(text.indexOf("  function confirm(...args) {"),text.indexOf("  confirm.fanSelectionConfirm"));
const status={event:{sstKanpoQuestion:true,forced:true,isMine:()=>true}},calls=[];
const ui={updatec(){},confirm:null},lib={skill:{}};
const original=code=>{
  calls.push(code);
  ui.confirm={style:{},childNodes:code.split("").map(c=>({link:c==="o"?"ok":"cancel",offsetWidth:60,style:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v}}))};
};
const confirm=new Function("ui","status","lib","original",body+";return confirm")(ui,status,lib,original);
for(const flag of ["sstKanpoQuestion","sstLuxinHand"])for(const auto of [false,true]){
  status.event={ [flag]:true,forced:true,isMine:()=>true };
  lib.config={auto_confirm:auto};
  confirm("");assert.equal(calls.at(-1),"o");assert.equal(ui.confirm.childNodes.length,1);assert.equal(ui.confirm.childNodes[0]["aria-disabled"],"true");assert.equal(ui.confirm.childNodes[0].style.pointerEvents,"none");
  confirm("o");assert.equal(calls.at(-1),"o");assert.equal(ui.confirm.childNodes[0]["aria-disabled"],"false");assert.equal(ui.confirm.childNodes[0].style.pointerEvents,"");
  confirm("");assert.equal(ui.confirm.childNodes[0]["aria-disabled"],"true","deselect disables visible confirmation again");
}
status.event={fanPairedConfirm:true,isMine:()=>true};confirm("c");assert.equal(calls.at(-1),"oc");assert.equal(ui.confirm.childNodes[0]["aria-disabled"],"true");
status.event={forced:true,isMine:()=>true};confirm("");assert.equal(calls.at(-1),"","ordinary forced choices remain native");
console.log("PASS Heizou confirmation: mandatory answer has one always-visible native OK, disabled until selected and on deselection, both auto-confirm settings, no added cancel; ordinary and paired choices preserved.");
