export const utopiaFaces = Object.freeze({
  sst_xiwangdechaoyue: ["diamond", 13],
  sst_xiwanghuang: ["diamond", 4],
  sst_weilaihuang: ["diamond", 1],
  sst_xingguangliqiu: ["diamond", 1],
  sst_fanbeijihui: ["diamond", 1],
});
export function sampleUtopia(random = Math.random) {
  const roll = () => {
    const n = random();
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("随机数须在[0,1)内");
    return n;
  };
  const count = roll() < 0.5 ? 2 : 3,
    result = [];
  for (let i = 0; i < count; i++) result.push({ source: "pile", name: roll() < 2 / 3 ? "sha" : "wuxie" });
  for (let i = count; i < 5; i++) {
    let name = ["sst_xiwanghuang", "sst_xingguangliqiu", "sst_fanbeijihui"][Math.floor(roll() * 3)];
    if (name === "sst_xiwanghuang" && roll() < 1 / 3) name = "sst_weilaihuang";
    result.push({ source: "derived", name });
  }
  return result;
}
