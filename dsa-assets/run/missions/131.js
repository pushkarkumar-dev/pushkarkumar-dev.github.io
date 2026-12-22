export default {
  tempt: 'If sub is not a palindrome, adding more letters to it will not help. Stop the loop there.',
  swap: [['        if (isPal(sub)) { curr.add(sub); bt(end, curr); curr.remove(curr.size()-1); }', '        if (!isPal(sub)) break;\n        curr.add(sub); bt(end, curr); curr.remove(curr.size()-1);']],
  breaks: [['aba']],
  hint: 'Find a palindrome whose first two letters are different.',
  why: 'ab is not a palindrome, but aba is. A longer piece can become a palindrome again, so the loop must go on to the end.',
  legal: (s) => /^[a-z]{1,8}$/.test(s) || 'Use 1 to 8 small letters.',
};
