import { lib, game, get, ui, _status } from "../../../../noname.js";

export default {
  sst_tianhu_yang_voice: { audio: "ext:原神/audio/yaemiko/skill:2:ogg" },
  sst_tianhu_yin_voice: { audio: "ext:原神/audio/yaemiko/skill:2:ogg" },
  sst_yingxiang_voice: { audio: "ext:原神/audio/yaemiko/skill:3:ogg" },
  sst_mingshen_voice: { audio: "ext:原神/audio/yaemiko/skill:2:ogg" },
  sst_mingshen_easter_voice: { audio: "ext:原神/audio/yaemiko/skill:true:ogg" },

  sst_tianhu: {
    audio: false,
    persevereSkill: true,
    locked: false,
    zhuanhuanji: true,
    mark: true,
    marktext: "☯",
    intro: { content: (storage) => `当前状态：${storage ? "阴" : "阳"}` },
    trigger: { player: "useCardToPlayer", target: "useCardToTarget" },
    direct: true,
    group: "sst_tianhu_start",
    filter(event, player) {
      return (
        event.player !== event.target &&
        event.getParent().targets.includes(event.target) &&
        (player.storage.sst_tianhu ? event.target === player : event.player === player)
      );
    },
    async content(event, trigger, player) {
      const yin = !!player.storage.sst_tianhu;
      const result = await player
        .chooseBool(`天狐：取消${get.translation(trigger.card)}对${get.translation(trigger.target)}的目标？`)
        .set("prompt2", false)
        .set("ai", () => get.effect(trigger.target, trigger.card, trigger.player, player) < 0)
        .forResult();
      if (
        !result.bool ||
        !player.isIn() ||
        !!player.storage.sst_tianhu !== yin ||
        !trigger.getParent().targets.includes(trigger.target)
      )
        return;
      player.logSkill("sst_tianhu", trigger.target);
      game.trySkillAudio(yin ? "sst_tianhu_yin_voice" : "sst_tianhu_yang_voice", player, true);
      trigger.getParent().targets.remove(trigger.target);
      player.changeZhuanhuanji("sst_tianhu");
      await player.gain(
        game.createCard(yin ? "sst_xiaolicangdao" : "sst_meirenji", yin ? "spade" : "heart", 6),
        "gain2",
      );
    },
  },
  sst_tianhu_start: {
    persevereSkill: true,
    locked: false,
    direct: true,
    trigger: { global: "phaseBefore" },
    filter: (event, player) => game.phaseNumber === 0 && !player.storage.sst_tianhu_started,
    async content(event, trigger, player) {
      player.storage.sst_tianhu_started = true;
      const result = await player
        .chooseBool("天狐：将初始状态变为阴？")
        .set("prompt2", false)
        .set("ai", () => true)
        .forResult();
      if (result.bool && !player.storage.sst_tianhu) player.changeZhuanhuanji("sst_tianhu");
    },
  },
  sst_yingxiang: {
    audio: false,
    persevereSkill: true,
    locked: false,
    chargeSkill: 4,
    init(player) {
      if (player.storage.sst_yingxiang_initialized) return;
      player.storage.sst_yingxiang_initialized = true;
      player.addCharge(1, false);
    },
    enable: "phaseUse",
    usable: 1,
    filter: (event, player) => player.countCharge() > 0 && game.hasPlayer((target) => target !== player),
    manualConfirm: true,
    onChooseToUse: (event) => event.set("fanPairedConfirm", true).set("manualConfirm", true),
    prompt: "选择其他角色，每名消耗1个蓄力点",
    prompt2: false,
    selectTarget: () => [1, Math.min(_status.event.player.countCharge(), game.countPlayer() - 1)],
    filterTarget: (card, player, target) => target !== player,
    multitarget: true,
    multiline: true,
    async content(event, trigger, player) {
      const targets = event.targets.slice().sortBySeat(_status.currentPhase || player);
      if (player.countCharge() < targets.length) return;
      player.removeCharge(targets.length);
      game.trySkillAudio("sst_yingxiang_voice", player, true);
      for (const target of targets) {
        if (!target.isIn()) continue;
        const result = await target
          .chooseCard("he", "影向：交给其一张黑色牌，否则受到1点雷电伤害")
          .set("filterCard", (card) => get.color(card) === "black")
          .set("prompt2", false)
          .set("fanPairedConfirm", true)
          .set("manualConfirm", true)
          .set("ai", (card) => 7 - get.value(card))
          .forResult();
        if (!target.isIn()) continue;
        const card = result.cards?.[0];
        if (
          result.bool &&
          card &&
          target.getCards("he").includes(card) &&
          get.color(card, target) === "black" &&
          player.isIn()
        ) {
          await target.give(card, player);
        } else {
          await target.damage(1, "thunder", player);
        }
      }
    },
    ai: { order: 6, result: { target: -1 } },
  },
  sst_mingshen: {
    audio: false,
    persevereSkill: true,
    locked: false,
    enable: "phaseUse",
    usable: 1,
    filter: (event, player) => player.countDiscardableCards(player, "he") >= 2,
    filterCard: (card, player) => lib.filter.cardDiscardable(card, player, "sst_mingshen"),
    check: (card) => 6 - get.value(card),
    discard: false,
    lose: false,
    prompt: "弃置2张牌，选择一名角色",
    prompt2: false,
    position: "he",
    selectCard: [0, 2],
    selectTarget: 1,
    filterTarget: true,
    filterOk: () => ui.selected.cards.length === 2 && ui.selected.targets.length === 1,
    manualConfirm: true,
    onChooseToUse: (event) => event.set("fanPairedConfirm", true).set("manualConfirm", true),
    async content(event, trigger, player) {
      if (
        event.cards.length !== 2 ||
        !event.cards.every(
          (card) =>
            player.getCards("he").includes(card) && lib.filter.cardDiscardable(card, player, "sst_mingshen"),
        )
      )
        return;
      const black = event.cards.every((card) => get.color(card, player) === "black");
      await player.discard(event.cards);
      const target = event.target;
      if (!target.isIn()) return;
      await target.draw(2);
      let easter = false;
      if (target.isIn() && black) {
        if (target.hasSkill("sst_wuxiang") && lib.skill.sst_wuxiang?.resolveCharge) {
          const hadYushen = target.hasSkill("sst_yushen");
          await lib.skill.sst_wuxiang.resolveCharge(target, 3, null, true);
          easter = !hadYushen && target.hasSkill("sst_yushen") && !target.hasSkill("sst_wuxiang");
        } else target.addCharge(3);
      }
      game.trySkillAudio(easter ? "sst_mingshen_easter_voice" : "sst_mingshen_voice", player, true);
    },
    ai: {
      order: 5,
      result: { target: 1 },
    },
  },
};
