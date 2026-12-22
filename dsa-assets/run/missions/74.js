export default {
  tempt: 'To find the row of cell m, divide m by the number of rows. The column is m % cols.',
  swap: [[', cols = matrix[0].length;', ', rows = matrix.length, cols = matrix[0].length;'], ['matrix[m / cols]', 'matrix[m / rows]']],
  breaks: [[[[1, 2], [3, 4], [5, 6]], 5]],
  hint: 'Would a square matrix show the mistake? Try other shapes.',
  why: 'A row is full after cols cells, not after rows cells. So m / rows goes to the next row too early or too late, unless the matrix is square.',
  legal: (matrix, target) => {
    if (!matrix.length || !matrix[0].length) return 'The matrix needs at least one number.';
    if (matrix.length > 5 || matrix[0].length > 5) return 'Use at most 5 rows and 5 columns.';
    if (matrix.some((r) => r.length !== matrix[0].length)) return 'Every row must have the same length.';
    if (matrix.some((r) => r.some((x, i) => i && x < r[i - 1]))) return 'Keep every row sorted.';
    return matrix.every((r, i) => !i || r[0] > matrix[i - 1].at(-1)) || 'Every row must start above the last number of the row before.';
  },
};
