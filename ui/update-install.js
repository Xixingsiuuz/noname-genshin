const MiB = 1024 * 1024;
const base = "https://github.com/Xixingsiuuz/noname-genshin/releases/download/";

export function findPackage(release) {
  const tag = release.tag_name;
  if (release.draft || release.prerelease || !/^v?\d+\.\d+\.\d+$/.test(tag)) return;
  const name = "noname-genshin-" + tag.replace(/^v/, "") + "-DirectImport.zip";
  return release.assets?.find(
    (a) =>
      a.name === name &&
      a.browser_download_url === base + tag + "/" + name &&
      Number.isSafeInteger(a.size) &&
      a.size > 22 &&
      a.size < 2 ** 31 &&
      /^sha256:[a-f0-9]{64}$/.test(a.digest),
  );
}

export function platform(win) {
  if (win.process?.platform === "win32" && win.require && win.__dirname) return "windows";
  if (
    win.resolveLocalFileSystemURL &&
    win.FileTransfer &&
    win.localStorage.getItem("noname_inited") &&
    /android/i.test(win.navigator.userAgent)
  )
    return "android";
}

function check(ok, message = "安装包格式异常") {
  if (!ok) throw new Error(message);
}

// Read only the ZIP32 directory and one compressed entry at a time.
async function entries(read, size) {
  const tail = await read(size - Math.min(size, 65557), Math.min(size, 65557));
  const view = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = view(tail);
  let pos = tail.length - 22;
  while (pos >= 0 && end.getUint32(pos, true) !== 0x06054b50) pos--;
  check(pos >= 0 && end.getUint32(pos + 4, true) === 0);
  const count = end.getUint16(pos + 10, true);
  const length = end.getUint32(pos + 12, true),
    offset = end.getUint32(pos + 16, true);
  check(count < 20000 && length < 8 * MiB && offset + length <= size - 22);
  const bytes = await read(offset, length),
    dir = view(bytes);
  const files = [],
    names = new Set(),
    decoder = new TextDecoder("utf-8", { fatal: true });
  let total = 0,
    p = 0;
  for (let i = 0; i < count; i++) {
    check(dir.getUint32(p, true) === 0x02014b50 && !(dir.getUint16(p + 8, true) & 1));
    const method = dir.getUint16(p + 10, true),
      packed = dir.getUint32(p + 20, true);
    const raw = dir.getUint32(p + 24, true),
      n = dir.getUint16(p + 28, true);
    const start = dir.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + n));
    p += 46 + n + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
    check(p <= length && (method === 0 || method === 8));
    if (name.endsWith("/")) continue;
    check(
      name
        .split("/")
        .every(
          (part) =>
            part && !/[\\:*?"<>|%#\x00-\x1f]|[. ]$|^\.|^(con|nul|prn|aux|com\d|lpt\d)(\.|$)/i.test(part),
        ),
      "安装包路径异常",
    );
    if (
      !/^(extension\.js|info\.json|(?:audio|card|character|font|image|ui)\/.+\.(?:js|json|css|png|jpe?g|webp|svg|ttf|ogg|mp3|wav))$/i.test(
        name,
      )
    )
      continue;
    check(
      !names.has(name.toLowerCase()) &&
        packed < 64 * MiB &&
        raw < 64 * MiB &&
        (total += raw) < 3 * 1024 * MiB,
    );
    names.add(name.toLowerCase());
    files.push({ name, method, packed, raw, start });
  }
  for (const name of [
    "extension.js",
    "info.json",
    "ui/update-check.js",
    "ui/update-install.js",
    "character/character.js",
  ]) {
    check(
      files.some((f) => f.name === name && f.raw),
      "安装包缺少 " + name,
    );
  }
  return files;
}

