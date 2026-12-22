export default {
  tempt: 'Levels with one node read the same both ways, so skip them. The first wider level goes right to left, then they take turns.',
  swap: [
    ['boolean leftToRight=true;', 'boolean leftToRight=false;'],
    ['if (!leftToRight) Collections.reverse(level);\n    res.add(level); leftToRight=!leftToRight;', 'if (sz>1 && !leftToRight) Collections.reverse(level);\n    res.add(level); if (sz>1) leftToRight=!leftToRight;'],
  ],
  breaks: [[[1, 2, null, 3, 4]]],
  hint: 'Make a tree that stays narrow for more than one level.',
  why: 'The direction depends on the depth. A skipped level does not flip leftToRight, so the wider level below it is turned the wrong way.',
  legal: (root) => {
    if (root.length > 15) return 'Use 15 entries or fewer.';
    if (!root.every((x) => x === null || (Number.isInteger(x) && Math.abs(x) <= 100))) return 'Use whole numbers from -100 to 100, or null.';
    let open = 1;
    for (const x of root) {
      if (open === 0) return 'Every number needs a parent above it.';
      open += x === null ? -1 : 1;
    }
    return true;
  },
};
