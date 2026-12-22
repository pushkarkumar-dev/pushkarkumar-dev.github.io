export default {
  tempt: 'To enter a cell you wait until the water reaches its height, so the new time nd is the height of that cell.',
  swap: [['int nd=Math.max(d,grid[nr][nc]);', 'int nd=grid[nr][nc];']],
  breaks: [[[[0, 2], [3, 1]]]],
  hint: 'Make the last cell lower than the cells before it.',
  why: 'nd forgets how long you have waited so far. Going from a high cell to a low one would turn the time back, so nd must also keep d.',
  legal: (grid) => {
    if (grid.length < 1 || grid.length > 4) return 'Use 1 to 4 rows.';
    if (!grid.every((r) => Array.isArray(r) && r.length === grid.length)) return 'The grid must be a square, with as many columns as rows.';
    return grid.every((r) => r.every((x) => Number.isInteger(x) && x >= 0 && x <= 99)) || 'Every height must be from 0 to 99.';
  },
};
