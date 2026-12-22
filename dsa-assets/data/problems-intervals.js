// Intervals — 6 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 56,
    "name": "Merge Intervals",
    "difficulty": "Medium",
    "pattern": "Intervals",
    "trigger": [
      "overlapping intervals",
      "merge/combine ranges",
      "output non-overlapping set"
    ],
    "coreIdea": "Sort by start. For each interval, if it overlaps cur, the last merged one (start ≤ end of cur), extend the end. Otherwise add cur to the result and start a new cur.",
    "coreIdeaHinglish": "Intervals ko start ke basis pe sort karo. Phir ek-ek karke dekho: agar naya interval cur se overlap karta hai (start ≤ cur ka end), toh end ko merge karo (max lo). Nahi toh cur ko res me daalo aur naya cur shuru karo.",
    "approach": [
      "Sort by start; cur = intervals[0]",
      "For each next interval: if it starts at or before cur[1], cur[1] = max of both ends",
      "Else there is a gap: add cur to res, and this interval is the new cur",
      "After the loop, add the last cur"
    ],
    "time": "O(n log n)",
    "space": "O(n)",
    "pitfalls": [
      "Take max of ends, don't just assign the new end (the interval may be fully inside cur)",
      "Must sort by start first",
      "Add the last cur after the loop; with a single interval it is the only one added"
    ],
    "code": "Arrays.sort(intervals,(a,b)->a[0]-b[0]);\nList<int[]> res=new ArrayList<>();\nint[] cur=intervals[0];\nfor(int i=1;i<intervals.length;i++){\n    if(intervals[i][0]<=cur[1]) cur[1]=Math.max(cur[1],intervals[i][1]);\n    else{ res.add(cur); cur=intervals[i]; }\n}\nres.add(cur);\nreturn res.toArray(new int[0][]);",
    "variants": [
      "Insert Interval (LC 57)",
      "Non-overlapping Intervals (LC 435)"
    ],
    "summary": "Merge all overlapping intervals from a list and return the resulting non-overlapping intervals."
  },
  {
    "id": 57,
    "name": "Insert Interval",
    "difficulty": "Medium",
    "pattern": "Intervals",
    "trigger": [
      "insert into sorted non-overlapping intervals",
      "merge after insert",
      "no re-sort allowed"
    ],
    "coreIdea": "One pass, three cases. The interval ends before the new one starts: copy it. It starts after the new one ends: add the new one first, then this one. Otherwise they overlap: stretch the new one.",
    "coreIdeaHinglish": "Ek hi loop, teen cases. Interval newInterval ke start se pehle khatam ho jaye? Seedha copy karo. newInterval ke end ke baad shuru ho? Pehle newInterval daalo, phir yeh interval. Warna overlap hai: newInterval me merge karo (min/max lo).",
    "approach": [
      "For each iv: if newInterval is already in, or iv ends before it starts, copy iv",
      "Else if iv starts after newInterval ends: add newInterval, then iv; inserted = true",
      "Else they overlap: newInterval = [min of the starts, max of the ends]",
      "After the loop, add newInterval if inserted is still false"
    ],
    "time": "O(n)",
    "space": "O(n)",
    "pitfalls": [
      "Touching intervals merge too: compare with iv[1] < newInterval[0] and iv[0] > newInterval[1], not <= and >=",
      "Take min of starts and max of ends during merge",
      "Don't forget if (!inserted) after the loop: when no interval starts after newInterval ends, it has not been added yet"
    ],
    "code": "List<int[]> res=new ArrayList<>(); boolean inserted=false;\nfor(int[] iv:intervals){\n    if(inserted||iv[1]<newInterval[0]) res.add(iv);\n    else if(iv[0]>newInterval[1]){ res.add(newInterval); res.add(iv); inserted=true; }\n    else{ newInterval[0]=Math.min(newInterval[0],iv[0]); newInterval[1]=Math.max(newInterval[1],iv[1]); }\n}\nif(!inserted) res.add(newInterval);\nreturn res.toArray(new int[0][]);",
    "variants": [
      "Merge Intervals (LC 56)",
      "Range Module (LC 715)"
    ],
    "summary": "Insert a new interval into a sorted non-overlapping list, merging any overlapping intervals."
  },
  {
    "id": 435,
    "name": "Non-overlapping Intervals",
    "difficulty": "Medium",
    "pattern": "Intervals",
    "trigger": [
      "minimum removals to make non-overlapping",
      "maximum non-overlapping subset"
    ],
    "coreIdea": "Sort by end. Greedily keep intervals with earliest end: when two overlap, remove the one with the later end (end stays as it is).",
    "coreIdeaHinglish": "Intervals ko end ke basis pe sort karo. Jo sabse pehle khatam ho, use rakho. Agar next wala overlap kare toh use remove (count++) karo aur end waise hi rakho. Overlap nahi kare toh end update karo.",
    "approach": [
      "Sort by end time",
      "count = 0, end = Integer.MIN_VALUE (end of the last interval kept)",
      "For each iv: if iv[0] >= end, keep it: end = iv[1]",
      "Else it overlaps, remove it: count++",
      "Return count"
    ],
    "time": "O(n log n)",
    "space": "O(n) for Java's sort; the loop itself is O(1)",
    "pitfalls": [
      "Sort by END, not start (sorting by start is a classic wrong approach here)",
      "When overlapping: keep end unchanged (you keep the earlier-ending interval)",
      "Answer is removal count, not kept count"
    ],
    "code": "Arrays.sort(intervals,(a,b)->a[1]-b[1]);\nint count=0, end=Integer.MIN_VALUE;\nfor(int[] iv:intervals){\n    if(iv[0]>=end) end=iv[1]; else count++;\n}\nreturn count;",
    "variants": [
      "Minimum Number of Arrows to Burst Balloons (LC 452)",
      "Merge Intervals (LC 56)"
    ],
    "summary": "Find the minimum number of intervals to remove so the remaining intervals are non-overlapping."
  },
  {
    "id": 252,
    "name": "Meeting Rooms",
    "difficulty": "Easy",
    "pattern": "Intervals",
    "trigger": [
      "can one person attend all meetings?",
      "any two intervals overlap?"
    ],
    "coreIdea": "Sort by start. If any meeting starts before the previous ends, return false.",
    "coreIdeaHinglish": "Meetings ko start time ke basis pe sort karo. Agar koi meeting pichli meeting khatam hone se pehle shuru ho jaye, return false. Sab theek rahe toh return true.",
    "approach": [
      "Sort by start",
      "For i from 1: if intervals[i][0] < intervals[i-1][1], return false",
      "After the loop, return true"
    ],
    "time": "O(n log n)",
    "space": "O(n) for Java's sort; the loop itself is O(1)",
    "pitfalls": [
      "A meeting may start exactly when the one before it ends: use <, not <=",
      "Must sort first before checking pairs",
      "Each meeting is compared with the one before it, so start at i = 1; for i = 0, intervals[i-1] does not exist"
    ],
    "code": "Arrays.sort(intervals,(a,b)->a[0]-b[0]);\nfor(int i=1;i<intervals.length;i++) if(intervals[i][0]<intervals[i-1][1]) return false;\nreturn true;",
    "variants": [
      "Meeting Rooms II (LC 253)",
      "Non-overlapping Intervals (LC 435)"
    ],
    "summary": "Determine if a person can attend all meetings given an array of meeting time intervals."
  },
  {
    "id": 253,
    "name": "Meeting Rooms II",
    "difficulty": "Medium",
    "pattern": "Intervals",
    "trigger": [
      "minimum rooms for all meetings",
      "maximum simultaneous intervals",
      "peak overlap count"
    ],
    "coreIdea": "Split into separately-sorted starts[] and ends[]. Two-pointer sweep: when next start < next end, allocate a room; else this meeting takes the room that just came free: rooms stays, the end pointer moves on.",
    "coreIdeaHinglish": "Starts aur ends ko alag-alag sort karo. Do pointers chalao. Jab naya start current end se pehle aaye, naya room chahiye. Warna jo room abhi free hua wahi le lo aur end pointer aage badhao. rooms kabhi ghatta nahi, isliye akhir me wahi answer hai.",
    "approach": [
      "Copy the starts into starts[] and the ends into ends[]; sort both separately",
      "rooms = 0, j = 0",
      "For each start: if it is before ends[j], no room is free: rooms++",
      "Else a meeting has ended and its room is reused: j++",
      "Return rooms"
    ],
    "time": "O(n log n)",
    "space": "O(n)",
    "pitfalls": [
      "Sort starts and ends independently — don't sort as pairs",
      "Condition is < not <= (equal means previous ended exactly as this starts — no overlap)",
      "No rooms-- in the else branch: the new meeting takes the free room at once, so rooms never goes down and ends as the peak"
    ],
    "code": "int[] starts=new int[intervals.length], ends=new int[intervals.length];\nfor(int i=0;i<intervals.length;i++){ starts[i]=intervals[i][0]; ends[i]=intervals[i][1]; }\nArrays.sort(starts); Arrays.sort(ends);\nint rooms=0, j=0;\nfor(int i=0;i<starts.length;i++){\n    if(starts[i]<ends[j]) rooms++; else j++;\n}\nreturn rooms;",
    "variants": [
      "Meeting Rooms (LC 252)",
      "Minimum Number of Platforms (classic)"
    ],
    "summary": "Find the minimum number of conference rooms required to schedule all meetings."
  },
  {
    "id": 1851,
    "name": "Minimum Interval to Include Each Query",
    "difficulty": "Hard",
    "pattern": "Intervals",
    "trigger": [
      "for each query find smallest containing interval",
      "offline queries on intervals",
      "min-heap sweep"
    ],
    "coreIdea": "Sort intervals by start; process queries offline sorted. Min-heap keyed by size. Per query: push all intervals with start ≤ q; pop expired (end < q); answer is heap top's size.",
    "coreIdeaHinglish": "Intervals ko start ke hisaab se sort karo. Queries ko bhi sort karo (original index yaad rakho). Har query ke liye heap mein wo intervals daalo jinka start ≤ query hai. Jinka end bhi query se chhota hai unhe nikaalo. Heap top answer hai.",
    "approach": [
      "Sort intervals by start; sort idx, the positions of the queries, by query value",
      "pq = min-heap of {size, end}, smallest size on top",
      "For each query q: add every interval with start <= q",
      "While the top ended before q (pq.peek()[1] < q), poll it",
      "ans[qi] = the size on top, or -1 if pq is empty"
    ],
    "time": "O(n log n + q log q)",
    "space": "O(n+q)",
    "pitfalls": [
      "Heap key is interval SIZE (r-l+1), not start time",
      "Must restore original query order in the output: sort the positions (idx), not queries itself",
      "Lazy deletion: pop expired intervals only when peeking, not eagerly"
    ],
    "code": "Arrays.sort(intervals,(a,b)->a[0]-b[0]);\nInteger[] idx=new Integer[queries.length];\nfor(int i=0;i<idx.length;i++) idx[i]=i;\nArrays.sort(idx,(a,b)->queries[a]-queries[b]);\nPriorityQueue<int[]> pq=new PriorityQueue<>((a,b)->a[0]-b[0]); // {size, end}\nint[] ans=new int[queries.length]; int next=0;\nfor(int qi:idx){\n    int q=queries[qi];\n    while(next<intervals.length&&intervals[next][0]<=q){\n        int[] iv=intervals[next++];\n        pq.offer(new int[]{iv[1]-iv[0]+1,iv[1]});\n    }\n    while(!pq.isEmpty()&&pq.peek()[1]<q) pq.poll(); // ended before q\n    ans[qi]=pq.isEmpty()?-1:pq.peek()[0];\n}\nreturn ans;",
    "variants": [
      "Meeting Rooms II (LC 253)",
      "My Calendar I (LC 729)"
    ],
    "summary": "For each query value, find the length of the smallest interval [l, r] such that l ≤ query ≤ r."
  }
]);
