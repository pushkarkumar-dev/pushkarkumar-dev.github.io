export default {
  tempt: 'A number to the power 1 is the number itself. So we can stop one step earlier: if n is 1 or less, return x.',
  swap: [['if(n==0) return 1;', 'if(n<=1) return x;']],
  breaks: ['return myPow(5, 0);'],
  hint: 'Which power is even smaller than 1, but not negative?',
  why: 'Any number to the power 0 is 1. The shortcut stops there too, but it returns x.',
};
