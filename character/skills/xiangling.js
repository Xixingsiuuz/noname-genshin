import { game, get, lib, ui, _status } from "../../../../noname.js";
const fire = () => ({ name: "sha", nature: "fire", isCard: true });
const full = (player) => player.countCharge() > 0 && player.countCharge(true) === 0;
const legal = (player, target) => target !== player && target.isIn() && player.canUse(fire(), target, false);
export default {
  sst_xuanhuo: {
    locked: false,
    audio: false,
    chargeSkill: 4,
    group: ["sst_xuanhuo_charge", "sst_xuanhuo_fire"],
  },
  sst_xuanhuo_charge: {
    locked: false,
    audio: false,
    trigger: { source: "damageSource" },
    direct: true,
    filter(event, player) {
      return (
        player.countCharge(true) > 0 &&
        player.hasCard(
          (card) =>
            lib.filter.cardDiscardable(card, player, "sst_xuanhuo_charge") &&
            !used(player).includes(get.suit(card, player)),
          "he",
        )
      );
    },
    async content(event, trigger, player) {
      const result = await player
        .chooseToDiscard(
          "he",
          1,
          "旋火：你可以弃置一张牌，获得1个蓄力点",
          (card) => !used(player).includes(get.suit(card, player)),
        )
        .set("fanXianglingPrompt", true)
        .set("prompt2", false)
        .set("ai", (card) => (player.countCharge(true) > 0 ? 7 - get.value(card) : 0))
        .forResult();
      if (!result.bool) return;
      if (player.storage.sst_xuanhuo_charge_round !== game.roundNumber) {
        player.storage.sst_xuanhuo_charge_round = game.roundNumber;
        player.storage.sst_xuanhuo_charge_suits = [];
      }
      player.storage.sst_xuanhuo_charge_suits.push(get.suit(result.cards[0], player));
      player.logSkill("sst_xuanhuo_charge");
      game.trySkillAudio("sst_xuanhuo_charge_voice", player, true);
      player.addCharge(1);
    },
  },
  sst_xuanhuo_fire: {
    locked: false,
    audio: false,
    enable: "phaseUse",
    manualConfirm: true,
    fanPairedConfirm: true,
    filter(event, player) {
      return full(player) && game.hasPlayer((target) => legal(player, target));
    },
    selectCard: -1,
    filterCard: () => false,
    selectTarget() {
      return [1, _status.event.player.countCharge()];
    },
    filterTarget(card, player, target) {
      return full(player) && legal(player, target);
    },
    filterOk() {
      const p = _status.event.player;
      return (
        full(p) &&
        ui.selected.targets.length > 0 &&
        ui.selected.targets.length <= p.countCharge() &&
        ui.selected.targets.every((t) => legal(p, t))
      );
    },
    multitarget: true,
    multiline: true,
    prompt: "选择至多蓄力点数量名其他角色",
    prompt2: false,
    async content(event, trigger, player) {
      const targets = [...new Set(event.targets)];
      if (
        !full(player) ||
        !targets.length ||
        targets.length > player.countCharge() ||
        targets.some((t) => !legal(player, t))
      )
        return;
      const count = player.countCharge();
      player.removeCharge(count);
      game.trySkillAudio("sst_xuanhuo_fire_voice", player, true);
      const remaining = targets.filter((t) => legal(player, t)).sortBySeat(_status.currentPhase || player);
      if (!player.isIn() || !remaining.length) return;
      // One multi-target Sha; no distance check and no normal usage quota.
      const use = player.useCard(fire(), remaining, false);
      use.addCount = false;
      await use;
    },
    ai: {
      order: 7,
      result: {
        target(player, target) {
          return get.effect(target, fire(), player, target);
        },
      },
    },
  },
  sst_dachu: {
    locked: false,
    audio: false,
    enable: "phaseUse",
    usable: 1,
    selectTarget: [1, Infinity],
    filterTarget(card, player, target) {
      return !uiTargets().some((other) => other !== target && other.group === target.group);
    },
    multitarget: true,
    multiline: true,
    prompt: "选择势力各不相同的角色",
    prompt2: false,
    manualConfirm: true,
    fanPairedConfirm: true,
    async content(event, trigger, player) {
      game.trySkillAudio("sst_dachu_voice", player, true);
      const targets = event.targets.slice().sortBySeat(_status.currentPhase || player);
      const cards = get.cards(targets.length);
      await game.cardsGotoOrdering(cards);
      await player.showCards(cards, "大厨");
      try {
        for (const target of targets) {
          if (!target.isIn()) continue;
          const available = cards.filter((card) => get.position(card, true) === "o");
          if (!available.length) break;
          const result = await target
            .chooseButton(["大厨：你可以获得一张牌", available])
            .set("ai", (button) => get.value(button.link))
            .forResult();
          const card = result.links?.[0];
          if (result.bool && available.includes(card) && get.position(card, true) === "o" && target.isIn()) {
            await target.gain(card, "gain2");
            if (player.isIn()) player.addCharge(1);
          }
        }
      } finally {
        const rest = cards.filter((card) => get.position(card, true) === "o");
        if (rest.length) await game.cardsDiscard(rest);
      }
    },
    ai: {
      order: 9,
      result: {
        player(player) {
          return player.countCharge(true) > 0 ? 1 : 0.2;
        },
        target: 1,
      },
    },
  },
  sst_xuanhuo_charge_voice: {
    audio: [
      "ext:原神/audio/xiangling/skill/sst_xuanhuo_charge_voice1.ogg",
      "ext:原神/audio/xiangling/skill/sst_xuanhuo_charge_voice2.ogg",
      "ext:原神/audio/xiangling/skill/sst_xuanhuo_charge_voice3.ogg",
    ],
  },
  sst_xuanhuo_fire_voice: {
    audio: [
      "ext:原神/audio/xiangling/skill/sst_xuanhuo_fire_voice1.ogg",
      "ext:原神/audio/xiangling/skill/sst_xuanhuo_fire_voice2.ogg",
      "ext:原神/audio/xiangling/skill/sst_xuanhuo_fire_voice3.ogg",
    ],
  },
  sst_dachu_voice: { audio: "ext:原神/audio/xiangling/skill:4" },
};
function used(player) {
  return player.storage.sst_xuanhuo_charge_round === game.roundNumber
    ? player.storage.sst_xuanhuo_charge_suits || []
    : [];
}
function uiTargets() {
  return ui.selected.targets;
}