let running = false;
export async function install(release, win, report, signal, open = openStorage) {
  const asset = findPackage(release);
  check(asset && !running, "没有可用安装包或正在更新");
  running = true;
  let store,
    keep = false;
  try {
    const { default: Crypto } = await import("../../../_virtual/index4.js");
    const { default: JSZip } = await import("../../../_virtual/index2.js");
    store = await open(win);
    const progress = (stage, done, total) => {
      check(!signal.aborted, "已取消更新");
      report(stage + " " + Math.floor((done * 100) / total) + "%");
    };
    progress("正在下载", 0, asset.size);
    const read = await store.download(asset, (n) => progress("正在下载", n, asset.size), signal);
    const native = platform(win) === "windows";
    const hash = native ? win.require("crypto").createHash("sha256") : Crypto.algo.SHA256.create();
    for (let i = 0; i < asset.size; i += MiB) {
      progress("正在校验", i, asset.size);
      const chunk = await read(i, Math.min(MiB, asset.size - i));
      hash.update(native ? chunk : Crypto.lib.WordArray.create(chunk));
    }
    const digest = native ? hash.digest("hex") : hash.finalize().toString();
    check("sha256:" + digest === asset.digest, "下载校验失败，请重新下载");
    const files = await entries(read, asset.size);
    const decoder = new TextDecoder();
    for (const [i, f] of files.entries()) {
      progress("正在解压", i, files.length);
      const h = await read(f.start, 30),
        header = new DataView(h.buffer, h.byteOffset, 30);
      check(header.getUint32(0, true) === 0x04034b50);
      const start = f.start + 30 + header.getUint16(26, true) + header.getUint16(28, true);
      const packed = await read(start, f.packed);
      const data = f.method ? JSZip.compressions.DEFLATE.uncompress(packed) : packed;
      check(data.length === f.raw);
      const version = release.tag_name.replace(/^v/, "");
      if (f.name === "info.json") {
        const info = JSON.parse(decoder.decode(data).replace(/^\uFEFF/, ""));
        check(info.name === "原神" && info.version === version, "扩展名称或版本与公告不符");
      }
      if (f.name === "ui/update-check.js") {
        check(
          /export const EXTENSION_VERSION\s*=\s*["']([\d.]+)["']/.exec(decoder.decode(data))?.[1] === version,
          "更新模块版本与公告不符",
        );
      }
      await store.write(f.name, data);
    }
    check(!signal.aborted, "已取消更新");
    const undo = [];
    try {
      // Publish version metadata last. Leave user-added files alone.
      files.sort((a, b) => Number(a.name === "info.json") - Number(b.name === "info.json"));
      for (const [i, { name }] of files.entries()) {
        report("正在安装 " + Math.floor((100 * i) / files.length) + "%，请勿退出", true);
        if (await store.move("live", "old", name, true)) undo.push(["old", "live", name]);
        await store.move("new", "live", name);
        undo.push(["live", "new", name]);
      }
    } catch (error) {
      report("正在恢复原版本，请勿退出", true);
      for (const args of undo.reverse()) {
        try {
          await store.move(...args);
        } catch {
          keep = true;
        }
      }
      check(!keep, "恢复未完成，已保留备份 " + store.location + "，请手动安装");
      throw error;
    }
  } finally {
    try {
      await store?.close(keep);
    } catch (error) {
      console.warn("[原神] 更新临时文件清理失败", error);
    }
    running = false;
  }
}

function openStorage(win) {
  if (platform(win) === "windows") return windowsStorage(win);
  if (platform(win) === "android") return androidStorage(win);
  throw new Error("当前客户端不支持直接安装");
}

async function windowsStorage(win) {
  const fs = win.require("fs").promises,
    path = win.require("path");
  const live = path.join(win.__dirname, "extension", "原神");
  check(
    !(await fs.lstat(live)).isSymbolicLink() && (await fs.stat(path.join(live, "extension.js"))).isFile(),
    "未找到本地扩展",
  );
  const location = await fs.mkdtemp(path.join(win.__dirname, ".genshin-update-"));
  const roots = { live, new: path.join(location, "new"), old: path.join(location, "old") };
  const ready = new Set([live]);
  async function folder(dir) {
    if (ready.has(dir)) return;
    if (dir !== roots.new && dir !== roots.old) await folder(path.dirname(dir));
    try {
      await fs.mkdir(dir);
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
    }
    const stat = await fs.lstat(dir);
    check(stat.isDirectory() && !stat.isSymbolicLink(), "目标目录异常");
    ready.add(dir);
  }
  let handle;
  return {
    location,
    async download(asset, progress, signal) {
      handle = await fs.open(path.join(location, "package.zip"), "wx+");
      const controller = new AbortController();
      const abort = () => controller.abort();
      signal.addEventListener("abort", abort);
      let timer;
      const reset = () => {
        clearTimeout(timer);
        timer = setTimeout(abort, 60000);
      };
      try {
        reset();
        const res = await win.fetch(asset.browser_download_url, {
          signal: controller.signal,
          credentials: "omit",
          cache: "no-store",
        });
        check(res.ok, "下载失败 HTTP " + res.status);
        const reader = res.body.getReader();
        let size = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          reset();
          size += value.length;
          check(size <= asset.size);
          await handle.writeFile(value);
          progress(size);
        }
        check(size === asset.size, "下载不完整");
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        abort();
      }
      return async (offset, length) => {
        const buf = new Uint8Array(length);
        check((await handle.read(buf, 0, length, offset)).bytesRead === length, "读取安装包失败");
        return buf;
      };
    },
    async write(name, bytes) {
      const dest = path.join(roots.new, name);
      await folder(path.dirname(dest));
      await fs.writeFile(dest, bytes, { flag: "wx" });
    },
    async move(from, to, name, optional) {
      const src = path.join(roots[from], name),
        dest = path.join(roots[to], name);
      await folder(path.dirname(src));
      try {
        check((await fs.lstat(src)).isFile(), "目标文件异常");
      } catch (e) {
        if (optional && e.code === "ENOENT") return false;
        throw e;
      }
      await folder(path.dirname(dest));
      await fs.rename(src, dest);
      return true;
    },
    async close(keep) {
      await handle?.close();
      if (!keep) await fs.rm(location, { recursive: true, force: true });
    },
  };
}

