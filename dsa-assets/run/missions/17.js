export default {
  tempt: 'Leave out the first line. The recursion stops by itself when there are no digits left.',
  swap: [['if (digits.isEmpty()) return new ArrayList<>();\n', '']],
  breaks: [['']],
  hint: 'What is the shortest input you can type?',
  why: 'With no digits, bt(0) is at the end at once and adds an empty text to res. No digits should give an empty list.',
  legal: (digits) => (/^[2-9]{0,4}$/.test(digits) || 'Use only the digits 2 to 9, four at most.'),
};
