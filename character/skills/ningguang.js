import { game, get, _status } from "../../../../noname.js";
const eligible = (event, player) =>
  event.num > 0 &&
  event.player.isIn() &&
  event.num - (event.nohujia || event.player.hasSkillTag("nohujia") ? 0 : event.player.hujia || 0) >=
    event.player.hp &&
  player.countCharge() >= 3 &&
  player.getCards("h").every((card) => player.getDiscardableCards(player, "h").includes(card));
// 只计算自己实际持有、原生接口允许救援的桃，不预支队友救援。
function yizhiChoice(event, player) {
  const target = event.player;
  if (get.attitude(player, target) <= 0 || get.damageEffect(target, event.source, player, event.nature) >= 0)
    return false;
  const armor = event.nohujia || target.hasSkillTag("nohujia") ? 0 : target.hujia || 0;
  const needed = Math.max(1, 1 - target.hp + Math.max(0, event.num - armor));
  const peaches = player
    .getCards("hs")
    .filter((card) => get.name(card, player) === "tao" && player.canSaveCard(card, target)).length;
  const current = _status.currentPhase;
  // 仅将无护甲、无手牌救援资源且伤害评估有效的濒死线敌人视为明确的反击机会。
  const lethalCounter =
    current?.isIn() &&
    get.attitude(player, current) < 0 &&
    current.hp === 1 &&
    !current.hujia &&
    current.countCards("hs") === 0 &&
    !current.hasSkillTag("nodamage") &&
    get.damageEffect(current, player, player) > 0;
  if (peaches >= needed && !lethalCounter) return false;
  const cost = player.getCards("h").reduce((sum, card) => sum + Math.max(0, get.value(card, player)), 0) + 12;
  return target === player || lethalCounter || cost <= 24;
}
export default {
  sst_tianquan_full: {
    audio: [
      "ext:原神/audio/ningguang/skill/sst_tianquan_full1.ogg",
      "ext:原神/audio/ningguang/skill/sst_tianquan_full2.ogg",
      "ext:原神/audio/ningguang/skill/sst_tianquan_full3.wav",
      "ext:原神/audio/ningguang/skill/sst_tianquan_full4.wav",
    ],
  },
  sst_tianquan_open: {
    audio: [
      "ext:原神/audio/ningguang/skill/sst_tianquan_open1.ogg",
      "ext:原神/audio/ningguang/skill/sst_tianquan_open2.wav",
      "ext:原神/audio/ningguang/skill/sst_tianquan_open3.wav",
    ],
  },
  sst_yizhi: {
    audio: [
      "ext:原神/audio/ningguang/skill/sst_yizhi1.ogg",
      "ext:原神/audio/ningguang/skill/sst_yizhi2.ogg",
      "ext:原神/audio/ningguang/skill/sst_yizhi3.ogg",
    ],
    logAudio: () => false,
    locked: false,
    chargeSkill: 3,
    direct: true,
    init(player) {
      if (!player.storage.sst_yizhi_initialized) {
        player.storage.sst_yizhi_initialized = true;
        player.addCharge(3, false);
      }
    },
    trigger: { global: "damageBegin4" },
    filter: eligible,
    async content(event, trigger, player) {
      const result = await player
        .chooseBool("你可以发动【一掷】，消耗3个蓄力点并弃置所有手牌")
        .set("prompt2", false)
        .set("choice", yizhiChoice(trigger, player))
        .forResult();
      if (!result.bool || !eligible(trigger, player)) return;
      player.logSkill("sst_yizhi", trigger.player, null, null, []);
      game.trySkillAudio("sst_yizhi", player, true);
      player.removeCharge(3);
      const cards = player.getCards("h");
      if (cards.length) await player.discard(cards);
      trigger.cancel();
      const current = _status.currentPhase;
      if (current?.isIn()) await current.damage(1, player);
    },
    ai: { expose: 0.2 },
  },
  sst_tianquan: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { global: "roundStart" },
    mod: {
      maxHandcard(player, num) {
        return num + player.countCharge();
      },
    },
    async content(event, trigger, player) {
      game.trySkillAudio(
        player.countCharge() >= player.getMaxCharge() ? "sst_tianquan_full" : "sst_tianquan_open",
        player,
        true,
      );
      player.addCharge(1);
      await player.draw(player.countCharge());
    },
  },
};
