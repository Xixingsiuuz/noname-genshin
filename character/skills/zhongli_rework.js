import { game, get, ui } from "../../../../noname.js";

const prepareChoice = (event) => event.set("fanPairedConfirm", true).set("manualConfirm", true);
const canUseDixin = (player) => {
  const used = player.getStat("skill");
  return (used.sst_re_dixin_give || 0) + (used.sst_re_dixin_remove || 0) < 2;
};
// 只依赖自己当前持有且可用于自救的实体桃/酒，不猜测队友会救援。
const dixinSafe = (player) =>
  player.hp > 1 ||
  (player.hp === 1 &&
    player
      .getCards("hs")
      .some((card) => ["tao", "jiu"].includes(get.name(card, player)) && player.canSaveCard(card, player)));

const inherited = {
  sst_re_dixin: { audio: false, group: ["sst_re_dixin_give", "sst_re_dixin_remove"], locked: false },
  sst_re_dixin_give: {
    audio: [
      "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_give1.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_give2.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_give3.ogg",
    ],
    logAudio: (...args) =>
      args.length
        ? false
        : [
            "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_give1.ogg",
            "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_give2.ogg",
            "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_give3.ogg",
          ],
    enable: "phaseUse",
    usable: 2,
    locked: false,
    filter: (event, player) => canUseDixin(player),
    prompt: "失去1点体力，选择一名角色获得护甲",
    prompt2: false,
    filterTarget: true,
    onChooseToUse: prepareChoice,
    async content(event, trigger, player) {
      const target = event.target;
      await player.loseHp(1);
      const before = player.hujia + (target === player ? 0 : target.hujia);
      if (player.isIn()) await player.changeHujia(1, "gain", 5);
      if (target.isIn()) await target.changeHujia(1, "gain", 5);
      if (player.hujia + (target === player ? 0 : target.hujia) > before)
        game.trySkillAudio("sst_re_dixin_give", player, true, false, undefined, []);
    },
    ai: {
      // 濒死救援先于授甲；有合法自救牌时允许把富余桃酒换成护甲。
      // 每次发动都重查资源，不能把同一张救援牌用于预算两次发动。
      order: (item, player) => (dixinSafe(player) ? 6 : 0),
      result: {
        player(player) {
          if (!dixinSafe(player)) return -100;
          if (player.hp === 1) return -1;
          return player.hujia < 5 ? -0.4 : -1.2;
        },
        target(player, target) {
          if (!dixinSafe(player) || target.hujia >= 5) return 0;
          // 自选可获得两点，但仍需把失去体力的成本计入总收益。
          if (target === player) return Math.min(2, 5 - player.hujia) * 0.8;
          return target.hujia === 0 ? 1.2 : 0.8;
        },
      },
    },
  },
  sst_re_dixin_remove: {
    audio: [
      "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_remove1.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_remove2.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_remove3.ogg",
    ],
    logAudio: (...args) =>
      args.length
        ? false
        : [
            "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_remove1.ogg",
            "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_remove2.ogg",
            "ext:原神/audio/zhongli_rework/skill/sst_re_dixin_remove3.ogg",
          ],
    enable: "phaseUse",
    usable: 2,
    locked: false,
    prompt: "移除一名其他角色的护甲",
    prompt2: false,
    filter: (event, player) =>
      canUseDixin(player) && game.hasPlayer((target) => target !== player && target.hujia > 0),
    filterTarget: (card, player, target) => target !== player && target.hujia > 0,
    onChooseToUse: prepareChoice,
    async content(event, trigger, player) {
      const target = event.target;
      if (target.isIn() && target.hujia > 0) {
        await target.changeHujia(-target.hujia);
        game.trySkillAudio("sst_re_dixin_remove", player, true, false, undefined, []);
      }
    },
    ai: { order: 7, result: { target: -1 } },
  },
  sst_re_xianyou: {
    audio: [
      "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou1.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou2.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou3.mp3",
    ],
    logAudio: (...args) =>
      args.length
        ? false
        : [
            "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou1.ogg",
            "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou2.ogg",
            "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou3.mp3",
          ],
    zhuSkill: true,
    locked: false,
    enable: "phaseUse",
    usable: 1,
    prompt: "弃置其他蜀势力角色区域内的一张牌",
    prompt2: false,
    filter: (event, player) =>
      player.hasZhuSkill("sst_re_xianyou") &&
      game.hasPlayer(
        (target) =>
          target !== player && target.group === "shu" && target.countDiscardableCards(player, "hej") > 0,
      ),
    filterTarget: (card, player, target) =>
      target !== player && target.group === "shu" && target.countDiscardableCards(player, "hej") > 0,
    onChooseToUse: prepareChoice,
    async content(event, trigger, player) {
      const target = event.target;
      if (!target.isIn() || target.group !== "shu" || !target.countDiscardableCards(player, "hej")) return;
      // 发动与目标已确认，先播音，再进入强制弃牌选择。
      game.trySkillAudio("sst_re_xianyou", player, true, false, undefined, []);
      const result = await player.discardPlayerCard(target, "hej", true).forResult();
      if (result.bool && player.isIn()) {
        await player.draw(2);
      }
    },
    ai: { order: 8, result: { player: 1, target: -1 } },
  },
};

