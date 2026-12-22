export default {
  tempt: 'Put every new number in small. When small has two more numbers than large, move its largest one over.',
  swap: [['    large.offer(small.poll());\n    if (large.size()>small.size()) small.offer(large.poll());', '    if (small.size()>large.size()+1) large.offer(small.poll());']],
  breaks: ['addNum(1); addNum(2); addNum(3); return findMedian();'],
  hint: 'Add a number that belongs in large, and ask for the median right away.',
  why: 'The new number goes into small and is never compared with large. So small can hold a number that is bigger than one in large.',
};
