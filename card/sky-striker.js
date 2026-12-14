import { gainCynoPackCards, createCynoReward, copyCynoRarity } from "../ui/cyno-rarity.js";
import { game, get, lib, _status } from "../../../noname.js";
import { skyStrikerFaces, sampleSkyStriker } from "./sky-striker-data.js";
import { gainCardMatchingText } from "./pile-text-search.js";

const zero = "sst_shandaojiling";
const upgraded = "sst_yihualingyi";
const tag = "sst_shandao_draw";
const resolvedDraws = new WeakSet();
const resolvedUpgradeGains = new WeakSet();
const self = {
  type: "trick",
  enable: true,
  selectTarget: -1,
  toself: true,
  modTarget: true,
  filterTarget: (card, player, target) => player === target,
};
const drawAi = { order: 7, value: 7, result: { target: 1 } };

const anchor = "sst_heiguafuqian";

function anchorSource(event) {
  for (let current = event; current; current = current.parent) {
    if (current.fanAnchorSource) return current.fanAnchorSource;
    if (current.name === "chooseToUse" || current.name === "chooseToRespond") break;
  }
}

function chainDrawSource(event) {
  const materials = event.cards || [];
  const zeroCard = materials.find((card) => card.name === zero);
  if (zeroCard) return zeroCard;
  if (event.card.name === zero) return event.card;
  const losses = event.player.getHistory("lose", (loss) => loss.getParent() === event);
  return materials.find((card) =>
    losses.some((loss) => loss.hs?.includes(card) && loss.gaintag_map?.[card.cardid]?.includes(tag)),
  );
}

export const skyStrikerCards = {
  sst_shandaozhijilve: {
    ...self,
    ai: { order: 10, value: 10, result: { target: 5 } },
    async content(event) {
      const player = event.target;
      const plan = sampleSkyStriker();
      const cards = [];
      for (const item of plan.filter((item) => item.source === "pile")) {
        const card = get.cardPile2((card) => card.name === item.name);
        if (card) {
          card.remove();
          card.original = "c";
          cards.push(card);
        } else {
          cards.push(...get.cards(1));
        }
      }
      game.updateRoundNumber();
      if (cards.length)
        await gainCynoPackCards(
          player,
          cards,
          "draw",
          event.cards?.length === 1 ? event.cards[0] : event.card,
        );
      if (player.isIn()) {
        await gainCynoPackCards(
          player,
          plan
            .filter((item) => item.source === "derived")
            .map((item) =>
              createCynoReward(
                game,
                event.cards?.length === 1 ? event.cards[0] : event.card,
                item.name,
                ...skyStrikerFaces[item.name],
              ),
            ),
          "draw",
        );
      }
    },
  },
  [zero]: {
    ...self,
    ai: { ...drawAi, result: { target: (_user, player) => (player.countCards("he") > 0 ? 0.25 : 1) } },
    async content(event) {
      const player = event.target;
      await player.chooseToDiscard("he", 1, true, "闪刀姬零：弃置一张牌");
    },
  },
  [upgraded]: {
    ...self,
    ai: drawAi,
    async content(event) {
      await event.target.draw();
    },
  },
  sst_shandaoqidong: {
    ...self,
    ai: { ...drawAi, order: 7 },
    async content(event) {
      const player = event.target;
      await gainCardMatchingText(
        player,
        "闪",
        "闪刀起动：选择要获得的牌",
        event.cards?.length === 1 ? event.cards[0] : event.card,
      );
      if (player.isIn())
        await player
          .draw()
          .set("fanCynoExactRaritySource", event.cards?.length === 1 ? event.cards[0] : event.card);
    },
  },
  [anchor]: {
    type: "trick",
    selectTarget: -1,
    enable: () => !!anchorSource(_status.event),
    filterTarget: (card, player, target) =>
      target === anchorSource(_status.event) && target.countGainableCards(player, "hej") > 0,
    modTarget: true,
    ai: { order: 0, value: 7, result: { target: -1 } },
    async content(event, trigger, player) {
      const target = event.target;
      if (target.isIn() && target.countGainableCards(player, "hej"))
        await player.gainPlayerCard(target, "hej", 1, true);
    },
  },
};

for (const [name, card] of Object.entries(skyStrikerCards)) {
  Object.assign(card, {
    derivation: "sst_cyno",
    destroy: "discardPile",
    fullskin: true,
    image: `ext:原神/image/card/${name === upgraded ? "sst_yihualingyi-hand" : name + "-framed"}.png`,
    global: [tag, "sst_cyno_exact_draw", "sst_yihualingyi_gain", "sst_heiguafuqian_window"],
  });
}

