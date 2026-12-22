export default {
  tempt: 'To get the next code, flip the bits 1, 2, 1, 4 in turn. After that, the same four flips start again.',
  swap: [
    ['for (int i=0;i<(1<<n);i++) res.add(i^(i>>1));', 'int[] flip={4,1,2,1};\nfor (int i=0;i<(1<<n);i++) res.add(i==0 ? 0 : res.get(i-1)^flip[i%4]);'],
  ],
  breaks: [[4]],
  hint: 'What happens when the codes need more bits than in the example?',
  why: 'Step 8 must flip the new bit 8. The shortcut flips 4 again, lands on 0 and repeats the first eight codes.',
  legal: (n) => (Number.isInteger(n) && n >= 1 && n <= 5) || 'Use a whole number from 1 to 5.',
};
