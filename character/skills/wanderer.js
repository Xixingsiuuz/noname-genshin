import { lib, game, get } from "../../../../noname.js";
const quota = (p) => (p.storage.sst_genchu_result === "failure" ? 4 : 2);
const marked = (p, t) => p.getStorage("sst_shixin").includes(t);
const ownDiscard = (p) => p.countCards("hej", (c) => lib.filter.cardDiscardable(c, p, "sst_genchu")) > 0;
export async function adjustWandererHand(player, minimum = false) {
  if (!player.isIn()) return;
  const n = minimum ? 2 : quota(player),
    count = player.countCards("h");
  if (count < n) await player.draw(n - count);
  else if (!minimum && count > n) await player.chooseToDiscard("h", count - n, true);
}

export function wandererFailureVoice() {
  const isRaiden = (p) => [p.name, p.name1, p.name2].includes("sst_raiden");
  if (game.players.some((p) => isRaiden(p) && p.isAlive())) return "sst_genchu_raiden_alive";
  if (game.dead.some(isRaiden)) return "sst_genchu_raiden_dead";
  return "sst_genchu_failure_voice";
}
function wandererSpeak(player, skill) {
  game.trySkillAudio(skill, player, true, false, undefined, []);
}

export default {
  sst_shixin_voice: {
    audio: false,
    forced: true,
    popup: false,
    locked: true,
    trigger: { player: "useCard" },
    filter(e, p) {
      return (
        e.targets?.some((t) => marked(p, t)) &&
        (!!p.storage.sst_genchu_result || !p.storage.sst_shixin_voiced)
      );
    },
    async content(e, t, p) {
      const state = p.storage.sst_genchu_result;
      if (!state) p.storage.sst_shixin_voiced = true;
      wandererSpeak(
        p,
        state === "failure"
          ? "sst_shixin_failure_voice"
          : state === "success"
            ? "sst_shixin_success_voice"
            : "sst_shixin_pending",
      );
    },
  },
  sst_shixin_voice_reset: {
    audio: false,
    forced: true,
    popup: false,
    locked: true,
    trigger: { global: "phaseBefore" },
    async content(e, t, p) {
      delete p.storage.sst_shixin_voiced;
    },
  },
  sst_xunshen_draw_voice: {
    audio: false,
    forced: true,
    popup: false,
    locked: true,
    trigger: { player: "drawBegin" },
    filter(e, p) {
      return e.num > 0 && p.storage.sst_genchu_result !== "success";
    },
    async content(e, t, p) {
      wandererSpeak(
        p,
        p.storage.sst_genchu_result === "failure" ? "sst_xunshen_draw_failure" : "sst_xunshen_draw_pending",
      );
    },
  },
  sst_xunshen_loss_voice: {
    audio: false,
    forced: true,
    popup: false,
    locked: true,
    trigger: { player: "loseHpBegin" },
    filter(e, p) {
      return e.num > 0 && !p.storage.sst_genchu_result;
    },
    async content(e, t, p) {
      wandererSpeak(p, "sst_xunshen_loss");
    },
  },
  sst_shixin_pending: {
    audio: [
      "ext:原神/audio/wanderer/skill/sst_shixin_pending1.ogg",
      "ext:原神/audio/wanderer/skill/sst_shixin_pending2.ogg",
    ],
  },
  sst_shixin_success_voice: {
    audio: [
      "ext:原神/audio/wanderer/skill/sst_shixin_success_voice1.ogg",
      "ext:原神/audio/wanderer/skill/sst_shixin_success_voice2.ogg",
    ],
  },
  sst_shixin_failure_voice: { audio: "ext:原神/audio/wanderer/skill:5" },
  sst_xunshen_draw_pending: {
    audio: [
      "ext:原神/audio/wanderer/skill/sst_xunshen_draw_pending1.ogg",
      "ext:原神/audio/wanderer/skill/sst_xunshen_draw_pending2.ogg",
    ],
  },
  sst_xunshen_draw_failure: { audio: "ext:原神/audio/wanderer/skill:7" },
  sst_xunshen_loss: {
    audio: [
      "ext:原神/audio/wanderer/skill/sst_xunshen_loss1.ogg",
      "ext:原神/audio/wanderer/skill/sst_xunshen_loss2.ogg",
    ],
  },
  sst_genchu_discard: {
    audio: [
      "ext:原神/audio/wanderer/skill/sst_genchu_discard1.ogg",
      "ext:原神/audio/wanderer/skill/sst_genchu_discard2.ogg",
    ],
  },
  sst_genchu_success_voice: {
    audio: [
      "ext:原神/audio/wanderer/skill/sst_genchu_success_voice1.ogg",
      "ext:原神/audio/wanderer/skill/sst_genchu_success_voice2.ogg",
    ],
  },
  sst_genchu_failure_voice: { audio: "ext:原神/audio/wanderer/skill:3" },
  sst_genchu_raiden_alive: { audio: "ext:原神/audio/wanderer/skill:1" },
  sst_genchu_raiden_dead: { audio: "ext:原神/audio/wanderer/skill:1" },
  sst_wendao_voice: {
    audio: [
      "ext:原神/audio/wanderer/skill/sst_wendao_voice1.ogg",
      "ext:原神/audio/wanderer/skill/sst_wendao_voice2.ogg",
    ],
  },

  sst_shixin: {
    audio: false,
    locked: true,
    forced: true,
    popup: false,
    trigger: { player: "damageEnd" },
    filter(e, p) {
      return e.num > 0 && e.source && e.source !== p && !marked(p, e.source);
    },
    async content(e, t, p) {
      p.markAuto("sst_shixin", [t.source]);
    },
    intro: { content: "对$使用牌无距离和次数限制" },
    mod: {
      targetInRange(c, p, t) {
        if (marked(p, t)) return true;
      },
      cardUsableTarget(c, p, t) {
        if (marked(p, t)) return true;
      },
    },
    group: ["sst_shixin_count", "sst_shixin_voice", "sst_shixin_voice_reset"],
    ai: {
      effect: {
        player(c, p, t) {
          if (t && marked(p, t) && get.tag(c, "damage")) return [1, 0.15];
        },
      },
    },
  },
  sst_shixin_count: {
    audio: false,
    locked: true,
    forced: true,
    popup: false,
    firstDo: true,
    priority: 100,
    trigger: { player: "useCard1" },
    filter(e, p) {
      return e.addCount !== false && e.targets?.length > 0 && e.targets.every((t) => marked(p, t));
    },
    async content(e, t, p) {
      t.addCount = false;
      const stat = p.getStat().card;
      if (stat[t.card.name] > 0) stat[t.card.name]--;
    },
  },
  sst_xunshen: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { player: "phaseDrawBegin2" },
    async content(e, t, p) {
      await p.loseHp();
      if (p.isIn()) t.num -= 2;
    },
    group: ["sst_xunshen_hand", "sst_xunshen_draw_voice", "sst_xunshen_loss_voice"],
    ai: {
      noh: true,
      skillTagFilter(p, tag) {
        if (tag === "noh") return p.hasSkill("sst_xunshen");
      },
    },
  },
  sst_xunshen_hand: {
    audio: false,
    locked: true,
    forced: true,
    popup: false,
    trigger: {
      player: ["loseAfter", "gainAfter", "loseAsyncAfter", "equipAfter", "addJudgeAfter", "expansionAfter"],
      global: ["gainAfter", "loseAsyncAfter", "phaseBefore", "phaseAfter"],
    },
    filter(e, p) {
      return p.isIn() && p.countCards("h") !== quota(p);
    },
    async content(e, t, p) {
      await adjustWandererHand(p);
    },
  },
  sst_genchu: {
    audio: false,
    locked: false,
    direct: true,
    mission: true,
    derivation: ["sst_wendao"],
    trigger: { source: "damageSource" },
    filter(e, p) {
      return e.player !== p && e.num > 0 && !p.storage.sst_genchu_used && ownDiscard(p);
    },
    async content(e, t, p) {
      const target = t.player;
      const result = await p
        .chooseToDiscard("根除：你可以弃置一张牌", "hej", 1, (c) =>
          lib.filter.cardDiscardable(c, p, "sst_genchu"),
        )
        .set("prompt2", false)
        .set("ai", (c) => {
          const value = target.isIn() ? get.effect(target, { name: "guohe" }, p, p) : 0;
          return value > 0 ? 8 - get.value(c, p) : 0;
        })
        .forResult();
      if (!result.bool || !result.cards?.length) return;
      p.storage.sst_genchu_used = true;
      wandererSpeak(p, "sst_genchu_discard");
      p.logSkill("sst_genchu", target);
      if (target.isIn() && target.countDiscardableCards(p, "hej"))
        await p.discardPlayerCard(target, "hej", true);
    },
    group: ["sst_genchu_reset", "sst_genchu_success", "sst_genchu_failure"],
  },
  sst_genchu_reset: {
    audio: false,
    locked: false,
    forced: true,
    popup: false,
    trigger: { global: "phaseBefore" },
    async content(e, t, p) {
      delete p.storage.sst_genchu_used;
    },
  },
  sst_genchu_failure: {
    audio: false,
    locked: false,
    forced: true,
    trigger: { source: "dieAfter" },
    filter(e, p) {
      return !p.storage.sst_genchu_result;
    },
    async content(e, t, p) {
      p.storage.sst_genchu_result = "failure";
      wandererSpeak(p, wandererFailureVoice());
      p.awakenSkill("sst_genchu");
      if (p.hasSkill("sst_xunshen")) await adjustWandererHand(p);
    },
  },
  sst_genchu_success: {
    audio: false,
    locked: false,
    forced: true,
    priority: 20,
    trigger: { player: "dying" },
    filter(e, p) {
      return !p.storage.sst_genchu_result;
    },
    async content(e, t, p) {
      p.storage.sst_genchu_result = "success";
      wandererSpeak(p, "sst_genchu_success_voice");
      p.awakenSkill("sst_genchu");
      await p.recoverTo(1);
      await p.removeSkill("sst_xunshen");
      await p.addSkill("sst_wendao");
      await adjustWandererHand(p, true);
    },
  },
  sst_wendao: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { player: "phaseDrawBegin2" },
    async content(e, t, p) {
      wandererSpeak(p, "sst_wendao_voice");
      await p.recover();
      t.num += 2;
    },
    group: "sst_wendao_hand",
  },
  sst_wendao_hand: {
    audio: false,
    locked: true,
    forced: true,
    popup: false,
    trigger: {
      player: ["loseAfter", "gainAfter", "equipAfter", "addJudgeAfter"],
      global: ["gainAfter", "loseAsyncAfter", "phaseBefore", "phaseAfter"],
    },
    filter(e, p) {
      return p.isIn() && p.countCards("h") < 2;
    },
    async content(e, t, p) {
      wandererSpeak(p, "sst_wendao_voice");
      await adjustWandererHand(p, true);
    },
  },
};
