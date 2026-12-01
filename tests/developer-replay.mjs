import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = readFileSync(new URL('../developer-mode.local.js', import.meta.url), 'utf8')
  .replace(/^import .*;\r?\n/gm, '').replace('export function install', 'function install');
const install = new Function('characters','installDeveloperDraft', source+'\nreturn install;')({sst_test:{}},()=>{});
const status={};
const calls=[];
const lib={config:{mode:'identity'},skill:{},character:{native:{},native2:{},sst_test:{}},
  element:{player:{init(...args){calls.push(args);return this;}}},filter:{characterDisabled:()=>false}};
const game={getExtensionConfig:()=>true,saveExtensionConfig(){},addGlobalSkill(){},players:[],dead:[],me:{}};
install({},lib,game,status)();
const ai={};
lib.element.player.init.call(ai,'native');
assert.equal(calls.pop()[0],'sst_test','新局 AI 仍使用扩展将池');
status.video=true;
assert.equal(lib.element.player.init.call(ai,'native','native2',false,true),ai);
assert.deepEqual(calls.pop(),['native','native2',false,true],'录像原样保留双将和其余参数');
lib.element.player.init.call(ai,'sst_test');
assert.equal(calls.pop()[0],'sst_test');
status.video=false;
ai.fanDeveloperManualDraft=true;
lib.element.player.init.call(ai,'native');
assert.equal(calls.pop()[0],'native','手动点将继续保留扩展外武将');
delete ai.fanDeveloperManualDraft;
lib.element.player.init.call(ai,'native');
assert.equal(calls.pop()[0],'sst_test','离开回放后恢复 AI 限制');
console.log('PASS developer replay: recorded single/double generals unchanged, live AI restriction and manual draft exemption preserved.');
