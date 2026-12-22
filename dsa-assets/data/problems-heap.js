// Heap / Priority Queue — 6 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 973,
    "name": "K Closest Points to Origin",
    "difficulty": "Medium",
    "pattern": "Heap / Priority Queue",
    "trigger": [
      "k closest points by Euclidean distance",
      "maintain a top-k set without full sort"
    ],
    "coreIdea": "Max-heap of size k with the farthest point on top (the comparator is reversed). Offer each point. If the heap grows beyond k, poll the farthest. The points left in the heap are the k closest.",
    "coreIdeaHinglish": "Size k ka max-heap banao, sabse door wala point top pe (comparator ulta karo: b - a). Har point offer karo. K se bada hua? Farthest poll karo. Akhir me k closest bachte hain.",
    "approach": [
      "pq = PriorityQueue with the farthest point first (compare x² + y², b minus a)",
      "For each point p: pq.offer(p)",
      "If pq.size() > k: pq.poll() (removes the farthest)",
      "Return the k points left in pq"
    ],
    "time": "O(n log k)",
    "space": "O(k)",
    "pitfalls": [
      "PriorityQueue is a min-heap by default: write the comparator as b - a to get the farthest on top",
      "No need for sqrt — comparing distance² preserves ordering",
      "Poll when size > k, not when size >= k: with >= only k - 1 points are left at the end"
    ],
    "code": "PriorityQueue<int[]> pq = new PriorityQueue<>((a,b) -> b[0]*b[0]+b[1]*b[1] - a[0]*a[0]-a[1]*a[1]);\nfor (int[] p : points) {\n    pq.offer(p);\n    if (pq.size() > k) pq.poll();\n}\nreturn pq.toArray(new int[k][]);",
    "variants": [
      "Kth Largest Element in Array (LC 215)",
      "Top K Frequent Elements (LC 347)"
    ],
    "summary": "Return the k points closest to the origin from a list of 2D points."
  },
  {
    "id": 621,
    "name": "Task Scheduler",
    "difficulty": "Medium",
    "pattern": "Heap / Priority Queue",
    "trigger": [
      "minimum intervals to schedule tasks with cooldown n between same tasks",
      "greedy — most frequent task drives the schedule"
    ],
    "coreIdea": "The most frequent task leaves (maxFreq - 1) × n idle slots between its runs. Every other task fills up to maxFreq - 1 of them. The answer is the number of tasks plus the slots that are still empty.",
    "coreIdeaHinglish": "Sabse frequent task apne beech me (maxFreq - 1) × n idle slots chhodta hai. Har doosra task unme se zyada se zyada maxFreq - 1 slots bharta hai. Answer = total tasks + jitne slots khaali bache.",
    "approach": [
      "Count each task in freq, then sort freq; maxFreq = freq[25]",
      "idleSlots = (maxFreq - 1) × n",
      "For every other task: idleSlots -= Math.min(freq[i], maxFreq - 1)",
      "Return tasks.length + Math.max(0, idleSlots)"
    ],
    "time": "O(t), t = number of tasks (n here is the cooldown)",
    "space": "O(1) — 26 distinct tasks max",
    "pitfalls": [
      "Subtract Math.min(freq[i], maxFreq - 1), not freq[i]: a task as frequent as the top one fills only maxFreq - 1 gaps",
      "idleSlots can go below 0 when other tasks fill everything: use Math.max(0, idleSlots)",
      "This count needs no heap. The problem sits under heaps because the other common solution runs the clock with a max-heap of counts and a cooldown queue; use that one if you must return the schedule itself"
    ],
    "code": "int[] freq = new int[26];\nfor (char c : tasks) freq[c-'A']++;\nArrays.sort(freq);\nint maxFreq = freq[25], idleSlots = (maxFreq-1)*n;\nfor (int i = 24; i >= 0; i--) idleSlots -= Math.min(freq[i], maxFreq-1);\nreturn tasks.length + Math.max(0, idleSlots);",
    "variants": [
      "Rearrange String K Distance Apart (LC 358)"
    ],
    "summary": "Find the minimum number of CPU intervals to execute all tasks, with n cooldown between identical tasks."
  },
  {
    "id": 215,
    "name": "Kth Largest Element in an Array",
    "difficulty": "Medium",
    "pattern": "Heap / Priority Queue",
    "trigger": [
      "kth largest element (not kth distinct largest)",
      "O(n log k) heap or O(n) QuickSelect"
    ],
    "coreIdea": "Min-heap of size k. Offer each element; if the heap grows beyond k, poll the minimum. The top of the heap is the kth largest.",
    "coreIdeaHinglish": "Size k ka min-heap banao. Har element push karo. K se bada hua? Minimum pop karo. Akhir me heap ka top kth largest hai — kyunki k-1 bade elements bhi heap me hain.",
    "approach": [
      "minHeap = empty PriorityQueue (smallest on top)",
      "For each n: minHeap.offer(n)",
      "If minHeap.size() > k: minHeap.poll() (removes the smallest)",
      "Return minHeap.peek()"
    ],
    "time": "O(n log k)",
    "space": "O(k)",
    "pitfalls": [
      "Min-heap of size k: the top is the kth largest (the other k-1 in the heap are at least as large)",
      "Don't add Collections.reverseOrder(): the heap then keeps the k smallest and returns the kth smallest",
      "QuickSelect gives O(n) avg but is interview-risky; heap is safer"
    ],
    "code": "PriorityQueue<Integer> minHeap = new PriorityQueue<>();\nfor (int n : nums) {\n    minHeap.offer(n);\n    if (minHeap.size() > k) minHeap.poll();\n}\nreturn minHeap.peek();",
    "variants": [
      "K Closest Points to Origin (LC 973)",
      "Top K Frequent Elements (LC 347)"
    ],
    "summary": "Find the kth largest element in an unsorted array without fully sorting it."
  },
  {
    "id": 355,
    "name": "Design Twitter",
    "difficulty": "Medium",
    "pattern": "Heap / Priority Queue",
    "trigger": [
      "social feed: post, follow/unfollow, get top 10 recent tweets from followees",
      "the newest 10 out of many lists: a max-heap by time"
    ],
    "coreIdea": "Keep a list of {tweetId, time} per user. getNewsFeed puts all tweets of the user and of the people they follow in a max-heap by time and takes the first 10.",
    "coreIdeaHinglish": "Har user ke tweets list me rakho, time ke saath. getNewsFeed me apne aur sabhi followees ke saare tweets max-heap me dalo (sabse naya top pe), phir top 10 nikalo.",
    "approach": [
      "postTweet: add {tId, timer++} to the user's list in tweets",
      "follow / unfollow: add f to the user's set in follows, or remove it",
      "getNewsFeed: feed = a copy of the user's set, plus the user",
      "Offer every tweet of everyone in feed to pq, a max-heap by time",
      "Poll up to 10 tweets and return their ids"
    ],
    "time": "O(f + t log t) per getNewsFeed (f = people followed, t = all their tweets and the user's own); faster: put only each user's newest tweet in the heap, and the one before it after a poll",
    "space": "O(T + F) for all tweets (T) and all follows (F)",
    "pitfalls": [
      "User follows themselves implicitly for their own feed",
      "Reverse the comparator (b[1] - a[1]) so that the newest tweet comes first",
      "A user who never posted has no list, so tweets.get(id) is null: use getOrDefault(id, List.of())"
    ],
    "code": "Map<Integer, List<int[]>> tweets = new HashMap<>(); // userId -> [[tweetId,time]]\nMap<Integer, Set<Integer>> follows = new HashMap<>();\nint timer = 0;\nvoid postTweet(int u, int tId) { tweets.computeIfAbsent(u,k->new ArrayList<>()).add(new int[]{tId,timer++}); }\nvoid follow(int u, int f) { follows.computeIfAbsent(u,k->new HashSet<>()).add(f); }\nvoid unfollow(int u, int f) { if(follows.containsKey(u)) follows.get(u).remove(f); }\nList<Integer> getNewsFeed(int u) {\n    PriorityQueue<int[]> pq = new PriorityQueue<>((a,b)->b[1]-a[1]);\n    Set<Integer> feed = new HashSet<>(follows.getOrDefault(u, new HashSet<>()));\n    feed.add(u);\n    for (int id : feed) for (int[] t : tweets.getOrDefault(id, List.of())) pq.offer(t);\n    List<Integer> res = new ArrayList<>();\n    while (!pq.isEmpty() && res.size() < 10) res.add(pq.poll()[0]);\n    return res;\n}",
    "variants": [
      "Merge K Sorted Lists (LC 23)"
    ],
    "summary": "Design a simplified Twitter supporting tweet, follow, unfollow, and a 10-tweet news feed."
  },
  {
    "id": 1834,
    "name": "Single-Threaded CPU",
    "difficulty": "Medium",
    "pattern": "Heap / Priority Queue",
    "trigger": [
      "simulate CPU: pick available task with smallest processing time",
      "greedy scheduling with time jumps when CPU is idle"
    ],
    "coreIdea": "Sort tasks by enqueue time and keep a clock, time. When the CPU is free, offer all tasks with enqueue ≤ time to a min-heap of {processing time, original index}. Poll the shortest. If the heap is empty, jump to the next task's enqueue time.",
    "coreIdeaHinglish": "Enqueue time se sort karo. time variable ko ghadi ki tarah chalao. Heap me available tasks rakho (processing time order, tie ho toh original index). Heap empty? time ko next task ke enqueue time pe jump karao.",
    "approach": [
      "t = rows of {enqueue, processing, index}, sorted by enqueue time",
      "While done < n: offer every task with t[next][0] <= time to pq as {processing, index}",
      "If pq is empty: time = t[next][0], then check again",
      "Else poll the shortest job, add its processing time to time, put its index in order",
      "Return order"
    ],
    "time": "O(n log n)",
    "space": "O(n)",
    "pitfalls": [
      "When pq is empty, jump time to t[next][0]; don't count idle ticks one by one",
      "Heap row: {processing, index}. If a[0] equals b[0], compare a[1] with b[1], so ties go by original index",
      "Store the original index in each row before sorting: the sort moves the tasks"
    ],
    "code": "int n=tasks.length;\nint[][] t=new int[n][];\nfor (int i=0;i<n;i++) t[i]=new int[]{tasks[i][0],tasks[i][1],i}; // keep the original index\nArrays.sort(t,(a,b)->a[0]-b[0]);\nPriorityQueue<int[]> pq=new PriorityQueue<>((a,b)->a[0]!=b[0]?a[0]-b[0]:a[1]-b[1]);\nint[] order=new int[n]; int done=0, next=0, time=0;\nwhile (done<n) {\n    while (next<n && t[next][0]<=time) { pq.offer(new int[]{t[next][1],t[next][2]}); next++; }\n    if (pq.isEmpty()) { time=t[next][0]; continue; }\n    int[] job=pq.poll(); time+=job[0]; order[done++]=job[1];\n}\nreturn order;",
    "variants": [
      "Task Scheduler (LC 621)"
    ],
    "summary": "Given tasks with enqueue times and processing times, output the order a single-threaded CPU processes them."
  },
  {
    "id": 295,
    "name": "Find Median from Data Stream",
    "difficulty": "Hard",
    "pattern": "Heap / Priority Queue",
    "trigger": [
      "median of a growing stream in O(log n) add, O(1) find",
      "two heaps: max-heap (lower half) + min-heap (upper half)"
    ],
    "coreIdea": "Two heaps: small, a max-heap for the lower half, and large, a min-heap for the upper half. small has the same size as large or one more. Median is the top of small, or the average of both tops when the sizes are equal.",
    "coreIdeaHinglish": "Do heaps: small (max-heap) lower half ke liye, large (min-heap) upper half ke liye. Sizes balance rakho: small barabar ya ek zyada. Median = small ka top, ya sizes barabar hon toh dono tops ka average.",
    "approach": [
      "addNum: small.offer(num), then move small's largest over: large.offer(small.poll())",
      "If large now has more numbers than small: move large's smallest back to small",
      "findMedian: if small has one more, return small.peek()",
      "Else return (small.peek() + large.peek()) / 2.0"
    ],
    "time": "O(log n) add, O(1) find",
    "space": "O(n)",
    "pitfalls": [
      "PriorityQueue is a min-heap by default: small needs Collections.reverseOrder()",
      "Send every new number through small into large: that keeps all of small ≤ all of large without a comparison",
      "small may hold one number more than large, never the other way round: that extra one is the median"
    ],
    "code": "PriorityQueue<Integer> small=new PriorityQueue<>(Collections.reverseOrder()); // max-heap\nPriorityQueue<Integer> large=new PriorityQueue<>(); // min-heap\n\nvoid addNum(int num) {\n    small.offer(num);\n    large.offer(small.poll());\n    if (large.size()>small.size()) small.offer(large.poll());\n}\ndouble findMedian() {\n    return small.size()>large.size() ? small.peek() : (small.peek()+large.peek())/2.0;\n}",
    "variants": [
      "Sliding Window Median (LC 480)"
    ],
    "summary": "Design a data structure that supports adding numbers and finding the current median in O(log n)."
  }
]);
