// Pure sampling rules. A face is immutable; the corresponding physical card stays private.
export const faceKey = (card) => JSON.stringify([card.name, card.suit, card.number, card.nature || ""]);
export const uniqueCards = (cards) => [...new Set(cards)];
const pick = (items, random) => items[Math.min(items.length - 1, Math.floor(random() * items.length))];
export function shuffle(items, random = Math.random) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function sampleQuestion(kind, pool, matching, random = Math.random) {
  pool = uniqueCards(pool);
  const positive = new Set(uniqueCards(matching).filter((card) => pool.includes(card)));
  const negative =
    (kind === 2 && !positive.size) ||
    ([3, 4, 5].includes(kind) && (!positive.size || positive.size * 2 >= pool.length));
  const truth = negative ? pool.filter((card) => !positive.has(card)) : [...positive];
  const truthFaces = new Set(truth.map(faceKey));
  const falseCards = pool.filter((card) => !truthFaces.has(faceKey(card)));
  if (!truth.length) return null;
  // First choose the true physical card uniformly. Distractors choose a name first.
  const correct = pick(truth, random),
    options = [correct];
  const byName = (cards) => {
    const groups = new Map();
    for (const card of cards)
      if (!options.some((option) => option.name === card.name)) {
        if (!groups.has(card.name)) groups.set(card.name, []);
        groups.get(card.name).push(card);
      }
    return groups;
  };
  while (options.length < 3) {
    let groups = byName(falseCards);
    // Only relax correctness when distinct false names are exhausted.
    if (!groups.size) groups = byName(pool);
    if (!groups.size) break;
    const name = pick([...groups.keys()], random);
    options.push(pick(groups.get(name), random));
  }
  return {
    kind,
    negative,
    options: shuffle(options, random),
    correct: (card) => truthFaces.has(faceKey(card)),
  };
}
