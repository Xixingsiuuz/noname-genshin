import { gainCynoPackCards } from "../../ui/cyno-rarity.js";
import { game, get, lib, ui } from "../../../../noname.js";
import { cynoCardFaceMap } from "../../card/cyno-faces.js";

export const cynoPacks = [
  "sst_heimoshumiyi",
  "sst_qingyanlonghonglin",
  "sst_yingxiongderonghe",
  "sst_xingchendehuiguang",
  "sst_xiwangdechaoyue",
  "sst_lingbaizhiqiji",
  "sst_dianzijielianjie",
  "sst_zhenhongzhijuexing",
  "sst_jiguanglongxilei",
  "sst_chaonujilieche",
  "sst_qiheizhixuanfeng",
  "sst_fanshenzhidiwang",
  "sst_liuwuzhijiezhen",
  "sst_shandaozhijilve",
];
export const cynoPackArt = cynoPacks.map((name, index) => `image/card/cyno-packs/${index + 1}-display.png`);

const reserves = new WeakMap();
const initialized = new WeakSet();
const voicedUses = new WeakSet();
const summonAudio = (count, extension = "ogg") => `ext:原神/audio/cyno/skill:${count}:${extension}`;

function isSummonCard(event) {
  return [event.card, ...(event.cards || [])].some((card) => lib.card[card?.name]?.derivation === "sst_cyno");
}

function updatePrivateReserveView(player) {
  if (player.isOnline()) {
    player.send(
      (playerId, names) => {
        if (game.me?.playerid === playerId) game.me.fanCynoPrivateReserve = names;
      },
      player.playerid,
      reserves.get(player).slice(),
    );
  }
}

async function gainPack(player, name) {
  const next = game.createEvent("sst_zhaohuan_gain");
  next.player = player;
  next.target = player;
  next.targets = [player];
  next.setContent(lib.card[name].content);
  await next;
}

function packRows(names = cynoPacks) {
  const buttons = names.map((name) => ["trick", "", name]);
  return [
    [buttons.slice(0, 7), "vcard"],
    [buttons.slice(7), "vcard"],
  ];
}

function stylePackDialog(dialog) {
  dialog.classList.add("fan-cyno-packs");
  for (const button of dialog.buttons) {
    const name = button.link[2];
    const title = get.translation(name);
    const label = ui.create.div(".fan-cyno-pack-title", button);
    label.textContent = title;
    button._customintro = [title, "可能获得的牌：" + lib.translate[name + "_pack_rewards"]];
  }
}

export function installCynoPackReplay() {
  game.videoContent.fanCynoPackOpen = async (player, payload = player) => {
    const { id, title, names } = payload;
    if (get.idDialog(id)) return;
    const dialog = ui.create.dialog(title, "notouchscroll", "hidden");
    for (const row of packRows(names)) dialog.add(row, true);
    stylePackDialog(dialog);
    dialog.videoId = id;
    dialog.open();
    await game.delay(0, 1500);
  };
  game.videoContent.fanCynoPackClose = (player, id = player) => {
    get.idDialog(id)?.close();
  };
}

function packValue(name, player) {
  const enemies = game.countPlayer((target) => get.attitude(player, target) < 0);
  const vulnerable = game.countPlayer(
    (target) => get.attitude(player, target) < 0 && player.inRange(target) && target.hp <= 2,
  );
  const damaged = player.maxHp - player.hp;
  const scores = {
    sst_heimoshumiyi: 1 + vulnerable,
    sst_qingyanlonghonglin: 1 + 2 * vulnerable,
    sst_yingxiongderonghe: damaged + enemies,
    sst_xingchendehuiguang: enemies,
    sst_xiwangdechaoyue: 2 + vulnerable,
    sst_lingbaizhiqiji: 2,
    sst_dianzijielianjie: enemies + vulnerable,
    sst_zhenhongzhijuexing: 2 + vulnerable,
    sst_jiguanglongxilei: 1 + enemies,
    sst_chaonujilieche: 3 * vulnerable,
    sst_qiheizhixuanfeng: 2 + damaged,
    sst_fanshenzhidiwang: 2 * enemies,
    sst_liuwuzhijiezhen: 1 + enemies,
    sst_shandaozhijilve: 3 + damaged,
  };
  return scores[name] ?? 0;
}

