export default {
  tempt: 'The longest rising path must begin at the smallest number, so only start from the cells that hold it.',
  swap: [
    ['int res=0;\n', 'int res=0, low=matrix[0][0];\nfor(int[] row:matrix) for(int x:row) low=Math.min(low,x);\n'],
    ['res=Math.max(res,dfs(r,c));', 'if(matrix[r][c]==low) res=Math.max(res,dfs(r,c));'],
  ],
  breaks: [[[[1, 4, 3, 2]]]],
  hint: 'Put the smallest number next to a very big one.',
  why: 'From the smallest number the path may climb too fast and get stuck. A longer path can start at a bigger number, so every cell needs a try.',
  legal: (matrix) => {
    if (matrix.length < 1 || matrix.length > 4 || !matrix.every((r) => Array.isArray(r) && r.length >= 1 && r.length <= 5)) return 'Use 1 to 4 rows with 1 to 5 numbers each.';
    if (!matrix.every((r) => r.length === matrix[0].length)) return 'Every row must have the same length.';
    return matrix.every((r) => r.every((x) => Number.isInteger(x) && x >= 0 && x <= 1000)) || 'Every number must be from 0 to 1000.';
  },
};
