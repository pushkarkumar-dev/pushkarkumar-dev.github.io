export default {
  tempt: 'The scan goes from top to bottom, so there is no need to look up. Down, right and left are enough.',
  swap: [
    ['dfs(grid,r+1,c); dfs(grid,r-1,c); dfs(grid,r,c+1);', 'dfs(grid,r+1,c); dfs(grid,r,c+1);'],
  ],
  breaks: [[['101', '111']]],
  hint: 'Can an island go down and later come back up?',
  why: 'An island can go down, across and then up again. Without the step up, that last part is counted as a new island.',
  legal: (grid) => {
    const rows = grid.map((r) => (typeof r === 'string' || Array.isArray(r) ? [...r].map(String) : []));
    if (!rows.length || !rows[0].length) return 'The grid needs at least one cell.';
    if (rows.some((r) => r.length !== rows[0].length)) return 'All rows must have the same length.';
    if (rows.length > 8 || rows[0].length > 8) return 'Use at most 8 rows and 8 columns.';
    return rows.every((r) => r.every((x) => x === '0' || x === '1')) || 'Use only 0 and 1 in the grid.';
  },
};