export default {
  sst_lengfeng: {
    audio: "ext:原神/audio/cyno/skill:13",
    locked: false,
    forced: true,
    trigger: { source: "damageBegin1" },
    filter(event, player) {
      return event.player !== player && event.player.isIn() && event.num > 0;
    },
    async content(event, trigger, player) {
      const target = trigger.player;
      if (target.countDiscardableCards(target, "he") < 2) return;
      const result = await target
        .chooseToDiscard("he", 2, "冷风：你可以弃置两张牌，令此伤害-1")
        .set("ai", (card) => {
          if (trigger.num <= 0) return -1;
          // 桃、酒保留用于回复或自救；减一点伤害不值得额外搭上一张牌。
          // 这里只调整 AI 选牌，不限制玩家主动弃置。
          const name = get.name(card, target);
          if (name === "tao" || name === "jiu") return -1;
          const armor = trigger.nohujia || target.hasSkillTag("nohujia") ? 0 : target.hujia || 0;
          const savesFromDying = trigger.num === target.hp + armor;
          const threshold = savesFromDying ? 9 : trigger.num > armor ? 5 : 2;
          const selectedValue = ui.selected.cards.reduce(
            (sum, selected) => sum + Math.max(0, get.value(selected, target)),
            0,
          );
          if (selectedValue + Math.max(0, get.value(card, target)) >= threshold * 2) return -1;
          return threshold - get.value(card, target);
        })
        .forResult();
      if (!result.bool || result.cards?.length !== 2) return;
      game.trySkillAudio("sst_lengfeng", player, true);
      trigger.num = Math.max(0, trigger.num - 1);
    },
  },
  sst_zhaohuan: {
    audio: false,
    locked: true,
    forced: true,
    trigger: { global: "gameDrawAfter", player: "enterGame" },
    filter(event, player) {
      return !initialized.has(player);
    },
    async content(event, trigger, player) {
      if (initialized.has(player)) return;
      initialized.add(player);
      const hand = player.getCards("h");
      if (hand.length) {
        game.trySkillAudio("sst_zhaohuan_open", player, true);
        await player.discard(hand);
      }
      if (!player.isIn()) return;

      const rows = packRows();
      const id = lib.status.videoId++;
      const title = get.translation(player) + "展示收藏的召唤王卡牌包";
      game.addVideo("fanCynoPackOpen", player, { id, title, names: cynoPacks.slice() });
      game.broadcastAll(
        (chooser, title, rows, id, styleDialog) => {
          if (game.me === chooser) return;
          const dialog = ui.create.dialog(title, "notouchscroll", "hidden");
          for (const row of rows) dialog.add(row, true);
          styleDialog(dialog);
          dialog.videoId = id;
          dialog.open();
        },
        player,
        title,
        rows,
        id,
        stylePackDialog,
      );
      let result;
      try {
        if (!player.isMine() && !player.isOnline()) await game.delay(3);
        if (!player.isIn()) return;
        result = await player
          .chooseButton(["用一个召唤王卡牌包中的牌替换你的手牌", ...rows, [stylePackDialog, "handle"]], true)
          .set("ai", (button) => packValue(button.link[2], player))
          .forResult();
      } finally {
        game.addVideo("fanCynoPackClose", player, id);
        game.broadcastAll("closeDialog", id);
      }
      const selected = result.links?.[0]?.[2];
      if (!player.isIn() || !cynoPacks.includes(selected)) return;
      await gainPack(player, selected);
      if (!player.isIn()) return;
      reserves.set(player, cynoPacks.filter((name) => name !== selected).randomGets(6));
      updatePrivateReserveView(player);
      player.addMark("sst_zhaohuan_reserve", 6, false);
    },
    group: ["sst_zhaohuan_reserve", "sst_zhaohuan_card_voice"],
  },
  sst_zhaohuan_reserve: {
    audio: false,
    locked: true,
    forced: true,
    popup: false,
    marktext: "包",
    intro: {
      content(storage, player) {
        if (player === game.me) {
          const names = reserves.get(player) ?? player.fanCynoPrivateReserve;
          if (names?.length) return "扣置的卡牌包：" + names.map((name) => get.translation(name)).join("、");
        }
        return "扣置的卡牌包：" + player.countMark("sst_zhaohuan_reserve") + "个";
      },
    },
    trigger: { player: "phaseUseBegin" },
    filter(event, player) {
      return reserves.has(player);
    },
    async content(event, trigger, player) {
      const name = reserves.get(player)?.randomRemove();
      if (!name) {
        await player.die();
        return;
      }
      updatePrivateReserveView(player);
      player.removeMark("sst_zhaohuan_reserve", 1, false);
      const card = game.createCard(name, ...cynoCardFaceMap[name]);
      game.trySkillAudio("sst_zhaohuan_pack", player, true);
      await gainCynoPackCards(player, card, "draw");
    },
  },
  sst_zhaohuan_open: { audio: summonAudio(1, "mp3") },
  sst_zhaohuan_pack: { audio: summonAudio(5) },
  sst_zhaohuan_negate: { audio: [summonAudio(3), "sst_zhaohuan_damage"] },
  sst_zhaohuan_damage: { audio: summonAudio(3) },
  sst_zhaohuan_other: { audio: [summonAudio(3), "sst_zhaohuan_damage"] },
  sst_zhaohuan_self: { audio: summonAudio(3) },
  sst_zhaohuan_card_voice: {
    audio: false,
    silent: true,
    forced: true,
    popup: false,
    trigger: { player: "useCardToPlayer", global: "eventNeutralized" },
    filter(event, player, timing) {
      if (timing === "eventNeutralized") {
        const counter = event._neutralize_event;
        return (
          counter?.player === player &&
          event.player !== player &&
          !voicedUses.has(counter) &&
          (counter.card?.name === "wuxie" || isSummonCard(counter))
        );
      }
      const use = event.getParent();
      return use.card?.name !== "wuxie" && !voicedUses.has(use) && isSummonCard(use);
    },
    async content(event, trigger, player) {
      const neutralized = event.triggername === "eventNeutralized";
      const use = neutralized ? trigger._neutralize_event : trigger.getParent();
      if (voicedUses.has(use)) return;
      voicedUses.add(use);
      const other = use.targets?.some((target) => target !== player);
      const damage = get.type(use.card) !== "equip" && get.tag(use.card, "damage");
      const branch = neutralized ? "negate" : !other ? "self" : damage ? "damage" : "other";
      game.trySkillAudio("sst_zhaohuan_" + branch, player, true);
    },
  },
};
