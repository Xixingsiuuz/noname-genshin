import portraits from "./collected-portrait-map.js";
import { lib, game } from "../../../noname.js";

export function randomizeComputerSkins() {
  const seen = new Set();
  for (const player of game.players) {
    // 托管、掉线的真人席位仍保留原来的皮肤。
    if (player === game.me || player.isOnline2() || player.isOffline()) continue;
    for (const [id, node] of [
      [player.name1 || player.name, player.node.avatar],
      [player.name2, player.node.avatar2],
    ]) {
      const entry = portraits[id];
      const skins = Object.entries(entry?.skins || {}).filter(([, skin]) => skin.arena);
      if (!skins.length || !node || seen.has(id)) continue;
      // 原生皮肤设置按武将 ID 管理，避免重将改动真人同名武将。
      if (
        game.players.some((other) => other !== player && [other.name, other.name1, other.name2].includes(id))
      )
        continue;
      seen.add(id);
      const [key, skin] = skins[Math.floor(Math.random() * skins.length)];
      game.broadcastAll(
        function (target, secondary, name, selected, path) {
          lib.config.skin ||= {};
          lib.config.skin[name] = [selected, `${lib.assetURL || ""}extension/原神/${path}`];
          const avatar = secondary ? target.node.avatar2 : target.node.avatar;
          avatar.setBackground(name, "character");
        },
        player,
        node === player.node.avatar2,
        id,
        key,
        skin.arena,
      );
    }
  }
}

export function installComputerSkins() {
  lib.skill.sst_computer_skins = {
    trigger: { global: "gameStart" },
    forced: true,
    silent: true,
    popup: false,
    charlotte: true,
    filter: () => !game.online && !!game.getExtensionConfig("原神", "ai_random_skin"),
    // 同步函数会进入 StepCompiler，被重新构造后无法访问模块导入。
    // async 内容由原生 AsyncCompiler 保留闭包，再调用皮肤处理函数。
    async content() {
      randomizeComputerSkins();
    },
  };
  game.addGlobalSkill("sst_computer_skins");
}
