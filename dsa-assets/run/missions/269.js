export default {
  tempt: 'If one word is the start of the other, no letters differ. That pair tells us nothing, so it needs no check.',
  swap: [['    if(a.length()>b.length()&&a.startsWith(b)) return "";\n', '']],
  breaks: [[['ab', 'a']]],
  hint: 'In a dictionary, which comes first: a short word or the same word with more letters?',
  why: 'The longer word stands before its own beginning, which no alphabet allows. No letters differ, so the code adds no rule and never sees the mistake.',
  legal: (words) => {
    if (words.length < 1 || words.length > 8) return 'Use 1 to 8 words.';
    if (!words.every((w) => /^[a-z]+$/.test(w))) return 'Every word needs one or more letters from a to z.';
    return words.every((w) => w.length <= 6) || 'Use at most 6 letters in a word.';
  },
};
