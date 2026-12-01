import { lib, game, get, _status } from "../../../../noname.js";

const phases = new Set(["phaseZhunbei", "phaseJudge", "phaseDraw", "phaseUse", "phaseDiscard", "phaseJieshu"]);
const phaseOf = event => event.getParent(parent => phases.has(parent.name), true);
const sword = card => ({ name: "sha", cards: [card], storage: { sst_jianliu: true } });
const canUseSword = (card, player) =>
  player.getCards("h").includes(card)
  && game.checkMod(card, player, "unchanged", "cardEnabled2", player) !== false
  && lib.filter.cardEnabled(sword(card), player)
  && player.hasUseTarget(sword(card), false, true);

export default {
  sst_jianliu: {
    trigger: { player: "gainAfter", global: "loseAsyncAfter" },
    direct: true,
    filter(event, player) {
      if (player.storage.sst_xingmie && _status.currentPhase !== player) return false;
      const phase = phaseOf(event);
      if (!phase || phase.sst_jianliu_seen?.includes(player)) return false;
      const gained = event.getg?.(player) || [];
      if (!gained.length) return false;
      // 首次获牌即消耗机会；不依赖是否发动，也不把回合外多个阶段混为一次。
      const first = player.getHistory("gain", evt => phaseOf(evt) === phase)[0];
      if (first !== event && first?.getParent("loseAsync", true) !== event) return false;
      return true;
    },
    async content(event, trigger, player) {
      const phase = phaseOf(trigger);
      ((phase.sst_jianliu_seen || (phase.sst_jianliu_seen = []))).push(player);
      const cards = trigger.getg(player).filter(card => canUseSword(card, player));
      if (!cards.length) return;
      // 原生转化牌选择流程：同屏选素材和目标，由引擎统一确认并使用。
      const next = player.chooseToUse({
        prompt: "剑流：将一张牌当【杀】使用",
        sst_jianliu_cards: cards,
        addCount: false,
        norestore: true,
        _backupevent: "sst_jianliu_backup",
        custom: { add: {}, replace: { window() {} } },
      });
      next.backup("sst_jianliu_backup");
      await next;
    },
    mod: {
      cardUsable(card) {
        if (card.name === "sha" && card.storage?.sst_jianliu) return Infinity;
      },
      targetInRange(card) {
        if (card.storage?.sst_jianliu) return true;
      },
    },
    subSkill: {
      backup: {
        audio: "ext:原神/audio/skirk/skill:3",
        sourceSkill: "sst_jianliu",
        position: "h",
        selectCard: 1,
        viewAs: { name: "sha", storage: { sst_jianliu: true } },
        filterCard(card, player) {
          return _status.event.sst_jianliu_cards.includes(card) && canUseSword(card, player);
        },
        filterTarget: lib.filter.filterTarget,
        check(card) { return 8 - get.value(card); },
        popname: true,
      },
    },
  },
  sst_guiji: {
    audio: "ext:原神/audio/skirk/skill:2",
    trigger: { player: "useCardToPlayered" },
    filter(event, player) {
      return (!player.storage.sst_xingmie || _status.currentPhase === player)
        && event.card.name === "sha" && event.target.isIn();
    },
    forced: true,
    locked: false,
    logTarget: "target",
    async content(event, trigger, player) {
      const target = trigger.target;
      if (!target.isIn()) return;
      target.addTempSkill("sst_guiji_silenced", { global: "phaseAfter" });
      if (!target.countCards("hej")) return;
      const result = await player.choosePlayerCard(target, "hej", true, "归寂：将一张牌置于其武将牌上")
        .set("prompt2", false).set("ai", button => {
          const value = get.value(button.link, target);
          // 优先移除敌人的闪、护甲等防御资源；友方则尽量减轻临时扣牌损失。
          return get.attitude(player, target) < 0 ? value : -value;
        }).forResult();
      const cards = result.cards?.filter(card => target.getCards("hej").includes(card));
      if (!target.isIn() || !cards?.length) return;
      await target.addToExpansion({ cards, source: target, animate: "giveAuto", visible: false, gaintag: ["sst_guiji_store"] });
      if (target.getExpansions("sst_guiji_store").length) {
        const owners = target.storage.sst_guiji_voiceOwners || (target.storage.sst_guiji_voiceOwners = []);
        if (!owners.includes(player)) owners.push(player);
        target.addSkill("sst_guiji_store");
      }
    },
    ai: {
      unequip_ai: true,
      skillTagFilter(player, tag, arg) {
        return arg?.name === "sha" && (!player.storage.sst_xingmie || _status.currentPhase === player);
      },
      effect: { player(card, player, target) {
        if (card.name !== "sha" || !target || player.storage.sst_xingmie && _status.currentPhase !== player) return;
        // 即使闪避，也暂时失去防御牌；后续伤害还会弃置扣牌，避免沿用旧版未命中摸牌收益。
        if (target.countCards("hej")) return [1, get.attitude(player, target) < 0 ? 0.6 : -0.6];
      } },
    },
    subSkill: { capture: { audio: "ext:原神/audio/skirk/skill:2" } },
  },
  sst_guiji_store: {
    audio: false, charlotte: true, forced: true, popup: false,
    trigger: { player: "damageAfter", global: "phaseAfter" },
    filter(event, player) { return (event.name !== "damage" || event.num > 0) && player.getExpansions("sst_guiji_store").length > 0; },
    async content(event, trigger, player) {
      // 牌面写的是武将牌上的牌，包含同一角色的其他扩展牌。
      const cards = player.getExpansions();
      if (cards.length) {
        if (trigger.name === "damage" || !player.isIn()) {
          if (trigger.name === "damage") {
            for (const owner of player.storage.sst_guiji_voiceOwners || []) game.trySkillAudio("sst_guiji_capture", owner, true);
          }
          await player.loseToDiscardpile(cards);
        }
        else await player.gain(cards, "draw");
      }
      if (!player.getExpansions("sst_guiji_store").length) player.removeSkill("sst_guiji_store");
    },
    mark: true, marktext: "寂",
    intro: { markcount: "expansion", mark(dialog, storage, player) {
      const cards = player.getExpansions("sst_guiji_store");
      if (player === game.me || player.isUnderControl()) dialog.addAuto(cards);
      else return `共有${cards.length}张扣置牌`;
    } },
    onremove(player) {
      delete player.storage.sst_guiji_voiceOwners;
      const cards = player.getExpansions("sst_guiji_store");
      if (cards.length) player.loseToDiscardpile(cards);
    },
  },
  sst_guiji_silenced: {
    charlotte: true,
    init(player, skill) { player.addSkillBlocker(skill); },
    onremove(player, skill) { player.removeSkillBlocker(skill); },
    skillBlocker(skill, player) {
      // 沿用本地原生封印判定，保留锁定技及 charlotte、persevereSkill 等例外。
      return lib.skill.fengyin.skillBlocker(skill, player);
    },
    mark: true,
    marktext: "封",
    intro: { content: "非锁定技失效，直到当前回合结束。" },
  },
  sst_xingmie: {
    audio: "ext:原神/audio/skirk/skill:3",
    trigger: { player: "phaseZhunbeiBegin" },
    limited: true,
    skillAnimation: true,
    animationColor: "water",
    filter(event, player) { return !player.storage.sst_xingmie; },
    prompt: "星灭：是否强化【杀】并摸两张牌？",
    prompt2: false,
    check(event, player) { return player.hp <= 2 || game.countPlayer() <= 4; },
    async content(event, trigger, player) {
      player.awakenSkill("sst_xingmie");
      player.storage.sst_xingmie = true;
      player.syncStorage("sst_xingmie");
      player.addSkill("sst_xingmie_buff");
      // 先获得永久加伤，再摸牌；此次摸牌触发的剑流也享受加伤。
      await player.draw(2);
    },
  },
  sst_xingmie_buff: {
    charlotte: true,
    trigger: { source: "damageBegin1" },
    forced: true,
    filter(event) { return event.card?.name === "sha"; },
    async content(event, trigger) { trigger.num++; },
    mark: true,
    marktext: "灭",
    intro: { content: "【杀】造成的伤害+1；【剑流】和【归寂】只能于自己的回合内发动。" },
  },
};
