export default {
  tempt: 'Two digits make a letter when the number is at most 26, so that is the only test a pair needs.',
  swap: [['if(two>=10&&two<=26)', 'if(two<=26)']],
  breaks: [['101'], ['01']],
  hint: 'Which digit is not a letter on its own?',
  why: 'A pair that starts with 0, such as 01, is a number below 26, so the shortcut counts it. But no letter starts with 0.',
  legal: (s) => {
    if (!/^[0-9]*$/.test(s)) return 'Use digits only.';
    return (s.length >= 1 && s.length <= 10) || 'Use 1 to 10 digits.';
  },
};
