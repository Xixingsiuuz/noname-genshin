import { legacyKokomi } from "../balance.js";
import { game, get, ui, lib, _status } from "../../../../noname.js";

async function settleLegacyMiaosuan(player, state) {
  const { target, recoveredRound } = state;
  const full = target.hp >= target.maxHp;
  if (!recoveredRound && !full) return;
  const cards = [];
  for (const name of new Set(get.zhinangs())) {
    const card = get.cardPile((card) => card.name === name);
    if (card) cards.push(card);
  }
  if (cards.length) {
    game.trySkillAudio("sst_miaosuan_gain_voice", player, true, true);
    await player.gain(cards, "gain2");
    if (player.isIn() && target.isIn() && target !== player && player.countCards("h")) {
      const result = await player
        .chooseCard(
          "h",
          [0, Math.min(cards.length, player.countCards("h"))],
          `妙算：交给${get.translation(target)}至多${cards.length}张手牌`,
        )
        .set("prompt2", false)
        .set("ai", (card) => (get.attitude(player, target) > 0 ? 6 - get.value(card) : -1))
        .forResult();
      if (result.bool && player.isIn() && target.isIn()) {
        const give = result.cards.filter((card) => player.getCards("h").includes(card));
        if (give.length) await player.give(give, target);
      }
    }
  }
  if (!recoveredRound || !full || !player.isIn()) return;
  const known = get.zhinangs();
  const options = lib.inpile.filter((name) => get.type(name) === "trick" && !known.includes(name));
  if (!options.length) return;
  const result = await player
    .chooseButton(["乘势：记录一种智囊牌", [options, "vcard"]], true)
    .set("ai", (button) => get.value({ name: button.link[2] }, player))
    .forResult();
  const name = result.links?.[0]?.[2];
  if (result.bool && options.includes(name) && !get.zhinangs().includes(name)) {
    (_status.sst_miaosuan_names ??= []).push(name);
    game.log(player, "将", "#y" + get.translation(name), "记录为智囊牌");
  }
}

export default {
  sst_miaosuan_select_voice: { audio: "ext:原神/audio/kokomi/skill:3:ogg" },
  sst_miaosuan_gain_voice: { audio: "ext:原神/audio/kokomi/skill:2:ogg" },
  sst_miaosuan_draw_voice: { audio: "ext:原神/audio/kokomi/skill:3:ogg" },
  sst_miaosuan: {
    locked: false,
    trigger: { global: "roundStart" },
    direct: true,
    audio: false,
    group: ["sst_miaosuan_record", "sst_miaosuan_end", "sst_miaosuan_cleanup"],
    onremove: true,
    async content(event, trigger, player) {
      delete player.storage.sst_miaosuan;
      const result = await player
        .chooseTarget("妙算：你可以秘密选择一名角色")
        .set("prompt2", false)
        .set("ai", (target) => {
          if (target.hp >= target.maxHp) return 4;
          return 1 + Math.max(0, get.attitude(player, target)) / 10 + (target.hp === 1 ? 0.5 : 0);
        })
        .forResult();
      if (result.bool && result.targets[0].isIn()) {
        player.storage.sst_miaosuan = { target: result.targets[0] };
        game.trySkillAudio("sst_miaosuan_select_voice", player, true, true);
      }
    },
    subSkill: {
      record: {
        charlotte: true,
        forced: true,
        popup: false,
        trigger: { global: "recoverEnd" },
        filter(event, player) {
          return (
            event.num > 0 &&
            event.player === player.storage.sst_miaosuan?.target &&
            (legacyKokomi() || event.getParent("phase").name === "phase")
          );
        },
        async content(event, trigger, player) {
          const state = player.storage.sst_miaosuan;
          if (state?.target !== trigger.player) return;
          if (legacyKokomi()) state.recoveredRound = true;
          else state.recoveredTurn = trigger.getParent("phase");
        },
      },
      cleanup: {
        charlotte: true,
        forced: true,
        popup: false,
        forceDie: true,
        trigger: { global: "roundEnd" },
        async content(event, trigger, player) {
          const state = player.storage.sst_miaosuan;
          delete player.storage.sst_miaosuan;
          if (legacyKokomi() && player.isIn() && state?.target.isIn()) {
            await settleLegacyMiaosuan(player, state);
          }
        },
      },
      end: {
        locked: false,
        forced: true,
        popup: false,
        trigger: { global: "phaseAfter" },
        filter(event, player) {
          const state = player.storage.sst_miaosuan;
          return (
            !legacyKokomi() &&
            state?.target.isIn() &&
            (state.recoveredTurn === event || state.target.hp >= state.target.maxHp)
          );
        },
        async content(event, trigger, player) {
          const state = player.storage.sst_miaosuan;
          if (!state?.target.isIn()) return;
          const recovered = state.recoveredTurn === trigger;
          const full = state.target.hp >= state.target.maxHp;
          if (!recovered && !full) return;
          game.trySkillAudio("sst_miaosuan_draw_voice", player, true, true);
          await player.draw();
          if (!recovered || !full || !player.isIn()) return;

          const names = new Set(get.zhinangs());
          const card = Array.from(ui.cardPile.childNodes)
            .filter((card) => names.has(card.name))
            .randomGet();
          if (!card) return;
          game.trySkillAudio("sst_miaosuan_gain_voice", player, true, true);
          await player.gain(card, "gain2");
          if (!player.isIn() || !player.getCards("h").includes(card)) return;
          const result = await player
            .chooseTarget("乘势：你可以将此牌交给一名其他角色", (card, player, target) => target !== player)
            .set("prompt2", false)
            .set("ai", (target) => {
              if (get.tag(card, "damage") && player.hasSkill("sst_haiji")) {
                return get.attitude(player, target) - 1;
              }
              return get.attitude(player, target) * get.value(card, target) - 5 * get.value(card, player);
            })
            .forResult();
          if (
            result.bool &&
            player.isIn() &&
            result.targets[0].isIn() &&
            result.targets[0] !== player &&
            player.getCards("h").includes(card)
          ) {
            await player.give(card, result.targets[0]);
          }
        },
      },
    },
  },
  sst_haiji: {
    ai: {
      effect: {
        player(card, player, target) {
          // 使用引擎收益评估影响响应决策，不强制跳过玩家或 AI 的响应流程。
          if (!target || !player.hasSkill("sst_haiji") || !get.tag(card, "damage")) return;
          const heal = Math.max(
            0,
            ...game
              .filterPlayer((current) => current.isDamaged())
              .map((current) => get.recoverEffect(current, player, player) / 10),
          );
          return [0, heal, 0, 0];
        },
      },
    },
    audio: "ext:原神/audio/kokomi/skill:3:ogg",
    locked: true,
    forced: true,
    trigger: { source: "damageBegin2" },
    filter: (event) => event.num > 0,
    async content(event, trigger, player) {
      trigger.cancel();
      if (!player.isIn()) return;
      const result = await player
        .chooseTarget(true, "海姬：令一名角色回复1点体力")
        .set("prompt2", false)
        .set("ai", (target) => get.recoverEffect(target, player, player))
        .forResult();
      if (result.bool && result.targets[0].isIn()) await result.targets[0].recover(1, player);
    },
  },
};
