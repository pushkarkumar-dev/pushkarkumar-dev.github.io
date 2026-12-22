export default {
  tempt: 'Take a day off the stack when today is at least as warm as that day. Its wait is over.',
  swap: [['temperatures[i] > temperatures[stack.peek()]', 'temperatures[i] >= temperatures[stack.peek()]']],
  breaks: [[[70, 70]], [[70, 70, 71]]],
  hint: 'What if the weather stays the same for a while?',
  why: 'A day that is equally warm is not warmer. The shortcut takes the old day off the stack too early.',
  legal: (temperatures) => {
    if (!temperatures.length || temperatures.length > 10) return 'Use 1 to 10 temperatures.';
    return temperatures.every((t) => Number.isInteger(t) && t >= 30 && t <= 100) || 'Use whole numbers from 30 to 100.';
  },
};
