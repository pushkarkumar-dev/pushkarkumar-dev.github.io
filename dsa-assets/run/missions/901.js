export default {
  tempt: 'Take an earlier day off the stack when its price was lower than the price of today.',
  swap: [['stack.peek()[0] <= price', 'stack.peek()[0] < price']],
  breaks: ['next(5); return next(5);', 'next(7); next(5); return next(7);'],
  hint: 'What should happen on a quiet day, when the price does not move?',
  why: 'The span counts prices that are at most as high, so an equal price belongs in it. With < the equal day stays on the stack and stops the count.',
};
