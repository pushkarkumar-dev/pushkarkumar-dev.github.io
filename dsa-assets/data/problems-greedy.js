// Greedy — 7 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 55,
    "name": "Jump Game",
    "difficulty": "Medium",
    "pattern": "Greedy",
    "trigger": [
      "can you reach the end?",
      "each element is max jump length",
      "reachability check"
    ],
    "coreIdea": "Track the farthest reachable index. If current index exceeds it, we're stuck — return false.",
    "coreIdeaHinglish": "Ek 'reach' variable rakho — ab tak kitna door ja sakte ho. Har index pe check karo: agar index hi reach se aage nikal gaya, matlab wahan pahunche hi nahi — false. Nahi toh reach update karo.",
    "approach": [
      "reach = 0",
      "For each index i: if i > reach, return false",
      "reach = Math.max(reach, i + nums[i])",
      "Return true after the loop"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Check i > reach BEFORE updating (can't stand on an unreachable index)",
      "reach = i + nums[i], not nums[i] alone",
      "No need to check reach >= n-1 separately — the loop handles it"
    ],
    "code": "int reach=0;\nfor(int i=0;i<nums.length;i++){\n    if(i>reach) return false;\n    reach=Math.max(reach,i+nums[i]);\n}\nreturn true;",
    "variants": [
      "Jump Game II (LC 45)",
      "Jump Game III (LC 1306)"
    ],
    "summary": "Determine if you can reach the last index of an array, where each element is the maximum jump length from that position."
  },
  {
    "id": 134,
    "name": "Gas Station",
    "difficulty": "Medium",
    "pattern": "Greedy",
    "trigger": [
      "circular route feasibility",
      "net gain/loss per stop",
      "can you complete the circuit?"
    ],
    "coreIdea": "One loop, two sums of gas - cost: total and tank. When tank goes negative, start moves to the next station and tank goes back to 0. At the end, total >= 0 means that start works; otherwise it is impossible.",
    "coreIdeaHinglish": "Ek hi loop me total aur tank dono jodo. Tank negative ho jaye toh start ko agle station pe reset karo aur tank zero karo. Akhir me total >= 0? start return karo, warna -1.",
    "approach": [
      "total = 0, tank = 0, start = 0",
      "For each i: d = gas[i] - cost[i]; add d to total and to tank",
      "If tank < 0: start = i + 1; tank = 0",
      "Return start if total >= 0, else -1"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Keep total apart from tank: tank is reset, total is not, and total decides between start and -1 at the end",
      "When resetting, set tank = 0 (don't carry the negative leftover)",
      "You don't need to verify the found start: total >= 0 guarantees it's correct"
    ],
    "code": "int total=0, tank=0, start=0;\nfor(int i=0;i<gas.length;i++){\n    int d=gas[i]-cost[i]; total+=d; tank+=d;\n    if(tank<0){ start=i+1; tank=0; }\n}\nreturn total>=0 ? start : -1;",
    "variants": [
      "Jump Game (LC 55)",
      "Minimum Cost to Complete a Trip (LC 2187)"
    ],
    "summary": "Find the starting gas station from which a car can complete a full circular route, or -1 if impossible."
  },
  {
    "id": 45,
    "name": "Jump Game II",
    "difficulty": "Medium",
    "pattern": "Greedy",
    "trigger": [
      "minimum jumps to reach end",
      "fewest steps with BFS-level sweep"
    ],
    "coreIdea": "Maintain current jump boundary (curEnd) and farthest reachable. Increment jumps only when forced to cross to the next level.",
    "coreIdeaHinglish": "Ek 'curEnd' aur 'farthest' tracker rakho. Jab current index curEnd pe pahunche, ek jump use hua — jumps++ aur curEnd ko farthest pe le jao. Greedy: har jump mein maximum coverage lo.",
    "approach": [
      "jumps = curEnd = farthest = 0",
      "For each i < nums.length - 1: farthest = Math.max(farthest, i + nums[i])",
      "If i == curEnd: jumps++; curEnd = farthest",
      "Return jumps"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Loop while i < nums.length - 1, not nums.length: at the last index i == curEnd can count one jump too many",
      "Increment jumps only when i == curEnd, not every step",
      "farthest is max reachable anywhere; curEnd is boundary of the current jump level"
    ],
    "code": "int jumps=0, curEnd=0, farthest=0;\nfor(int i=0;i<nums.length-1;i++){\n    farthest=Math.max(farthest,i+nums[i]);\n    if(i==curEnd){ jumps++; curEnd=farthest; }\n}\nreturn jumps;",
    "variants": [
      "Jump Game (LC 55)",
      "Jump Game III (LC 1306)"
    ],
    "summary": "Find the minimum number of jumps to reach the last index of an array."
  },
  {
    "id": 846,
    "name": "Hand of Straights",
    "difficulty": "Medium",
    "pattern": "Greedy",
    "trigger": [
      "group cards into consecutive sequences of size groupSize",
      "can you rearrange into straights?"
    ],
    "coreIdea": "Take the smallest card left and build one group from it: remove one card for each of the groupSize consecutive values. Repeat until no cards are left. If a card is missing, return false.",
    "coreIdeaHinglish": "Sabse chhota bacha hua card lo aur wahan se groupSize consecutive cards ka ek group banao, har card ka count 1 ghatao. Jab tak cards bache hain, repeat karo. Koi card nahi mila? false.",
    "approach": [
      "cnt = TreeMap: card → how many are left",
      "While cnt is not empty: first = cnt.firstKey(), the smallest card",
      "For each of the groupSize cards from first on: if it is missing, return false",
      "Else lower its count by 1; at 0, remove the card from cnt",
      "Return true"
    ],
    "time": "O(n log n)",
    "space": "O(n)",
    "pitfalls": [
      "No length check needed: if the cards do not divide evenly, the last group finds one missing",
      "Process keys in sorted order — must start with smallest unplaced",
      "Remove a card from cnt when its count reaches 0: otherwise firstKey() returns it again and the answer is false"
    ],
    "code": "// Hand of Straights — greedy with TreeMap\nTreeMap<Integer,Integer> cnt=new TreeMap<>();\nfor(int c:hand) cnt.merge(c,1,Integer::sum);\nwhile(!cnt.isEmpty()){\n    int first=cnt.firstKey();\n    for(int i=0;i<groupSize;i++){\n        int k=first+i;\n        if(cnt.getOrDefault(k,0)==0) return false;\n        cnt.merge(k,-1,Integer::sum);\n        if(cnt.get(k)==0) cnt.remove(k);\n    }\n}\nreturn true;",
    "variants": [
      "Divide Array in Sets of K Consecutive Numbers (LC 1296)",
      "Task Scheduler (LC 621)"
    ],
    "summary": "Determine if an array of cards can be rearranged into groups of groupSize consecutive cards."
  },
  {
    "id": 1899,
    "name": "Merge Triplets to Form Target Triplet",
    "difficulty": "Medium",
    "pattern": "Greedy",
    "trigger": [
      "element-wise max merge to reach target",
      "select subset of triplets",
      "filter, then check each position"
    ],
    "coreIdea": "Skip any triplet where any element exceeds the target's corresponding value (it corrupts the result). In the others, mark each position that equals the target. If all three positions are marked, return true.",
    "coreIdeaHinglish": "Koi bhi triplet jiska koi element target se bada ho, use skip karo — woh target bigad dega. Baaki triplets me dekho kaunsi position target ke barabar hai, us position ko good mark karo. Teeno good? true.",
    "approach": [
      "good = three flags, all false",
      "For each triplet t: if any value is above the target, skip it",
      "Else for each position i: if t[i] == target[i], good[i] = true",
      "Return true if all three are good"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Filter BEFORE marking — a triplet exceeding target in any dimension is useless",
      "Merging is element-wise max, not addition or overwrite",
      "The three positions may come from three different triplets: don't look for one triplet that has them all"
    ],
    "code": "// Merge Triplets to Form Target — greedy\nboolean[] good=new boolean[3];\nfor(int[] t:triplets){\n    if(t[0]>target[0]||t[1]>target[1]||t[2]>target[2]) continue;\n    for(int i=0;i<3;i++) if(t[i]==target[i]) good[i]=true;\n}\nreturn good[0]&&good[1]&&good[2];",
    "variants": [
      "Maximum AND Sum of Array (LC 2172)"
    ],
    "summary": "Select and merge triplets using element-wise max to form an exact target triplet; determine if it is possible."
  },
  {
    "id": 763,
    "name": "Partition Labels",
    "difficulty": "Medium",
    "pattern": "Greedy",
    "trigger": [
      "partition string so each letter appears in at most one part",
      "last-occurrence boundary expansion"
    ],
    "coreIdea": "Precompute each char's last index. Sweep, extending current partition's end to the last occurrence of each char seen. Emit partition size when index reaches end.",
    "coreIdeaHinglish": "Har character ki last position yaad rakho. Sweep karo — jab bhi koi char mile, current partition ki end ko us char ki last occurrence tak extend karo. Jab current index end pe pahunche, partition daalo aur naya shuru karo.",
    "approach": [
      "For each index i: last[s.charAt(i) - 'a'] = i (keeps the last position of each letter)",
      "start = 0, end = 0, res = empty list",
      "For each i: end = Math.max(end, last[s.charAt(i) - 'a'])",
      "If i == end: res.add(end - start + 1); start = i + 1",
      "Return res"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Each new position overwrites the old one in last, so it ends at the last one: no Math.max needed there",
      "After emitting partition: start = i+1 (not i)",
      "Partition size is end - start + 1"
    ],
    "code": "int[] last=new int[26];\nfor (int i=0;i<s.length();i++) last[s.charAt(i)-'a']=i;\nList<Integer> res=new ArrayList<>();\nint start=0, end=0;\nfor (int i=0;i<s.length();i++) {\n    end=Math.max(end,last[s.charAt(i)-'a']);\n    if (i==end) { res.add(end-start+1); start=i+1; }\n}\nreturn res;",
    "variants": [
      "Non-overlapping Intervals (LC 435)",
      "Merge Intervals (LC 56)"
    ],
    "summary": "Partition a string into as many parts as possible so that each letter appears in at most one part."
  },
  {
    "id": 678,
    "name": "Valid Parenthesis String",
    "difficulty": "Medium",
    "pattern": "Greedy",
    "trigger": [
      "'*' as wildcard for '(' or ')' or empty",
      "valid parens with flexible chars"
    ],
    "coreIdea": "Track range [lo, hi] of possible open-paren counts. '*' fans the range (lo--, hi++). Clamp lo to 0. hi < 0 means impossible. Return lo == 0.",
    "coreIdeaHinglish": "lo aur hi — possible open parens ki min aur max range track karo. '(' pe dono badhao, ')' pe dono ghataao, '*' pe lo ghataao aur hi badhao. Hi 0 se neeche gaya? Impossible. lo ko 0 se neeche kabhi mat jaane do. End mein lo == 0 chahiye.",
    "approach": [
      "lo = hi = 0",
      "For each c: '(' → lo++, hi++; ')' → lo--, hi--; '*' → lo--, hi++",
      "lo never drops below 0: lo = Math.max(lo-1, 0)",
      "If hi < 0: return false",
      "After the loop, return lo == 0"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "lo can go negative when '*' acts as ')' — clamp to 0",
      "hi < 0 means even the best case has unmatched ')' — return false immediately",
      "Return lo == 0 (minimum unmatched opens), not hi == 0"
    ],
    "code": "int lo=0, hi=0;\nfor(char c:s.toCharArray()){\n    if(c=='('){lo++;hi++;}\n    else if(c==')'){lo=Math.max(lo-1,0);hi--;}\n    else{lo=Math.max(lo-1,0);hi++;}\n    if(hi<0) return false;\n}\nreturn lo==0;",
    "variants": [
      "Valid Parentheses (LC 20)",
      "Minimum Add to Make Parentheses Valid (LC 921)"
    ],
    "summary": "Determine if a string with '(', ')', and '*' (wildcard for either bracket or empty) is valid."
  }
]);
