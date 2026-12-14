import { lib, game, get, ui, _status } from "../../../../noname.js";

const held = (target, card) => target.isIn() && target.getCards("h").includes(card);
// 电脑不偷看目标暗置手牌。
function raidValue(player, target, cards) {
  if (
    target === player ||
    !target.isIn() ||
    target.countCards("h") < cards.length ||
    !cards.length ||
    get.attitude(player, target) >= 0
  )
    return -Infinity;
  const remaining = player.getCards("h").filter((card) => !cards.includes(card));
  const dodges = remaining.filter((card) => get.name(card, player) === "shan").length;
  const saves = remaining.filter((card) => ["tao", "jiu"].includes(get.name(card, player))).length;
  const durability = player.hp + (player.hujia || 0);
  // 暗牌以约四分之一为杀估算；逐张重新计算消耗与防御资源。
  const exposure = Math.max(0, cards.length * 0.27 - dodges * 0.8);
  if (durability <= 1 && !dodges && !saves) return -Infinity;
  const danger = exposure * (durability <= 1 ? 8 : durability <= 2 ? 4 : 1.5);
  const cost = cards.reduce((sum, card) => sum + Math.max(0.5, get.value(card, player)) * 0.45, 0);
  const disruption = Math.min(2, -get.attitude(player, target) / 3);
  return cards.length * (3.3 + disruption) - cost - danger;
}
function raidCheck(card) {
  const player = _status.event.player;
  const selected = ui.selected.cards.filter((item) => item !== card);
  const targets = ui.selected.targets.length ? ui.selected.targets : game.filterPlayer();
  let best = -Infinity;
  for (const target of targets) {
    const before = selected.length ? raidValue(player, target, selected) : 0;
    const after = raidValue(player, target, [...selected, card]);
    if (Number.isFinite(after) && Number.isFinite(before)) best = Math.max(best, after - before);
  }
  return best;
}
function raidDamage(event, player) {
  if (event.player !== player || event.num <= 0 || event.card?.name !== "sha") return null;
  const use = event.getParent("useCard", true);
  if (!use || use.player !== event.source || use.card !== event.card) return null;
  let parent = use;
  while (parent) {
    if (
      parent.sst_haigou_card &&
      parent.sst_haigou_target === player &&
      parent.player === event.source &&
      use.cards?.includes(parent.sst_haigou_card)
    )
      return parent.getParent("sst_haigou", true);
    parent = parent.parent;
  }
  return null;
}
export default {
  sst_haigou: {
    audio: false,
    enable: "phaseUse",
    usable: 1,
    locked: false,
    position: "he",
    selectCard: [0, Infinity],
    selectTarget: 1,
    manualConfirm: true,
    fanPairedConfirm: true,
    group: "sst_haigou_hurt",
    filterCard: (card, player) => lib.filter.cardDiscardable(card, player, "sst_haigou"),
    filterTarget(card, player, target) {
      return target !== player && target.countCards("h") >= ui.selected.cards.length;
    },
    filterOk() {
      return ui.selected.cards.length > 0 && ui.selected.targets.length === 1;
    },
    check: raidCheck,
    async content(event, trigger, player) {
      const target = event.target,
        count = event.cards.length;
      if (!player.isIn() || !target.isIn() || target.countCards("h") < count) return;
      game.trySkillAudio("sst_haigou_start_voice", player, true);
      event.sst_haigou_hurt = false;
      const result = await player
        .choosePlayerCard(target, "h", count, true)
        .set("prompt", "海钩：选择要展示的手牌")
        .forResult();
      const cards = (result.cards || []).filter((card) => held(target, card));
      if (cards.length !== count) return;
      await target.showCards(cards, "海钩");
      const attacks = cards.filter((card) => get.name(card, target) === "sha");
      const rest = cards.filter((card) => !attacks.includes(card));
      for (const card of attacks) {
        if (!player.isIn() || !target.isIn()) break;
        if (!held(target, card) || !target.canUse(card, player, false, true)) continue;
        // 与星魂相同，已确定实体牌与唯一目标，直接进入原生用牌结算。
        const use = target.useCard(card, player);
        use.set("sst_haigou_card", card).set("sst_haigou_target", player);
        await use;
      }
      if (player.isIn() && target.isIn()) {
        const gain = rest.filter((card) => held(target, card));
        if (gain.length) {
          if (!event.sst_haigou_hurt) game.trySkillAudio("sst_haigou_gain_voice", player, true);
          await player.gain(gain, target, "giveAuto");
        }
      }
    },
    global: "sst_haigou_range",
    ai: {
      order: 9,
      result: {
        target(player, target) {
          const value = raidValue(player, target, ui.selected.cards);
          return Number.isFinite(value) && value > 0 ? -value : 0;
        },
      },
    },
  },
  sst_haigou_start_voice: { audio: "ext:原神/audio/jahoda/skill:3:ogg" },
  sst_haigou_hurt_voice: { audio: "ext:原神/audio/jahoda/skill:3:ogg" },
  sst_haigou_gain_voice: { audio: "ext:原神/audio/jahoda/skill:3:ogg" },
  sst_haigou_hurt: {
    audio: false,
    locked: false,
    forced: true,
    popup: false,
    trigger: { player: "damageEnd" },
    filter(event, player) {
      const raid = raidDamage(event, player);
      return !!raid && !raid.sst_haigou_hurt;
    },
    async content(event, trigger, player) {
      const raid = raidDamage(trigger, player);
      if (!raid || raid.sst_haigou_hurt) return;
      raid.sst_haigou_hurt = true;
      game.trySkillAudio("sst_haigou_hurt_voice", player, true);
    },
  },
  sst_haigou_range: {
    charlotte: true,
    mod: {
      targetInRange(card, player, target) {
        let event = _status.event;
        while (event) {
          if (
            event.sst_haigou_card &&
            event.player === player &&
            event.sst_haigou_target === target &&
            (card === event.sst_haigou_card || card.cards?.includes(event.sst_haigou_card))
          )
            return true;
          event = event.parent;
        }
      },
    },
  },
  sst_baozang: {
    audio: "ext:原神/audio/jahoda/skill:4:ogg",
    logAudio: () => false,
    trigger: { global: "phaseEnd" },
    forced: true,
    locked: false,
    filter: (event, player) => player.isDamaged() && player.countCards("h") < player.hp,
    async content(event, trigger, player) {
      game.trySkillAudio("sst_baozang", player, true);
      await player.draw();
      if (player.isIn()) await player.recover();
    },
    ai: { threaten: 1.4 },
  },
};
