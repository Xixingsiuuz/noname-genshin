import { lib, game, get, ui, _status } from "../../../../noname.js";
import { faceKey, uniqueCards, shuffle, sampleQuestion } from "./heizou-clues.js";
import { chooseClueAnswer, renderClueAudience, renderPrivateClue } from "../../ui/heizou-clues.js";
function broadcastClueAudience(owner, data) {
  lib.skill.sst_kanpo.audience(owner, data);
}

const history = (target, type) => target.getAllHistory(type);
const physical = (event) =>
  uniqueCards(event.cards || (get.itemtype(event.card) === "card" ? [event.card] : event.card?.cards || []));
const players = () => uniqueCards([...game.players, ...game.dead]);
const areas = () => players().flatMap((target) => target.getCards("hejsx"));
function pool() {
  const cards = [
    ...(_status.sst_kanpo_pool || []),
    ...Array.from(ui.cardPile.childNodes),
    ...Array.from(ui.discardPile.childNodes),
    ...areas(),
  ];
  for (const target of players()) {
    cards.push(...(target._start_cards || []));
    for (const type of ["useCard", "respond", "lose", "gain"])
      for (const event of history(target, type)) cards.push(...physical(event));
  }
  _status.sst_kanpo_pool = uniqueCards(cards).filter((card) => get.itemtype(card) === "card");
  return _status.sst_kanpo_pool;
}
export function responseCards(target) {
  const cards = [];
  for (const event of [...history(target, "useCard"), ...history(target, "respond")]) {
    const original = event.respondTo?.[1];
    if (!original) continue;
    cards.push(...(get.itemtype(original) === "card" ? [original] : original.cards || []));
  }
  return uniqueCards(cards);
}
const responsive = (card) => card.name === "sha" || get.type2(card, false) === "trick";
function makeQuestion(kind, target) {
  const all = pool().filter((card) => kind !== 5 || responsive(card));
  const matching =
    kind === 1
      ? target._start_cards || []
      : kind === 2
        ? target.getCards("h")
        : kind === 3
          ? history(target, "useCard").flatMap(physical)
          : kind === 4
            ? history(target, "lose")
                .filter((event) => event.type === "discard")
                .flatMap(physical)
            : kind === 5
              ? responseCards(target)
              : Array.from(ui.cardPile.childNodes);
  return sampleQuestion(kind, all, matching);
}
const questions = {
  1: ["哪张牌是该角色的(起始手牌)中的牌？"],
  2: ["哪张牌是该角色的(手牌)中的牌？", "哪张牌(不是)该角色(手牌)中的牌？"],
  3: ["哪张牌是该角色(使用)过的牌？", "哪张牌是该角色(未使用)过的牌？"],
  4: ["哪张牌是该角色(弃置)过的牌？", "哪张牌是该角色(未弃置)过的牌？"],
  5: ["哪张牌是该角色(响应)过的牌？", "哪张牌是该角色(未响应)过的牌？"],
  6: ["哪张牌是(牌堆)中的牌？"],
};
function questionPrompt(kind, negative, target) {
  const name = String(get.translation(target))
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return questions[kind][negative ? 1 : 0]
    .replace(/\(([^)]+)\)/g, '<span class="greentext">$1</span>')
    .replace("该角色", () => name);
}
const face = (card) => [card.suit, card.number, card.name, card.nature];
export function obtainable(card, player) {
  const position = get.position(card, true),
    owner = get.owner(card);
  return (
    position === "c" ||
    position === "d" ||
    (!!owner && owner !== player && owner.isIn() && owner.getCards("hejsx").includes(card))
  );
}
// AI uses public records and public cards, never the hidden answer set.
function answerScore(button, question, target, player) {
  const key = JSON.stringify([button.link[2], button.link[0], button.link[1], button.link[3] || ""]);
  let known = null;
  if ([3, 4, 5].includes(question.kind)) {
    const cards =
      question.kind === 3
        ? history(target, "useCard").flatMap(physical)
        : question.kind === 4
          ? history(target, "lose")
              .filter((e) => e.type === "discard")
              .flatMap(physical)
          : responseCards(target);
    known = cards.some((card) => faceKey(card) === key);
  } else {
    const visible = [
      ...Array.from(ui.discardPile.childNodes),
      ...players().flatMap((t) => t.getCards("ej")),
      ...player.getCards("h"),
    ];
    const card = visible.find((card) => faceKey(card) === key);
    if (card && question.kind === 6) known = false;
    if (card && question.kind === 2) known = get.owner(card) === target && get.position(card) === "h";
  }
  const confidence = known === null ? 0.35 : (question.negative ? !known : known) ? 1 : 0;
  return (
    confidence * 20 +
    get.value({ name: button.link[2], suit: button.link[0], number: button.link[1] }, player) / 20
  );
}
function luxinTarget(event, player) {
  const target = event.target;
  return (
    event.card?.name === "sha" &&
    player.isIn() &&
    target?.isIn() &&
    event.targets.includes(target) &&
    target.countCards("h") > 0
  );
}
function solved(event, player, target) {
  const phase = event.getParent("phaseUse", true);
  return phase?.sstKanpoSolved?.get(player)?.has(target) === true;
}
export function luxinScore(player, target) {
  const attitude = get.attitude(player, target);
  const hand = target.countCards("h");
  if (!hand) return 0;
  // No hidden faces are inspected before the native private view.
  return -Math.sign(attitude) * (1 + Math.min(hand, 6) / 10);
}
export default {
  sst_kanpo_start_voice: { audio: "ext:原神/audio/heizou/skill:3:ogg" },
  sst_kanpo_success_voice: { audio: "ext:原神/audio/heizou/skill:2:ogg" },
  sst_kanpo_failure_voice: { audio: "ext:原神/audio/heizou/skill:2:ogg" },
  sst_kanpo: {
    privateAudience(data) {
      return renderPrivateClue(data, ui);
    },
    audience(owner, data) {
      if (data.action === "open" && (owner === game.me || owner.isUnderControl?.(true)) && !_status.auto)
        return;
      return renderClueAudience(owner, data, ui);
    },
    audio: false,
    locked: false,
    direct: true,
    trigger: { player: "phaseUseBegin" },
    group: "sst_kanpo_pool",
    filter: (event, player) => game.hasPlayer((target) => target !== player),
    async content(event, trigger, player) {
      const result = await player
        .chooseTarget("勘破：选择一名其他角色，破解线索", (card, owner, target) => target !== owner)
        .set("selectTarget", [0, 1])
        .set(
          "filterOk",
          () =>
            ui.selected.targets.length === 1 &&
            ui.selected.targets[0] !== player &&
            ui.selected.targets[0].isIn(),
        )
        .set("prompt2", false)
        .set("manualConfirm", true)
        .set("fanPairedConfirm", true)
        .set("ai", (target) => 2 - get.attitude(player, target) / 5 + target.countCards("h") / 10)
        .forResult();
      const target = result.targets?.[0];
      if (!result.bool || !target?.isIn() || !player.isIn()) return;
      player.logSkill("sst_kanpo", target);
      game.trySkillAudio("sst_kanpo_start_voice", player, true);
      const won = [];
      let count = 0;
      for (const kind of shuffle([1, 2, 3, 4, 5, 6]).slice(0, 3)) {
        if (!player.isIn() || !target.isIn()) break;
        const question = makeQuestion(kind, target);
        if (!question) break;
        const maps = question.options.map(face);
        const { answer, index } = await chooseClueAnswer(
          player,
          `勘破：${questionPrompt(kind, question.negative, target)}`,
          maps,
          (button) => answerScore(button, question, target, player),
          (index) => question.correct(question.options[index]),
          ui,
          {
            broadcast: (data) => game.broadcastAll(broadcastClueAudience, player, data),
            targetName: get.translation(target),
            number: count + 1,
          },
        );
        if (!answer.bool || index < 0) break;
        if (!question.correct(question.options[index])) {
          game.log(player, "未能破解线索");
          game.trySkillAudio("sst_kanpo_failure_voice", player, true);
          break;
        }
        count++;
        won.push(question.options[index]);
        game.log(player, "破解了第", get.cnNumber(count), "条线索");
      }
      if (count === 3) {
        const solvedTargets = (trigger.sstKanpoSolved ??= new Map());
        if (!solvedTargets.has(player)) solvedTargets.set(player, new Set());
        solvedTargets.get(player).add(target);
        game.trySkillAudio("sst_kanpo_success_voice", player, true);
      }
      // A single gain event only after the entire quiz; recheck current locations.
      const cards = uniqueCards(won).filter((card) => obtainable(card, player));
      if (cards.length && player.isIn()) {
        const gain = player.gain(cards, "draw");
        await gain;
        const obtained = gain.getg(player).filter((card) => cards.includes(card));
        if (obtained.length) game.log(player, "通过", "#g【勘破】", "获得了", obtained);
      }
    },
    subSkill: {
      pool: {
        charlotte: true,
        forced: true,
        popup: false,
        firstDo: true,
        trigger: { global: ["gameDrawBefore", "gameDrawAfter"] },
        async content(event, trigger) {
          if (trigger.name === "gameDraw" && event.triggername === "gameDrawBefore")
            _status.sst_kanpo_pool = [];
          pool();
        },
      },
    },
  },
  sst_luxin_burst_voice: { audio: "ext:原神/audio/heizou/skill:3:ogg" },
  sst_luxin: {
    audio: "ext:原神/audio/heizou/skill:3:ogg",
    locked: false,
    direct: true,
    trigger: { player: "useCardToPlayer" },
    filter: luxinTarget,
    async content(event, trigger, player) {
      if (!luxinTarget(trigger, player)) return;
      const target = trigger.target;
      const choice = await player
        .chooseBool(`你可以对${get.translation(target)}发动【戮心】`)
        .set("prompt2", false)
        .set("ai", () => luxinScore(player, target) > 0)
        .forResult();
      if (!choice.bool || !luxinTarget(trigger, player)) return;
      player.logSkill("sst_luxin", target);
      const enhanced = solved(trigger, player, target);
      const hand = target.getCards("h");
      const legal = (card) =>
        player.isIn() &&
        target.isIn() &&
        target.getCards("h").includes(card) &&
        lib.filter.canBeDiscarded(card, player, target);
      if (!hand.some(legal)) {
        await player.viewCards("戮心：观看手牌（无可弃置的牌）", hand);
        return;
      }
      game.addCardKnower(hand, player);
      const sameColor = (color) =>
        target.getCards(
          "he",
          (card) =>
            (color === "red" || color === "black") &&
            get.color(card, target) === color &&
            lib.filter.canBeDiscarded(card, player, target),
        );
      const result = await player
        .chooseButton(
          [enhanced ? "戮心：弃置一张手牌及其同色手牌和装备" : "戮心：观看手牌并弃置一张", [hand, "card"]],
          true,
        )
        .set("sstLuxinHand", true)
        .set("selectButton", [0, 1])
        .set("filterButton", (button) => hand.includes(button.link) && legal(button.link))
        .set(
          "filterOk",
          () =>
            ui.selected.buttons.length === 1 &&
            hand.includes(ui.selected.buttons[0].link) &&
            legal(ui.selected.buttons[0].link),
        )
        .set("ai", (button) => {
          const card = button.link;
          if (!legal(card)) return -Infinity;
          const cards = enhanced ? sameColor(get.color(card, target)) : [];
          if (!cards.includes(card)) cards.push(card);
          return (
            -Math.sign(get.attitude(player, target)) * cards.reduce((sum, c) => sum + get.value(c, target), 0)
          );
        })
        .forResult();
      const card = result.links?.[0];
      if (!result.bool || !hand.includes(card) || !legal(card)) return;
      const color = get.color(card, target);
      const first = target.discard([card], player);
      await first;
      if (!enhanced || !first.done?.hs?.includes(card) || !player.isIn() || !target.isIn()) return;
      game.trySkillAudio("sst_luxin_burst_voice", player, true);
      const rest = sameColor(color);
      if (rest.length) await target.discard(rest, player);
    },
    ai: { expose: 0.2, threaten: 1.5 },
  },
};
