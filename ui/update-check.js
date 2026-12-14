import { findPackage, install, platform } from "./update-install.js";

export const EXTENSION_VERSION = "0.3.2";
const releaseURL = "https://api.github.com/repos/Xixingsiuuz/noname-genshin/releases/latest";
const projectURL = "https://github.com/Xixingsiuuz/noname-genshin/releases";

export function compareVersions(a, b) {
  const parse = (value) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(value);
  const left = parse(a),
    right = parse(b);
  if (!left || !right) throw new Error("无法识别发布版本号");
  for (let i = 1; i <= 3; i++) {
    const difference = Number(left[i]) - Number(right[i]);
    if (difference) return Math.sign(difference);
  }
  return 0;
}

let activePanel = false;
function showRelease(release, game) {
  if (activePanel) return;
  activePanel = true;
  const overlay = document.createElement("div");
  // Mount outside the game body so its transform cannot scale the overlay.
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:10000;background:#0009;display:flex;align-items:center;justify-content:center;pointer-events:auto";
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:relative;box-sizing:border-box;width:min(520px,94%);max-height:90%;display:flex;flex-direction:column;overflow:hidden;background:#252525;color:white;padding:16px;border-radius:12px;user-select:text";
  const title = document.createElement("h3");
  title.textContent = `原神扩展有新版本：${release.tag_name}`;
  const notes = document.createElement("div");
  notes.style.cssText =
    "position:relative;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;margin:12px 0";
  notes.textContent = (release.body || "暂无更新说明。").slice(0, 12000);
  const link = document.createElement("a");
  link.textContent = "前往 GitHub 下载";
  link.href = `${projectURL}/latest`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const close = document.createElement("a");
  close.href = "#";
  close.setAttribute("role", "button");
  close.textContent = "关闭";
  const update = document.createElement("button");
  update.type = "button";
  update.textContent = "一键更新";
  const status = document.createElement("div");
  status.style.cssText =
    "position:relative;flex:none;font-size:15px;line-height:1.5;margin-bottom:10px;overflow-wrap:anywhere";
  status.setAttribute("aria-live", "polite");
  const asset = findPackage(release);
  const supported = asset && platform(window);
  status.textContent = supported
    ? "下载约 " +
      Math.ceil(asset.size / 1048576) +
      " MB。建议使用 Wi-Fi，预留 2 GB 空间。更新会覆盖同名文件，请在对局外操作。"
    : asset
      ? "当前客户端不支持直接安装，请手动下载。"
      : "此版本未提供可校验的直装包，请手动下载。";
  for (const action of [update, link, close]) {
    action.classList.add("control");
    action.style.cssText =
      "appearance:none;position:relative;opacity:1;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:32px;border:0;padding:4px 12px;color:inherit;font:inherit;font-size:20px;text-decoration:none;cursor:pointer";
  }
  let controller,
    installing = false,
    finished = false;
  update.onclick = async () => {
    if (finished) return game.reload();
    if (controller) return;
    controller = new AbortController();
    update.disabled = true;
    update.style.opacity = "0.5";
    close.textContent = "取消更新";
    link.style.display = "none";
    status.textContent = "正在准备下载…";
    try {
      await install(
        release,
        window,
        (message, locked) => {
          if (locked && !installing) {
            installing = true;
            close.style.display = "none";
          }
          if (status.textContent !== message) status.textContent = message;
        },
        controller.signal,
      );
      finished = true;
      status.textContent = "已安装 " + release.tag_name + "，重启游戏后生效。";
      update.textContent = "立即重启";
    } catch (error) {
      status.textContent = controller.signal.aborted
        ? "已取消更新。"
        : "更新失败：" + (error.message || "请检查网络、存储空间和文件权限") + "。";
      update.textContent = "重试";
      link.style.display = "inline-flex";
    } finally {
      controller = null;
      installing = false;
      update.disabled = false;
      update.style.opacity = "1";
      close.style.display = "inline-flex";
      close.textContent = finished ? "稍后重启" : "关闭";
    }
  };
  const dismiss = () => {
    if (installing) return;
    if (controller) {
      controller.abort();
      status.textContent = "正在取消，请稍候…";
      return;
    }
    activePanel = false;
    document.removeEventListener("keydown", onKeyDown, true);
    overlay.remove();
  };
  const onKeyDown = (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  };
  close.onclick = (event) => {
    event.preventDefault();
    dismiss();
  };
  close.onkeydown = (event) => {
    if (event.key === " ") {
      event.preventDefault();
      dismiss();
    }
  };
  overlay.onclick = (event) => {
    if (event.target === overlay) dismiss();
  };
  const actions = document.createElement("div");
  actions.style.cssText =
    "position:relative;flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px";
  if (supported) actions.append(update);
  actions.append(link, close);
  panel.append(title, notes, status, actions);
  overlay.append(panel);
  document.documentElement.append(overlay);
  document.addEventListener("keydown", onKeyDown, true);
}

export function createUpdateChecker(game, dependencies = {}) {
  const request = dependencies.fetch || globalThis.fetch.bind(globalThis);
  const notify = dependencies.notify || ((message) => globalThis.alert(message));
  const display = dependencies.display || ((release) => showRelease(release, game));
  let busy = false,
    started = false;
  async function check(manual = false) {
    if (busy) {
      if (manual) notify("正在检查更新，请稍候。");
      return;
    }
    busy = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await request(releaseURL, {
        signal: controller.signal,
        cache: "no-store",
        headers: { Accept: "application/vnd.github+json" },
      });
      if (response.status === 404) {
        if (manual) notify("尚无可用的正式发布版本。");
        return;
      }
      if (!response.ok) throw new Error(`GitHub 请求失败（${response.status}）`);
      const release = await response.json();
      if (release.draft || release.prerelease) throw new Error("未找到正式发布版本");
      if (compareVersions(release.tag_name, EXTENSION_VERSION) <= 0) {
        if (manual) notify(`当前版本 ${EXTENSION_VERSION} 已是最新版本。`);
        return;
      }
      if (
        !manual &&
        (game.getExtensionConfig("原神", "auto_check_update") === false ||
          game.getExtensionConfig("原神", "update_notified_version") === release.tag_name)
      )
        return;
      display(release);
      game.saveExtensionConfig("原神", "update_notified_version", release.tag_name);
    } catch (error) {
      if (manual)
        notify(`检查更新失败：${error.name === "AbortError" ? "连接超时" : error.message}。请稍后重试。`);
    } finally {
      clearTimeout(timer);
      busy = false;
    }
  }
  return {
    check,
    start() {
      if (started) return;
      started = true;
      if (game.getExtensionConfig("原神", "auto_check_update") !== false) {
        setTimeout(() => {
          if (game.getExtensionConfig("原神", "auto_check_update") !== false) void check();
        }, 3000);
      }
    },
  };
}
