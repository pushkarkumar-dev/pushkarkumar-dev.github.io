export default {
  tempt: 'Two numbers come off the stack for each operator. The first one off is a, the second one is b.',
  swap: [['long b = stack.pop(), a = stack.pop();', 'long a = stack.pop(), b = stack.pop();']],
  breaks: [[['4', '3', '-']], [['6', '3', '/']]],
  hint: 'Does it matter which number comes first? It depends on the operator.',
  why: 'The number pushed last comes off first, so a and b change places. Adding and multiplying hide the mistake, taking away and dividing show it.',
  legal: (tokens) => {
    if (!Array.isArray(tokens) || !tokens.length || tokens.length > 11) return 'Use 1 to 11 tokens.';
    const st = [];
    for (const t of tokens) {
      if (typeof t !== 'string' || !/^(-?\d{1,3}|[-+*/])$/.test(t)) return 'Each token is a small whole number or one of + - * /, in quotes.';
      if (!/^[-+*/]$/.test(t)) { st.push(Number(t)); continue; }
      if (st.length < 2) return 'Every operator needs two numbers before it.';
      const b = st.pop(), a = st.pop();
      if (t === '/' && b === 0) return 'Do not divide by zero.';
      const v = t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : Math.trunc(a / b);
      if (Math.abs(v) > 1e6) return 'Keep the numbers small.';
      st.push(v);
    }
    return st.length === 1 || 'One number must be left at the end, so use one operator less than there are numbers.';
  },
};
