export default {
  tempt: 'Write 0 for a missing child in place of null. The text gets shorter, and both methods agree on the mark.',
  swap: [
    ['sb.append("null,")', 'sb.append("0,")'],
    ['if(vals[0].equals("null"))', 'if(vals[0].equals("0"))'],
    ['if (!vals[i].equals("null")){ n.left', 'if (!vals[i].equals("0")){ n.left'],
    ['if (!vals[i].equals("null")){ n.right', 'if (!vals[i].equals("0")){ n.right'],
  ],
  breaks: ['tree.left.val = 0; return deserialize(serialize(tree));'],
  hint: 'Change a node before the return, such as tree.left.val = 7; and look at the mark.',
  why: 'A real 0 looks like a missing child, so deserialize drops that node and reads the rest in the wrong place. The mark must be something no node can hold.',
};