async function androidStorage(win) {
  const call = (obj, method, ...args) => new Promise((ok, fail) => obj[method](...args, ok, fail));
  const root = await call(win, "resolveLocalFileSystemURL", win.localStorage.getItem("noname_inited"));
  const extensions = await call(root, "getDirectory", "extension", {});
  const live = await call(extensions, "getDirectory", "原神", {});
  await call(live, "getFile", "extension.js", {});
  const temp = await call(root, "getDirectory", "genshin-update-" + Date.now(), {
    create: true,
    exclusive: true,
  });
  const dirs = new Map([
    ["live", live],
    ["", temp],
  ]);
  async function resolve(area, name) {
    const parts = name.split("/"),
      leaf = parts.pop();
    if (area !== "live") {
      parts.unshift(area);
      area = "";
    }
    let dir = dirs.get(area);
    for (const part of parts) {
      area += "/" + part;
      if (!dirs.has(area)) dirs.set(area, await call(dir, "getDirectory", part, { create: true }));
      dir = dirs.get(area);
    }
    return [dir, leaf];
  }
  return {
    location: temp.toURL(),
    async download(asset, progress, signal) {
      const transfer = new win.FileTransfer();
      const abort = () => transfer.abort();
      signal.addEventListener("abort", abort);
      let timer;
      const reset = () => {
        clearTimeout(timer);
        timer = setTimeout(abort, 90000);
      };
      transfer.onprogress = (event) => {
        if (signal.aborted || event.loaded > asset.size) return abort();
        reset();
        progress(event.loaded);
      };
      let entry;
      try {
        reset();
        entry = await call(
          transfer,
          "download",
          asset.browser_download_url,
          temp.toURL().replace(/\/?$/, "/package.zip"),
        );
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
      }
      const file = await call(entry, "file");
      check(file.size === asset.size, "下载不完整");
      return (offset, length) =>
        new Promise((ok, fail) => {
          if (!length) return ok(new Uint8Array());
          const reader = new win.FileReader();
          reader.onload = () =>
            reader.result?.byteLength === length
              ? ok(new Uint8Array(reader.result))
              : fail(new Error("读取安装包失败"));
          reader.onerror = () => fail(new Error("读取安装包失败"));
          reader.readAsArrayBuffer(file.slice(offset, offset + length));
        });
    },
    async write(name, bytes) {
      const [dir, leaf] = await resolve("new", name);
      const entry = await call(dir, "getFile", leaf, { create: true, exclusive: true });
      const writer = await call(entry, "createWriter");
      await new Promise((ok, fail) => {
        writer.onerror = () => fail(new Error("写入失败，请检查剩余空间"));
        writer.onwriteend = ok;
        writer.write(bytes.slice().buffer);
      });
      check((await call(entry, "file")).size === bytes.length, "文件写入不完整");
    },
    async move(from, to, name, optional) {
      const [dir, leaf] = await resolve(from, name);
      let entry;
      try {
        entry = await call(dir, "getFile", leaf, {});
      } catch (e) {
        if (optional && e.code === 1) return false;
        throw e;
      }
      const [target] = await resolve(to, name);
      await call(entry, "moveTo", target, leaf);
      return true;
    },
    async close(keep) {
      if (!keep) await call(temp, "removeRecursively");
    },
  };
}
