export default {
  tempt: 'Search both sides first. Only when they find nothing, check whether this node is p or q itself.',
  swap: [
    ['if (root==null||root==p||root==q) return root;', 'if (root==null) return null;'],
    ['(left!=null ? left : right)', '(left!=null ? left : right!=null ? right : root==p||root==q ? root : null)'],
  ],
  breaks: [[[1, 2], { find: 1 }, { find: 2 }]],
  hint: 'p and q do not have to be on different branches.',
  why: 'When one of them sits above the other, the lower one is found first and passed all the way up. A node also counts as its own ancestor.',
  legal: (root, p, q) => {
    if (!Array.isArray(root) || !root.length || root[0] === null) return 'The tree needs at least two nodes.';
    if (root.length > 15) return 'Keep the tree small, at most 15 places.';
    let places = 1;
    for (const x of root) {
      if (x === null) { places--; continue; }
      if (!Number.isInteger(x) || Math.abs(x) > 999) return 'Use small whole numbers, or null for an empty place.';
      if (places < 1) return 'Every value needs a parent above it.';
      places++;
    }
    const vals = root.filter((x) => x !== null);
    if (new Set(vals).size !== vals.length) return 'Use every value only once.';
    if (!vals.includes(p?.find) || !vals.includes(q?.find)) return 'p and q must both be in the tree.';
    return p.find !== q.find || 'p and q must be two different nodes.';
  },
};
