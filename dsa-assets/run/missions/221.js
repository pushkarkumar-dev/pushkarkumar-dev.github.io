export default {
  tempt: 'A square needs room above and room on the left. Checking those two cells is enough, so leave out the diagonal one.',
  swap: [['Math.min(dp[r-1][c],Math.min(dp[r][c-1],dp[r-1][c-1]))+1', 'Math.min(dp[r-1][c],dp[r][c-1])+1']],
  breaks: [[['01', '11']]],
  hint: 'Put a 0 in a corner of a square.',
  why: 'The cells above and on the left both say 1, but the corner between them is 0. Without dp[r-1][c-1] nobody looks at that corner.',
  legal: (matrix) => {
    if (matrix.length < 1 || matrix.length > 5 || !matrix.every((r) => r.length >= 1 && r.length <= 6)) return 'Use 1 to 5 rows with 1 to 6 cells each.';
    if (!matrix.every((r) => r.length === matrix[0].length)) return 'Every row must have the same length.';
    return matrix.every((r) => [...r].every((x) => x === '0' || x === '1')) || 'Every cell must be 0 or 1.';
  },
};
