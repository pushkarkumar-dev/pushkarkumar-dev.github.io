export default {
  tempt: 'From the right you see the right child. Add the left child to the queue only when there is no right child.',
  swap: [['if (last.left != null) q.add(last.left);', 'if (last.left != null && last.right == null) q.add(last.left);']],
  breaks: [[[1, 2, 3, 4]]],
  hint: 'What if one side of the tree is longer than the other?',
  why: 'The left side can reach deeper than the right side. On those levels a node from the left side is the last one, and the shortcut never put it in the queue.',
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
