export default {
  tempt: 'When reversing a row, stop when l and r stand next to each other. Nothing is left between them.',
  swap: [['while(l<r)', 'while(l+1<r)']],
  breaks: [[[[1, 2], [3, 4]]]],
  hint: 'Try a matrix of another size.',
  why: 'With an even number of columns, l and r end up side by side. That middle pair still has to trade places, but the loop stops before it.',
  legal: (matrix) => {
    const n = matrix.length;
    if (!n || n > 5) return 'Use 1 to 5 rows.';
    if (!matrix.every((row) => Array.isArray(row) && row.length === n)) return 'The matrix must be square: as many columns as rows.';
    return matrix.flat().every((x) => Number.isInteger(x) && Math.abs(x) <= 1000) || 'Use whole numbers from -1000 to 1000.';
  },
};
