export default {
  tempt: 'After the swaps the second node is in front. Save head.next at the start and return it at the end.',
  swap: [
    ['ListNode dummy=new ListNode(0,head), prev=dummy;', 'ListNode dummy=new ListNode(0,head), prev=dummy, front=head.next;'],
    ['return dummy.next;', 'return front;'],
  ],
  breaks: [[[1]]],
  hint: 'Does every node have a partner?',
  why: 'A single node has no partner and must stay in front, but its head.next is null. In an empty list there is no head to read next from at all.',
  legal: (head) => {
    if (head.length > 10) return 'Use a list of at most 10 nodes.';
    return head.every((x) => Number.isInteger(x) && x >= 0 && x <= 100) || 'Use whole numbers from 0 to 100.';
  },
};
