export default {
  tempt: 'Use a stack in place of the queue. Every room still gets filled once, from a room next to it.',
  swap: [
    ['Queue<int[]> q=new LinkedList<>();', 'Stack<int[]> q=new Stack<>();'],
    ['q.poll()', 'q.pop()'],
  ],
  breaks: [[[[0, 2147483647, 2147483647, 0]]]],
  hint: 'In the example there is only one way to each room.',
  why: 'A stack follows one path to its end before it looks at near rooms. A room can get the longer distance, and it is never corrected.',
  legal: (rooms) => {
    if (!rooms.length || !rooms.every((r) => Array.isArray(r) && r.length)) return 'The grid needs at least one row, and every row a cell.';
    if (rooms.some((r) => r.length !== rooms[0].length)) return 'All rows must have the same length.';
    if (rooms.length > 6 || rooms[0].length > 6) return 'Use at most 6 rows and 6 columns.';
    return rooms.flat().every((x) => x === -1 || x === 0 || x === 2147483647) || 'Use only -1 (wall), 0 (gate) and 2147483647 (empty room).';
  },
};
