export default {
  tempt: 'A cell in the first column has nothing on its left, so each row starts fresh with the number in that cell.',
  swap: [['if (c==0) dp[c]+=grid[r][c];', 'if (c==0) dp[c]=grid[r][c];']],
  breaks: [[[[1], [1]]], [[[1, 9], [1, 1]]]],
  hint: 'Make the cheapest path go down the left side.',
  why: 'A path down the first column also pays for the cells above. The shortcut forgets them each time a new row starts.',
  legal: (grid) => {
    if (grid.length < 1 || grid.length > 5) return 'Use 1 to 5 rows.';
    if (grid[0].length < 1 || grid[0].length > 5) return 'Use 1 to 5 columns.';
    if (!grid.every((row) => row.length === grid[0].length)) return 'Give every row the same length.';
    return grid.flat().every((x) => x >= 0 && x <= 100) || 'Keep the numbers from 0 to 100.';
  },
};
