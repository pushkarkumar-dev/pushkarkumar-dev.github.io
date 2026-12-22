export default {
  tempt: 'We know the first two answers: 1 way for 1 stair and 2 ways for 2 stairs. Start with those and loop from stair 3.',
  swap: [
    ['int a=1, b=1;\nfor(int i=2;', 'int a=1, b=2;\nfor(int i=3;'],
    ['return n<=1?1:b;', 'return b;'],
  ],
  breaks: [[1]],
  hint: 'What does the shortcut return when the loop never runs?',
  why: 'With 1 stair the loop never runs, so b still holds 2, the answer for 2 stairs.',
  legal: (n) => (n >= 1 && n <= 30) || 'Use 1 to 30 stairs.',
};
