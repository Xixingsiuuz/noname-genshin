import { gainCynoPackCards, createCynoReward } from "../ui/cyno-rarity.js";
import { playCynoSound } from "./cyno-sound.js";
import { game, get } from "../../../noname.js";
import { blueEyesFaces } from "./blue-eyes-data.js";

export function sampleBlueEyes(random = Math.random) {
  const roll = () => {
    const n = random();
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("随机数须在[0,1)内");
    return n;
  };
  const count = roll() < 0.5 ? 2 : 3,
    result = [];
  for (let i = 0; i < count; i++) result.push({ source: "pile", name: roll() < 2 / 3 ? "sha" : "jiu" });
  for (let i = count; i < 5; i++) {
    let name = ["sst_qingyanbailong", "sst_zhengyihuoban", "sst_baizhishaonv"][Math.floor(roll() * 3)];
    if (name === "sst_zhengyihuoban" && roll() < 1 / 3) name = "sst_zhengyichuanshuo";
    result.push({ source: "derived", name });
  }
  return result;
}
export function createBlueEyes(source) {
  return createCynoReward(game, source, "sst_qingyanbailong", ...blueEyesFaces.sst_qingyanbailong);
}
const self = {
  type: "trick",
  enable: true,
  selectTarget: -1,
  toself: true,
  modTarget: true,
  filterTarget: (card, player, target) => player === target,
};
const partner = {
  ...self,
  async content(event) {
    const player = event.target;
    player.addTempSkill("sst_zhengyi_quota");
    player.addMark("sst_zhengyi_quota", 3, false);
    if (event.card.name === "sst_zhengyichuanshuo")
      await player.gain(
        Array.from({ length: 3 }, () =>
          createBlueEyes(event.cards?.length === 1 ? event.cards[0] : event.card),
        ),
        "draw",
      );
  },
  ai: {
    order: 9,
    value: 6,
    useful: 3,
    result: {
      target(_user, player) {
        return player.countCards("h", (card) => card.name === "sha" || card.name === "sst_qingyanbailong") > 0
          ? 1
          : 0.1;
      },
    },
  },
};
export const blueEyesCards = {
  sst_qingyanlonghonglin: {
    ...self,
    async content(event) {
      const player = event.target;
      const plan = sampleBlueEyes(),
        cards = [];
      for (const item of plan.filter((item) => item.source === "pile")) {
        const card = get.cardPile2((card) => card.name === item.name);
        if (card) {
          card.remove();
          card.original = "c";
          cards.push(card);
        } else cards.push(...get.cards(1));
      }
      game.updateRoundNumber();
      if (cards.length)
        await gainCynoPackCards(
          player,
          cards,
          "draw",
          event.cards?.length === 1 ? event.cards[0] : event.card,
        );
      if (!player.isIn()) return;
      await gainCynoPackCards(
        player,
        plan
          .filter((item) => item.source === "derived")
          .map((item) =>
            createCynoReward(
              game,
              event.cards?.length === 1 ? event.cards[0] : event.card,
              item.name,
              ...blueEyesFaces[item.name],
            ),
          ),
        "draw",
      );
    },
    ai: { order: 10, value: 10, useful: 10, result: { target: 5 } },
  },
  sst_qingyanbailong: { type: "trick", global: "sst_qingyanbailong_rule", ai: { value: 6, useful: 5 } },
  sst_zhengyihuoban: partner,
  sst_zhengyichuanshuo: { ...partner, ai: { ...partner.ai, value: 9, result: { target: 3 } } },
  sst_baizhishaonv: {
    type: "equip",
    subtype: "equip2",
    skills: ["sst_baizhishaonv_skill"],
    enable: true,
    selectTarget: -1,
    toself: true,
    modTarget: true,
    filterTarget: (card, player, target) => target === player && target.canEquip(card, true),
    async content(event) {
      await event.target.equip(event.cards[0]);
    },
    ai: { order: 9, value: 8, useful: 3, basic: { equipValue: 8 }, result: { target: 1 } },
  },
};
for (const [name, card] of Object.entries(blueEyesCards))
  Object.assign(card, {
    derivation: "sst_cyno",
    destroy: "discardPile",
    fullskin: true,
    image: `ext:原神/image/card/${name}-framed.png`,
  });
export const blueEyesTranslate = {
  sst_qingyanlonghonglin: "青眼龙轰临",
  sst_qingyanlonghonglin_info: "出牌阶段，对你使用。你随机获得五张【青眼白龙】卡组相关的牌。",
  sst_qingyanbailong: "青眼白龙",
  sst_qingyanbailong_info: "此牌不计入手牌上限，可以当【杀】使用或打出。",
  sst_zhengyihuoban: "正义伙伴",
  sst_zhengyihuoban_info: "出牌阶段，对你使用。你本回合可以多使用三张【杀】。",
  sst_zhengyichuanshuo: "正义传说",
  sst_zhengyichuanshuo_info:
    "出牌阶段，对你使用。你本回合可以多使用三张【杀】，获得三张" + get.poptip("sst_qingyanbailong") + "。",
  sst_baizhishaonv: "白之少女",
  sst_baizhishaonv_info:
    "每回合限一次，当你成为一名角色使用牌的目标时，获得一张" + get.poptip("sst_qingyanbailong") + "。",
  sst_qingyanbailong_rule: "青眼白龙",
  sst_baizhishaonv_skill: "白之少女",
  sst_zhengyi_quota: "正义",
};
export const blueEyesSkills = {
  sst_qingyanbailong_rule: {
    locked: false,
    enable: ["chooseToUse", "chooseToRespond"],
    position: "h",
    selectCard: 1,
    prompt: "选择一张青眼白龙当【杀】使用或打出",
    prompt2: false,
    filterCard: (card) => card.name === "sst_qingyanbailong",
    viewAs: { name: "sha" },
    viewAsFilter: (player) => player.countCards("h", (card) => card.name === "sst_qingyanbailong") > 0,
    check: (card) => 7 - get.value(card),
    mod: {
      ignoredHandcard(card) {
        if (card.name === "sst_qingyanbailong") return true;
      },
      cardDiscardable(card, player, name) {
        if (name === "phaseDiscard" && card.name === "sst_qingyanbailong") return false;
      },
    },
    ai: {
      respondSha: true,
      skillTagFilter: (player) => player.countCards("h", (card) => card.name === "sst_qingyanbailong") > 0,
    },
  },
  sst_zhengyi_quota: {
    charlotte: true,
    onremove: true,
    mod: {
      cardUsable(card, player, num) {
        if (card.name === "sha") return num + player.countMark("sst_zhengyi_quota");
      },
    },
  },
  sst_baizhishaonv_used: { charlotte: true },
  sst_baizhishaonv_skill: {
    equipSkill: true,
    forced: true,
    locked: false,
    trigger: { target: "useCardToTarget" },
    filter(event, player) {
      return !player.hasSkill("sst_baizhishaonv_used") && event.getParent().targets.includes(player);
    },
    async content(event, trigger, player) {
      if (!player.isIn() || !blueEyesSkills.sst_baizhishaonv_skill.filter(trigger, player)) return;
      playCynoSound("addcounter");
      player.addTempSkill("sst_baizhishaonv_used");
      await player.gain(
        createBlueEyes(player.getVCards("e").find((card) => card.name === "sst_baizhishaonv")),
        "draw",
      );
    },
  },
};
