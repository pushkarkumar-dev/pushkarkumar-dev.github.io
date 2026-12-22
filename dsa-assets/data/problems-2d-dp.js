// 2-D DP — 10 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 62,
    "name": "Unique Paths",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "count paths from top-left to bottom-right (only right or down moves)",
      "grid DP"
    ],
    "coreIdea": "dp[r][c] = paths to reach (r,c) = dp[r-1][c] + dp[r][c-1]. First row and column all 1s (only one way to reach). Each row only needs the row above it, so one rolling row dp is enough: O(n) space.",
    "coreIdeaHinglish": "dp[r][c] = yahan tak pahunchne ke paths = upar se + left se. Pehli row aur col sab 1. Space O(n) se karo — sirf ek row track karo.",
    "approach": [
      "dp = one row of n numbers, all 1 (Arrays.fill)",
      "For each row r from 1 to m-1, go through c from 1 to n-1: dp[c] += dp[c-1]",
      "Return dp[n-1]"
    ],
    "time": "O(m·n)",
    "space": "O(n)",
    "pitfalls": [
      "Rolling row: dp[c] = dp[c] (from row above) + dp[c-1] (from left in current row)",
      "First row stays all 1s — no update needed",
      "Math solution exists: C(m+n-2, m-1)"
    ],
    "code": "int[] dp=new int[n]; Arrays.fill(dp,1);\nfor(int r=1;r<m;r++) for(int c=1;c<n;c++) dp[c]+=dp[c-1];\nreturn dp[n-1];",
    "variants": [
      "Unique Paths II (LC 63) — with obstacles",
      "Minimum Path Sum (LC 64)"
    ],
    "summary": "Count unique paths from the top-left to bottom-right of an m×n grid, moving only right or down."
  },
  {
    "id": 64,
    "name": "Minimum Path Sum",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "minimum sum path from top-left to bottom-right (right/down only)"
    ],
    "coreIdea": "dp[r][c] = min cost to reach (r,c) = grid[r][c] + min(dp[r-1][c], dp[r][c-1]). Keep only one row of costs in dp and roll it down the grid.",
    "coreIdeaHinglish": "dp[r][c] = yahan tak minimum cost = grid[r][c] + min(upar se, left se). Poora table nahi chahiye: sirf ek row (dp) rakho aur usse grid me neeche roll karo.",
    "approach": [
      "dp = one row of n costs, all 0; go through the grid row by row",
      "Column 0 can only be reached from above: dp[0] += grid[r][0]",
      "The rest of row 0 can only be reached from the left: dp[c] = dp[c-1] + grid[0][c]",
      "Everywhere else: dp[c] = min(dp[c], dp[c-1]) + grid[r][c]",
      "Return dp[n-1]"
    ],
    "time": "O(m·n)",
    "space": "O(n); O(1) is possible by writing the costs into grid",
    "pitfalls": [
      "The first row and the first column have only one way in, so they need their own case (r == 0, c == 0)",
      "Go left to right: dp[c-1] must already belong to this row, while dp[c] still holds the cost from the row above",
      "min() of up and left (not max)"
    ],
    "code": "int m=grid.length, n=grid[0].length;\nint[] dp=new int[n];\nfor (int r=0;r<m;r++) for (int c=0;c<n;c++) {\n    if (c==0) dp[c]+=grid[r][c];\n    else if (r==0) dp[c]=dp[c-1]+grid[r][c];\n    else dp[c]=Math.min(dp[c],dp[c-1])+grid[r][c];\n}\nreturn dp[n-1];",
    "variants": [
      "Unique Paths (LC 62)",
      "Triangle (LC 120)"
    ],
    "summary": "Find the path from top-left to bottom-right of a grid that minimizes the sum of values along it."
  },
  {
    "id": 1143,
    "name": "Longest Common Subsequence",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "length of longest common subsequence of two strings"
    ],
    "coreIdea": "dp[i][j] = LCS of the first i letters of text1 and the first j letters of text2. If the last letters of both match: dp[i][j] = dp[i-1][j-1]+1. Else: max(dp[i-1][j], dp[i][j-1]).",
    "coreIdeaHinglish": "dp[i][j] = text1 ke pehle i aur text2 ke pehle j chars ka LCS. Chars match? dp[i-1][j-1]+1. Nahi? max(upar, left).",
    "approach": [
      "dp = new int[m+1][n+1]; row 0 and column 0 stay 0 (an empty string)",
      "If text1.charAt(i-1) == text2.charAt(j-1): dp[i][j] = dp[i-1][j-1] + 1",
      "Else: dp[i][j] = max(dp[i-1][j], dp[i][j-1])",
      "Return dp[m][n]"
    ],
    "time": "O(m·n)",
    "space": "O(m·n) → O(n) with rolling row",
    "pitfalls": [
      "LCS ≠ longest common substring — characters don't need to be contiguous",
      "Indices are 1-based for dp but 0-based for the strings: text1.charAt(i-1)",
      "Rolling row optimization: only need previous row"
    ],
    "code": "int m=text1.length(),n=text2.length();\nint[][] dp=new int[m+1][n+1];\nfor(int i=1;i<=m;i++) for(int j=1;j<=n;j++){\n    if(text1.charAt(i-1)==text2.charAt(j-1)) dp[i][j]=dp[i-1][j-1]+1;\n    else dp[i][j]=Math.max(dp[i-1][j],dp[i][j-1]);\n}\nreturn dp[m][n];",
    "variants": [
      "Longest Common Substring",
      "Delete Operation for Two Strings (LC 583)",
      "Edit Distance (LC 72)"
    ],
    "summary": "Find the length of the longest subsequence present in both strings."
  },
  {
    "id": 309,
    "name": "Best Time to Buy and Sell Stock with Cooldown",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "max profit with unlimited transactions but 1-day cooldown after selling",
      "state machine DP"
    ],
    "coreIdea": "Three states: hold, sold (just sold, cooldown next), rest (cooldown or waiting). Transitions: hold → hold or sell; sold → rest; rest → buy or stay.",
    "coreIdeaHinglish": "Teen states: hold, sold (abhi sell kiya), rest (cooldown ya wait). Hold se sell karo ya hold karo. Sold ke baad rest. Rest ke baad buy karo ya wait karo.",
    "approach": [
      "hold = Integer.MIN_VALUE, sold = 0, rest = 0",
      "For each price p: newHold = max(hold, rest - p), newSold = hold + p, newRest = max(rest, sold)",
      "Then hold = newHold, sold = newSold, rest = newRest",
      "Return max(sold, rest)"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Compute all three new states SIMULTANEOUSLY from old values — order of assignment matters",
      "hold starts at Integer.MIN_VALUE, not 0 (can't sell before buying); sold = rest = 0",
      "rest is the waiting state: max(rest, sold) means you were already waiting, or you sold yesterday and today is the cooldown"
    ],
    "code": "int n=prices.length;\nint hold=Integer.MIN_VALUE, sold=0, rest=0;\nfor(int p:prices){\n    int newHold=Math.max(hold,rest-p), newSold=hold+p, newRest=Math.max(rest,sold);\n    hold=newHold; sold=newSold; rest=newRest;\n}\nreturn Math.max(sold,rest);",
    "variants": [
      "Buy and Sell Stock (LC 121)",
      "Buy and Sell Stock with Transaction Fee (LC 714)"
    ],
    "summary": "Find the maximum profit from stock buy/sell transactions with a mandatory 1-day cooldown after each sale."
  },
  {
    "id": 518,
    "name": "Coin Change II",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "number of ways to make amount using coins (combinations, not permutations)",
      "unbounded knapsack — count combinations"
    ],
    "coreIdea": "dp[a] = ways to make amount a. For each coin c, go forward from a = c to amount: dp[a] += dp[a-c]. With the coins in the outer loop, 1+2 and 2+1 count as one combination.",
    "coreIdeaHinglish": "dp[a] = amount a banane ke ways. Har coin c ke liye forward iterate karo (c se amount tak): dp[a] += dp[a-c]. Coin outer loop = combinations, yaani 1+2 aur 2+1 ek hi baar gine jaate hain.",
    "approach": [
      "dp = new int[amount+1], dp[0] = 1",
      "For each coin c, for a from c up to amount: dp[a] += dp[a-c]",
      "Return dp[amount]"
    ],
    "time": "O(amount × n)",
    "space": "O(amount)",
    "pitfalls": [
      "Coin-OUTER loop gives combinations; amount-outer gives permutations (different problem)",
      "Forward iteration (unlike 0/1 knapsack) — coins are reusable",
      "dp[0]=1 — one way to make 0 (use no coins)"
    ],
    "code": "int[] dp=new int[amount+1]; dp[0]=1;\nfor(int c:coins) for(int a=c;a<=amount;a++) dp[a]+=dp[a-c];\nreturn dp[amount];",
    "variants": [
      "Coin Change (LC 322) — min coins",
      "Combination Sum IV (LC 377) — permutations (order matters)"
    ],
    "summary": "Count the number of combinations of coins that sum to a given amount, using each denomination unlimited times."
  },
  {
    "id": 494,
    "name": "Target Sum",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "count ways to assign + or - to each number to reach target",
      "the same (index, running total) comes up again and again, so memoize it"
    ],
    "coreIdea": "At each number, try both signs and add up the ways. Many paths reach the same index with the same running total, so remember the answer for each (i, total). Counting subsets with a knapsack works too.",
    "coreIdeaHinglish": "Har number pe + aur - dono try karo aur ways jodo. Same index pe same total baar baar aata hai, isliye har (i, total) ka answer memo me rakho. Knapsack se subsets count karna bhi chalta hai.",
    "approach": [
      "Start with dfs(nums, 0, 0): index 0, total 0",
      "If i == nums.length, return 1 if total == target, else 0",
      "If this (i, total) is already in memo, return the saved answer",
      "Else add up dfs with total + nums[i] and dfs with total - nums[i]",
      "Save that sum in memo and return it"
    ],
    "time": "O(n·S), S = sum of nums",
    "space": "O(n·S) for the memo, plus O(n) call stack",
    "pitfalls": [
      "The memo key must hold both i and total; total alone mixes up different depths",
      "total runs from -1000 to 1000 (sum of nums is at most 1000), so the key multiplies i by 2001; with a smaller number two states can share one key",
      "Without the memo every number doubles the calls: 20 numbers already make over two million"
    ],
    "code": "Map<Integer,Integer> memo=new HashMap<>();\nint dfs(int[] nums,int i,int total){\n    if(i==nums.length) return total==target?1:0;\n    int key=i*2001+total+1000; // encode state\n    if(memo.containsKey(key)) return memo.get(key);\n    int res=dfs(nums,i+1,total+nums[i])+dfs(nums,i+1,total-nums[i]);\n    memo.put(key,res); return res;\n}\nreturn dfs(nums,0,0);",
    "variants": [
      "Partition Equal Subset Sum (LC 416)",
      "Last Stone Weight II (LC 1049)"
    ],
    "summary": "Assign + or − to each element and count how many expressions equal a target sum."
  },
  {
    "id": 97,
    "name": "Interleaving String",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "can s3 be formed by interleaving s1 and s2?",
      "2D DP on (i, j) = can the first i letters of s1 and the first j letters of s2 form the first i+j letters of s3?"
    ],
    "coreIdea": "dp[i][j] = true if the first i letters of s1 and the first j letters of s2 can interleave into the first i+j letters of s3. Transition: from dp[i-1][j] (match s1.charAt(i-1)) or dp[i][j-1] (match s2.charAt(j-1)).",
    "coreIdeaHinglish": "dp[i][j] = s3 ke pehle i+j chars bana sakte hain s1 ke pehle i aur s2 ke pehle j chars se? Transition: s1 se ek char lo ya s2 se ek char lo, match hona chahiye s3.charAt(i+j-1) se.",
    "approach": [
      "If m + n != s3.length(), return false",
      "dp = new boolean[m+1][n+1], dp[0][0] = true",
      "If i > 0: dp[i][j] is true when dp[i-1][j] is true and s1.charAt(i-1) == s3.charAt(i+j-1)",
      "If j > 0: it is also true when dp[i][j-1] is true and s2.charAt(j-1) == s3.charAt(i+j-1)",
      "Return dp[m][n]"
    ],
    "time": "O(m·n)",
    "space": "O(m·n) → O(n) rolling",
    "pitfalls": [
      "Check the length first (m + n != s3.length()), or charAt(i+j-1) can run off the end of s3",
      "Set dp[0][0] = true before the loops; row 0 and column 0 use only one of the strings, so check i > 0 and j > 0",
      "i+j-1 indexes into s3 (0-indexed)"
    ],
    "code": "int m=s1.length(),n=s2.length();\nif(m+n!=s3.length()) return false;\nboolean[][] dp=new boolean[m+1][n+1]; dp[0][0]=true;\nfor(int i=0;i<=m;i++) for(int j=0;j<=n;j++){\n    if(i>0) dp[i][j]|=dp[i-1][j]&&s1.charAt(i-1)==s3.charAt(i+j-1);\n    if(j>0) dp[i][j]|=dp[i][j-1]&&s2.charAt(j-1)==s3.charAt(i+j-1);\n}\nreturn dp[m][n];",
    "variants": [
      "Longest Common Subsequence (LC 1143)"
    ],
    "summary": "Determine if string s3 is formed by interleaving the characters of s1 and s2."
  },
  {
    "id": 329,
    "name": "Longest Increasing Path in a Matrix",
    "difficulty": "Hard",
    "pattern": "2-D DP",
    "trigger": [
      "longest strictly increasing path in a matrix (any direction)",
      "DFS + memoization on DAG"
    ],
    "coreIdea": "DFS from each cell. dp[r][c] = longest increasing path starting at (r,c). Only move to strictly larger neighbors. Because paths only go in increasing direction, no cycles → DAG → memoize safely.",
    "coreIdeaHinglish": "Har cell se DFS karo. dp[r][c] = yahan se shuru hone wali sabse lambi increasing path. Sirf bade neighbors pe jao. No cycles (strictly increasing) → memoize.",
    "approach": [
      "dp = new int[m][n]; 0 means not solved yet",
      "dfs(r, c): if dp[r][c] != 0, return it",
      "best = 1; for each of the 4 neighbors inside the matrix with a larger value: best = max(best, 1 + dfs(nr, nc))",
      "Save best in dp[r][c] and return it",
      "res = the largest dfs(r, c) over all cells"
    ],
    "time": "O(M·N)",
    "space": "O(M·N)",
    "pitfalls": [
      "No need to track visited — strictly increasing guarantees no cycles",
      "Memoize by (r,c) — a cell's longest path is fixed regardless of how you reach it",
      "Topological sort + DP is the alternative O(M·N) approach"
    ],
    "code": "int m=matrix.length,n=matrix[0].length;\nint[][] dp=new int[m][n];\nint dfs(int r,int c){\n    if(dp[r][c]!=0) return dp[r][c];\n    int best=1;\n    int[][] dirs={{0,1},{0,-1},{1,0},{-1,0}};\n    for(int[] d:dirs){ int nr=r+d[0],nc=c+d[1]; if(nr>=0&&nr<m&&nc>=0&&nc<n&&matrix[nr][nc]>matrix[r][c]) best=Math.max(best,1+dfs(nr,nc)); }\n    return dp[r][c]=best;\n}\nint res=0;\nfor(int r=0;r<m;r++) for(int c=0;c<n;c++) res=Math.max(res,dfs(r,c));\nreturn res;",
    "variants": [
      "Number of Islands (LC 200)",
      "Pacific Atlantic Water Flow (LC 417)"
    ],
    "summary": "Find the length of the longest strictly increasing path in a matrix, moving in four directions."
  },
  {
    "id": 221,
    "name": "Maximal Square",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "largest square submatrix of all 1s",
      "dp[r][c] = side length of largest square with bottom-right at matrix[r-1][c-1]"
    ],
    "coreIdea": "dp[r][c] = min(dp[r-1][c], dp[r][c-1], dp[r-1][c-1]) + 1 when matrix[r-1][c-1] == '1' (dp has one extra row and column of zeros). The min of three neighbors limits the square size.",
    "coreIdeaHinglish": "dp[r][c] = matrix[r-1][c-1] pe khatam hone wale sabse bade square ki side (dp me ek extra row aur column zeros ke hain). Agar woh cell '1' hai: min(upar, left, diagonal) + 1. Max dp value ka square = answer.",
    "approach": [
      "dp = new int[m+1][n+1]; row 0 and column 0 stay 0",
      "If matrix[r-1][c-1] == '1': dp[r][c] = min(dp[r-1][c], dp[r][c-1], dp[r-1][c-1]) + 1",
      "Keep the largest side in res; return res * res"
    ],
    "time": "O(M·N)",
    "space": "O(M·N) → O(N) rolling",
    "pitfalls": [
      "Answer is the AREA (side²), not the side length",
      "The min of three neighbors is the bottleneck — one smaller neighbor caps the square",
      "The extra row and column of zeros save a special case, but dp[r][c] then belongs to matrix[r-1][c-1]; matrix[r][c] runs off the end"
    ],
    "code": "if (matrix==null||matrix.length==0) return 0;\nint m=matrix.length, n=matrix[0].length, res=0;\nint[][] dp=new int[m+1][n+1];\nfor (int r=1;r<=m;r++) for (int c=1;c<=n;c++) {\n    if (matrix[r-1][c-1]=='1') {\n        dp[r][c]=Math.min(dp[r-1][c],Math.min(dp[r][c-1],dp[r-1][c-1]))+1;\n        res=Math.max(res,dp[r][c]);\n    }\n}\nreturn res*res;",
    "variants": [
      "Maximal Rectangle (LC 85)"
    ],
    "summary": "Find the area of the largest square containing only 1s in a binary matrix."
  },
  {
    "id": 583,
    "name": "Delete Operation for Two Strings",
    "difficulty": "Medium",
    "pattern": "2-D DP",
    "trigger": [
      "minimum deletions to make two strings equal",
      "reduce to LCS: deletions = m + n - 2×LCS"
    ],
    "coreIdea": "Minimum deletions = (m - LCS) + (n - LCS) = m + n - 2×LCS. Compute LCS of word1 and word2, then apply the formula.",
    "coreIdeaHinglish": "Minimum deletions = m + n - 2 × LCS. Pehle LCS nikalo, phir formula apply karo. LCS jo bacha woh common hai, baaki delete karna hai.",
    "approach": [
      "Fill dp with the LCS of word1 and word2, as in LC 1143",
      "lcs = dp[m][n]",
      "Return (m - lcs) + (n - lcs)"
    ],
    "time": "O(m·n)",
    "space": "O(m·n) → O(n)",
    "pitfalls": [
      "Don't re-derive the DP — recognize it's LCS + formula",
      "Alternative: edit distance (LC 72) restricted to only deletions",
      "Formula: (chars to delete from word1) + (chars to delete from word2)"
    ],
    "code": "int m=word1.length(), n=word2.length();\nint[][] dp=new int[m+1][n+1];\nfor (int i=1;i<=m;i++) for (int j=1;j<=n;j++) {\n    if (word1.charAt(i-1)==word2.charAt(j-1)) dp[i][j]=dp[i-1][j-1]+1;\n    else dp[i][j]=Math.max(dp[i-1][j],dp[i][j-1]);\n}\nint lcs=dp[m][n];\nreturn (m-lcs)+(n-lcs);",
    "variants": [
      "Longest Common Subsequence (LC 1143)",
      "Edit Distance (LC 72)"
    ],
    "summary": "Find the minimum number of character deletions needed to make two strings equal."
  }
]);
