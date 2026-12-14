export const blackwingFaces = {
  sst_qiheizhixuanfeng: ["club", 13],
  sst_kaiyiya: ["club", 7],
  sst_chongzhuangkaiyi: ["club", 10],
  sst_zhouyuleiqie: ["club", 7],
  sst_heixuanfeng: ["club", 1],
};
export function sampleBlackwing(random = Math.random) {
  const roll = () => {
    const n = random();
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("随机数须在[0,1)内");
    return n;
  };
  const count = roll() < 0.5 ? 2 : 3,
    result = [];
  for (let i = 0; i < count; i++)
    result.push({ source: "pile", kind: roll() < 2 / 3 ? "blackSha" : "blackOther" });
  for (let i = count; i < 5; i++) {
    let name = ["sst_kaiyiya", "sst_zhouyuleiqie", "sst_heixuanfeng"][Math.floor(roll() * 3)];
    if (name === "sst_kaiyiya" && roll() < 1 / 3) name = "sst_chongzhuangkaiyi";
    result.push({ source: "derived", name });
  }
  return result;
}
