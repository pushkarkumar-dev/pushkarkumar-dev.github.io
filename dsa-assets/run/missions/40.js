export default {
  tempt: 'bt gets i + 1, so each place in the list is used at most once. No combination can come twice: drop the check for copies.',
  swap: [['        if (i>start && candidates[i]==candidates[i-1]) continue;\n', '']],
  breaks: [[[2, 2], 2], [[1, 1, 2], 3]],
  hint: 'Look for a combination that needs only one of two equal numbers.',
  why: 'Two equal numbers sit in different places. Each one starts its own branch, and both branches give the same combination.',
  legal: (candidates, target) => {
    if (!candidates.length || candidates.length > 8) return 'Use 1 to 8 candidates.';
    if (!candidates.every((x) => Number.isInteger(x) && x >= 1 && x <= 50)) return 'Candidates must be whole numbers from 1 to 50.';
    return (Number.isInteger(target) && target >= 1 && target <= 30) || 'The target must be from 1 to 30.';
  },
};
