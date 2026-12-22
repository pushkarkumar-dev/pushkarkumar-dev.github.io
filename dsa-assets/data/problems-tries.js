// Tries — 3 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 208,
    "name": "Implement Trie (Prefix Tree)",
    "difficulty": "Medium",
    "pattern": "Tries",
    "trigger": [
      "prefix-based string operations: insert, search, startsWith",
      "need O(m) per operation where m = word length"
    ],
    "coreIdea": "Each node has an array ch of 26 children and an end flag. insert/search/startsWith walk the trie character by character, creating nodes as needed for insert.",
    "coreIdeaHinglish": "Har node me 26 children (ch) aur ek end flag. Insert me nodes banao. Search aur startsWith me walk karo, end flag batata hai word pura hai ya sirf prefix.",
    "approach": [
      "TrieNode: ch = array of 26 children, end = false",
      "insert: for each letter, make the child if it is null, step into it; set end = true on the last node",
      "search: walk the letters; a null child means false; after the last letter return cur.end",
      "startsWith: the same walk, but return true if it completes"
    ],
    "time": "O(m) per op",
    "space": "O(n·m) total",
    "pitfalls": [
      "search checks end after the last letter: a prefix is in the trie but isn't a complete word",
      "startsWith returns true as long as the walk doesn't hit a missing child",
      "c - 'a' only fits the letters a to z; a HashMap of children would take other characters too"
    ],
    "code": "class TrieNode { TrieNode[] ch = new TrieNode[26]; boolean end; }\nTrieNode root = new TrieNode();\n\nvoid insert(String word) {\n    TrieNode cur = root;\n    for (char c : word.toCharArray()) {\n        int i = c - 'a';\n        if (cur.ch[i] == null) cur.ch[i] = new TrieNode();\n        cur = cur.ch[i];\n    }\n    cur.end = true;\n}\nboolean search(String word) {\n    TrieNode cur = root;\n    for (char c : word.toCharArray()) {\n        int i = c - 'a';\n        if (cur.ch[i] == null) return false;\n        cur = cur.ch[i];\n    }\n    return cur.end;\n}\nboolean startsWith(String prefix) {\n    TrieNode cur = root;\n    for (char c : prefix.toCharArray()) {\n        int i = c - 'a';\n        if (cur.ch[i] == null) return false;\n        cur = cur.ch[i];\n    }\n    return true;\n}",
    "variants": [
      "Design Add and Search Words (LC 211)",
      "Word Search II (LC 212)"
    ],
    "summary": "Implement a prefix tree (trie) supporting insert, search, and startsWith."
  },
  {
    "id": 211,
    "name": "Design Add and Search Words Data Structure",
    "difficulty": "Medium",
    "pattern": "Tries",
    "trigger": [
      "word dictionary with wildcard '.' matching any single character",
      "trie + DFS for wildcard expansion"
    ],
    "coreIdea": "Trie for insert. Search uses DFS: for '.' try every child that exists; for a regular char, follow normally. Backtrack on dead ends.",
    "coreIdeaHinglish": "Insert normal trie. Search me DFS: '.' mila? Jitne children hain sab try karo. Normal char? Wahi path follow karo. Dead end? Backtrack.",
    "approach": [
      "addWord: for each letter, make the child if it is null, step into it; set end = true on the last node",
      "search: dfs(w, i, node) from the root; if i == w.length(), return node.end",
      "If the letter is '.', try every child that is not null: true as soon as one works, else false",
      "Else follow that letter's child; if it is null, return false"
    ],
    "time": "O(26^m) worst case, a search with all dots; O(m) without dots, and for addWord",
    "space": "O(n·m)",
    "pitfalls": [
      "DFS must backtrack: on '.', return true only when a child succeeds; when one fails, try the next",
      "'.' goes to every child that exists: skip the null ones, or dfs gets a null node",
      "Check end after the last letter, not at the '.' itself"
    ],
    "code": "class TrieNode { TrieNode[] ch = new TrieNode[26]; boolean end; }\nTrieNode root = new TrieNode();\n\nvoid addWord(String word) {\n    TrieNode cur = root;\n    for (char c : word.toCharArray()) { int i=c-'a'; if(cur.ch[i]==null) cur.ch[i]=new TrieNode(); cur=cur.ch[i]; }\n    cur.end = true;\n}\nboolean search(String word) { return dfs(word, 0, root); }\nboolean dfs(String w, int i, TrieNode node) {\n    if (i == w.length()) return node.end;\n    char c = w.charAt(i);\n    if (c == '.') { for (TrieNode child : node.ch) if (child!=null && dfs(w,i+1,child)) return true; return false; }\n    if (node.ch[c-'a'] == null) return false;\n    return dfs(w, i+1, node.ch[c-'a']);\n}",
    "variants": [
      "Implement Trie (LC 208)",
      "Word Search II (LC 212)"
    ],
    "summary": "Design a word dictionary that supports adding words and searching with '.' as a wildcard for any letter."
  },
  {
    "id": 212,
    "name": "Word Search II",
    "difficulty": "Hard",
    "pattern": "Tries",
    "trigger": [
      "find all words from a list that exist in a 2D board (connected cells)",
      "trie + backtracking DFS — prune dead branches early"
    ],
    "coreIdea": "Build a trie from words. DFS the board, traversing the trie simultaneously. When a board path reaches a trie word end, record it. Prune: if no trie child for current cell, stop.",
    "coreIdeaHinglish": "Saare words ek trie me daal do. Board pe DFS karo aur trie me simultaneously chalo. Trie me path nahi? Prune karo. Node me word likha hai? Word mil gaya.",
    "approach": [
      "Build the trie; the last node of each word stores the word itself",
      "dfs(board, r, c, node) from every cell: stop outside the board, on '#', or if node has no child for this letter",
      "next = that child; if next.word is not null, add it to res and set it to null",
      "Mark the cell '#', go in 4 directions with next, then restore the letter"
    ],
    "time": "O(W + M·N·4·3^(L-1)), W = letters in all words, L = longest word",
    "space": "O(total word chars)",
    "pitfalls": [
      "Set next.word = null after adding it to res, or a word that is on the board twice is added twice",
      "Mark visited cells in-place with '#' — restore after DFS returns",
      "Test for '#' before using ch - 'a' as an index: for '#' it is -62, out of bounds"
    ],
    "code": "class TrieNode { TrieNode[] ch=new TrieNode[26]; String word; }\nTrieNode root = new TrieNode();\nfor (String w : words) {\n    TrieNode cur = root;\n    for (char c : w.toCharArray()) {\n        if (cur.ch[c-'a']==null) cur.ch[c-'a']=new TrieNode();\n        cur = cur.ch[c-'a'];\n    }\n    cur.word = w;\n}\nList<String> res = new ArrayList<>();\nvoid dfs(char[][] board, int r, int c, TrieNode node) {\n    if (r<0||r>=board.length||c<0||c>=board[0].length||board[r][c]=='#') return;\n    char ch = board[r][c];\n    TrieNode next = node.ch[ch-'a'];\n    if (next==null) return;\n    if (next.word!=null) { res.add(next.word); next.word=null; }\n    board[r][c]='#';\n    dfs(board,r+1,c,next); dfs(board,r-1,c,next); dfs(board,r,c+1,next); dfs(board,r,c-1,next);\n    board[r][c]=ch;\n}\nfor (int r=0;r<board.length;r++) for (int c=0;c<board[0].length;c++) dfs(board,r,c,root);\nreturn res;",
    "variants": [
      "Word Search (LC 79)",
      "Design Add and Search Words (LC 211)"
    ],
    "summary": "Given a board of characters and a list of words, find all words that can be formed by adjacent cells."
  }
]);
