import { lib, game, get, ui, _status } from "../../../../noname.js";
const tag = "sst_baobiao_tag";
// “你的牌”按本次失牌前的拥有者判断，不能在弃牌堆中查当前拥有者。
export function escortCards(event, player) {
  const ordering = event.getParent?.();
  const related =
    ordering?.name === "orderingDiscard" ? ordering.relatedEvent || ordering.getParent?.() : null;
  const losses = [];
  for (const loss of player.getAllHistory("lose")) {
    if (loss === event || loss.getParent?.() === event || (related && loss.getParent?.() === related))
      losses.push(loss);
  }
  return [...new Set(event.cards || [])].filter(
    (card) =>
      get.position(card, true) === "d" &&
      losses.some((loss) => loss.cards?.includes(card) && loss.gaintag_map?.[card.cardid]?.includes(tag)),
  );
}
export const danceAttacks = [
  { name: "sha" },
  { name: "sha", nature: "fire" },
  { name: "sha", nature: "thunder" },
];
export function danceLegal(actor, material, index) {
  return (
    actor.isIn() &&
    actor.getCards("h").includes(material) &&
    danceAttacks[index] &&
    actor.hasUseTarget(get.autoViewAs(danceAttacks[index], [material]), undefined, false)
  );
}
const danceMaterial = (card, player) =>
  card === _status.event.sst_wushou_card && player.getCards("h").includes(card);
