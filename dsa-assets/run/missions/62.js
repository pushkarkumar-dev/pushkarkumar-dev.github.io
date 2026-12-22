export default {
  tempt: 'The second row is always 1, 2, 3, 4 and so on. Fill dp with that and start the loop one row later.',
  swap: [
    ['Arrays.fill(dp,1);', 'for(int c=0;c<n;c++) dp[c]=c+1;'],
    ['for(int r=1;r<m;r++)', 'for(int r=2;r<m;r++)'],
  ],
  breaks: [[1, 2], [1, 3]],
  hint: 'How many rows must the grid have for the shortcut to work?',
  why: 'A grid with one row has only one path, straight to the right. The shortcut answers for a second row that is not there.',
  legal: (m, n) => (m >= 1 && m <= 10 && n >= 1 && n <= 10) || 'Keep m and n from 1 to 10.',
};
