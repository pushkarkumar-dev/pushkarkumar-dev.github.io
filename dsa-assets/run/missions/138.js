export default {
  tempt: 'A list starts with a node, so copy that node first and check for the end after it. A do while loop does that.',
  swap: [['while (cur != null) { map.put(cur, new Node(cur.val)); cur = cur.next; }', 'do { map.put(cur, new Node(cur.val)); cur = cur.next; } while (cur != null);']],
  breaks: [[null]],
  hint: 'What is the shortest list you can give it?',
  why: 'An empty list has no first node, so head is null. The loop reads cur.val before it checks for null, and the code stops there.',
  legal: (head) => {
    if (head === null) return true;
    const { list, random } = head;
    if (!Array.isArray(list) || !Array.isArray(random)) return 'Give a list and its random pointers.';
    if (!list.length) return 'Write null for an empty list.';
    if (list.length > 8) return 'Use at most 8 nodes.';
    if (!list.every((x) => Number.isInteger(x) && Math.abs(x) <= 1000)) return 'Use whole numbers from -1000 to 1000.';
    if (list.length !== random.length) return 'Every node needs one random pointer, or null.';
    return random.every((x) => x === null || (Number.isInteger(x) && x >= 0 && x < list.length)) || 'A random pointer must be null or the position of a node, counted from 0.';
  },
};
