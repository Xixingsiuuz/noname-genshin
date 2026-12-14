import { game, get } from "../../../../noname.js";

// Each client queues native audio by its actual ended/error event, without delaying rules.
function speak(player, id) {
  game.broadcastAll(
    (actor, skill) => {
      const prior = actor.fanNuowuAudio || Promise.resolve();
      actor.fanNuowuAudio = prior.then(
        () =>
          new Promise((resolve) => {
            const audio = game.trySkillAudio(skill, actor, true, true);
            if (!audio || audio.ended || audio.error) return resolve();
            audio.addEventListener("ended", resolve, { once: true });
            audio.addEventListener("error", resolve, { once: true });
          }),
      );
    },
    player,
    id,
  );
}

export default {
  sst_nuowu_start: {
    audio: [
      "ext:原神/audio/xiao/skill/sst_nuowu_start1.ogg",
      "ext:原神/audio/xiao/skill/sst_nuowu_start2.ogg",
      "ext:原神/audio/xiao/skill/sst_nuowu_start3.ogg",
    ],
  },
  sst_nuowu_damage: {
    audio: [
      "ext:原神/audio/xiao/skill/sst_nuowu_damage1.ogg",
      "ext:原神/audio/xiao/skill/sst_nuowu_damage2.ogg",
      "ext:原神/audio/xiao/skill/sst_nuowu_damage3.ogg",
    ],
  },
  sst_nuowu: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { player: "useCard" },
    filter(event) {
      return event.card.name === "sha";
    },
    async content(event, trigger, player) {
      const use = trigger;
      if (use.sst_nuowu) return;
      if (use.addCount !== false) {
        use.addCount = false;
        const stat = player.getStat("card");
        if (stat.sha > 0) stat.sha--;
      }
      player.logSkill("sst_nuowu", use.targets, null, null, []);
      use.sst_nuowu = { player, voiced: false, settled: false };
      use.directHit.addArray(game.players);
      speak(player, "sst_nuowu_start");
    },
    mod: {
      cardUsable(card) {
        if (card.name === "sha") return Infinity;
      },
    },
    group: ["sst_nuowu_damage_effect", "sst_nuowu_after"],
    ai: {
      effect: {
        player(card, player, target) {
          if (card.name !== "sha" || !target) return;
          const damage = get.damageEffect(target, player, player, get.nature(card));
          if (damage > 0) return [1, (target.hp >= player.hp ? 0.8 : 0.3) + (player.hp === 1 ? 0.4 : 0)];
        },
      },
    },
  },
  sst_nuowu_damage_effect: {
    audio: false,
    forced: true,
    popup: false,
    locked: true,
    trigger: { source: "damageBegin1" },
    filter(event, player) {
      const use = event.getParent("useCard");
      return (
        event.card?.name === "sha" &&
        use?.card === event.card &&
        use.sst_nuowu?.player === player &&
        event.player.hp >= player.hp
      );
    },
    async content(event, trigger, player) {
      trigger.num++;
      const state = trigger.getParent("useCard").sst_nuowu;
      if (!state.voiced) {
        state.voiced = true;
        speak(player, "sst_nuowu_damage");
      }
    },
  },
  sst_nuowu_after: {
    audio: false,
    forced: true,
    popup: false,
    locked: true,
    trigger: { player: "useCardAfter" },
    filter(event, player) {
      return event.sst_nuowu?.player === player && !event.sst_nuowu.settled;
    },
    async content(event, trigger, player) {
      trigger.sst_nuowu.settled = true;
      if (!player.isIn() || player.hp <= 1) return;
      await player.loseHp();
      if (!player.isIn()) return;
      await player.draw();
    },
  },
  sst_jiangmo: {
    audio: ["ext:原神/audio/xiao/skill/sst_jiangmo1.ogg", "ext:原神/audio/xiao/skill/sst_jiangmo2.ogg"],
    locked: true,
    forced: true,
    trigger: { source: "dieAfter" },
    mod: {
      maxHandcardBase(player) {
        return player.maxHp;
      },
    },
    filter(event, player) {
      return player.isIn();
    },
    async content(event, trigger, player) {
      await player.recover();
    },
    ai: { threaten: 1.3 },
  },
};
