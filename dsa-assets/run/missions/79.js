export default {
  tempt: 'If the search from a cell fails, that cell is no use any more. Leave the # there and save time.',
  swap: [['    board[r][c] = tmp;\n', '']],
  breaks: [[['BAA'], 'AAB'], [['ABCE', 'SFCS', 'ADEE'], 'EED']],
  hint: 'A cell of a failed try can still be needed by a later try.',
  why: 'The first try fails but leaves # on cells of the real path. When a later try needs those cells, they are blocked.',
  legal: (board, word) => {
    if (!board.length || board.length > 5 || !board[0].length || board[0].length > 5) return 'Use 1 to 5 rows with 1 to 5 letters each.';
    if (board.some((row) => row.length !== board[0].length)) return 'All rows must have the same length.';
    if (!board.every((row) => /^[A-Za-z]+$/.test([...row].join('')))) return 'Use only letters on the board.';
    return /^[A-Za-z]{1,6}$/.test(word) || 'The word needs 1 to 6 letters.';
  },
};
