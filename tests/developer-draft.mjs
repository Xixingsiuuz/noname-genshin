import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source = fs.readFileSync(new URL('../ui/developer-draft.js', import.meta.url), 'utf8')
  .replace(/^import .*;\r?\n/gm, '').replace('export function', 'function');
for (const [randomAfterOwn, playerCount, ownIndex, chooseSeat] of [[false,4,2,false], [true,4,2,false], [false,8,3,true], [true,8,2,true]]) {
  const context = vm.createContext({ assert, randomAfterOwn, playerCount, ownIndex, chooseSeat });
  vm.runInContext(`
    Array.prototype.randomSort = function(){ return this; };
    Array.prototype.randomGets = function(n){ return this.slice(0,n); };
    const picked = [], initialized = [], controls = [], actions = [];
    let changed = false;
    const node = () => ({ add(title){this.heading=title}, content:{}, close(){this.closed=true}, classList:{add(){},remove(){}}, style:{}, parentNode:{insertBefore(){}} });
    const players = Array.from({length:playerCount}, (_,i) => ({
      identity:'', setIdentity(){}, isInitFilter(){return false}, update(){},
      init(...names){
        if (names.some(n=>n?.startsWith('native'))) assert.equal(this.fanDeveloperManualDraft, true);
        initialized.push(i); this.names=names.filter(Boolean);
      },
    }));
    players.forEach((p,i)=>{p.previous=players[(i+playerCount-1)%playerCount];p.next=players[(i+1)%playerCount]});
    const characters = Object.fromEntries(Array.from({length:30},(_,i)=>['sst_'+i,{}]));
    const lib = {config:{}, character:{native0:{},native1:{},native2:{},native3:{},...characters}, init:{onfree(){}}, filter:{characterDisabled(){return false},characterDisabled2(){return false}} };
    const _status = {mode:'normal'};
    const game = { players, me:players[ownIndex], online:false, getExtensionConfig(){return true},
      addRecentCharacter(){}, uncheck(){}, check(){}, resume(){},
      chooseEvent:null,
      swapSeat(a,b){
        const ring=[]; let p=players[0]; do{ring.push(p);p=p.next}while(p!==players[0]);
        const i=ring.indexOf(a),j=ring.indexOf(b);[ring[i],ring[j]]=[ring[j],ring[i]];
        ring.forEach((p,i)=>{p.next=ring[(i+1)%ring.length];p.previous=ring[(i+ring.length-1)%ring.length]});
      },
    };
    let controlStep=0;
    game.me.chooseControl = () => ({set(){return this},async forResult(){return {index:chooseSeat ? (++controlStep===1 ? 2 : 3) : 0}}});
    game.me.chooseButton = function(dialog){
      const e = {dialog, set(key,value){this[key]=value;return this}, async forResult(){
        _status.event=e;
        if (chooseSeat && !changed && picked.length===2) {
          changed=true;
          actions.findLast(a=>a.textContent==='zhu2').callback();
          return e.result;
        }
        if (randomAfterOwn && picked.length===2) {
          controls.find(c=>c.label==='其他随机').callback();
          return e.result;
        }
        const names=Object.keys(lib.character).filter(n=>!players.some(p=>p.names?.includes(n)));
        assert.equal(this.filterButton({link:names[0]}),true);
        picked.push(dialog.title);
        return {bool:true,links:[names[0]]};
      }};
      return e;
    };
    const ui={arena:node(),updatec(){},create:{
      div(){return {...node(),addEventListener(type,callback){this.callback=callback;actions.push(this)}}},
      control(label,callback){const c=Object.assign(node(),{label,callback});controls.push(c);return c},
      dialog(title){return Object.assign(node(),{title})}, characterDialog(){return node()},
    }};
    const get={mode:()=> 'identity',identityList:()=> playerCount===4 ? ['zhu','zhong','fan','nei'] : ['zhu','zhong','fan','nei','fan','zhong','fan','fan'],config:()=>false,translation:x=>x,rank:()=>1};
  `, context);
  vm.runInContext(source, context);
  await vm.runInContext('draft()', context);
  const expected = playerCount===4 ? [0,2,3,1] : ownIndex===3 ? [0,3,1,2,4,5,6,7] : [0,2,1,3,4,5,6,7];
  assert.deepEqual(Array.from(vm.runInContext('initialized', context)), expected);
  assert.equal(vm.runInContext('picked.length', context), randomAfterOwn ? 2 : playerCount);
  assert.equal(vm.runInContext('new Set(players.flatMap(p=>p.names)).size', context), playerCount);
  assert.equal(vm.runInContext('controls.every(c=>c.closed)', context), true);
  assert.equal(vm.runInContext('players.every(p=>!Object.hasOwn(p,"fanDeveloperManualDraft"))', context), true);
  assert.equal(vm.runInContext('game.zhu.names[0].startsWith("native")', context), true);
  assert.equal(vm.runInContext('picked.every(t=>!t.includes("（忠）")&&!t.includes("（内）")&&!t.includes("（反）"))', context), true);
  if (chooseSeat) assert.equal(vm.runInContext('game.zhu===game.me && game.me.identity==="zhu"', context), true);
  if (randomAfterOwn) {
    assert.equal(vm.runInContext('initialized.slice(2).flatMap(i=>players[i].names).every(n=>Object.hasOwn(characters,n))', context), true);
  }
}
console.log('developer draft: seat order, random remainder, uniqueness and cleanup passed');
