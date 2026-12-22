// Binary Search — 8 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 153,
    "name": "Find Minimum in Rotated Sorted Array",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "minimum element in a rotated sorted array",
      "no duplicates — use mid vs right comparison"
    ],
    "coreIdea": "Binary search by comparing the middle m to the right end r. If nums[m] > nums[r], minimum is in right half. Otherwise it's in left half (including m).",
    "coreIdeaHinglish": "Mid ko right se compare karo. nums[m] > nums[r]? Minimum right me hai. Warna left me hai (m bhi include ho sakta hai).",
    "approach": [
      "l = 0, r = nums.length - 1",
      "While l < r: m = l + (r - l) / 2 (this way l + r cannot overflow)",
      "If nums[m] > nums[r]: l = m + 1",
      "Else: r = m",
      "Return nums[l]"
    ],
    "time": "O(log n)",
    "space": "O(1)",
    "pitfalls": [
      "Compare nums[m] with nums[r], not nums[l] — cleaner invariant for rotation",
      "r = m (not m - 1) when nums[m] <= nums[r] — m could be the answer",
      "Loop ends when l == r — that's the minimum"
    ],
    "code": "int l = 0, r = nums.length - 1;\nwhile (l < r) {\n    int m = l + (r - l) / 2;\n    if (nums[m] > nums[r]) l = m + 1; else r = m;\n}\nreturn nums[l];",
    "variants": [
      "Search in Rotated Sorted Array (LC 33)",
      "Find Minimum in Rotated Sorted Array II (LC 154) — with duplicates"
    ],
    "summary": "Find the minimum element in a sorted array that has been rotated at an unknown pivot."
  },
  {
    "id": 33,
    "name": "Search in Rotated Sorted Array",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "search target in rotated sorted array",
      "determine which half is sorted, then narrow search"
    ],
    "coreIdea": "One of the two halves is always sorted. Check which half is sorted, then decide if target falls in it. Narrow accordingly.",
    "coreIdeaHinglish": "Do halves me se ek hamesha sorted hogi. Dekho kaunsi sorted hai, phir check karo target us half me hai ya nahi. Accordingly search narrow karo.",
    "approach": [
      "While l <= r: m = l + (r - l) / 2; if nums[m] == target: return m",
      "Left half sorted (nums[l] <= nums[m]): if nums[l] <= target and target < nums[m]: r = m - 1, else l = m + 1",
      "Else the right half is sorted: if nums[m] < target and target <= nums[r]: l = m + 1, else r = m - 1",
      "Nothing found: return -1"
    ],
    "time": "O(log n)",
    "space": "O(1)",
    "pitfalls": [
      "Check nums[l] <= nums[m] (not <) to identify the sorted left half — with two numbers left, l and m are the same place",
      "Compare target with the values, not with l, m and r: in the sorted left half it must be in [nums[l], nums[m])",
      "Doesn't work with duplicates (see LC 81)"
    ],
    "code": "int l = 0, r = nums.length - 1;\nwhile (l <= r) {\n    int m = l + (r - l) / 2;\n    if (nums[m] == target) return m;\n    if (nums[l] <= nums[m]) {\n        if (nums[l] <= target && target < nums[m]) r = m - 1; else l = m + 1;\n    } else {\n        if (nums[m] < target && target <= nums[r]) l = m + 1; else r = m - 1;\n    }\n}\nreturn -1;",
    "variants": [
      "Find Minimum in Rotated Sorted Array (LC 153)",
      "Search in Rotated Sorted Array II (LC 81) — with duplicates"
    ],
    "animation": "binarySearch",
    "summary": "Search for a target in a sorted array rotated at an unknown pivot; return its index or -1."
  },
  {
    "id": 875,
    "name": "Koko Eating Bananas",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "minimum rate/capacity satisfying a constraint within h hours",
      "binary search on the answer space"
    ],
    "coreIdea": "Binary search on the eating speed (1 to max(piles)). For each candidate speed, check if Koko can finish within h hours. Minimize the valid speed.",
    "coreIdeaHinglish": "Speed pe binary search karo (1 se max pile tak). Har candidate speed ke liye check karo ki h hours me khatam hoga ya nahi. Valid speed me minimum dhundo.",
    "approach": [
      "l = 1, r = the largest pile",
      "While l < r: m = l + (r - l) / 2",
      "hours = sum of (p + m - 1) / m over all piles (p / m rounded up)",
      "If hours <= h: r = m, else l = m + 1",
      "Return l"
    ],
    "time": "O(n log M) where M = the largest pile",
    "space": "O(1)",
    "pitfalls": [
      "Round up with (p + m - 1) / m: p / m between two ints already rounds down, so Math.ceil(p / m) comes too late",
      "r = m (not m - 1) on success — m itself could be the answer",
      "Search space is [1, largest pile]: starting at 0 can make m = 0, a division by zero"
    ],
    "code": "int l = 1, r = Arrays.stream(piles).max().getAsInt();\nwhile (l < r) {\n    int m = l + (r - l) / 2;\n    long hours = 0;\n    for (int p : piles) hours += (p + m - 1) / m;\n    if (hours <= h) r = m; else l = m + 1;\n}\nreturn l;",
    "variants": [
      "Capacity to Ship Packages (LC 1011)",
      "Minimum Number of Days to Make m Bouquets (LC 1482)"
    ],
    "summary": "Find the minimum eating speed (bananas/hour) for Koko to finish all piles within h hours."
  },
  {
    "id": 74,
    "name": "Search a 2D Matrix",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "search in matrix where rows are sorted and first element of each row > last of previous",
      "treat 2D matrix as a flat sorted array"
    ],
    "coreIdea": "The matrix is a flat sorted array. Map index i → (i / cols, i % cols). Binary search on [0, rows * cols - 1].",
    "coreIdeaHinglish": "Matrix ko flat sorted array maan lo. Index i = row * cols + col. Ulta bhi karo: row = i / cols, col = i % cols. Phir normal binary search.",
    "approach": [
      "l = 0, r = rows * cols - 1",
      "While l <= r: m = l + (r - l) / 2, val = matrix[m / cols][m % cols]",
      "If val == target: return true; if val < target: l = m + 1, else r = m - 1",
      "Nothing found: return false"
    ],
    "time": "O(log(m·n))",
    "space": "O(1)",
    "pitfalls": [
      "Index mapping: row = m / cols, col = m % cols (divide by the number of columns, not rows)",
      "Prerequisite: first element of each row > last element of previous row (so the rows read as one sorted list)",
      "Different from LC 240 (Search a 2D Matrix II) where only rows and columns are sorted"
    ],
    "code": "int l = 0, r = matrix.length * matrix[0].length - 1;\nwhile (l <= r) {\n    int m = l + (r - l) / 2, cols = matrix[0].length;\n    int val = matrix[m / cols][m % cols];\n    if (val == target) return true;\n    if (val < target) l = m + 1; else r = m - 1;\n}\nreturn false;",
    "variants": [
      "Search a 2D Matrix II (LC 240) — rows and cols sorted separately"
    ],
    "summary": "Determine if a target value exists in an m×n matrix where each row is sorted and starts above the last number of the row before."
  },
  {
    "id": 981,
    "name": "Time Based Key-Value Store",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "key-value store with timestamps — get latest value at or before a given time",
      "find the closest earlier timestamp: a sorted map (TreeMap) or binary search"
    ],
    "coreIdea": "Keep a TreeMap (timestamp → value) for each key. On get, floorEntry finds the largest timestamp ≤ given time. Return its value (or \"\" if none).",
    "coreIdeaHinglish": "Har key ke liye ek TreeMap (timestamp → value) rakho. get pe floorEntry sabse bada timestamp deta hai jo diye gaye time se chhota ya barabar ho. Uski value return karo, entry nahi mili? \"\" return karo.",
    "approach": [
      "map: key → TreeMap (timestamp → value)",
      "set: computeIfAbsent makes the TreeMap for a new key, then put(timestamp, value)",
      "get: unknown key → return \"\"",
      "entry = floorEntry(timestamp): null → return \"\", otherwise return entry.getValue()"
    ],
    "time": "O(log n) for get and for set",
    "space": "O(n)",
    "pitfalls": [
      "Use a TreeMap inside, not a HashMap: a HashMap can only find the exact timestamp",
      "floorEntry means ≤, lowerEntry means < and would miss a value saved at exactly that time",
      "floorEntry returns null when every timestamp is later: check for null before getValue(), and return \"\""
    ],
    "code": "Map<String, TreeMap<Integer, String>> map = new HashMap<>();\nvoid set(String key, String value, int timestamp) {\n    map.computeIfAbsent(key, k -> new TreeMap<>()).put(timestamp, value);\n}\nString get(String key, int timestamp) {\n    if (!map.containsKey(key)) return \"\";\n    var entry = map.get(key).floorEntry(timestamp);\n    return entry == null ? \"\" : entry.getValue();\n}",
    "variants": [
      "Design an Ordered Stream (LC 1656)"
    ],
    "summary": "Design a key-value store supporting set(key, value, timestamp) and get(key, timestamp) queries."
  },
  {
    "id": 162,
    "name": "Find Peak Element",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "find any peak element (greater than neighbors) in O(log n)",
      "the places just outside the array count as -∞, so a peak always exists"
    ],
    "coreIdea": "Binary search: if nums[m] < nums[m+1], peak is to the right (ascending slope). Otherwise peak is at m or to the left. Converge to any peak.",
    "coreIdeaHinglish": "Mid ke right neighbor se compare karo. nums[m] < nums[m+1]? Peak right me hai (slope upar ja rahi hai). Warna peak m pe ya left me hai.",
    "approach": [
      "l = 0, r = nums.length - 1",
      "While l < r: m = l + (r - l) / 2",
      "If nums[m] > nums[m+1]: r = m",
      "Else: l = m + 1",
      "Return l (an index, not a value)"
    ],
    "time": "O(log n)",
    "space": "O(1)",
    "pitfalls": [
      "Any peak is valid — not necessarily the global maximum",
      "r = m (not m - 1) when nums[m] > nums[m+1] — m could be the peak",
      "Loop while l < r (not <=): then m + 1 is always inside the array and needs no bounds check"
    ],
    "code": "int l=0, r=nums.length-1;\nwhile (l<r) {\n    int m=l+(r-l)/2;\n    if (nums[m]>nums[m+1]) r=m; else l=m+1;\n}\nreturn l;",
    "variants": [
      "Find in Mountain Array (LC 1095)",
      "Peak Index in a Mountain Array (LC 852)"
    ],
    "summary": "Find any peak element — one strictly greater than its neighbors — in O(log n)."
  },
  {
    "id": 540,
    "name": "Single Element in a Sorted Array",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "find the element that appears only once in a sorted array of pairs",
      "O(log n) — binary search on even indices"
    ],
    "coreIdea": "Before the single element, pairs occupy (even, odd) index positions. After it, pairs shift to (odd, even). Binary search on even indices: if nums[m] == nums[m+1], single is to the right; otherwise it is at m or to the left.",
    "coreIdeaHinglish": "Single element se pehle pairs (even, odd) me hain. Baad me shift ho jaate hain. Even m ko m+1 se compare karo — same hai? Single right me hai. Alag hai? Single m pe ya left me hai.",
    "approach": [
      "l = 0, r = nums.length - 1 (both even, and they stay even)",
      "While l < r: m = l + (r - l) / 2; if m is odd: m--",
      "If nums[m] == nums[m+1]: l = m + 2, else r = m",
      "Return nums[l]"
    ],
    "time": "O(log n)",
    "space": "O(1)",
    "pitfalls": [
      "Force m to an even index (m-- if m % 2 == 1) to maintain the invariant",
      "l = m + 2 (not m + 1) when the two are equal: m + 1 is odd, and the loop can get stuck there",
      "Loop ends at l == r — that's the single element"
    ],
    "code": "int l = 0, r = nums.length - 1;\nwhile (l < r) {\n    int m = l + (r - l) / 2;\n    if (m % 2 == 1) m--;\n    if (nums[m] == nums[m+1]) l = m + 2; else r = m;\n}\nreturn nums[l];",
    "variants": [
      "Single Number (LC 136) — XOR approach O(n)",
      "Single Number II (LC 137)"
    ],
    "summary": "Find the single element in a sorted array where every other element appears exactly twice."
  },
  {
    "id": 1011,
    "name": "Capacity to Ship Packages Within D Days",
    "difficulty": "Medium",
    "pattern": "Binary Search",
    "trigger": [
      "minimum capacity to complete task within d days",
      "binary search on answer space (capacity)"
    ],
    "coreIdea": "Binary search on capacity [max(weights), sum(weights)]. For each candidate capacity, simulate shipping greedily — check if all packages fit within D days.",
    "coreIdeaHinglish": "Capacity pe binary search karo. Har candidate capacity ke liye simulate karo — greedy ship karo aur dekho D days me khatam hoga ya nahi. Valid capacity me minimum dhundo.",
    "approach": [
      "l = the heaviest package, r = the sum of all weights",
      "While l < r: m = l + (r - l) / 2, days = 1, cap = 0",
      "Load in order: if cap + w > m, start a new day (days++, cap = 0); then cap += w",
      "If days <= D: r = m, else l = m + 1",
      "Return l"
    ],
    "time": "O(n log S) where S = sum(weights)",
    "space": "O(1)",
    "pitfalls": [
      "l starts at the heaviest package — a smaller ship could never carry it",
      "Start with days = 1, and open a new day when the next weight would exceed m",
      "r = m on success (m itself could be the minimum valid capacity)"
    ],
    "code": "int l=Arrays.stream(weights).max().getAsInt(), r=Arrays.stream(weights).sum();\nwhile (l<r) {\n    int m=l+(r-l)/2, days=1, cap=0;\n    for (int w:weights) { if (cap+w>m){days++;cap=0;} cap+=w; }\n    if (days<=D) r=m; else l=m+1;\n}\nreturn l;",
    "variants": [
      "Koko Eating Bananas (LC 875)",
      "Split Array Largest Sum (LC 410)"
    ],
    "summary": "Find the minimum ship weight capacity to ship all packages in order within d days."
  }
]);
