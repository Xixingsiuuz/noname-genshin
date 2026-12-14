import characters from "./character.js";
// Explicit four-star membership; update this list whenever adding a four-star character.
const fourStar = new Set([
  "sst_rosaria",
  "sst_shinobu",
  "sst_heizou",
  "sst_yunjin",
  "sst_gorou",
  "sst_thoma",
  "sst_sara",
  "sst_yanfei",
  "sst_xinyan",
  "sst_diona",
  "sst_beidou",
  "sst_barbara",
  "sst_noelle",
  "sst_chongyun",
  "sst_sucrose",
  "sst_xingqiu",
  "sst_bennett",
  "sst_xiangling",
  "sst_ningguang",
  "sst_razor",
  "sst_fischl",
  "sst_amber",
  "sst_gaming",
  "sst_kaeya",
  "sst_lisa",
  "sst_kirara",
  "sst_freminet",
  "sst_chevreuse",
  "sst_kachina",
  "sst_sethos",
  "sst_lynette",
  "sst_charlotte",
  "sst_dahlia",
  "sst_ororon",
  "sst_iansan",
  "sst_ifa",
  "sst_lanyan",
  "sst_prune",
  "sst_illuga",
  "sst_jahoda",
  "sst_aino",
]);
export function installCharacterCategories(lib) {
  const groups = { sst_five_star: [], sst_four_star: [], sst_test_characters: [] };
  for (const id of Object.keys(characters)) {
    groups[
      id === "sst_mokuai_ceshi" ? "sst_test_characters" : fourStar.has(id) ? "sst_four_star" : "sst_five_star"
    ].push(id);
  }
  lib.characterSort["mode_extension_原神"] = groups;
  Object.assign(lib.translate, {
    sst_five_star: "五星角色",
    sst_four_star: "四星角色",
    sst_test_characters: "测试武将",
  });
}
