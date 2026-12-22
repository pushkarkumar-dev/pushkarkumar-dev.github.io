// Two Pointers — 7 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 15,
    "name": "3Sum",
    "difficulty": "Medium",
    "pattern": "Two Pointers",
    "trigger": [
      "all unique triplets summing to zero",
      "fix one element + two-pointer on the rest"
    ],
    "coreIdea": "Sort, then fix nums[i] with an outer loop and two-pointer the remaining window. Skip duplicates at all three levels to avoid repeated triplets.",
    "coreIdeaHinglish": "Sort karo. Ek element fix karo outer loop se. Baaki do ke liye two pointers. Duplicates teeno jagah skip karo — i pe, left pe, aur right pe.",
    "approach": [
      "Sort nums",
      "For each i: skip it if nums[i] equals nums[i-1]",
      "l = i + 1, r = last index; sum = nums[i] + nums[l] + nums[r]; below 0: l++, above 0: r--",
      "Sum 0: save the three, move both pointers, then move each one on while its number repeats"
    ],
    "time": "O(n²)",
    "space": "O(log n) for the sort, not counting the answer list",
    "pitfalls": [
      "Skip duplicates for i: if (i > 0 && nums[i] == nums[i-1]) continue",
      "After a match, move both pointers first, then skip repeats: compare with the number just left behind",
      "Keep l < r in the two skip loops as well: on [0, 0, 0], l would run off the end"
    ],
    "code": "Arrays.sort(nums);\nList<List<Integer>> res = new ArrayList<>();\nfor (int i = 0; i < nums.length - 2; i++) {\n    if (i > 0 && nums[i] == nums[i-1]) continue;\n    int l = i+1, r = nums.length-1;\n    while (l < r) {\n        int sum = nums[i] + nums[l] + nums[r];\n        if (sum == 0) { res.add(Arrays.asList(nums[i], nums[l++], nums[r--])); while (l<r && nums[l]==nums[l-1]) l++; while (l<r && nums[r]==nums[r+1]) r--; }\n        else if (sum < 0) l++; else r--;\n    }\n}\nreturn res;",
    "variants": [
      "4Sum (LC 18)",
      "3Sum Closest (LC 16)"
    ],
    "summary": "Find all unique triplets in an array whose three values sum to zero."
  },
  {
    "id": 11,
    "name": "Container With Most Water",
    "difficulty": "Medium",
    "pattern": "Two Pointers",
    "trigger": [
      "maximum area between two vertical lines in height array",
      "two pointers converging from ends"
    ],
    "coreIdea": "Two pointers at the ends. Area = min(height[l], height[r]) × (r - l). Always move the SHORTER side inward — moving the taller side can only shrink width without increasing the min height.",
    "coreIdeaHinglish": "Left aur right se start karo. Area = min height × width. Jo side chhoti hai usse andar la do — tall side ko move karne se area kabhi nahi badh sakta.",
    "approach": [
      "l = 0, r = height.length - 1, res = 0",
      "While l < r: res = max(res, min(height[l], height[r]) * (r - l))",
      "If height[l] < height[r]: l++, else: r--"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Move the SHORTER pointer — moving the taller one can't increase the area",
      "If heights equal, move either side (both are equally limiting)",
      "Don't confuse with Trapping Rain Water (LC 42) — different problem"
    ],
    "code": "int l = 0, r = height.length - 1, res = 0;\nwhile (l < r) {\n    res = Math.max(res, Math.min(height[l], height[r]) * (r - l));\n    if (height[l] < height[r]) l++; else r--;\n}\nreturn res;",
    "variants": [
      "Trapping Rain Water (LC 42)"
    ],
    "animation": "twoPointers",
    "summary": "Given heights of vertical lines, find two lines that together with the x-axis hold the most water."
  },
  {
    "id": 167,
    "name": "Two Sum II — Input Array Is Sorted",
    "difficulty": "Medium",
    "pattern": "Two Pointers",
    "trigger": [
      "two numbers summing to target in a SORTED array",
      "O(1) space — no hash map, leverage sorted order"
    ],
    "coreIdea": "Two pointers at start and end. Sum too small → move left right. Sum too large → move right left. Exactly one solution guaranteed.",
    "coreIdeaHinglish": "Array sorted hai isliye two pointer chalte hain. Sum chota? Left badao. Sum bada? Right ghatao. Ek hi solution hai, zaroor milega.",
    "approach": [
      "l = 0, r = last index",
      "While l < r: sum = numbers[l] + numbers[r]",
      "If sum == target: return {l+1, r+1}. If sum < target: l++. Else r--"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Return 1-indexed: {l+1, r+1}",
      "Same element can't be used twice — l < r always holds",
      "Don't use a hash map — problem specifically tests O(1) space"
    ],
    "code": "int l = 0, r = numbers.length - 1;\nwhile (l < r) {\n    int sum = numbers[l] + numbers[r];\n    if (sum == target) return new int[]{l+1, r+1};\n    if (sum < target) l++; else r--;\n}\nreturn new int[]{};",
    "variants": [
      "Two Sum (LC 1) — unsorted → hash map",
      "3Sum (LC 15)"
    ],
    "summary": "Find two numbers in a sorted array that sum to a target; return their 1-indexed positions."
  },
  {
    "id": 75,
    "name": "Sort Colors",
    "difficulty": "Medium",
    "pattern": "Two Pointers",
    "trigger": [
      "sort array of only 0, 1, 2 in-place, one pass",
      "Dutch National Flag algorithm"
    ],
    "coreIdea": "Three pointers: lo, mid, hi. mid scans left to right. 0 → swap with lo, advance both. 2 → swap with hi, shrink hi (don't advance mid). 1 → advance mid only.",
    "coreIdeaHinglish": "Teen pointers: lo, mid, hi. 0 mila? lo se swap, dono aage. 2 mila? hi se swap, hi peeche — mid wahi rahe (woh element abhi unprocessed hai). 1 mila? mid aage.",
    "approach": [
      "lo = 0, mid = 0, hi = n - 1",
      "While mid <= hi: if nums[mid] is 0, swap it with nums[lo], then lo++ and mid++",
      "If it is 1: mid++",
      "If it is 2: swap it with nums[hi], then hi--"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "On swap with hi: DON'T advance mid — element swapped in from hi is unprocessed",
      "On swap with lo: advance BOTH. What comes back is a 1, or the same 0 when lo == mid, so it needs no second look",
      "Loop condition: mid <= hi (not mid < hi)"
    ],
    "code": "int lo = 0, mid = 0, hi = nums.length - 1;\nwhile (mid <= hi) {\n    if (nums[mid] == 0) { int t=nums[lo]; nums[lo]=nums[mid]; nums[mid]=t; lo++; mid++; }\n    else if (nums[mid] == 1) mid++;\n    else { int t=nums[mid]; nums[mid]=nums[hi]; nums[hi]=t; hi--; }\n}",
    "variants": [
      "Partition Array According to Given Pivot (LC 2161)"
    ],
    "summary": "Sort an array of 0s, 1s, and 2s in-place in a single pass without extra space."
  },
  {
    "id": 31,
    "name": "Next Permutation",
    "difficulty": "Medium",
    "pattern": "Two Pointers",
    "trigger": [
      "rearrange to next lexicographically larger permutation, in-place",
      "find rightmost ascent, swap with next-greater, reverse suffix"
    ],
    "coreIdea": "Find the rightmost index i where nums[i] < nums[i+1]. Swap nums[i] with the smallest element to its right that's larger. Reverse everything after i.",
    "coreIdeaHinglish": "Right se wo jagah dhundo jahan nums[i] < nums[i+1]. Phir right me se nums[i] se bada sabse chhota element dhundo, swap karo. Phir right portion reverse karo.",
    "approach": [
      "i = n - 2; move i left while nums[i] >= nums[i+1]",
      "If i >= 0: j = n - 1; move j left while nums[j] <= nums[i]; swap nums[i] and nums[j]",
      "Reverse everything after i"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "If no ascent (fully descending) → reverse whole array (last → first permutation)",
      "j scan goes right-to-left — nearest element > nums[i] from the right",
      "Reverse the suffix (don't sort) — it's already descending after the swap"
    ],
    "code": "int n=nums.length, i=n-2;\nwhile (i>=0 && nums[i]>=nums[i+1]) i--;\nif (i>=0) {\n    int j=n-1;\n    while (nums[j]<=nums[i]) j--;\n    int t=nums[i]; nums[i]=nums[j]; nums[j]=t;\n}\n// reverse from i+1 to end\nint l=i+1, r=n-1;\nwhile (l<r) { int t=nums[l]; nums[l]=nums[r]; nums[r]=t; l++; r--; }",
    "variants": [
      "Permutation Sequence (LC 60)",
      "Permutations (LC 46)"
    ],
    "summary": "Rearrange an array of digits to produce the next lexicographically greater permutation in-place."
  },
  {
    "id": 189,
    "name": "Rotate Array",
    "difficulty": "Medium",
    "pattern": "Two Pointers",
    "trigger": [
      "rotate array right by k steps, in-place, O(1) space",
      "three reverses"
    ],
    "coreIdea": "Three reverses: reverse all → reverse first k → reverse the rest. Net effect is a right rotation by k positions.",
    "coreIdeaHinglish": "Teen baar reverse karo — pehle pura array, phir pehle k elements, phir baaki. Teen reverse milke rotation deta hai. Extra array nahi chahiye.",
    "approach": [
      "n = nums.length, k %= n",
      "Reverse all nums[0..n-1]",
      "Reverse nums[0..k-1]",
      "Reverse nums[k..n-1]"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "k %= n first — with k > n, reverse(nums, 0, k-1) runs off the end of the array",
      "If k == 0 after mod: no-op (still correct)",
      "Rotate in place: a second array takes O(n) space, and nums = copy would not change the caller's array"
    ],
    "code": "int n=nums.length; k%=n;\nreverse(nums,0,n-1); reverse(nums,0,k-1); reverse(nums,k,n-1);\n\nvoid reverse(int[] a, int l, int r) { while(l<r){int t=a[l];a[l]=a[r];a[r]=t;l++;r--;} }",
    "variants": [
      "Rotate List (LC 61)",
      "Rotate Image (LC 48)"
    ],
    "summary": "Rotate an array to the right by k steps in-place."
  },
  {
    "id": 5,
    "name": "Longest Palindromic Substring",
    "difficulty": "Medium",
    "pattern": "Two Pointers",
    "trigger": [
      "longest palindromic substring (contiguous, not subsequence)",
      "expand around center"
    ],
    "coreIdea": "Expand around each center. Two cases per index: odd-length (center at i) and even-length (center between i and i+1). Expand while characters match, track the longest.",
    "coreIdeaHinglish": "Har index ko center maan ke expand karo — odd aur even dono try karo. l aur r same hain? Dono bahar jao. Max expansion track karo.",
    "approach": [
      "res = 0 (best length), resL = 0 (where it starts)",
      "For each i: expand(i, i) for odd lengths and expand(i, i+1) for even lengths",
      "expand(l, r): while l and r are inside s and their letters are equal: if r-l+1 > res, save it in res and l in resL; then l--, r++",
      "Return s.substring(resL, resL + res)"
    ],
    "time": "O(n²)",
    "space": "O(1)",
    "pitfalls": [
      "Save res and resL inside the loop, BEFORE l-- and r++: after the loop, l and r are both one step too far",
      "Two separate expand calls per index (odd + even) — don't skip the even case",
      "Manacher's is O(n) but expand-around-center is accepted in interviews"
    ],
    "code": "int n=s.length(), res=0, resL=0;\nvoid expand(int l, int r){\n    while(l>=0&&r<n&&s.charAt(l)==s.charAt(r)){\n        if(r-l+1>res){ res=r-l+1; resL=l; } l--; r++;\n    }\n}\nfor(int i=0;i<n;i++){ expand(i,i); expand(i,i+1); }\nreturn s.substring(resL,resL+res);",
    "variants": [
      "Palindromic Substrings (LC 647) — count instead of longest",
      "Longest Palindromic Subsequence (LC 516)"
    ],
    "summary": "Find the longest palindromic substring in a given string."
  }
]);
