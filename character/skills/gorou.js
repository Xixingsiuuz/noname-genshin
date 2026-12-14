import { lib, game, get, _status } from "../../../../noname.js";
export function refundSha(use) {
  if (use.addCount === false) return;
  use.addCount = false;
  const stat = use.player.getStat("card");
  if (stat.sha > 0) stat.sha--;
}
export default {
  sst_quanzhen_give_voice: { audio: "ext:原神/audio/gorou/skill:3:ogg" },
  sst_quanzhen_refund_voice: { audio: "ext:原神/audio/gorou/skill:3:ogg" },
  sst_quanzhen: {
    audio: "ext:原神/audio/gorou/skill:2:wav",
    locked: false,
    trigger: { player: "phaseUseBegin" },
    direct: true,
    group: ["sst_quanzhen_give", "sst_quanzhen_clear"],
    marktext: "阵",
    intro: { content: "players" },
    onremove: true,
    refundSha,
    async content(event, trigger, player) {
      const result = await player
        .chooseTarget("犬阵：选择任意名角色", [1, Infinity])
        .set("prompt2", false)
        .set("ai", (target) => get.attitude(player, target))
        .forResult();
      if (!result.bool) return;
      const targets = result.targets
        .filter((target) => target.isIn())
        .sortBySeat(_status.currentPhase || player);
      if (!targets.length) return;
      player.logSkill("sst_quanzhen", targets);
      player.storage.sst_quanzhen = targets;
      player.markSkill("sst_quanzhen");
    },
    subSkill: {
      clear: {
        trigger: { player: ["phaseBegin", "dieAfter"] },
        forced: true,
        popup: false,
        charlotte: true,
        async content(event, trigger, player) {
          delete player.storage.sst_quanzhen;
          player.unmarkSkill("sst_quanzhen");
        },
      },
      give: {
        audio: false,
        locked: false,
        trigger: { global: "useCardToPlayered" },
        forced: true,
        popup: false,
        filter(event, player) {
          const targets = player.getStorage("sst_quanzhen");
          return (
            event.isFirstTarget &&
            event.card.name === "sha" &&
            targets.includes(event.player) &&
            targets.some(
              (target) =>
                target !== event.player && target.isIn() && target.countCards("he", { color: "black" }) > 0,
            )
          );
        },
        chooseCard(player, source, owner, eventId) {
          return player
            .chooseCard({
              prompt: `犬阵：可以展示并交给${get.translation(source)}一张黑色牌`,
              prompt2: false,
              position: "he",
              selectCard: 1,
              forced: false,
              manualConfirm: true,
              fanPairedConfirm: true,
              filterCard: (card) => get.color(card) === "black",
              // 原生 chooseCard 每步均派发 onChooseCard，确认后只播一次。
              onChooseCard(choice, { state }) {
                if (state !== "end" || choice.sstQuanzhenPlayed) return;
                const result = choice.result;
                const card = result?.cards?.[0];
                if (
                  player !== owner ||
                  !result?.bool ||
                  result.cards?.length !== 1 ||
                  !player.isIn() ||
                  !source.isIn() ||
                  !player.getCards("he").includes(card) ||
                  get.color(card, player) !== "black"
                )
                  return;
                choice.sstQuanzhenPlayed = true;
                game.trySkillAudio("sst_quanzhen_refund_voice", owner, true);
              },
              ai(card) {
                const { player, sourcex, ownerx } = get.event();
                if (get.attitude(player, sourcex) <= 0) return 0;
                const value = get.value(card, player),
                  gain = get.value(card, sourcex);
                const extra =
                  player === ownerx &&
                  _status.currentPhase === sourcex &&
                  sourcex
                    .getCards("h", (card) => get.name(card, sourcex) === "sha")
                    .some((card) => sourcex.hasUseTarget(card, null, false))
                    ? 3
                    : 0;
                return gain * 0.65 + extra + (sourcex.countCards("h") < 2 ? 2 : 0) - value;
              },
            })
            .set("sourcex", source)
            .set("ownerx", owner)
            .set("id", eventId)
            .set("_global_waiting", true);
        },
        async content(event, trigger, player) {
          const source = trigger.player;
          const targets = player
            .getStorage("sst_quanzhen")
            .filter(
              (target) =>
                target !== source && target.isIn() && target.countCards("he", { color: "black" }) > 0,
            )
            .sortBySeat(_status.currentPhase || player);
          if (!source.isIn() || !targets.length) return;
          game.trySkillAudio("sst_quanzhen_give_voice", player, true);
          const results = await game
            .chooseAnyOL(targets, lib.skill.sst_quanzhen_give.chooseCard, [source, player])
            .forResult();
          for (const target of targets) {
            if (!source.isIn()) break;
            const result = results.get(target),
              card = result?.cards?.[0];
            if (
              !result?.bool ||
              result.cards.length !== 1 ||
              !target.isIn() ||
              !target.getCards("he").includes(card) ||
              get.color(card, target) !== "black"
            )
              continue;
            const give = target.give([card], source, true);
            await give;
            const received =
              source.getHistory("gain", (gain) => gain === give && gain.cards.includes(card)).length > 0;
            if (target === player && received) {
              lib.skill.sst_quanzhen.refundSha(trigger.getParent());
            }
          }
        },
      },
    },
  },
};