export default {
  sst_wushou: {
    audio: "ext:原神/audio/gaming/skill:3:ogg",
    locked: false,
    enable: "phaseUse",
    usable: 1,
    multitarget: true,
    group: "sst_gaming_sha_voice",
    prompt: "选择角色议事；全员红色则用杀，否则摸牌",
    prompt2: false,
    selectTarget: [1, Infinity],
    filterTarget: (card, player, target) => target.countCards("h") > 0,
    async content(event, trigger, player) {
      const targets = event.targets
        .filter((target) => target.isIn() && target.countCards("h") > 0)
        .sortBySeat(_status.currentPhase || player);
      if (!targets.length) return;
      const debate = await player
        .chooseToDebate(targets)
        .set("ai", (card) => {
          const actor = _status.event.player;
          const attack = get.autoViewAs({ name: "sha" }, [card]);
          const value = Math.max(
            0,
            ...game
              .filterPlayer((other) => actor.canUse(attack, other))
              .map((other) => get.effect(other, attack, actor, actor)),
          );
          return (get.color(card, actor) === "red" ? value / 3 - 1 : 1) - get.value(card, actor) / 10;
        })
        .forResult();
      if (!debate.bool) return;
      const participants = (debate.targets || targets).slice().sortBySeat(_status.currentPhase || player);
      const entries = (debate.red || [])
        .filter(([, card]) => get.itemtype(card) === "card")
        .map(([target, card]) => ({ target, card }));
      entries.sort((a, b) => participants.indexOf(a.target) - participants.indexOf(b.target));
      if (
        debate.opinion === "red" &&
        (debate.red || []).length === participants.length &&
        participants.length
      ) {
        for (const { target, card } of entries) {
          if (!target.isIn() || !target.getCards("h").includes(card)) continue;
          if (!danceAttacks.some((_, i) => danceLegal(target, card, i))) continue;
          const result = await target
            .chooseButton(
              [
                "舞兽：选择要使用的杀",
                [danceAttacks.map((item) => ["基本", "", item.name, item.nature]), "vcard"],
              ],
              true,
            )
            .set("filterButton", (button) =>
              danceLegal(
                target,
                card,
                danceAttacks.findIndex((item) => item.nature === button.link[3]),
              ),
            )
            .set("ai", (button) => {
              const attack = get.autoViewAs({ name: "sha", nature: button.link[3] }, [card]);
              return Math.max(
                ...game
                  .filterPlayer((other) => target.canUse(attack, other))
                  .map((other) => get.effect(other, attack, target, target)),
                0,
              );
            })
            .forResult();
          if (!result.bool) continue;
          const index = danceAttacks.findIndex((item) => item.nature === result.links[0][3]);
          if (!danceLegal(target, card, index)) continue;
          const skill = ["sst_wushou_use", "sst_wushou_use_fire", "sst_wushou_use_thunder"][index];
          const next = target.chooseToUse({
            prompt: "舞兽：将展示的牌当所选的杀使用",
            prompt2: false,
            forced: true,
            position: "h",
            selectCard: -1,
            norestore: true,
            addCount: false,
            filterTarget: (virtual, actor, other) => actor.canUse(virtual, other, undefined, false),
            custom: { add: {}, replace: { window() {} } },
            // backup 会用此过滤器检查转化后的虚拟牌，而非实体素材。
            filterCard: (virtual, actor, evt) =>
              virtual.name === "sha" &&
              (virtual.nature || "") === (danceAttacks[index].nature || "") &&
              lib.filter.cardEnabled(virtual, actor, evt),
            _backupevent: skill,
            sst_wushou_card: card,
            filterOk: () =>
              danceLegal(target, card, index) &&
              ui.selected.cards.length === 1 &&
              ui.selected.cards[0] === card,
          });
          next.backup(skill);
          await next;
        }
      } else for (const target of participants) if (target.isIn()) await target.draw();
    },
    ai: { order: 7, result: { target: (player, target) => (get.attitude(player, target) > 0 ? 1 : 0.1) } },
  },
  sst_wushou_use: {
    audio: false,
    manualConfirm: true,
    sourceSkill: "sst_wushou",
    position: "h",
    selectCard: -1,
    viewAs: { name: "sha" },
    filterCard: danceMaterial,
  },
  sst_wushou_use_fire: {
    audio: false,
    manualConfirm: true,
    sourceSkill: "sst_wushou",
    position: "h",
    selectCard: -1,
    viewAs: { name: "sha", nature: "fire" },
    filterCard: danceMaterial,
  },
  sst_wushou_use_thunder: {
    audio: false,
    manualConfirm: true,
    sourceSkill: "sst_wushou",
    position: "h",
    selectCard: -1,
    viewAs: { name: "sha", nature: "thunder" },
    filterCard: danceMaterial,
  },
  sst_gaming_sha_voice: {
    audio: "ext:原神/audio/gaming/skill:3:ogg",
    locked: false,
    direct: true,
    popup: false,
    trigger: { player: "useCard" },
    filter: (event) => event.card.name === "sha",
    content(event, trigger, player) {
      game.trySkillAudio("sst_gaming_sha_voice", player, true);
    },
  },
  sst_baobiao_voice: {
    audio: [
      "ext:原神/audio/gaming/skill/sst_baobiao_idle_voice.ogg",
      ...[1, 2, 3].map((n) => `ext:原神/audio/gaming/skill/sst_baobiao_chest_voice${n}.ogg`),
    ],
  },
  sst_baobiao: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { global: ["cardsDiscardAfter", "loseAfter", "loseAsyncAfter", "equipAfter"] },
    filter(event, player) {
      return escortCards(event, player).length > 0;
    },
    async content(event, trigger, player) {
      const cards = escortCards(trigger, player);
      if (player.isIn() && cards.length) {
        for (const card of cards) card.removeGaintag(tag);
        game.trySkillAudio("sst_baobiao_voice", player, true);
        await player.gain(cards, "gain2");
      }
    },
    group: "sst_baobiao_record",
    subSkill: {
      record: {
        audio: false,
        locked: true,
        forced: true,
        popup: false,
        trigger: { global: ["showCardsAfter"] },
        // Native showCards serves both operations; isFlash is the engine's semantic flag.
        filter(event) {
          return event.isFlash !== true;
        },
        async content(event, trigger, player) {
          if (trigger.isFlash === true) return;
          for (const card of trigger.cards || []) card.addGaintag(tag);
        },
      },
    },
  },
};
