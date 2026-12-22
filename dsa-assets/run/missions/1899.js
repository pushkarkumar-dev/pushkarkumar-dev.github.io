export default {
  tempt: 'Each target number only has to show up in its own place in some triplet. Then merging gives the target.',
  swap: [['    if(t[0]>target[0]||t[1]>target[1]||t[2]>target[2]) continue;\n', '']],
  breaks: [[[[1, 2, 1], [2, 1, 1]], [1, 1, 1]]],
  hint: 'Look at the other numbers in a triplet that has a match.',
  why: 'Merging keeps the larger number. A triplet with one number above the target can never be used, even when its other numbers match.',
  legal: (triplets, target) => {
    const ok = (t) => Array.isArray(t) && t.length === 3 && t.every((x) => Number.isInteger(x) && x >= 1 && x <= 99);
    if (!triplets.length || triplets.length > 8) return 'Use 1 to 8 triplets.';
    if (!triplets.every(ok)) return 'Each triplet needs three whole numbers from 1 to 99.';
    return ok(target) || 'The target needs three whole numbers from 1 to 99.';
  },
};
