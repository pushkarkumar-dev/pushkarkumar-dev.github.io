export default {
  tempt: 'The digit in front of a bracket says how often to repeat. When you see a digit, store it in k.',
  swap: [["k=k*10+(c-'0');", "k=c-'0';"]],
  breaks: [['12[a]'], ['10[ab]']],
  hint: 'Ask for many more copies than the example does.',
  why: 'Each new digit replaces the one before it, so 12 becomes 2. The old k must be kept too: ten times k, plus the new digit.',
  legal: (s) => {
    if (typeof s !== 'string' || !s.length || s.length > 30) return 'Use 1 to 30 characters.';
    if (!/^[a-z0-9[\]]+$/.test(s)) return 'Use only small letters, digits and square brackets.';
    for (let m; (m = /([1-9]\d*)\[([a-z]+)\]/.exec(s));) {
      if (m[1].length > 2 || s.length + m[1] * m[2].length > 100) return 'Keep the decoded text short, under 100 letters.';
      s = s.slice(0, m.index) + m[2].repeat(m[1]) + s.slice(m.index + m[0].length);
    }
    return /^[a-z]+$/.test(s) || 'Write every repeat as a number and then letters in brackets, like 3[ab].';
  },
};
