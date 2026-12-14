import { lib, game, get, ui, _status } from "../../../../noname.js";

// cardMove is the current turn's history; include every actual arrival, not just discards.
export function tongcaiPool() {
  const cards = new Set();
  game.getGlobalHistory("cardMove", (move) => {
    if (move.name === "cardsDiscard" || (move.name === "lose" && move.position === ui.discardPile)) {
      for (const card of move.cards || []) cards.add(card);
    }
  });
  return [...cards];
}
export function tongcaiConditions(cards) {
  return [
    ["spade", "heart", "club", "diamond"].every((suit) =>
      cards.some((card) => get.suit(card, false) === suit),
    ),
    ["basic", "trick", "equip"].every((type) => cards.some((card) => get.type2(card, false) === type)),
  ];
}
const remaining = (cards) => cards.filter((card) => get.position(card, true) === "d");
const discardable = (player, target, n) => target.isIn() && target.countDiscardableCards(player, "hej") >= n;
export function gesheValue(player, target, yin) {
  if (yin && !player.isDamaged()) return 0;
  const discard = get.effect(target, { name: "guohe" }, player, player);
  if (yin) return discard + get.recoverEffect(player, player, player);
  if (
    player.hp <= 1 &&
    !player.hasCard(
      (card) => ["tao", "jiu"].includes(get.name(card)) && lib.filter.cardSavable(card, player, player),
      "hs",
    )
  )
    return -100;
  const cost = player.hp <= 1 ? 12 : player.hp === 2 ? 5 : 2;
  return discard * 2 - cost;
}
export default {
  sst_tongcai: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "phaseEnd" },
    group: "sst_tongcai_record",
    init(player) {
      if (_status.currentPhase === player) player.markSkill("sst_tongcai_record");
    },
    onremove(player) {
      player.unmarkSkill("sst_tongcai_record");
    },
    filter() {
      const cards = tongcaiPool();
      return tongcaiConditions(cards).some(Boolean) && remaining(cards).length > 0;
    },
    async content(event, trigger, player) {
      const snapshot = tongcaiPool(),
        conditions = tongcaiConditions(snapshot);
      const pool = remaining(snapshot);
      if (!conditions.some(Boolean) || !pool.length) return;
      const recipients = [];
      let activated = false;
      let voicePlayed = false;
      while (
        player.isIn() &&
        remaining(pool).length &&
        game.hasPlayer((target) => !recipients.includes(target))
      ) {
        const available = remaining(pool);
        if (!voicePlayed) {
          voicePlayed = true;
          game.trySkillAudio("sst_tongcai_voice", player, true);
        }
        const result = await player
          .chooseButtonTarget({
            createDialog: ["通才：将任意张牌交给等量名角色各一张", available],
            prompt2: false,
            forced: false,
            canHidden: false,
            // A variable native target range disables auto-submit; filterOk still requires one.
            selectButton: 1,
            selectTarget: [0, 1],
            manualConfirm: true,
            fanPairedConfirm: true,
            complexSelect: true,
            filterButton: (button) =>
              get.position(button.link, true) === "d" &&
              (!ui.selected.targets.length ||
                ui.selected.buttons.some((selected) => selected.link === button.link)),
            filterTarget: (card, owner, target) =>
              ui.selected.buttons.length === 1 &&
              get.position(ui.selected.buttons[0].link, true) === "d" &&
              target.isIn() &&
              !recipients.includes(target),
            filterOk: () =>
              ui.selected.buttons.length === 1 &&
              ui.selected.targets.length === 1 &&
              get.position(ui.selected.buttons[0].link, true) === "d" &&
              ui.selected.targets[0].isIn() &&
              !recipients.includes(ui.selected.targets[0]),
            targetprompt2: [(target) => (recipients.includes(target) ? "已获得过" : "")],
            ai1: (button) =>
              Math.max(
                0,
                ...game
                  .filterPlayer((target) => !recipients.includes(target))
                  .map((target) => get.value(button.link, target) * get.attitude(player, target)),
              ),
            ai2: (target) =>
              (get.value(ui.selected.buttons[0]?.link, target) * get.attitude(player, target)) /
              (1 + target.countCards("h") / 5),
          })
          .forResult();
        if (!result.bool) break;
        const card = result.links?.[0],
          target = result.targets?.[0];
        if (
          !card ||
          !available.includes(card) ||
          get.position(card, true) !== "d" ||
          !target?.isIn() ||
          recipients.includes(target)
        )
          continue;
        if (!activated) {
          activated = true;
          player.logSkill("sst_tongcai");
        }
        // Each confirmation resolves immediately; later choices see the new state.
        recipients.push(target);
        pool.splice(pool.indexOf(card), 1);
        player.line(target);
        await target.gain(card, "gain2");
      }
      if (!activated) return;
      if (conditions.every(Boolean) && player.isIn() && game.hasPlayer((target) => target !== player)) {
        game.trySkillAudio("sst_tongcai_chengshi_voice", player, true);
        const result = await player
          .chooseTarget("乘势：选择一名其他角色翻面", true, (c, p, t) => t !== p)
          .set("prompt2", false)
          .set("ai", (target) => get.attitude(player, target) * (target.isTurnedOver() ? 1 : -1))
          .forResult();
        const target = result.targets?.[0];
        if (target?.isIn() && target !== player) {
          player.line(target);
          await target.turnOver();
        }
      }
    },
  },
  sst_tongcai_record: {
    audio: false,
    charlotte: true,
    forced: true,
    silent: true,
    popup: false,
    locked: false,
    marktext: "才",
    intro: {
      name: "通才",
      content() {
        const cards = tongcaiPool();
        const suits = [
          ["spade", "♠"],
          ["heart", "♥"],
          ["club", "♣"],
          ["diamond", "♦"],
        ]
          .filter(([suit]) => cards.some((card) => get.suit(card, false) === suit))
          .map(([, label]) => label);
        const types = [
          ["basic", "基本牌"],
          ["trick", "锦囊牌"],
          ["equip", "装备牌"],
        ]
          .filter(([type]) => cards.some((card) => get.type2(card, false) === type))
          .map(([, label]) => label);
        const conditions = tongcaiConditions(cards);
        return (
          "本回合进入过弃牌堆：<br>花色：" +
          (suits.join("、") || "无") +
          "<br>类别：" +
          (types.join("、") || "无")
        );
      },
    },
    trigger: { global: ["phaseBegin", "phaseAfter", "loseAfter", "loseAsyncAfter", "cardsDiscardAfter"] },
    filter(event, player) {
      if (["phase", "phaseBegin", "phaseAfter"].includes(event.name)) return event.player === player;
      return _status.currentPhase === player;
    },
    async content(event, trigger, player) {
      if (event.triggername === "phaseAfter") player.unmarkSkill("sst_tongcai_record");
      else player.markSkill("sst_tongcai_record");
    },
  },
  sst_geshe: {
    prompt: (event, player) =>
      player.storage.sst_geshe
        ? "阴：选择一名角色，你回复1点体力，然后弃置其区域内的一张牌"
        : "阳：选择一名角色，你失去1点体力，然后弃置其区域内的两张牌",
    prompt2: false,
    audio: false,
    locked: false,
    enable: "phaseUse",
    usable: 1,
    zhuanhuanji: true,
    mark: true,
    marktext: "☯",
    fanPairedConfirm: true,
    intro: {
      content: (storage) =>
        "下次发动：" + (storage ? "阴：回复1点体力，然后弃置一张牌" : "阳：失去1点体力，然后弃置两张牌"),
    },
    filter: (event, player) =>
      (!player.storage.sst_geshe || player.isDamaged()) &&
      game.hasPlayer((target) => discardable(player, target, player.storage.sst_geshe ? 1 : 2)),
    filterTarget: (card, player, target) =>
      (!player.storage.sst_geshe || player.isDamaged()) &&
      discardable(player, target, player.storage.sst_geshe ? 1 : 2),
    selectTarget: 1,
    async content(event, trigger, player) {
      const yin = !!player.storage.sst_geshe,
        target = event.targets[0],
        n = yin ? 1 : 2;
      if ((yin && !player.isDamaged()) || !discardable(player, target, n)) return;
      player.changeZhuanhuanji("sst_geshe");
      game.trySkillAudio(yin ? "sst_geshe_yin_voice" : "sst_geshe_yang_voice", player, true);
      if (yin) await player.recover(1);
      else await player.loseHp();
      if (!player.isIn() || !discardable(player, target, n)) return;
      await player
        .discardPlayerCard(target, "hej", n, true)
        .set("prompt", "割舍：弃置" + n + "张牌")
        .set("prompt2", false)
        .forResult();
    },
    ai: {
      order: 7,
      result: { player: (player, target) => gesheValue(player, target, !!player.storage.sst_geshe) },
    },
  },
  sst_tongcai_voice: {
    audio: [1, 2, 3]
      .map((n) => `ext:原神/audio/shinobu/skill/sst_tongcai_voice${n}.ogg`)
      .concat([4, 5].map((n) => `ext:原神/audio/shinobu/skill/sst_tongcai_voice${n}.wav`)),
  },
  sst_tongcai_chengshi_voice: {
    audio: [2, 3].map((n) => `ext:原神/audio/shinobu/skill/sst_tongcai_chengshi_voice${n}.wav`),
  },
  sst_geshe_yang_voice: { audio: "ext:原神/audio/shinobu/skill:3:ogg" },
  sst_geshe_yin_voice: { audio: "ext:原神/audio/shinobu/skill:3:ogg" },
};
