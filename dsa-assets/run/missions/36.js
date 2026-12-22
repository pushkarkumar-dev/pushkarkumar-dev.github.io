export default {
  tempt: 'If no number comes twice in a row or in a column, the board is fine. Drop the check of the boxes.',
  swap: [[` || !seen.add(v + " box" + (r/3) + (c/3))`, '']],
  breaks: [[['1........', '.1.......', '.........', '.........', '.........', '.........', '.........', '.........', '.........']]],
  hint: 'Put the same number twice, in two places that share no row and no column.',
  why: 'Both numbers are in the same 3 by 3 box, but in different rows and columns. Without the box check nothing sees them.',
  legal: (board) => {
    if (board.length !== 9 || board.some((row) => row.length !== 9)) return 'The board needs 9 rows with 9 characters each.';
    return board.every((row) => /^[1-9.]+$/.test([...row].join(''))) || 'Use only the digits 1 to 9, and a dot for an empty cell.';
  },
};
