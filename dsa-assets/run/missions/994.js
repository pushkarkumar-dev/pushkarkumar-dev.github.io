export default {
  tempt: 'Put the first rotten orange in the queue. The rot spreads from there to all the others.',
  swap: [
    ['if (grid[r][c]==2) q.add(new int[]{r,c});', 'if (grid[r][c]==2 && q.isEmpty()) q.add(new int[]{r,c});'],
  ],
  breaks: [[[[2, 1, 1, 2]]]],
  hint: 'Count the rotten oranges in the example.',
  why: 'All rotten oranges spread at the same time. From only one of them the rot takes too long, or never gets there.',
  legal: (grid) => {
    if (!grid.length || !grid.every((r) => Array.isArray(r) && r.length)) return 'The grid needs at least one row, and every row a cell.';
    if (grid.some((r) => r.length !== grid[0].length)) return 'All rows must have the same length.';
    if (grid.length > 6 || grid[0].length > 6) return 'Use at most 6 rows and 6 columns.';
    return grid.flat().every((x) => x === 0 || x === 1 || x === 2) || 'Use only 0 (empty), 1 (fresh) and 2 (rotten).';
  },
};
