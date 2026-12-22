export default {
  tempt: 'Merge only while the first half still has a next node, because the new node has to go in front of it.',
  swap: [['ListNode first = head; second = prev;\nwhile (second != null) {', 'ListNode first = head; second = prev;\nwhile (second != null && first.next != null) {']],
  breaks: [[[1, 2]], [[1, 2, 3, 4]]],
  hint: 'Count the nodes in the example, then count the nodes in each half.',
  why: 'With an even number of nodes both halves have the same length. The loop stops one round early and one node is lost.',
  legal: (head) => {
    if (!head.length || head.length > 10) return 'Use a list of 1 to 10 nodes.';
    return head.every((x) => Number.isInteger(x) && Math.abs(x) <= 1000) || 'Use whole numbers from -1000 to 1000.';
  },
};
