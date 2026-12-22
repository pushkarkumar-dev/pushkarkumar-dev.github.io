export default {
  tempt: 'Only an O on the border is safe. Mark the border cells, then turn every other O into X.',
  swap: [
    ['    dfs(r+1,c); dfs(r-1,c); dfs(r,c+1); dfs(r,c-1);\n', ''],
  ],
  breaks: [[['XOX', 'XOX', 'XXX']]],
  hint: 'Put an O on the border and look at what touches it.',
  why: 'An O that is joined to a border O is safe too. Without the walk inward it gets no mark and turns into X.',
  legal: (board) => {
    const rows = board.map((r) => (typeof r === 'string' || Array.isArray(r) ? [...r] : []));
    if (!rows.length || !rows[0].length) return 'The board needs at least one cell.';
    if (rows.some((r) => r.length !== rows[0].length)) return 'All rows must have the same length.';
    if (rows.length > 6 || rows[0].length > 6) return 'Use at most 6 rows and 6 columns.';
    return rows.every((r) => r.every((x) => x === 'X' || x === 'O')) || 'Use only the capital letters X and O.';
  },
};
