export default {
  tempt: 'If search can follow every letter down from the root, the word is in the trie. No need to look at end.',
  swap: [['return cur.end;', 'return true;']],
  breaks: ['insert("car"); return search("ca");'],
  hint: 'Return a search. Which words can be followed, but were never inserted?',
  why: 'The letters are there because a longer word passes through them. Only end says that a word stops at this node.',
  legal: (script) => [...script.matchAll(/"([^"]*)"/g)].every((w) => /^[a-z]+$/.test(w[1])) || 'Words need one or more letters from a to z.',
};
