export default {
  tempt: 'If there is no cycle, fast runs off the end of the list. So it is enough to check that fast is null.',
  swap: [['if (fast==null || fast.next==null) return null;', 'if (fast==null) return null;']],
  breaks: [[{ list: [5], cycle: -1 }]],
  hint: 'Take the cycle away, then try lists of different lengths.',
  why: 'With an odd number of nodes and no cycle, fast stops on the last node, not on null. The code goes on as if the two pointers had met there.',
  legal: (head) => {
    const { list, cycle } = head ?? {};
    if (!Array.isArray(list) || list.length > 10) return 'Use a list of at most 10 nodes.';
    if (!list.every((x) => Number.isInteger(x) && Math.abs(x) <= 1000)) return 'Use whole numbers from -1000 to 1000.';
    return (Number.isInteger(cycle) && cycle >= -1 && cycle < list.length) || 'cycle must be the position of a node, counted from 0, or -1 for no cycle.';
  },
};
