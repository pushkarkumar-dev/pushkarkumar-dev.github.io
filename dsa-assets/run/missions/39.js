export default {
  tempt: 'After taking a number, go on with the next one: call bt with i + 1, so the search always moves forward.',
  swap: [['bt(i, curr, total + candidates[i]);', 'bt(i + 1, curr, total + candidates[i]);']],
  breaks: [[[2], 4], [[2, 3], 7]],
  hint: 'Read the rule again: how many times may one number be used?',
  why: 'A number may be used again, so the next call must start at i. With i + 1 each number is used at most once.',
  legal: (candidates, target) => {
    if (!candidates.length || candidates.length > 6) return 'Use 1 to 6 candidates.';
    if (!candidates.every((x) => Number.isInteger(x) && x >= 2 && x <= 40)) return 'Candidates must be whole numbers from 2 to 40.';
    if (new Set(candidates).size !== candidates.length) return 'All candidates must be different.';
    return (Number.isInteger(target) && target >= 1 && target <= 20) || 'The target must be from 1 to 20.';
  },
};
