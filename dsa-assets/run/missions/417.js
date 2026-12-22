export default {
  tempt: 'Water flows down, so when walking up from the sea, go only to cells that are higher than this one.',
  swap: [
    ['heights[nr][nc]>=heights[r][c]', 'heights[nr][nc]>heights[r][c]'],
  ],
  breaks: [[[[1, 1], [1, 1]]]],
  hint: 'All heights in the example are different.',
  why: 'Water also flows between cells of the same height. With > the walk stops at a flat step, so some cells are missed.',
  legal: (heights) => {
    if (!heights.length || !heights.every((r) => Array.isArray(r) && r.length)) return 'The grid needs at least one row, and every row a cell.';
    if (heights.some((r) => r.length !== heights[0].length)) return 'All rows must have the same length.';
    if (heights.length > 6 || heights[0].length > 6) return 'Use at most 6 rows and 6 columns.';
    return heights.flat().every((x) => Number.isInteger(x) && x >= 0 && x <= 99) || 'Use whole numbers from 0 to 99.';
  },
};