const tag = "sst_dingqi";
export default {
  sst_re_dixin: inherited.sst_re_dixin,
  sst_re_dixin_give: inherited.sst_re_dixin_give,
  sst_re_dixin_remove: inherited.sst_re_dixin_remove,
  sst_re_xianyou: {
    ...inherited.sst_re_xianyou,
    audio: [
      "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou1.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou2.ogg",
    ],
    logAudio: (...args) =>
      args.length
        ? false
        : [
            "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou1.ogg",
            "ext:原神/audio/zhongli_rework/skill/sst_re_xianyou2.ogg",
          ],
  },
  sst_dingqi: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "phaseZhunbeiBegin" },
    filter: (event, player) => player.countCards("he") > 0,
    async content(event, trigger, player) {
      const result = await player
        .chooseCardTarget({
          prompt: "定契：将一张牌置于一名角色的武将牌上",
          prompt2: false,
          position: "he",
          selectCard: [0, 1],
          filterCard: true,
          selectTarget: 1,
          filterTarget: true,
          manualConfirm: true,
          fanPairedConfirm: true,
          filterOk: () => ui.selected.cards.length === 1 && ui.selected.targets.length === 1,
          ai1: (card) => 6 - get.value(card),
          ai2: (target) =>
            get.attitude(player, target) > 0
              ? target.getExpansions(tag).length
                ? 0
                : 3 + Math.min(5, target.hp)
              : -10,
        })
        .forResult();
      if (!result.bool) return;
      const target = result.targets[0],
        card = result.cards[0];
      if (!target.isIn() || !player.getCards("he").includes(card)) return;
      player.logSkill("sst_dingqi", target);
      await target.addToExpansion({ cards: [card], source: player, animate: "give", gaintag: [tag] });
      if (target.getExpansions(tag).includes(card)) {
        target.storage.sst_dingqi_speaker = player;
        target.addSkill("sst_dingqi_contract");
        game.trySkillAudio("sst_dingqi_start", player, true, false, undefined, []);
      }
    },
  },
  sst_dingqi_contract: {
    charlotte: true,
    locked: false,
    forced: true,
    audio: false,
    mark: true,
    marktext: "契",
    intro: {
      content(storage, player) {
        return get.translation(player.getExpansions(tag)) || "没有卡牌";
      },
      mark(dialog, storage, player) {
        const cards = player.getExpansions(tag);
        if (!cards.length) return "没有卡牌";
        dialog.addAuto(cards);
      },
      markcount: (storage, player) => player.getExpansions(tag).length,
    },
    // 契随目标保留，不依赖钟离仍在场或仍持有定契。
    trigger: { player: ["damageBegin4", "phaseAfter"] },
    filter: (event, player) =>
      player.getExpansions(tag).length > 0 && (event.name !== "damage" || event.num > 0),
    async content(event, trigger, player) {
      const cards = player.getExpansions(tag).slice();
      if (!cards.length) return;
      const speaker = player.storage.sst_dingqi_speaker || player;
      if (trigger.name === "damage") {
        trigger.cancel();
        game.trySkillAudio("sst_dingqi_prevent", speaker, true, false, undefined, []);
      }
      await player.loseToDiscardpile(cards);
      if (!player.getExpansions(tag).length) {
        delete player.storage.sst_dingqi_speaker;
        player.removeSkill("sst_dingqi_contract");
      }
      if (trigger.name !== "damage" && player.isIn()) {
        const num = Math.max(0, Math.min(5, player.hp));
        if (num) {
          game.trySkillAudio("sst_dingqi_draw", speaker, true, false, undefined, []);
          await player.draw(num);
        }
      }
    },
    ai: {
      effect: {
        target(card, player, target) {
          if (get.tag(card, "damage") && target.getExpansions(tag).length) return [0, 0];
        },
      },
    },
  },
  sst_dingqi_start: {
    audio: [
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_start1.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_start2.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_start3.mp3",
    ],
  },
  sst_dingqi_draw: {
    audio: [
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_draw1.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_draw2.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_draw3.ogg",
    ],
  },
  sst_dingqi_prevent: {
    audio: [
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_prevent1.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_prevent2.ogg",
      "ext:原神/audio/zhongli_rework/skill/sst_dingqi_prevent3.ogg",
    ],
  },
};
