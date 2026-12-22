// 1-D DP — 12 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 70,
    "name": "Climbing Stairs",
    "difficulty": "Easy",
    "pattern": "1-D DP",
    "trigger": [
      "count ways to reach step n taking 1 or 2 steps at a time",
      "Fibonacci pattern"
    ],
    "coreIdea": "dp[i] = dp[i-1] + dp[i-2]. Ways to reach step i = ways via 1-step from i-1 + ways via 2-step from i-2.",
    "coreIdeaHinglish": "Step i pe pahunchne ke ways = step (i-1) se + step (i-2) se. Fibonacci series hi hai. O(1) space me solve ho jaata hai.",
    "approach": [
      "a = 1, b = 1 (the ways for n = 0 and n = 1)",
      "For i from 2 to n: c = a + b, then a = b and b = c",
      "Return b (1 when n ≤ 1)"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "dp[1]=1, dp[2]=2 (not both 1) — two ways to reach step 2: (1+1) or (2)",
      "Space-optimize: only need last two values",
      "Classic warmup — the real skill is recognizing this pattern in harder problems"
    ],
    "code": "int a=1, b=1;\nfor(int i=2;i<=n;i++){ int c=a+b; a=b; b=c; }\nreturn n<=1?1:b;",
    "variants": [
      "House Robber (LC 198)",
      "Min Cost Climbing Stairs (LC 746)"
    ],
    "summary": "Given n stairs, count distinct ways to reach the top stepping 1 or 2 stairs at a time."
  },
  {
    "id": 198,
    "name": "House Robber",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "max sum of non-adjacent elements in an array",
      "can't pick two consecutive houses"
    ],
    "coreIdea": "dp[i] = max(dp[i-1], dp[i-2] + nums[i]). At each house, decide: skip it (take dp[i-1]) or rob it (take dp[i-2] + current value).",
    "coreIdeaHinglish": "Har ghar pe choice: skip karo (dp[i-1] lo) ya rob karo (dp[i-2] + nums[i] lo). Space optimize karke sirf do values track karo.",
    "approach": [
      "prev2 = 0, prev1 = 0",
      "For each value n: cur = max(prev1, prev2 + n), then prev2 = prev1 and prev1 = cur",
      "Return prev1"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "prev2 must be updated BEFORE prev1 in the rolling update",
      "Start with prev2=prev1=0 (empty prefix has 0 profit)",
      "dp[i] does NOT mean 'must rob house i' — it's the max up to house i"
    ],
    "code": "int prev2=0, prev1=0;\nfor(int n:nums){ int cur=Math.max(prev1,prev2+n); prev2=prev1; prev1=cur; }\nreturn prev1;",
    "variants": [
      "House Robber II (LC 213) — circular",
      "Delete and Earn (LC 740)"
    ],
    "animation": "dp1d",
    "summary": "Given a row of houses with non-negative values, find the maximum amount you can rob without robbing two adjacent houses."
  },
  {
    "id": 213,
    "name": "House Robber II",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "house robber but houses arranged in a circle (first and last are adjacent)"
    ],
    "coreIdea": "Run House Robber twice: once on a copy without the last house, once on a copy without the first. Take the max. The first/last adjacency is broken by excluding one of them.",
    "coreIdeaHinglish": "Circular constraint handle karne ke liye do runs: ek pehle ko exclude karke, ek aakhir ko exclude karke. Dono ka max lo.",
    "approach": [
      "If there is only one house, return nums[0]",
      "rob(a) is House Robber I, with prev2 and prev1",
      "Run it on Arrays.copyOfRange(nums, 0, nums.length-1), so without the last house",
      "Run it on Arrays.copyOfRange(nums, 1, nums.length), so without the first",
      "Return the larger result"
    ],
    "time": "O(n)",
    "space": "O(n) for the two copied arrays; O(1) if rob takes a start and an end index instead",
    "pitfalls": [
      "Handle n==1 separately (single house, just return nums[0])",
      "Two independent runs — don't try to track both cases simultaneously",
      "First/last can NEVER both be robbed — one of the two runs always excludes one of them"
    ],
    "code": "if(nums.length==1) return nums[0];\nint rob(int[] a){\n    int prev2=0,prev1=0;\n    for(int n:a){ int c=Math.max(prev1,prev2+n); prev2=prev1; prev1=c; }\n    return prev1;\n}\nreturn Math.max(rob(Arrays.copyOfRange(nums,0,nums.length-1)), rob(Arrays.copyOfRange(nums,1,nums.length)));",
    "variants": [
      "House Robber (LC 198)",
      "House Robber III (LC 337) — on tree"
    ],
    "summary": "Same as House Robber but the houses form a circle — the first and last are adjacent."
  },
  {
    "id": 322,
    "name": "Coin Change",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "minimum number of coins to make amount",
      "unbounded knapsack (coins reusable)"
    ],
    "coreIdea": "dp[a] = min coins to make amount a. Take the coins one by one: for each amount a from c up, dp[a] = min(dp[a], dp[a-c] + 1). Bottom-up, so dp[a-c] is ready when it is needed.",
    "coreIdeaHinglish": "dp[a] = amount a banane ke liye minimum coins. Ek-ek karke har coin c lo, aur c se amount tak har a ke liye: dp[a] = min(dp[a], dp[a-c] + 1). Bottom-up.",
    "approach": [
      "Fill dp with amount + 1 (more coins than could ever be needed), then dp[0] = 0",
      "For each coin c, for each amount a from c up to amount: dp[a] = min(dp[a], dp[a-c] + 1)",
      "Return -1 if dp[amount] is still above amount, else dp[amount]"
    ],
    "time": "O(amount × n), n = number of coins",
    "space": "O(amount)",
    "pitfalls": [
      "dp[0] = 0, the rest amount + 1. Not -1 (min would keep it) and not Integer.MAX_VALUE: adding 1 to that overflows to a negative number, and min picks it",
      "Return -1 if dp[amount] is still above amount at the end",
      "Both loop orders work (coin-outer or amount-outer) for unbounded"
    ],
    "code": "int[] dp=new int[amount+1]; Arrays.fill(dp,amount+1); dp[0]=0;\nfor(int c:coins) for(int a=c;a<=amount;a++) dp[a]=Math.min(dp[a],dp[a-c]+1);\nreturn dp[amount]>amount ? -1 : dp[amount];",
    "variants": [
      "Coin Change II (LC 518) — count ways",
      "Perfect Squares (LC 279)"
    ],
    "summary": "Given coin denominations and an amount, find the fewest coins needed to make that amount, or -1 if impossible."
  },
  {
    "id": 300,
    "name": "Longest Increasing Subsequence",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "length of longest strictly increasing subsequence",
      "n is small enough for O(n²) DP (patience sorting can do it in O(n log n))"
    ],
    "coreIdea": "DP: dp[i] = LIS ending at index i. For each i, scan j < i: if nums[j] < nums[i]: dp[i] = max(dp[i], dp[j]+1). O(n²). Another way, in O(n log n), is a 'tails' array with binary search.",
    "coreIdeaHinglish": "dp[i] = index i pe khatam hone wali LIS ki length. j < i: nums[j] < nums[i]? dp[i] = max(dp[i], dp[j]+1). Ya patience sort use karo for O(n log n).",
    "approach": [
      "Fill dp with 1: every number alone is a subsequence of length 1",
      "For each i, look at every j before it: if nums[j] < nums[i], dp[i] = max(dp[i], dp[j] + 1)",
      "Then res = max(res, dp[i])",
      "Return res"
    ],
    "time": "O(n²); O(n log n) is possible with a tails array and binary search",
    "space": "O(n)",
    "pitfalls": [
      "The answer is the largest dp[i], not dp[n-1]: the longest subsequence can end anywhere",
      "Use nums[j] < nums[i] for strictly increasing (<= would let equal numbers in)",
      "The O(n²) DP is more intuitive for interviews if O(n log n) isn't required"
    ],
    "code": "int[] dp=new int[nums.length]; Arrays.fill(dp,1);\nint res=1;\nfor(int i=1;i<nums.length;i++){\n    for(int j=0;j<i;j++) if(nums[j]<nums[i]) dp[i]=Math.max(dp[i],dp[j]+1);\n    res=Math.max(res,dp[i]);\n}\nreturn res;",
    "variants": [
      "Russian Doll Envelopes (LC 354)",
      "Number of LIS (LC 673)"
    ],
    "summary": "Find the length of the longest strictly increasing subsequence in an array."
  },
  {
    "id": 139,
    "name": "Word Break",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "can string s be segmented into words from a dictionary?",
      "dp[i] = can we reach position i?"
    ],
    "coreIdea": "dp[i] = true if the first i characters of s can be segmented. For each i, check all j < i: if dp[j] is true and s.substring(j, i) is in the set, dp[i] = true.",
    "coreIdeaHinglish": "dp[i] = s ke pehle i chars segment ho sakte hain? Har i ke liye, pehle ke saare j check karo: dp[j] true hai aur s.substring(j, i) dictionary me hai? dp[i] = true.",
    "approach": [
      "dp = boolean array of size n + 1 (n = s.length()), dp[0] = true",
      "Put the words of wordDict in a HashSet called set",
      "For i from 1 to n, for j from 0 to i-1: if dp[j] and set.contains(s.substring(j, i)), then dp[i] = true and go to the next i",
      "Return dp[n]"
    ],
    "time": "O(n³): n² pieces, each copied and hashed; O(n · m²) if j stays within m, the length of the longest word",
    "space": "O(n + W), W = number of words in the dictionary",
    "pitfalls": [
      "dp[0] = true: the empty string is always 'breakable' (base case)",
      "Look each piece up in a HashSet: wordDict.contains(…) on the list compares it with one word after another",
      "Optimization: limit j to max word length back from i"
    ],
    "code": "boolean[] dp=new boolean[s.length()+1]; dp[0]=true;\nSet<String> set=new HashSet<>(wordDict);\nfor(int i=1;i<=s.length();i++) for(int j=0;j<i;j++)\n    if(dp[j]&&set.contains(s.substring(j,i))){ dp[i]=true; break; }\nreturn dp[s.length()];",
    "variants": [
      "Word Break II (LC 140)",
      "Concatenated Words (LC 472)"
    ],
    "summary": "Determine if a string can be segmented into space-separated words found in a dictionary."
  },
  {
    "id": 53,
    "name": "Maximum Subarray",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "maximum sum of any contiguous subarray",
      "Kadane's algorithm"
    ],
    "coreIdea": "Kadane's: at each position, either extend the current subarray or start fresh. cur = max(nums[i], cur + nums[i]). Update maxSum.",
    "coreIdeaHinglish": "Kadane's: har position pe choose karo — current element se fresh start karo ya pehle se extend karo. cur = max(nums[i], cur + nums[i]). maxSum track karo.",
    "approach": [
      "maxSum = nums[0], cur = nums[0]",
      "For i from 1: cur = max(nums[i], cur + nums[i]), then maxSum = max(maxSum, cur)",
      "Return maxSum"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Initialize cur AND maxSum to nums[0] — handles all-negative arrays",
      "cur = max(nums[i], cur + nums[i]) — if cur < 0, restart from nums[i]",
      "Don't initialize to 0 if array can have all negatives"
    ],
    "code": "int maxSum=nums[0], cur=nums[0];\nfor(int i=1;i<nums.length;i++){ cur=Math.max(nums[i],cur+nums[i]); maxSum=Math.max(maxSum,cur); }\nreturn maxSum;",
    "variants": [
      "Maximum Product Subarray (LC 152)",
      "Maximum Sum Circular Subarray (LC 918)"
    ],
    "summary": "Find the contiguous subarray (at least one element) with the largest sum."
  },
  {
    "id": 152,
    "name": "Maximum Product Subarray",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "maximum product of any contiguous subarray",
      "negative numbers can flip sign — track both min and max"
    ],
    "coreIdea": "Track both maxP and minP at each position (negatives can turn min into max). At each step, with a = nums[i]: newMax = the largest of a, maxP*a and minP*a; newMin = the smallest of the three.",
    "coreIdeaHinglish": "Negative number current max aur min dono flip kar sakta hai. Isliye dono track karo. Har step pe a = nums[i]: newMax = a, maxP*a, minP*a me sabse bada. newMin = teeno me sabse chhota.",
    "approach": [
      "maxP = minP = res = nums[0]",
      "For each next number a: newMax = the largest of a, maxP * a and minP * a; newMin = the smallest of the three",
      "maxP = newMax, minP = newMin, res = max(res, maxP)",
      "Return res"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Must compute newMax AND newMin from the SAME old maxP and minP — don't update in sequence",
      "0 resets both max and min (multiplying by 0 gives 0 — start fresh from next element)",
      "Initialize to nums[0] (not 0 or 1) — handles all-negative or single-element arrays"
    ],
    "code": "int maxP=nums[0], minP=nums[0], res=nums[0];\nfor(int i=1;i<nums.length;i++){\n    int a=nums[i], newMax=Math.max(a,Math.max(maxP*a,minP*a)), newMin=Math.min(a,Math.min(maxP*a,minP*a));\n    maxP=newMax; minP=newMin; res=Math.max(res,maxP);\n}\nreturn res;",
    "variants": [
      "Maximum Subarray (LC 53)",
      "Maximum Product of Three Numbers (LC 628)"
    ],
    "summary": "Find the contiguous subarray (at least one element) with the largest product."
  },
  {
    "id": 91,
    "name": "Decode Ways",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "count ways to decode a string of digits (1→A, 2→B, ... 26→Z)",
      "one-digit and two-digit decodings"
    ],
    "coreIdea": "dp[i] = ways to decode the first i characters. If s.charAt(i-1) is not '0': dp[i] += dp[i-1] (1-digit decode). If s.substring(i-2, i) is 10-26: dp[i] += dp[i-2] (2-digit decode).",
    "coreIdeaHinglish": "dp[i] = s ke pehle i chars decode karne ke ways. s.charAt(i-1) != '0'? dp[i] += dp[i-1]. s.substring(i-2, i) 10 se 26 ke beech hai? dp[i] += dp[i-2].",
    "approach": [
      "dp = int array of size n + 1; dp[0] = 1; dp[1] = 1 if s.charAt(0) is not '0', else 0",
      "For i from 2 to n: one = the digit at i-1, two = Integer.parseInt(s.substring(i-2, i))",
      "If one ≥ 1: dp[i] += dp[i-1]. If two is from 10 to 26: dp[i] += dp[i-2]",
      "Return dp[n]"
    ],
    "time": "O(n)",
    "space": "O(n) → O(1) with rolling vars",
    "pitfalls": [
      "s starting with '0' → dp[1]=0 (no valid 1-digit decode for '0')",
      "Two-digit must be in [10, 26] — not just any two digits",
      "'00' can't be decoded — caught by the 10≤two≤26 check"
    ],
    "code": "int n=s.length(); int[] dp=new int[n+1]; dp[0]=1; dp[1]=s.charAt(0)!='0'?1:0;\nfor(int i=2;i<=n;i++){\n    int one=s.charAt(i-1)-'0', two=Integer.parseInt(s.substring(i-2,i));\n    if(one>=1) dp[i]+=dp[i-1];\n    if(two>=10&&two<=26) dp[i]+=dp[i-2];\n}\nreturn dp[n];",
    "variants": [
      "Decode Ways II (LC 639) — with '*' wildcard"
    ],
    "summary": "Count the number of ways to decode a digit string into letters (A=1 … Z=26)."
  },
  {
    "id": 416,
    "name": "Partition Equal Subset Sum",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "can array be split into two subsets with equal sum?",
      "0/1 knapsack — find subset summing to total/2"
    ],
    "coreIdea": "Reduce to: can any subset sum to target = sum/2? 0/1 knapsack DP: dp[j] = true if sum j is achievable. Process each number n: iterate j from target down to n (to avoid reuse).",
    "coreIdeaHinglish": "target = sum/2 banana possible hai? 0/1 knapsack: dp[j] = true agar sum j achieve ho sake. Har number n ke liye j ko target se n tak reverse iterate karo (reuse avoid karne ke liye).",
    "approach": [
      "Add up the numbers in sum; if it is odd, return false; target = sum / 2",
      "dp = boolean array of size target + 1, dp[0] = true",
      "For each number n, for j from target down to n: dp[j] |= dp[j-n]",
      "Return dp[target]"
    ],
    "time": "O(n × target)",
    "space": "O(target)",
    "pitfalls": [
      "If sum is odd → impossible (return false immediately)",
      "REVERSE iterate j (target down to n) — prevents using the same element twice in one pass",
      "Stop j at n: below that, dp[j-n] throws an ArrayIndexOutOfBoundsException. A number above target just skips the loop"
    ],
    "code": "int sum=0; for(int n:nums) sum+=n;\nif(sum%2!=0) return false;\nint target=sum/2;\nboolean[] dp=new boolean[target+1]; dp[0]=true;\nfor(int n:nums) for(int j=target;j>=n;j--) dp[j]|=dp[j-n];\nreturn dp[target];",
    "variants": [
      "Target Sum (LC 494)",
      "Last Stone Weight II (LC 1049)"
    ],
    "summary": "Determine if an array of positive integers can be partitioned into two subsets with equal sum."
  },
  {
    "id": 647,
    "name": "Palindromic Substrings",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "count all palindromic substrings",
      "expand around center"
    ],
    "coreIdea": "Expand around each center (same as LC 5, but count instead of track max length). Two cases per index: odd and even centers. Count each valid expansion.",
    "coreIdeaHinglish": "Har index ko center maan ke expand karo — odd aur even dono. Har valid expansion = ek palindromic substring. Count karo.",
    "approach": [
      "count = 0",
      "For each i: expand(i, i) for odd lengths and expand(i, i+1) for even lengths",
      "expand(l, r): while l and r are inside s and their letters are equal: count++, l--, r++",
      "Return count"
    ],
    "time": "O(n²)",
    "space": "O(1)",
    "pitfalls": [
      "Start count at l=r for odd (one char is always a palindrome)",
      "Don't count the initial single-char as 'extra' — the while loop handles it",
      "DP approach is O(n²) time and O(n²) space — expand-around-center is better"
    ],
    "code": "int count=0, n=s.length();\nvoid expand(int l, int r){\n    while(l>=0&&r<n&&s.charAt(l)==s.charAt(r)){ count++; l--; r++; }\n}\nfor(int i=0;i<n;i++){ expand(i,i); expand(i,i+1); }\nreturn count;",
    "variants": [
      "Longest Palindromic Substring (LC 5)",
      "Palindrome Partitioning (LC 131)"
    ],
    "summary": "Count the total number of palindromic substrings in a given string."
  },
  {
    "id": 740,
    "name": "Delete and Earn",
    "difficulty": "Medium",
    "pattern": "1-D DP",
    "trigger": [
      "delete a number to earn it (removes all adjacent integers), maximize earnings",
      "reduce to House Robber"
    ],
    "coreIdea": "Choosing value v earns v × (count of v), but deletes all v-1 and v+1. This is exactly House Robber on an array called sum, where sum[v] = v × count(v).",
    "coreIdeaHinglish": "Value v choose karne par v × count(v) milta hai par adjacent values delete ho jaate hain. Yeh House Robber hai — non-adjacent elements ka max sum.",
    "approach": [
      "dp and sum = int arrays of size 10,001 (values go up to 10,000)",
      "For each n in nums: sum[n] += n",
      "dp[1] = sum[1]",
      "House Robber, for i from 2 to 10,000: dp[i] = max(dp[i-1], dp[i-2] + sum[i])",
      "Return dp[10000]"
    ],
    "time": "O(n + max_val), max_val = 10,000 for every input",
    "space": "O(max_val), max_val = 10,000",
    "pitfalls": [
      "sum[v] = v × frequency of v (not just count)",
      "The transformation to House Robber is the key insight",
      "Values go up to 10^4, so both arrays need 10,001 places: with new int[10000], dp[10000] is out of bounds"
    ],
    "code": "int[] dp=new int[10001];\nint[] sum=new int[10001];\nfor (int n:nums) sum[n]+=n;\ndp[1]=sum[1];\nfor (int i=2;i<dp.length;i++) dp[i]=Math.max(dp[i-1],dp[i-2]+sum[i]);\nreturn dp[10000];",
    "variants": [
      "House Robber (LC 198)",
      "House Robber II (LC 213)"
    ],
    "summary": "Delete an integer to earn it and automatically delete all copies of that integer ±1; maximize total earned."
  }
]);
