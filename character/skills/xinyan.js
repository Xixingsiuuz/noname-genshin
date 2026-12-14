import rockTracks, { rockTrackTitles } from "../../audio/xinyan/music.js";
import { game, get, lib, ui, _status } from "../../../../noname.js";
export default {
  sst_yaobai: {
    audio: "ext:原神/audio/xinyan/skill:3:ogg",
    logAudio: () => false,
    locked: false,
    direct: true,
    trigger: { player: "phaseUseBegin" },
    async content(event, trigger, player) {
      const ok = await player
        .chooseBool("你可以发动【摇摆】")
        .set("prompt2", false)
        .set("ai", () => true)
        .forResult();
      if (!ok.bool) return;
      // 演奏入口负责播放一次台词并在结束后启动音乐，日志不重复播音。
      player.logSkill("sst_yaobai", null, null, null, ["performance"]);
      player.storage.sst_yaobai_full_track = false;
      player.addSkill("sst_yaobai_music");
      const played = _status.sstXinyanPlayedTracks || [];
      const unseen = rockTracks.filter((path) => !played.includes(path));
      const pool = unseen.length ? unseen : rockTracks;
      const track = pool[get.rand(0, pool.length - 1)];
      game.broadcastAll(
        lib.skill.sst_yaobai_music.play,
        get.rand(1, 3),
        track,
        player.playerid,
        rockTrackTitles[track],
        get.translation(player),
      );
      const targets = game.filterPlayer((t) => t !== player).sortBySeat(_status.currentPhase || player);
      if (!targets.length) return;
      const list = targets.map((t) => [
        t,
        ["摇摆：选择一项", [["摸一张牌", "弃置一张牌"], "textbutton"]],
        true,
        {
          ai(button) {
            const p = get.player();
            const cards = p.getCards("he", (c) => lib.filter.cardDiscardable(c, p));
            const best = cards.reduce((v, c) => Math.min(v, get.value(c, p)), Infinity);
            return button.link === "弃置一张牌" ? -best : 1;
          },
          filterButton(button) {
            return button.link !== "弃置一张牌" || get.player().countDiscardableCards(get.player(), "he") > 0;
          },
        },
      ]);
      const result = await player
        .chooseButtonOL(list)
        .set("ai", (button) => (button.link === "摸一张牌" ? 2 : 0))
        .set("processAI", () => {
          const p = get.player();
          return {
            bool: true,
            links: [
              p.getCards("he", (c) => lib.filter.cardDiscardable(c, p)).some((c) => get.value(c, p) < -1)
                ? "弃置一张牌"
                : "摸一张牌",
            ],
          };
        })
        .forResult();
      const draws = new Set(targets.filter((t) => result[t.playerid]?.links?.[0] !== "弃置一张牌"));
      // 以本次参与选择的其他角色为分母，恰好一半也播放至曲终。
      player.storage.sst_yaobai_full_track = draws.size * 2 >= targets.length;
      for (const t of targets) {
        if (!t.isIn()) continue;
        if (draws.has(t)) await t.draw();
        else await t.chooseToDiscard("he", 1, true);
      }
      if (!player.isIn()) return;
      const around = targets.slice().sortBySeat(player);
      const count = (ts) => {
        let n = 0;
        for (const t of ts) {
          if (!draws.has(t)) break;
          n++;
        }
        return n;
      };
      const anti = count(around),
        clock = count(around.slice().reverse());
      const choice = await player
        .chooseControl(`↖顺时针(${clock})`, `逆时针(${anti})↗`)
        .set("prompt", "请选择一个方向，摸对应数量的牌")
        .set("ai", () => (clock > anti ? 0 : 1))
        .forResult();
      const n = choice.index === 0 ? clock : anti;
      if (n > 0) await player.draw(n);
    },
  },
  // 回合结束按本次选择结果决定是否停止；阵亡仍清理演奏。
  sst_yaobai_music: {
    charlotte: true,
    forced: true,
    popup: false,
    trigger: { player: ["phaseAfter", "dieBegin"] },
    async content(event, trigger, player) {
      if (trigger.name !== "phase" || !player.storage.sst_yaobai_full_track) {
        game.broadcastAll(lib.skill.sst_yaobai_music.play, null, null, player.playerid);
      }
      delete player.storage.sst_yaobai_full_track;
      player.removeSkill("sst_yaobai_music");
    },
    play(index, path, owner, title, performer) {
      const old = lib.sstXinyanRock;
      // 共用原生音频节点，只暂停/续播；不改 src 或 currentTime。
      function ramp(bgm, to, done) {
        if (bgm.timer) clearInterval(bgm.timer);
        const from = bgm.audio.volume,
          start = Date.now();
        bgm.timer = setInterval(() => {
          const p = Math.min(1, (Date.now() - start) / 1000);
          bgm.audio.volume = from + (to - from) * p;
          if (p >= 1) {
            clearInterval(bgm.timer);
            bgm.timer = null;
            done?.();
          }
        }, 40);
      }
      function coverBgm() {
        const audio = ui.backgroundMusic;
        if (!audio) return;
        let bgm = lib.sstXinyanBgm;
        if (!bgm) {
          bgm = { audio, wasPlaying: !audio.paused, src: audio.src, volume: audio.volume };
          lib.sstXinyanBgm = bgm;
        }
        ramp(bgm, 0, () => {
          if (lib.sstXinyanBgm === bgm) audio.pause();
        });
      }
      function restoreBgm() {
        if (lib.sstXinyanRock?.active) return;
        const bgm = lib.sstXinyanBgm;
        if (!bgm) return;
        if (bgm.timer) clearInterval(bgm.timer);
        if (!bgm.wasPlaying || lib.config.background_music === "music_off" || bgm.audio.src !== bgm.src) {
          bgm.audio.volume = bgm.volume;
          delete lib.sstXinyanBgm;
          return;
        }
        const result = bgm.audio.play();
        if (result?.catch) result.catch(() => {});
        ramp(bgm, Math.max(0, Math.min(1, (lib.config.volumn_background ?? bgm.volume * 8) / 8)), () => {
          if (lib.sstXinyanBgm === bgm) delete lib.sstXinyanBgm;
        });
      }

      function clearPrompt(state) {
        if (state.promptFade) clearInterval(state.promptFade);
        state.promptFade = null;
        const node = state.prompt;
        if (!node) return;
        state.prompt = null;
        const from = Number(node.style.opacity) || 0,
          start = Date.now();
        const timer = setInterval(() => {
          const p = Math.min(1, (Date.now() - start) / 450);
          node.style.opacity = String(from * (1 - p));
          if (p >= 1) {
            clearInterval(timer);
            node.remove();
          }
        }, 30);
      }
      function fade(state) {
        if (!state) return;
        state.active = false;
        clearPrompt(state);
        const audio = state.song;
        if (!audio) {
          clearPrompt(state);
          restoreBgm();
          return;
        }
        const volume = audio.volume,
          start = Date.now();
        const timer = setInterval(() => {
          const progress = Math.min(1, (Date.now() - start) / 1000);
          audio.volume = volume * (1 - progress);
          if (progress >= 1) {
            clearInterval(timer);
            audio.pause();
            audio.remove();
            clearPrompt(state);
            restoreBgm();
          }
        }, 40);
      }
      if (index == null) {
        if (old?.owner === owner) {
          delete lib.sstXinyanRock;
          fade(old);
        }
        return;
      }
      if (lib.sstXinyanBgm?.timer) {
        clearInterval(lib.sstXinyanBgm.timer);
        lib.sstXinyanBgm.timer = null;
      }
      const state = { owner, active: true, song: null };
      lib.sstXinyanRock = state;
      fade(old);
      const begin = () => {
        if (
          !state.active ||
          lib.sstXinyanRock !== state ||
          state.song ||
          !path ||
          lib.config.background_music === "music_off"
        )
          return;
        const audio = game.playAudio({ path, addVideo: false });
        if (!audio) return;
        state.song = audio;
        audio.volume = Math.max(0, Math.min(1, (lib.config.volumn_background ?? 8) / 8));
        // 使用孙寒华同款原生对话框文案；独立挂载，避免替换当前选择对话框。
        audio.addEventListener("playing", () => {
          if (!state.active || lib.sstXinyanRock !== state) return;
          // _status 随新对局重建；仅真正开始播放才记为本局已播放。
          const played = _status.sstXinyanPlayedTracks || (_status.sstXinyanPlayedTracks = []);
          if (!played.includes(path)) played.push(path);
          coverBgm();
          if (state.prompt || !title) return;
          const dialog = ui.create.dialog("hidden");
          dialog.classList.add("sst-xinyan-performance");
          // 原生 content-container 为 absolute + 100% 高度；独立提示须由内容撑开。
          Object.assign(dialog.contentContainer.style, {
            position: "relative",
            height: "auto",
            overflow: "visible",
          });
          Object.assign(dialog.content.style, { position: "relative", height: "auto" });
          const caption = ui.create.div(".caption", dialog.content);
          Object.assign(caption.style, {
            position: "relative",
            fontSize: "18px",
            lineHeight: "1.5",
            textAlign: "right",
            overflowWrap: "anywhere",
            padding: "0",
          });
          caption.textContent = `${performer || "辛焱"}正在演奏《${title}》…`;
          Object.assign(dialog.style, {
            position: "absolute",
            top: "auto",
            left: "auto",
            right: "16px",
            bottom: "16px",
            width: "520px",
            maxWidth: "calc(100% - 32px)",
            height: "auto",
            minHeight: "0",
            maxHeight: "none",
            transform: "none",
            transition: "none",
            opacity: "0",
            pointerEvents: "none",
            textAlign: "right",
            zIndex: "3",
          });
          (ui.window || ui.arena).appendChild(dialog);
          state.prompt = dialog;
          const start = Date.now();
          state.promptFade = setInterval(() => {
            const p = Math.min(1, (Date.now() - start) / 450);
            dialog.style.opacity = String(p);
            if (p >= 1) {
              clearInterval(state.promptFade);
              state.promptFade = null;
            }
          }, 30);
        });
        const finished = () => {
          state.song = null;
          state.active = false;
          clearPrompt(state);
          restoreBgm();
        };
        audio.addEventListener("ended", finished, { once: true });
        audio.addEventListener("error", finished, { once: true });
      };
      if (!lib.config.background_speak) {
        begin();
        return;
      }
      const voice = game.playAudio({
        path: `ext:原神/audio/xinyan/skill/sst_yaobai${index}.ogg`,
        addVideo: false,
      });
      if (voice) {
        voice.addEventListener("ended", begin, { once: true });
        voice.addEventListener("error", begin, { once: true });
      } else begin();
    },
  },
  sst_gaoge: {
    audio: false,
    locked: false,
    forced: true,
    trigger: { player: "useCard" },
    filter(event) {
      return event.card.name === "sha";
    },
    async content(event, trigger, player) {
      game.trySkillAudio("sst_gaoge_voice", player, true);
    },
    mod: {
      cardUsable(card, player, num) {
        if (card.name === "sha") return num + player.getDamagedHp();
      },
    },
  },
  sst_gaoge_voice: { audio: "ext:原神/audio/xinyan/skill:3:ogg" },
};
