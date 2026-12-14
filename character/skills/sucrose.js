import { game, get, lib, _status } from "../../../../noname.js";
export const sucroseNeighbors = (target, player) =>
  [...new Set([target.getPrevious(), target.getNext()])].filter((p) => p && p.isIn());
export const sucroseDamageCount = () =>
  [...game.players, ...game.dead].filter(
    (p) => p.getHistory("damage", (e) => e.num > 0 && e.hasNature()).length > 0,
  ).length;
const used = (p) =>
  p.storage.sst_huifeng_turn === _status.currentPhase &&
  p.storage.sst_huifeng_history === game.getGlobalHistory("everything")
    ? p.storage.sst_huifeng_used || 0
    : 0;
// 按每名角色实际轮到结算时的状态决定效果，不能预先固定全部分支。
export const sucroseBenefit = (player, targets, nature) =>
  targets.reduce(
    (sum, target) =>
      sum +
      (target.isLinked() ? get.damageEffect(target, player, player, nature) : -get.attitude(player, target)),
    0,
  );
export default {
  sst_huifeng: {
    audio: false,
    locked: false,
    direct: true,
    trigger: { global: "damageBegin4" },
    filter(e, p) {
      return e.num > 0 && e.hasNature() && used(p) < 2 && sucroseNeighbors(e.player, p).length > 0;
    },
    async content(event, trigger, player) {
      const targets = sucroseNeighbors(trigger.player, player);
      const result = await player
        .chooseBool(
          "慧风：令" +
            get.translation(targets) +
            "依次进入连环状态，已连环者改为受到1点" +
            get.translation(trigger.nature) +
            "属性伤害",
        )
        .set("prompt2", false)
        .set("ai", () => sucroseBenefit(player, targets, trigger.nature) > 0)
        .forResult();
      if (!result.bool || used(player) >= 2 || !player.isIn()) return;
      const spent = used(player);
      player.storage.sst_huifeng_turn = _status.currentPhase;
      player.storage.sst_huifeng_history = game.getGlobalHistory("everything");
      player.storage.sst_huifeng_used = spent + 1;
      player.logSkill("sst_huifeng", targets);
      targets.sortBySeat(_status.currentPhase || player);
      let voiced = false;
      // 首次实际造成伤害时播爆发；全程仅连环则在结算末尾播战技。
      for (const target of targets) {
        if (!target.isIn()) continue;
        if (target.isLinked()) {
          if (!voiced) {
            game.trySkillAudio("sst_huifeng_damage_voice", player, true);
            voiced = true;
          }
          await target.damage(1, trigger.nature, player);
        } else await target.link(true);
      }
      if (!voiced) game.trySkillAudio("sst_huifeng_link_voice", player, true);
    },
  },
  sst_huifeng_link_voice: {
    audio: [
      "ext:原神/audio/sucrose/skill/sst_huifeng_link_voice1.ogg",
      "ext:原神/audio/sucrose/skill/sst_huifeng_link_voice2.ogg",
      "ext:原神/audio/sucrose/skill/sst_huifeng_link_voice3.ogg",
    ],
  },
  sst_huifeng_damage_voice: {
    audio: [
      "ext:原神/audio/sucrose/skill/sst_huifeng_damage_voice1.ogg",
      "ext:原神/audio/sucrose/skill/sst_huifeng_damage_voice2.ogg",
      "ext:原神/audio/sucrose/skill/sst_huifeng_damage_voice3.ogg",
    ],
  },
  sst_shikong: {
    audio: [
      "ext:原神/audio/sucrose/skill/sst_shikong1.ogg",
      "ext:原神/audio/sucrose/skill/sst_shikong2.ogg",
      "ext:原神/audio/sucrose/skill/sst_shikong3.ogg",
      "ext:原神/audio/sucrose/skill/sst_shikong4.mp3",
      "ext:原神/audio/sucrose/skill/sst_shikong5.mp3",
      "ext:原神/audio/sucrose/skill/sst_shikong6.mp3",
      "ext:原神/audio/sucrose/skill/sst_shikong7.mp3",
      "ext:原神/audio/sucrose/skill/sst_shikong8.mp3",
    ],
    locked: true,
    forced: true,
    group: "sst_shikong_snapshot",
    trigger: { global: "damageEnd" },
    filter(e) {
      return e.num > 0 && e.hasNature() && e.player.isIn() && e.sst_shikong_linked;
    },
    async content(event, trigger, player) {
      const target = trigger.player,
        n = sucroseDamageCount();
      if (!n || !target.isIn()) return;
      await target.chooseToDiscard("失控：弃置" + get.cnNumber(n) + "张牌", "he", n, true).forResult();
      // 摸牌独立于实际弃牌数量；无牌可弃或弃牌被其他效果移走仍继续执行。
      if (player.isIn()) await player.draw(1);
    },
    subSkill: {
      snapshot: {
        trigger: { global: "changeHpBegin" },
        forced: true,
        silent: true,
        popup: false,
        locked: true,
        filter(e) {
          const d = e.getParent();
          return e.num < 0 && d.name === "damage" && d.hasNature();
        },
        content(event, trigger) {
          trigger.getParent().sst_shikong_linked = trigger.player.isLinked();
        },
      },
    },
  },
};
