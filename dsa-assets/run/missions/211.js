export default {
  tempt: 'A dot matches any letter, so go down into the first child that exists and return what it finds.',
  swap: [['if (child!=null && dfs(w,i+1,child)) return true; return false;', 'if (child!=null) return dfs(w,i+1,child); return false;']],
  breaks: ['addWord("ax"); addWord("by"); return search(".y");'],
  hint: 'Add words that differ after the first letter, then put a dot in the search.',
  why: 'The loop returns after the first child, even when that child finds nothing. The word is under a later child, which is never tried.',
  legal: (script) => {
    if (![...script.matchAll(/addWord\(\s*"([^"]*)"/g)].every((w) => /^[a-z]+$/.test(w[1]))) return 'Added words need one or more letters from a to z.';
    return [...script.matchAll(/search\(\s*"([^"]*)"/g)].every((w) => /^[a-z.]+$/.test(w[1])) || 'Search for letters from a to z and dots only.';
  },
};
