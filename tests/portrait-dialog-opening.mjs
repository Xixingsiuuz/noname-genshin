import assert from 'node:assert/strict';
import {installPortraitDialogOpening} from '../ui/detail-portraits.js';
const timers=[];const nativeTimeout=globalThis.setTimeout;globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};
let calls=0;
class Dialog{
 constructor(managed){this.managed=managed;this.classes=new Set();this.classList={contains:c=>this.classes.has(c),add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};this.values={};this.style={setProperty:(k,v)=>this.values[k]=v,removeProperty:k=>delete this.values[k]};}
 querySelector(){return this.managed;}
 open(){calls++;if(this.managed){assert(this.classes.has('sst-stable-portrait-opening'));assert.equal(this.values['--sst-dialog-opening-position'],this.expected);}return this;}
}
const lib={element:{dialog:Dialog},config:{}};installPortraitDialogOpening({},lib);const open=Dialog.prototype.open;installPortraitDialogOpening({},lib);assert.equal(Dialog.prototype.open,open);
const a=new Dialog(true);a.expected='none';assert.equal(a.open(),a);timers.pop()();assert(!a.classes.has('sst-stable-portrait-opening'));
lib.config.remember_dialog=true;lib.config.dialog_transform=[12,34];a.expected='translate(12px,34px)';a.open();timers.pop()();assert.equal(Object.keys(a.values).length,0);
const other=new Dialog(false);other.open();assert.equal(other.classes.size,0);assert.equal(calls,3);
globalThis.setTimeout=nativeTimeout;console.log('Portrait opening simulation passed: fixed geometry, remembered position, cleanup, unrelated dialogs unchanged.');
