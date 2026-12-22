export default {
  tempt: 'If the first row has a zero, clear that row first. After that, clear the columns that are marked.',
  swap: [
    ['if(r0) Arrays.fill(matrix[0],0);\n', ''],
    ['for(int c=1;c<matrix[0].length;c++) if(matrix[0][c]==0) for(', 'if(r0) Arrays.fill(matrix[0],0);\nfor(int c=1;c<matrix[0].length;c++) if(matrix[0][c]==0) for('],
  ],
  breaks: [[[[0, 1], [1, 1]]]],
  hint: 'Move the zero to a different row.',
  why: 'The first row holds the marks for the columns. Clearing it first puts a 0 above every column, so columns with no zero are cleared too.',
  legal: (matrix) => {
    if (!matrix.length || !matrix[0].length) return 'The matrix needs at least one cell.';
    if (matrix.some((r) => r.length !== matrix[0].length)) return 'Every row must have the same length.';
    if (matrix.length > 6 || matrix[0].length > 6) return 'Use at most 6 rows and 6 columns.';
    return matrix.flat().every((x) => Number.isInteger(x) && Math.abs(x) < 100) || 'Use whole numbers from -99 to 99.';
  },
};
