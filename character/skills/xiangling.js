import { game, get, lib, ui, _status } from "../../../../noname.js";
// Keep native dialogs and controls; animate opacity only.
function fadePrompt(dialog) {
  if(!dialog || dialog._xianglingFade || typeof dialog.animate!=="function") return dialog;
  dialog._xianglingFade=true;
  const reduced=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if(reduced) return dialog;
  dialog.animate([{opacity:0},{opacity:1}],{duration:220,easing:"ease"});
  const close=dialog.close;
  dialog.close=function(...args){
    if(this._xianglingClosing) return;
    this._xianglingClosing=true;
    this.style.pointerEvents="none";
    const animation=this.animate([{opacity:1},{opacity:0}],{duration:180,easing:"ease",fill:"forwards"});
    animation.finished.catch(()=>{}).then(()=>close.apply(this,args));
  };
  return dialog;
}
function installPrompts(){
  if(lib.hooks.checkEnd.some(hook=>hook.xianglingPrompt)) return;
  const hook=event=>{
    if(event?.skill==="sst_baiwei_feast" || (event?.name==="chooseToDiscard" && event.fanXianglingPrompt===true)) fadePrompt(event.dialog);
  };
  hook.xianglingPrompt=true;lib.hooks.checkEnd.push(hook);
}
const fire = () => ({name:"sha",nature:"fire",isCard:true});
export function nextTarget(player, cursor, direction) {
  let target = cursor[direction];
  const seen = new Set();
  while (target && !seen.has(target)) {
    seen.add(target);
    if (target !== player && target.isIn() && player.canUse(fire(), target, false)) return target;
    target = target[direction];
  }
  return null;
}
function sweepValue(player, direction) {
  let cursor=player, value=0;
  for(let i=0;i<player.countCharge();i++) {
    const target=nextTarget(player,cursor,direction); if(!target) break;
    value+=get.effect(target,fire(),player,player); cursor=target;
  }
  return value;
}
export default {
  sst_baiwei: { init:installPrompts, locked:false, audio:false, chargeSkill:4, group:["sst_baiwei_feast","sst_baiwei_pyronado"] },
  sst_baiwei_feast: {
    locked:false,audio:false,enable:"phaseUse",usable:1,selectTarget:[1,Infinity],
    filterTarget(card,player,target) { return !uiTargets().some(other=>other!==target && other.group===target.group); },
    multitarget:true,multiline:true,
    prompt:"百味①：选择势力各不相同的角色", prompt2:false, manualConfirm:true,
    async content(event,trigger,player) {
      game.trySkillAudio("sst_baiwei_feast_voice",player,true);
      const targets=event.targets.slice().sortBySeat(_status.currentPhase||player);
      const cards=get.cards(targets.length); await game.cardsGotoOrdering(cards);
      await player.showCards(cards,"百味");
      try {
        for(const target of targets) {
          if(!target.isIn()) continue;
          const available=cards.filter(card=>get.position(card,true)==="o"); if(!available.length) break;
          const result=await target.chooseButton(["百味：你可以获得一张牌",available]).set("ai",button=>get.value(button.link)).forResult();
          const card=result.links?.[0];
          if(result.bool && available.includes(card) && get.position(card,true)==="o" && target.isIn()) {
            await target.gain(card,"gain2"); if(player.isIn()) player.addCharge(1);
          }
        }
      } finally { const rest=cards.filter(card=>get.position(card,true)==="o"); if(rest.length) await game.cardsDiscard(rest); }
    },
    ai:{order:9,result:{player:1,target:1}},
  },
  sst_baiwei_pyronado: {
    locked:false,audio:false,enable:"phaseUse",usable:1,
    filter(event,player){return player.countCharge()>0 && player.countCharge(true)===0 && !!nextTarget(player,player,"next");},
    chooseButton:{
      dialog(){return fadePrompt(ui.create.dialog("百味②：选择方向，依次使用火杀", "hidden"));},
      chooseControl(){return ["上家方向","下家方向","cancel2"];},
      check(){const p=_status.event.player;return sweepValue(p,"previous")>sweepValue(p,"next")?0:1;},
      backup(result){
        const direction=Array.isArray(result)?result[0]:result.control==="上家方向"?"previous":"next";
        const source=_status.event;
        let pending=false;
        return {audio:false,selectCard:-1,filterCard:()=>false,
        filterOk(){
          const valid=()=>source.player.isIn() && source.player.countCharge()>0 && source.player.countCharge(true)===0
            && !!nextTarget(source.player,source.player,direction);
          if(!valid()) return false;
          if(source.isMine?.() && !pending){
            pending=true;
            setTimeout(()=>{
              try{
                if(_status.event===source && source.skill==="sst_baiwei_pyronado_backup" && valid() && game.check()
                  && _status.event===source && source.skill==="sst_baiwei_pyronado_backup" && valid()){
                  ui.confirm?.close();ui.click.ok();
                }
              }finally{pending=false;}
            },0);
          }
          return true;
        },
        async content(event,trigger,player){
          if(player.countCharge(true)!==0 || player.countCharge()<=0) return;
          game.trySkillAudio("sst_baiwei_pyronado_voice",player,true);
          let cursor=player;
          while(player.isIn() && player.countCharge()>0){
            const target=nextTarget(player,cursor,direction); if(!target) break;
            if(player.countCharge()<=0) break;
            player.removeCharge(1); cursor=target;
            const use=player.useCard(fire(),target,false); use.addCount=false; await use;
          }
        }};},
      prompt(){return "百味②：依次使用火杀";},
    },
    ai:{order:7,result:{player(player){return Math.max(sweepValue(player,"next"),sweepValue(player,"previous"));}}},
  },
  sst_tianjiao:{
    locked:false,audio:false,trigger:{source:"damageSource"},direct:true,
    filter(event,player){return player.countCharge(true)>0 && player.hasCard(card=>lib.filter.cardDiscardable(card,player,"sst_tianjiao") && !used(player).includes(get.suit(card,player)),"he");},
    async content(event,trigger,player){
      const result=await player.chooseToDiscard("he",1,"天椒：你可以弃置一张牌，获得1个蓄力点",card=>!used(player).includes(get.suit(card,player))).set("fanXianglingPrompt",true).set("prompt2",false).set("ai",card=>player.countCharge(true)>0 ? 7-get.value(card):0).forResult();
      if(!result.bool) return;
      if(player.storage.sst_tianjiao_round!==game.roundNumber){player.storage.sst_tianjiao_round=game.roundNumber;player.storage.sst_tianjiao_suits=[];}
      player.storage.sst_tianjiao_suits.push(get.suit(result.cards[0],player));
      player.logSkill("sst_tianjiao"); game.trySkillAudio("sst_tianjiao_voice",player,true); player.addCharge(1);
    },
  },
  sst_baiwei_feast_voice:{audio:"ext:原神/audio/xiangling/skill:3"},
  sst_baiwei_pyronado_voice:{audio:"ext:原神/audio/xiangling/skill:3"},
  sst_tianjiao_voice:{audio:"ext:原神/audio/xiangling/skill:3"},
};
function used(player){return player.storage.sst_tianjiao_round===game.roundNumber ? player.storage.sst_tianjiao_suits||[]:[];}
function uiTargets(){return ui.selected.targets;}

