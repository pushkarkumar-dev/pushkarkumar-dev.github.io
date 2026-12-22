export default {
  tempt: 'When a word is complete, this path is done. Add the word to res and return.',
  swap: [['next.word=null; }', 'next.word=null; return; }']],
  breaks: [[['ab'], ['a', 'ab']]],
  hint: 'Look at the list of words. Can one word be on the way to another?',
  why: 'The return stops at the end of the short word. The longer word goes on from the same node in the trie, and it is never reached.',
  legal: (board, words) => {
    if (!board.every((r) => typeof r === 'string' || Array.isArray(r))) return 'Write each row of the board as letters, such as "oat".';
    if (!board.length || !board[0].length || board.length > 5 || board[0].length > 5) return 'Use a board of 1 to 5 rows and 1 to 5 columns.';
    if (!board.every((r) => r.length === board[0].length)) return 'Every row of the board must have the same length.';
    if (!board.every((r) => [...r].every((x) => /^[a-z]$/.test(x)))) return 'Use only letters from a to z on the board.';
    if (!words.length || words.length > 8) return 'Use 1 to 8 words.';
    if (!words.every((w) => /^[a-z]{1,10}$/.test(w))) return 'Each word needs 1 to 10 letters from a to z.';
    return new Set(words).size === words.length || 'Do not use the same word twice.';
  },
};
