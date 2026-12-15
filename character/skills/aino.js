import { game, get, lib, ui } from "../../../../noname.js";
import { duck, duckOf, canReceiveDuck, routeCost } from "../../card/aino.js";

const fieldDuck = () => game.findPlayer((player) => duckOf(player));
const canPay = (card, player) => lib.filter.cardDiscardable(card, player, "sst_chongya");
const canCreate = (player) =>
  player.isIn() &&
  !fieldDuck() &&
  canReceiveDuck(player, { name: duck }) &&
  player.hasUseTarget({ name: duck });
const canMove = (player, target) =>
  target !== player && !!duckOf(player) && canReceiveDuck(target, duckOf(player));
const moveValue = (player, target) => -routeCost(player, target, duckOf(player), 1) - 2;
const inDiscardPile = (card) => !card._selfDestroyed && get.position(card, true) === "d";

// getGlobalHistory reads the current turn, not all previous turns.
function roundDiscardedEquips(player) {
  const cards = new Set();
  for (const move of game.getGlobalHistory("cardMove")) {
    if (move.name !== "cardsDiscard" && move.position !== ui.discardPile) continue;
    for (const card of move.cards || move.cards2 || []) {
      if (inDiscardPile(card) && get.type(card, null, false) === "equip" && player.hasUseTarget(card))
        cards.add(card);
    }
  }
  return [...cards];
}

function armorActive(target, source, card) {
  return (
    !target.hasSkillTag("unequip2") &&
    !source?.hasSkillTag("unequip", false, { name: card?.name ?? null, target, card })
  );
}

export default {
  sst_zhongquanchujiya_guard: {
    equipSkill: true,
    forced: true,
    locked: true,
    trigger: { player: "damageBegin4" },
    filter: (event, player) =>
      !get.natureList(event).includes("thunder") && armorActive(player, event.source, event.card),
    async content(event, trigger) {
      trigger.cancel();
    },
    ai: {
      effect: {
        target(card, source, target) {
          if (
            get.tag(card, "damage") &&
            !get.tag(card, "thunderDamage") &&
            !get.natureList(card).includes("thunder") &&
            card.name !== "thunderdamage" &&
            armorActive(target, source, card)
          )
            return "zerotarget";
        },
      },
    },
  },
  sst_miaoxie: {
    audio: "ext:原神/audio/aino/skill:2:ogg",
    trigger: { player: "phaseUseEnd" },
    direct: true,
    locked: false,
    filter: (event, player) => roundDiscardedEquips(player).length > 0,
    async content(event, trigger, player) {
      const cards = roundDiscardedEquips(player);
      if (!cards.length) return;
      const choice = await player
        .chooseButton(["妙械：使用一张装备牌", [cards, "card"]], 1)
        .set("manualConfirm", true)
        .set("fanPairedConfirm", true)
        .set("filterButton", (button) => inDiscardPile(button.link) && player.hasUseTarget(button.link))
        .set("ai", (button) => player.getUseValue(button.link))
        .forResult();
      const card = choice.links?.[0];
      if (
        !choice.bool ||
        !player.isIn() ||
        !cards.includes(card) ||
        !inDiscardPile(card) ||
        !player.hasUseTarget(card)
      )
        return;
      player.logSkill("sst_miaoxie");
      await player.chooseUseTarget({ card, forced: true, nopopup: true });
    },
  },
  sst_chongya: {
    audio: "ext:原神/audio/aino/skill:6:ogg",
    locked: false,
    direct: true,
    trigger: { player: "phaseZhunbeiBegin" },
    filter: (event, player) =>
      canCreate(player) && player.countCards("he", (card) => canPay(card, player)) >= 2,
    async content(event, trigger, player) {
      if (!canCreate(player) || player.countCards("he", (card) => canPay(card, player)) < 2) return;
      const choice = await player
        .chooseCard("he", 2, "冲鸭：你可以弃置两张牌，获得并使用重拳出击鸭")
        .set("manualConfirm", true)
        .set("fanPairedConfirm", true)
        .set("filterCard", (card) => canPay(card, player))
        .set("ai", (card) => {
          const armor = player.getEquip(2);
          const replace =
            armor && armor !== card && !ui.selected.cards.includes(armor) ? get.value(armor, player) : 0;
          return (player.hp <= 2 ? 9 : 7) - replace / 2 - get.value(card, player);
        })
        .forResult();
      const cards = choice.cards;
      if (
        !choice.bool ||
        cards?.length !== 2 ||
        !canCreate(player) ||
        !cards.every((card) => player.getCards("he").includes(card) && canPay(card, player))
      )
        return;
      player.logSkill("sst_chongya");
      const loss = player.discard(cards);
      await loss;
      if (
        !cards.every((card) => (loss.cards2 || loss.done?.cards2 || []).includes(card)) ||
        !canCreate(player)
      )
        return;
      const card = game.createCard2(duck, "spade", 5);
      // 同羊祜【戎备】，直接使用装备，不产生入手事件。
      if (player.hasUseTarget(card)) await player.chooseUseTarget({ card, forced: true, nopopup: true });
    },
    group: "sst_chongya_move",
    subSkill: {
      move: {
        audio: "sst_chongya",
        locked: false,
        enable: "phaseUse",
        usable: 1,
        manualConfirm: true,
        fanPairedConfirm: true,
        filter: (event, player) => game.hasPlayer((target) => canMove(player, target)),
        filterTarget: (card, player, target) => canMove(player, target),
        prompt: "请选择一名其他角色",
        prompt2: false,
        async content(event, trigger, player) {
          if (player.isIn() && canMove(player, event.target)) await event.target.equip(duckOf(player));
        },
        ai: { order: 7, result: { player: (player, target) => (target ? moveValue(player, target) : 0) } },
      },
    },
  },
};
