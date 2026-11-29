import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import characters from "../character/character.js";
import portraits, { collectedPortraitFiles } from "../ui/collected-portrait-map.js";

const before = JSON.parse(readFileSync(new URL("../tools/resource-migration/before.json", import.meta.url)));
const oldPrefix = "fan" + "_";
const renamed = value => value.replaceAll(oldPrefix, "sst_");
assert.equal(Object.keys(characters).length, before.length);
for (const row of before) {
  const id = renamed(row.id), art = portraits[id];
  assert(art && characters[id], id);
  assert.deepEqual(characters[id].slice(0, 4), JSON.parse(renamed(JSON.stringify(row.definition.slice(0, 4)))), id + " rules unchanged");
  for (const kind of ["select", "arena", "detail"]) {
    assert(art[kind].startsWith(`image/character/${kind}/${id}.`), art[kind]);
    assert(collectedPortraitFiles.includes(art[kind]));
  }
  assert(!("original" in art), "uncropped sources are not runtime assets");
  for (const [filename, skin] of Object.entries(art.skins)) {
    for (const kind of ["select", "arena", "detail"]) {
      assert.equal(skin[kind], `image/skin/${id}/${kind}/${filename}`);
    }
  }
  if (Object.keys(art.skins).length) {
    const files = readdirSync(new URL(`../image/skin/${id}/arena/`, import.meta.url), { withFileTypes: true }).filter(entry => entry.isFile()).map(entry => entry.name);
    assert.deepEqual(files.sort(), Object.keys(art.skins).sort(), "native skin enumeration contains one file per skin only");
  }
}
const copies = JSON.parse(readFileSync(new URL("../tools/resource-migration/image-relocations.json", import.meta.url)));
for (const entry of copies) {
  const data = readFileSync(new URL("../" + entry.new, import.meta.url));
  assert.equal(createHash("sha256").update(data).digest("hex"), entry.sha256, entry.new + " exact pixels and encoding retained");
}
for (const file of collectedPortraitFiles) {
  assert(existsSync(new URL("../" + file, import.meta.url)), file);
  assert(/^image\/(character\/(select|arena|detail)\/sst_|skin\/sst_)/.test(file), file);
}
const extension = readFileSync(new URL("../extension.js", import.meta.url), "utf8");
assert(extension.includes("character: [...collectedPortraitFiles]"));
assert(!extension.includes("image/character/originals/"));
assert(!extension.includes("image/character/hoyolab-originals/"));
console.log(`PASS: ${before.length} namespaced layouts, ${collectedPortraitFiles.length} packaged runtime assets, byte-identical relocation; originals excluded.`);
