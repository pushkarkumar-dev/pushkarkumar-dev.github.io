export default {
  tempt: 'Put every letter of t in need with a 1. The window is good when it has each of those letters.',
  swap: [['need.merge(c, 1, Integer::sum);', 'need.put(c, 1);']],
  breaks: [['AA', 'AA'], ['ABA', 'AA']],
  hint: 'In the example, all the letters of t are different.',
  why: 't has the same letter more than once, but need only asks for one. So the window gets too short.',
  legal: (s, t) => {
    if (!/^[A-Za-z]+$/.test(s) || !/^[A-Za-z]+$/.test(t)) return 'Use letters only.';
    return (s.length <= 14 && t.length <= 14) || 'Use at most 14 letters in each word.';
  },
};
