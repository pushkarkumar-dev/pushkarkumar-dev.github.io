export default {
  tempt: 'Each level is twice as long as the one above: 1, 2, 4, 8. Take that many nodes, or fewer if the queue runs empty.',
  swap: [
    ['q.add(root);\n', 'q.add(root);\nint size = 1;\n'],
    ['for (int i = q.size(); i > 0; i--)', 'for (int i = size; i > 0 && !q.isEmpty(); i--)'],
    ['    res.add(level);\n', '    res.add(level);\n    size *= 2;\n'],
  ],
  breaks: [[[1, 2, null, 3]], [[1, null, 2, 3]]],
  hint: 'Try a tree with a gap in it, and something below the gap.',
  why: 'A missing node makes the level shorter than planned, so the loop also takes nodes of the next level. The size of the queue is the real count.',
  legal: (root) => {
    if (!Array.isArray(root)) return 'Write the tree as a list.';
    if (root.length > 15) return 'Keep the tree small, at most 15 places.';
    let places = 1;
    for (const x of root) {
      if (x === null) { places--; continue; }
      if (!Number.isInteger(x) || Math.abs(x) > 999) return 'Use small whole numbers, or null for an empty place.';
      if (places < 1) return 'Every value needs a parent above it.';
      places++;
    }
    return true;
  },
};
