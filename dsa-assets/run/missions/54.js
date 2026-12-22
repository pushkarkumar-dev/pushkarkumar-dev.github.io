export default {
  tempt: 'One check after the right side is enough. If the bottom row is fine, the left side needs no check of its own.',
  swap: [['if(left<=right){ for(int r=bottom;r>=top;r--) res.add(matrix[r][left]); left++; }', 'for(int r=bottom;r>=top;r--) res.add(matrix[r][left]); left++;']],
  breaks: [[[[1], [2], [3]]]],
  hint: 'Try a matrix with a very different shape.',
  why: 'When one column is left, the right side has already read it. Without the check, the left side reads the same column again.',
  legal: (matrix) => {
    if (!matrix.length || matrix.length > 6) return 'Use 1 to 6 rows.';
    if (!matrix.every((row) => Array.isArray(row) && row.length && row.length <= 6)) return 'Each row needs 1 to 6 numbers.';
    if (!matrix.every((row) => row.length === matrix[0].length)) return 'All rows must have the same length.';
    return matrix.flat().every((x) => Number.isInteger(x) && Math.abs(x) <= 100) || 'Use whole numbers from -100 to 100.';
  },
};
