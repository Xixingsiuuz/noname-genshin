import { game, get, lib } from "../../../../noname.js";
// 本地 character/jsrg.js 的影定义；独立于是否启用江山如故。
const ying = {
  audio: true,
  fullskin: true,
  type: "basic",
  cardcolor: "spade",
  enable: false,
  destroy: "discardPile",
  ai: { basic: { useful: 0, value: 0 } },
};
if (!lib.card.ying) lib.card.ying = ying;
lib.translate.ying = "影";
lib.translate.ying_info = "当此牌进入弃牌堆后，系统将此牌移出游戏。";
export default {
  sst_dunying_discard_voice: { audio: "ext:原神/audio/rosaria/skill:3:ogg" },
  sst_dunying_swap_voice: { audio: "ext:原神/audio/rosaria/skill:3:ogg" },
  sst_dunying: {
    audio: false,
    locked: false,
    direct: true,
    group: "sst_dunying_reset",
    trigger: { global: "phaseAfter" },
    filter(event, player) {
      const t = event.player;
      if (!t.isIn() || t === player) return false;
      const d = t.countCards("h") - player.countCards("h");
      return d > 0 ? !player.storage.sst_dunying_discard : d < 0 && !player.storage.sst_dunying_swap;
    },
    async content(event, trigger, player) {
      const target = trigger.player;
      if (!target.isIn()) return;
      const delta = target.countCards("h") - player.countCards("h"),
        branch = delta > 0 ? "discard" : "swap",
        key = "sst_dunying_" + branch;
      if (!delta || player.storage[key]) return;
      const result = await player
        .chooseBool(delta > 0 ? `遁影：令其弃置${delta}张牌并获得等量影？` : "遁影：与其交换手牌？")
        .set("prompt2", false)
        .set("ai", () =>
          delta > 0
            ? get.attitude(player, target) < 0
            : get.attitude(player, target) < 0 || target.countCards("h") === 0,
        )
        .forResult();
      if (!result.bool || !target.isIn() || player.storage[key]) return;
      if ((target.countCards("h") - player.countCards("h")) * delta <= 0) return;
      player.storage[key] = true;
      player.logSkill("sst_dunying", target);
      game.trySkillAudio(key + "_voice", player);
      if (delta < 0) {
        await player.swapHandcards(target);
        return;
      }
      await target.chooseToDiscard("he", delta, true);
      if (!player.isIn()) return;
      if (!lib.card.ying) lib.card.ying = ying;
      lib.translate.ying = "影";
      lib.translate.ying_info = "当此牌进入弃牌堆后，系统将此牌移出游戏。";
      await player.gain(
        Array.from({ length: delta }, () => game.createCard("ying", "spade", 1)),
        "gain2",
      );
    },
    subSkill: {
      reset: {
        trigger: { global: "roundStart" },
        forced: true,
        popup: false,
        locked: false,
        content(event, trigger, player) {
          delete player.storage.sst_dunying_discard;
          delete player.storage.sst_dunying_swap;
        },
      },
    },
  },
};
