// Stack — 8 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 739,
    "name": "Daily Temperatures",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "next warmer day for each index",
      "monotonic decreasing stack"
    ],
    "coreIdea": "Monotonic decreasing stack of day indexes; the temperature is looked up in the array. When a warmer day arrives, pop all colder days — their wait time is now known (current index - stored index).",
    "coreIdeaHinglish": "Stack me sirf index rakho, temperature array se dekho. Warmer day mila? Sab colder days pop karo aur unka answer fill karo. Stack sirf un days ka hai jinka answer abhi pata nahi.",
    "approach": [
      "res = all zeros, stack = empty",
      "For each day i: while the stack is not empty and temperatures[i] > temperatures[stack.peek()], pop that day and set res[day] = i - day",
      "Push i",
      "Return res"
    ],
    "time": "O(n)",
    "space": "O(n)",
    "pitfalls": [
      "Store INDEX in the stack — needed to compute the distance",
      "new int[n] is all zeros already: days left on the stack correctly keep 0 for 'no warmer day'",
      "Strictly greater (>, not >=): equal temperature is NOT warmer"
    ],
    "code": "int[] res = new int[temperatures.length];\nDeque<Integer> stack = new ArrayDeque<>();\nfor (int i = 0; i < temperatures.length; i++) {\n    while (!stack.isEmpty() && temperatures[i] > temperatures[stack.peek()])\n        res[stack.peek()] = i - stack.pop();\n    stack.push(i);\n}\nreturn res;",
    "variants": [
      "Next Greater Element I (LC 496)",
      "Online Stock Span (LC 901)"
    ],
    "animation": "monoStack",
    "summary": "For each day's temperature, return how many days you must wait for a warmer temperature (0 if none)."
  },
  {
    "id": 22,
    "name": "Generate Parentheses",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "all valid combinations of n pairs of parentheses",
      "backtracking with open/close count constraints"
    ],
    "coreIdea": "Backtrack with two rules: add '(' only when open < n; add ')' only when close < open. When both reach n, record the string.",
    "coreIdeaHinglish": "Backtrack karo. '(' tabhi add karo jab open < n. ')' tabhi add karo jab close < open — kyunki close kabhi open se aage nahi ja sakta. Dono n ho gaye? Result me daalo.",
    "approach": [
      "bt(cur, open, close, n): if cur has 2n characters, add cur.toString() to res and return",
      "If open < n: append '(', call bt with open + 1, then delete it again",
      "If close < open: append ')', call bt with close + 1, then delete it again",
      "Start with an empty StringBuilder and 0, 0; return res"
    ],
    "time": "O(4ⁿ / √n) — Catalan number",
    "space": "O(n) stack depth",
    "pitfalls": [
      "close < open (not <=) — closing bracket can't precede a matching open bracket",
      "n is number of PAIRS — total string length is 2n",
      "No explicit validity check needed — constraints guarantee validity"
    ],
    "code": "List<String> res = new ArrayList<>();\nvoid bt(StringBuilder cur, int open, int close, int n) {\n    if (cur.length() == 2*n) { res.add(cur.toString()); return; }\n    if (open < n)  { cur.append('('); bt(cur, open+1, close, n); cur.deleteCharAt(cur.length()-1); }\n    if (close < open) { cur.append(')'); bt(cur, open, close+1, n); cur.deleteCharAt(cur.length()-1); }\n}\nbt(new StringBuilder(), 0, 0, n);\nreturn res;",
    "variants": [
      "Letter Combinations of a Phone Number (LC 17)",
      "Valid Parentheses (LC 20)"
    ],
    "summary": "Generate all combinations of n pairs of well-formed parentheses."
  },
  {
    "id": 150,
    "name": "Evaluate Reverse Polish Notation",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "evaluate postfix (RPN) expression",
      "operators applied to the last two stack elements"
    ],
    "coreIdea": "Stack. Numbers → push. Operator → pop b then a, compute a op b, push result. Order matters: b is popped first.",
    "coreIdeaHinglish": "Number mila? Push. Operator mila? Do pop karo — pehla pop b, doosra pop a. a op b compute karo aur push. Note karo: b pehle nikalta hai, a baad me.",
    "approach": [
      "For each token: if it is an operator, b = stack.pop(), a = stack.pop(), then push a op b",
      "Else push Long.parseLong(tok)",
      "Return stack.pop(), as an int"
    ],
    "time": "O(n)",
    "space": "O(n)",
    "pitfalls": [
      "Pop order: b = stack.pop() first, then a — compute a-b and a/b, not b-a",
      "Division truncates toward zero, and a/b on whole numbers does that in Java. Math.floorDiv would turn -7/2 into -4",
      "\"+-*/\".contains(tok) looks for the whole token, so \"-3\" is safe; testing only its first character would take it for a minus"
    ],
    "code": "Deque<Long> stack = new ArrayDeque<>();\nfor (String tok : tokens) {\n    if (\"+-*/\".contains(tok)) {\n        long b = stack.pop(), a = stack.pop();\n        stack.push(tok.equals(\"+\") ? a+b : tok.equals(\"-\") ? a-b : tok.equals(\"*\") ? a*b : a/b);\n    } else stack.push(Long.parseLong(tok));\n}\nreturn stack.pop().intValue();",
    "variants": [
      "Basic Calculator (LC 224)",
      "Basic Calculator II (LC 227)"
    ],
    "summary": "Evaluate an arithmetic expression given in Reverse Polish Notation."
  },
  {
    "id": 853,
    "name": "Car Fleet",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "count fleets reaching destination — cars that can't overtake merge",
      "sort by position, then compare arrival times with the fleet ahead"
    ],
    "coreIdea": "Sort cars by position descending (closest to target first). Compute time-to-destination per car. If a car's time ≤ the fleet ahead's time, it merges. Only that one time is kept, in prev: a larger time is a new fleet.",
    "coreIdeaHinglish": "Position se descending sort karo. Har car ka time = (target - pos) / speed. Agar time ≤ prev (aage wale fleet ka time) hai, woh merge ho jaati hai. Zyada time? Naya fleet: fleets++ aur prev = t.",
    "approach": [
      "Sort the car indexes by position, closest to the target first",
      "For each car: t = (target - position) / speed, as a double",
      "If t > prev: a new fleet, so fleets++ and prev = t",
      "Else the car joins the fleet ahead and prev stays",
      "Return fleets"
    ],
    "time": "O(n log n)",
    "space": "O(n)",
    "pitfalls": [
      "Sort DESCENDING by position — process cars closest to target first",
      "Test t > prev, not t >= prev: equal arrival = simultaneous = same fleet",
      "Cast to double before you divide: whole-number division can make different times equal"
    ],
    "code": "// Fleet count: a faster car joins the slower one ahead of it\nint fleets = 0;\nInteger[] idx = IntStream.range(0, position.length).boxed().toArray(Integer[]::new);\nArrays.sort(idx, (a,b) -> position[b] - position[a]);\ndouble prev = 0;\nfor (int i : idx) {\n    double t = (double)(target - position[i]) / speed[i];\n    if (t > prev) { fleets++; prev = t; }\n}\nreturn fleets;",
    "variants": [
      "Car Fleet II (LC 1776)"
    ],
    "summary": "Find how many groups of cars (fleets) arrive at a destination, where a faster car behind a slower one merges into its fleet."
  },
  {
    "id": 71,
    "name": "Simplify Path",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "simplify Unix path: handle '..', '.', and multiple consecutive slashes"
    ],
    "coreIdea": "Split on '/'. For each part: '..' → pop stack (if non-empty); '.' or '' → skip; else → push. Rejoin with '/' and prepend '/'.",
    "coreIdeaHinglish": "Path ko '/' pe split karo. '..' mila? Stack se pop. '.' ya empty string? Skip. Baaki sab push. Akhir me stack ke top se shuru karke har part ko '/' ke saath aage lagao. Kuch nahi bacha? '/' return karo.",
    "approach": [
      "Split path on '/', stack = empty",
      "For each part: '..' pops if the stack is not empty; '' and '.' are skipped; anything else is pushed",
      "From the top of the stack down: insert '/' + s at the front of sb",
      "Return sb, or '/' if it is empty"
    ],
    "time": "O(n²) worst case: insert(0, …) shifts the text each time; O(n) if you read the stack from the bottom and append",
    "space": "O(n)",
    "pitfalls": [
      "Multiple slashes produce empty strings from split — skip '' tokens",
      "'..' on empty stack → do nothing (already at root)",
      "Always prepend '/' — root is always present in an absolute path"
    ],
    "code": "Deque<String> stack=new ArrayDeque<>();\nfor (String part : path.split(\"/\")) {\n    if (part.equals(\"..\")) { if (!stack.isEmpty()) stack.pop(); }\n    else if (!part.isEmpty() && !part.equals(\".\")) stack.push(part);\n}\nStringBuilder sb=new StringBuilder();\nfor (String s : stack) sb.insert(0,\"/\"+s);\nreturn sb.length()==0 ? \"/\" : sb.toString();",
    "variants": [
      "Longest Absolute File Path (LC 388)"
    ],
    "summary": "Simplify a Unix-style file path by resolving dots, double-dots, and consecutive slashes."
  },
  {
    "id": 394,
    "name": "Decode String",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "decode nested k[encoded_string] format",
      "brackets can be nested — stack handles depth"
    ],
    "coreIdea": "Two stacks: multipliers and strings. On '[': push state and reset. On ']': pop previous string and append the current one to it k times.",
    "coreIdeaHinglish": "Do stacks — ek multipliers ke liye, ek strings ke liye. '[' mila? Dono push karo, reset. ']' mila? Pop karo, current string ko k baar repeat karo aur pehle wali string se jodo.",
    "approach": [
      "countStack and strStack = empty, cur = empty StringBuilder, k = 0",
      "Digit: k = k * 10 + (c - '0')",
      "'[': push k and cur; then cur = new StringBuilder(), k = 0",
      "']': pop rep and prev, append cur to prev rep times, then cur = prev",
      "Any other letter: append it to cur",
      "Return cur.toString()"
    ],
    "time": "O(n + d · output), output = length of the decoded text, d = nesting depth; O(n + output) when every k is 2 or more",
    "space": "O(n + output), output = length of the decoded text",
    "pitfalls": [
      "k can be multi-digit: k = k * 10 + (c - '0'), not just c - '0'",
      "On ']': the old text comes FIRST, so append cur to prev, not prev to cur (order matters)",
      "Letters outside brackets accumulate naturally into cur"
    ],
    "code": "Deque<Integer> countStack=new ArrayDeque<>();\nDeque<StringBuilder> strStack=new ArrayDeque<>();\nStringBuilder cur=new StringBuilder(); int k=0;\nfor (char c : s.toCharArray()) {\n    if (Character.isDigit(c)) k=k*10+(c-'0');\n    else if (c=='[') { countStack.push(k); strStack.push(cur); cur=new StringBuilder(); k=0; }\n    else if (c==']') {\n        int rep=countStack.pop(); StringBuilder prev=strStack.pop();\n        for (int i=0;i<rep;i++) prev.append(cur);\n        cur=prev;\n    } else cur.append(c);\n}\nreturn cur.toString();",
    "variants": [
      "Number of Atoms (LC 726)",
      "Basic Calculator (LC 224)"
    ],
    "summary": "Decode a string encoded as k[encoded_string] where k is the repeat count; nesting is possible."
  },
  {
    "id": 901,
    "name": "Online Stock Span",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "consecutive days (including today) where price ≤ today (streaming)",
      "monotonic decreasing stack with span accumulation"
    ],
    "coreIdea": "Stack of (price, span). When today's price ≥ top, pop and add its span to today's. O(1) amortized — each price is pushed once and popped at most once.",
    "coreIdeaHinglish": "Stack me (price, span) rakho. Aaj ka price pichle se bada ya barabar? Pop karo aur unka span accumulate karo. Sirf decreasing prices stack me rehte hain.",
    "approach": [
      "stack = empty; it holds int[]{price, span}",
      "next(price): span = 1",
      "While the stack is not empty and stack.peek()[0] <= price: span += stack.pop()[1]",
      "Push {price, span} and return span"
    ],
    "time": "O(1) amortized",
    "space": "O(n)",
    "pitfalls": [
      "Store SPAN in stack, not index — spans accumulate across pops",
      "Pop when price >= top (equal prices count as continuation of span)",
      "Reset span = 1 at start of each next() call, then accumulate popped spans"
    ],
    "code": "// Stock Span — monotone stack storing [price, span]\nDeque<int[]> stack = new ArrayDeque<>();\nint next(int price) {\n    int span = 1;\n    while (!stack.isEmpty() && stack.peek()[0] <= price)\n        span += stack.pop()[1];\n    stack.push(new int[]{price, span});\n    return span;\n}",
    "variants": [
      "Daily Temperatures (LC 739)",
      "Next Greater Element II (LC 503)"
    ],
    "summary": "Design a stock price tracker that, for each day's price, returns how many consecutive days the price was at most as high."
  },
  {
    "id": 402,
    "name": "Remove K Digits",
    "difficulty": "Medium",
    "pattern": "Stack",
    "trigger": [
      "remove k digits to form the smallest possible number",
      "monotonic increasing stack — greedily remove larger leading digits"
    ],
    "coreIdea": "Build a monotonic increasing stack. When a new digit is smaller than the top, pop (one removal). After k removals, append remaining as-is. Strip leading zeros.",
    "coreIdeaHinglish": "Monotonic increasing stack banao. Naya digit top se chota hai? Pop karo — woh ek removal hai. k removals ke baad ruk jao. Leading zeros hatao. Agar k bache, end se katao.",
    "approach": [
      "For each digit c: while k > 0, the stack is not empty and stack.peek() > c: pop and k--. Then push c",
      "If k is still above 0: pop k more digits",
      "Take the digits out from the bottom with pollLast() and skip leading zeros",
      "Return the text, or \"0\" if nothing is left"
    ],
    "time": "O(n)",
    "space": "O(n)",
    "pitfalls": [
      "After loop: if k > 0, pop k more digits (the ones on top are the largest remaining)",
      "Strip leading zeros then return '0' if string is empty",
      "Pop only while stack.peek() > c, not >=: popping equal digits wastes removals"
    ],
    "code": "Deque<Character> stack=new ArrayDeque<>();\nfor (char c : num.toCharArray()) {\n    while (k>0 && !stack.isEmpty() && stack.peek()>c) { stack.pop(); k--; }\n    stack.push(c);\n}\nwhile (k-->0) stack.pop();\nStringBuilder sb=new StringBuilder();\nwhile (!stack.isEmpty()) {\n    char d=stack.pollLast(); // oldest digit first\n    if (sb.length()==0 && d=='0') continue;\n    sb.append(d);\n}\nreturn sb.length()==0 ? \"0\" : sb.toString();",
    "variants": [
      "Remove Duplicate Letters (LC 316)",
      "Find the Most Competitive Subsequence (LC 1673)"
    ],
    "summary": "Remove k digits from a number string to produce the smallest possible remaining number."
  }
]);
