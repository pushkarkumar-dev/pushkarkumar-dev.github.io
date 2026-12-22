export default {
  tempt: 'Add up the letter codes of the word and use the sum as the key. The order of the letters does not change a sum.',
  swap: [
    ['char[] arr = s.toCharArray(); Arrays.sort(arr);', 'int sum = 0; for (char c : s.toCharArray()) sum += c;'],
    ['new String(arr)', '"" + sum'],
  ],
  breaks: [[['ad', 'bc']]],
  hint: 'Make one letter bigger and another letter smaller.',
  why: 'Different letters can have the same sum: a + d is equal to b + c. The key must hold the letters themselves, not only their total.',
  legal: (strs) => {
    if (strs.length < 1 || strs.length > 10) return 'Use 1 to 10 words.';
    if (!strs.every((s) => /^[a-z]*$/.test(s))) return 'Use only the letters a to z.';
    return strs.every((s) => s.length <= 8) || 'Use at most 8 letters in a word.';
  },
};
