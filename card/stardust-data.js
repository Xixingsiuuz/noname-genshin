export const stardustFaces = Object.freeze({
  sst_xingchendehuiguang: ["heart", 13],
  sst_xingchenlong: ["heart", 8],
  sst_liuxinglong: ["heart", 10],
  sst_tiaolv: ["heart", 1],
  sst_feipinhuishou: ["heart", 3],
  sst_yuzhouyaobian: ["heart", 12],
});
export function sampleStardust(random = Math.random) {
  const roll = () => {
    const n = random();
    if (!Number.isFinite(n) || n < 0 || n >= 1) throw new RangeError("随机数须在[0,1)内");
    return n;
  };
  const count = roll() < 0.5 ? 2 : 3,
    result = [];
  for (let i = 0; i < count; i++)
    result.push({ source: "pile", kind: roll() < 2 / 3 ? "shan" : "lowNumber" });
  for (let i = count; i < 5; i++) {
    let name = ["sst_xingchenlong", "sst_tiaolv", "sst_feipinhuishou"][Math.floor(roll() * 3)];
    if (name === "sst_xingchenlong" && roll() < 1 / 3) name = "sst_liuxinglong";
    result.push({ source: "derived", name });
  }
  return result;
}
