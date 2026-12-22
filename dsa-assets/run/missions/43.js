export default {
  tempt: 'The result can start with zeros. Skip the zeros in front and return all the digits that are left.',
  swap: [['return sb.length()==0?"0":sb.toString();', 'return sb.toString();']],
  breaks: [['0', '7']],
  hint: 'What if the zeros in front are the whole result?',
  why: 'Every digit in res is 0, so all of them are skipped. sb stays empty, but the answer must be "0".',
  legal: (num1, num2) => {
    for (const [name, s] of [['num1', num1], ['num2', num2]]) {
      if (!/^[0-9]+$/.test(s)) return `Write ${name} with digits only.`;
      if (s.length > 1 && s[0] === '0') return `${name} must not start with a 0, unless it is 0.`;
      if (s.length > 6) return `Use at most 6 digits in ${name}.`;
    }
    return true;
  },
};
