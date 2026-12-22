export default {
  tempt: 'Every palindrome has a letter in the middle, so start at each letter and grow to both sides.',
  swap: [['expand(i,i); expand(i,i+1);', 'expand(i,i);']],
  breaks: [['aa'], ['abba']],
  hint: 'Does every palindrome really have one middle letter?',
  why: 'A palindrome with an even length has its middle between two letters. expand(i,i) never starts there, so it is missed.',
  legal: (s) => (typeof s === 'string' && /^[a-zA-Z0-9]{1,12}$/.test(s)) || 'Use 1 to 12 letters or digits, without spaces.',
};
