export default {
  tempt: 'One round adds the bits, and two more rounds take care of the carry. Three rounds are enough.',
  swap: [['while(b!=0)', 'for(int i=0;i<3;i++)']],
  breaks: [[1, 7]],
  hint: 'Make a carry travel as far as it can.',
  why: 'Every round moves the carry only one place to the left. For 1 + 7 that takes four rounds. After three, the last carry is still in b.',
  legal: (a, b) => ([a, b].every((x) => Number.isInteger(x) && Math.abs(x) <= 1000000) || 'Use whole numbers from -1000000 to 1000000.'),
};