export const skyStrikerSkills = {
  sst_heiguafuqian_window: {
    cardSkill: true,
    direct: true,
    trigger: { global: "useCard" },
    mod: {
      ignoredHandcard(card) {
        if (card.name === anchor) return true;
      },
      cardDiscardable(card, player, reason) {
        if (reason === "phaseDiscard" && card.name === anchor) return false;
      },
    },
    filter(event, player) {
      const source = event.player;
      return (
        player !== source &&
        player.isIn() &&
        source?.isIn() &&
        (event.card?.name === "sha" || event.card?.name === "shan") &&
        source.countGainableCards(player, "hej") > 0 &&
        player.hasCard(
          (card) => card.name === anchor && lib.filter.cardEnabled(card, player, "forceEnable"),
          "h",
        )
      );
    },
    async content(event, trigger, player) {
      const source = trigger.player;
      if (!skyStrikerSkills.sst_heiguafuqian_window.filter(trigger, player)) return;
      await player.chooseToUse({
        prompt: "你可以对" + get.translation(source) + "使用【黑寡妇锚】",
        prompt2: false,
        fanAnchorSource: source,
        position: "h",
        filterCard: (card, owner) =>
          card.name === anchor && lib.filter.cardEnabled(card, owner, "forceEnable"),
        selectTarget: -1,
        filterTarget: (card, owner, target) =>
          target === source &&
          source.isIn() &&
          source.countGainableCards(owner, "hej") > 0 &&
          lib.filter.targetEnabled(card, owner, target),
        ai1: () =>
          source.isIn() && source.countGainableCards(player, "hej") > 0 ? -get.attitude(player, source) : 0,
      });
    },
  },
  sst_cyno_exact_draw: {
    charlotte: true,
    forced: true,
    silent: true,
    popup: false,
    trigger: { global: "gainBefore" },
    filter(event) {
      return !!event.getParent("draw")?.fanCynoExactRaritySource && event.parent?.name === "draw";
    },
    async content(event, trigger) {
      for (const card of trigger.cards) copyCynoRarity(card, trigger.parent.fanCynoExactRaritySource);
    },
  },
  [tag]: {
    cardSkill: true,
    forced: true,
    locked: false,
    popup: false,
    trigger: { global: ["useCardAfter", "respondAfter"] },
    filter(event) {
      if (resolvedDraws.has(event) || !event.player.isIn()) return false;
      return !!chainDrawSource(event);
    },
    async content(event, trigger) {
      if (resolvedDraws.has(trigger) || !trigger.player.isIn()) return;
      const player = trigger.player;
      const source = chainDrawSource(trigger);
      if (!source) return;
      resolvedDraws.add(trigger);
      const draw = player.draw().set("fanCynoExactRaritySource", source);
      draw.gaintag.add(tag);
      await draw;
    },
  },
  sst_yihualingyi_gain: {
    cardSkill: true,
    forced: true,
    locked: false,
    popup: false,
    trigger: { global: "useCardAfter" },
    filter(event) {
      return !resolvedUpgradeGains.has(event) && event.player.isIn() && event.card.name === upgraded;
    },
    async content(event, trigger) {
      if (!skyStrikerSkills.sst_yihualingyi_gain.filter(trigger)) return;
      resolvedUpgradeGains.add(trigger);
      const player = trigger.player;
      await player.gain(
        createCynoReward(
          game,
          trigger.cards?.length === 1 ? trigger.cards[0] : trigger.card,
          zero,
          ...skyStrikerFaces[zero],
        ),
        "draw",
      );
    },
  },
};

export const skyStrikerTranslate = {
  sst_shandaozhijilve: "闪刀之机略",
  sst_shandaozhijilve_info: "出牌阶段，对你使用，你随机获得五张【闪刀】卡组相关的牌。",
  [zero]: "闪刀姬零",
  [zero + "_info"]:
    "①出牌阶段，对你使用。你弃置一张牌。<br>②你使用或打出此牌后，摸一张牌，且该牌也获得此效果。",
  [upgraded]: "异画零衣",
  [upgraded + "_info"]:
    "①出牌阶段，对你使用。你摸一张牌。<br>②此牌使用后，获得一张" + get.poptip(zero) + "。",
  sst_shandaoqidong: "闪刀起动",
  sst_shandaoqidong_info: "出牌阶段，对你使用。你选择并获得一张牌名或描述含有“闪”的牌，然后摸一张牌。",
  sst_heiguafuqian: "黑寡妇锚",
  sst_heiguafuqian_info:
    "此牌不计入手牌上限。<br>其他角色使用【杀】或【闪】时，对该角色使用。你获得其区域内的一张牌。",
  [tag]: "闪刀姬零",
  sst_yihualingyi_gain: "异画零衣",
};
