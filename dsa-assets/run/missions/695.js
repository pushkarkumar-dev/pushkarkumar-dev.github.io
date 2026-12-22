export default {
  tempt: 'After counting a cell, set it back to 1. That way the grid looks the same at the end.',
  swap: [
    ['    return 1+dfs(grid,r+1,c)+dfs(grid,r-1,c)+dfs(grid,r,c+1)+dfs(grid,r,c-1);', '    int area=1+dfs(grid,r+1,c)+dfs(grid,r-1,c)+dfs(grid,r,c+1)+dfs(grid,r,c-1);\n    grid[r][c]=1;\n    return area;'],
  ],
  breaks: [[[[1, 1], [1, 1]]]],
  hint: 'The islands in the example are thin. Try a thicker one.',
  why: 'In a block or a ring, a cell can be reached in two ways. Its mark is gone by then, so it is counted again.',
  legal: (grid) => {
    if (!grid.length || !grid.every((r) => Array.isArray(r) && r.length)) return 'The grid needs at least one row, and every row a cell.';
    if (grid.some((r) => r.length !== grid[0].length)) return 'All rows must have the same length.';
    if (grid.length > 4 || grid[0].length > 4) return 'Use at most 4 rows and 4 columns.';
    if (!grid.flat().every((x) => x === 0 || x === 1)) return 'Use only 0 and 1 in the grid.';
    return grid.flat().filter((x) => x === 1).length <= 9 || 'Use at most nine cells with a 1.';
  },
};
