export default {
  tempt: 'The length comes first and the # comes right after it, so the # is always at i + 1. No need to search for it.',
  swap: [["int j = s.indexOf('#', i);", 'int j = i + 1;']],
  breaks: ['return decode(encode(List.of("0000000000")));'],
  hint: 'Write List.of("...") in place of strs, and try one longer word.',
  why: 'A word of 10 characters gets 10# in front. The length has two digits, so the # is at i + 2, and the code reads only the first digit.',
};
