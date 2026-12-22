// Math & Geometry — 8 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 48,
    "name": "Rotate Image",
    "difficulty": "Medium",
    "pattern": "Math & Geometry",
    "trigger": [
      "rotate matrix 90 degrees clockwise in-place",
      "no extra space matrix rotation"
    ],
    "coreIdea": "Transpose (swap matrix[i][j] with matrix[j][i] for i < j), then reverse each row.",
    "coreIdeaHinglish": "Pehle matrix ko transpose karo — rows ko columns banao (sirf upper triangle swap karo). Phir har row ko reverse karo. Done — 90 degree clockwise rotation ho gayi.",
    "approach": [
      "Go over the cells above the diagonal: j starts at i + 1",
      "Transpose: swap matrix[i][j] and matrix[j][i], with t holding one of them",
      "Reverse each row: swap row[l] and row[r], l++, r--, while l < r"
    ],
    "time": "O(n²)",
    "space": "O(1)",
    "pitfalls": [
      "Transpose only upper triangle (j starts from i+1, not 0) — full matrix swap undoes itself",
      "Reverse rows AFTER transpose, not before (before gives counter-clockwise)",
      "Counter-clockwise: reverse each row first, then transpose"
    ],
    "code": "int n=matrix.length;\nfor(int i=0;i<n;i++) for(int j=i+1;j<n;j++){ int t=matrix[i][j]; matrix[i][j]=matrix[j][i]; matrix[j][i]=t; }\nfor(int[] row:matrix){ int l=0,r=row.length-1; while(l<r){ int t=row[l]; row[l]=row[r]; row[r]=t; l++;r--; } }",
    "variants": [
      "Spiral Matrix (LC 54)",
      "Transpose Matrix (LC 867)"
    ],
    "summary": "Rotate an n×n integer matrix 90 degrees clockwise in-place."
  },
  {
    "id": 54,
    "name": "Spiral Matrix",
    "difficulty": "Medium",
    "pattern": "Math & Geometry",
    "trigger": [
      "traverse matrix in spiral order",
      "layer-by-layer traversal",
      "output all elements in clockwise spiral"
    ],
    "coreIdea": "Maintain four shrinking boundaries (top, bottom, left, right). Peel one direction at a time, shrinking the boundary after each pass.",
    "coreIdeaHinglish": "Char boundaries rakho: top, bottom, left, right. Ek-ek direction mein traverse karo — left→right, top→bottom, right→left, bottom→top. Har direction ke baad boundary shrink karo. Guard conditions lagao jab single row/col bachi ho.",
    "approach": [
      "top=left=0, bottom=rows-1, right=cols-1, res=[]",
      "While top<=bottom and left<=right:",
      "  L→R along top row; top++",
      "  Top→bottom along right col; right--",
      "  If top<=bottom: R→L along bottom row; bottom--",
      "  If left<=right: Bottom→top along left col; left++"
    ],
    "time": "O(m·n)",
    "space": "O(1)",
    "pitfalls": [
      "Check top<=bottom before traversing bottom row (duplicate elements on single-row case)",
      "Check left<=right before traversing left column (duplicate on single-col case)",
      "Shrink boundary immediately after traversing that edge"
    ],
    "code": "List<Integer> res=new ArrayList<>();\nint top=0,bottom=matrix.length-1,left=0,right=matrix[0].length-1;\nwhile(top<=bottom&&left<=right){\n    for(int c=left;c<=right;c++) res.add(matrix[top][c]); top++;\n    for(int r=top;r<=bottom;r++) res.add(matrix[r][right]); right--;\n    if(top<=bottom){ for(int c=right;c>=left;c--) res.add(matrix[bottom][c]); bottom--; }\n    if(left<=right){ for(int r=bottom;r>=top;r--) res.add(matrix[r][left]); left++; }\n}\nreturn res;",
    "variants": [
      "Rotate Image (LC 48)",
      "Spiral Matrix II (LC 59)"
    ],
    "animation": "spiralMatrix",
    "summary": "Return all elements of an m×n matrix traversed in clockwise spiral order."
  },
  {
    "id": 73,
    "name": "Set Matrix Zeroes",
    "difficulty": "Medium",
    "pattern": "Math & Geometry",
    "trigger": [
      "zero out entire row and column when a cell is zero",
      "in-place matrix modification without extra space"
    ],
    "coreIdea": "Use first row and first column as zero-markers. Scan the interior, mark; then apply markers; handle first row/col separately.",
    "coreIdeaHinglish": "First row aur first column ko markers ki jagah use karo — unka khud ka state pehle note karo. Interior scan karo, markers set karo. Markers se rows/cols zero karo. Last mein first row/col ko fix karo.",
    "approach": [
      "r0 = is there a zero in row 0, c0 = is there a zero in column 0",
      "Scan the cells from row 1 and column 1 on: if one is 0, set matrix[r][0] = 0 and matrix[0][c] = 0",
      "Zero every row marked in column 0, then every column marked in row 0 (both from index 1)",
      "Last: if r0, zero row 0; if c0, zero column 0"
    ],
    "time": "O(m·n)",
    "space": "O(1)",
    "pitfalls": [
      "Set r0 and c0 BEFORE the first row and column are used as markers (they serve dual duty)",
      "Process interior first, then apply markers (not simultaneously — avoids cascading zeros)",
      "Handle first row and first column as separate final steps"
    ],
    "code": "boolean r0=false, c0=false;\nfor(int c=0;c<matrix[0].length;c++) if(matrix[0][c]==0) r0=true;\nfor(int r=0;r<matrix.length;r++) if(matrix[r][0]==0) c0=true;\nfor(int r=1;r<matrix.length;r++) for(int c=1;c<matrix[0].length;c++) if(matrix[r][c]==0){ matrix[r][0]=0; matrix[0][c]=0; }\nfor(int r=1;r<matrix.length;r++) if(matrix[r][0]==0) Arrays.fill(matrix[r],0);\nfor(int c=1;c<matrix[0].length;c++) if(matrix[0][c]==0) for(int r=0;r<matrix.length;r++) matrix[r][c]=0;\nif(r0) Arrays.fill(matrix[0],0);\nif(c0) for(int r=0;r<matrix.length;r++) matrix[r][0]=0;",
    "variants": [
      "Game of Life (LC 289)",
      "Rotate Image (LC 48)"
    ],
    "summary": "For a matrix, set the entire row and column to zero for any cell that contains zero, in-place."
  },
  {
    "id": 202,
    "name": "Happy Number",
    "difficulty": "Easy",
    "pattern": "Math & Geometry",
    "trigger": [
      "sum of squares of digits repeatedly",
      "detect cycle in number transformation"
    ],
    "coreIdea": "Compute digit-square sum with slow/fast pointers. If we hit 1, happy. If slow meets fast in a cycle, not happy.",
    "coreIdeaHinglish": "Digit-square sum nikalo slow aur fast pointer se. Fast pointer do steps, slow ek step. Agar 1 pe pahuncho — happy. Slow aur fast mile bina 1 ke — cycle hai, not happy.",
    "approach": [
      "sq(n): add up d * d for every digit; d = n % 10 is the last digit, n /= 10 drops it",
      "slow = n, fast = sq(n)",
      "While fast != 1 and slow != fast: slow = sq(slow), fast = sq(sq(fast))",
      "Return fast == 1"
    ],
    "time": "O(log n)",
    "space": "O(1)",
    "pitfalls": [
      "Without cycle detection, non-happy numbers loop forever",
      "Floyd's two-pointer works; alternatively a seen-set is simpler but O(k) space",
      "Take the digit with n % 10 first, then n /= 10: the other way round loses the last digit"
    ],
    "code": "int sq(int n){ int s=0; while(n>0){ int d=n%10; s+=d*d; n/=10; } return s; }\nint slow=n, fast=sq(n);\nwhile(fast!=1&&slow!=fast){ slow=sq(slow); fast=sq(sq(fast)); }\nreturn fast==1;",
    "variants": [
      "Linked List Cycle (LC 141)",
      "Ugly Number (LC 263)"
    ],
    "summary": "Determine if a number is 'happy': repeatedly replace it with the sum of its squared digits until it reaches 1 or loops."
  },
  {
    "id": 50,
    "name": "Pow(x, n)",
    "difficulty": "Medium",
    "pattern": "Math & Geometry",
    "trigger": [
      "fast exponentiation",
      "binary exponentiation",
      "implement x^n in O(log n)"
    ],
    "coreIdea": "Binary exponentiation: if n even, square x and halve n; if n odd, pull out one x and subtract 1. Handle negative n by inverting x.",
    "coreIdeaHinglish": "n ko adha karte jao. n even ho toh x ko square karo, n ko half karo. n odd ho toh ek x multiply karo aur n ko even banao. Negative n ke liye 1/x se karo aur n ko positive karo.",
    "approach": [
      "If n < 0: x = 1 / x, n = -n, and go on in the same call",
      "If n == 0: return 1",
      "If n % 2 == 0: return myPow(x * x, n / 2)",
      "Otherwise return x * myPow(x, n - 1)"
    ],
    "time": "O(log n)",
    "space": "O(log n)",
    "pitfalls": [
      "Handle negative n first (x^-n = 1/x^n)",
      "n odd: multiply by x and recurse with n - 1; x * myPow(x * x, n / 2) works too",
      "n is a long on purpose: as an int, -n overflows for Integer.MIN_VALUE and stays negative"
    ],
    "code": "double myPow(double x, long n){\n    if(n<0){ x=1/x; n=-n; }\n    if(n==0) return 1;\n    if(n%2==0) return myPow(x*x,n/2);\n    return x*myPow(x,n-1);\n}",
    "variants": [
      "Sqrt(x) (LC 69)",
      "Super Pow (LC 372)"
    ],
    "summary": "Implement fast exponentiation to compute x raised to the power n in O(log n)."
  },
  {
    "id": 43,
    "name": "Multiply Strings",
    "difficulty": "Medium",
    "pattern": "Math & Geometry",
    "trigger": [
      "multiply large numbers stored as strings",
      "grade-school multiplication",
      "no BigInteger"
    ],
    "coreIdea": "Simulate grade-school: digit num1[i] × num2[j] contributes to result positions i+j and i+j+1. Sum contributions, propagate carries, strip leading zeros.",
    "coreIdeaHinglish": "Grade-school multiplication simulate karo. num1[i] aur num2[j] ka product result ke i+j+1 position pe jaata hai, carry i+j pe jaati hai. Sab positions fill karo, phir leading zeros strip karo.",
    "approach": [
      "res = new int[m + n], m and n are the two lengths",
      "i from m - 1 down to 0, j from n - 1 down to 0: mul = digit i of num1 * digit j of num2",
      "p1 = i + j, p2 = i + j + 1, sum = mul + res[p2]",
      "res[p2] = sum % 10, res[p1] += sum / 10 (the carry)",
      "Append the digits to sb without the zeros in front; if sb stays empty, return \"0\""
    ],
    "time": "O(m·n)",
    "space": "O(m+n)",
    "pitfalls": [
      "Index: num1.charAt(i) × num2.charAt(j), both counted from the left, goes to position i+j+1; its carry goes to i+j",
      "Skip a zero only while sb is still empty (104 keeps its 0), and return \"0\" when nothing is left",
      "Go from the last digit to the first, so each carry lands on a position that is still to be worked on"
    ],
    "code": "int m=num1.length(),n=num2.length();\nint[] res=new int[m+n];\nfor(int i=m-1;i>=0;i--) for(int j=n-1;j>=0;j--){\n    int mul=(num1.charAt(i)-'0')*(num2.charAt(j)-'0');\n    int p1=i+j,p2=i+j+1, sum=mul+res[p2];\n    res[p2]=sum%10; res[p1]+=sum/10;\n}\nStringBuilder sb=new StringBuilder();\nfor(int d:res) if(!(sb.length()==0&&d==0)) sb.append(d);\nreturn sb.length()==0?\"0\":sb.toString();",
    "variants": [
      "Add Strings (LC 415)",
      "Pow(x, n) (LC 50)"
    ],
    "summary": "Given two non-negative integers as strings, return their product as a string without using big-integer libraries."
  },
  {
    "id": 66,
    "name": "Plus One",
    "difficulty": "Easy",
    "pattern": "Math & Geometry",
    "trigger": [
      "increment number represented as digit array",
      "carry propagation",
      "all-9 edge case"
    ],
    "coreIdea": "Traverse from right. If digit < 9, increment and return early. If 9, set to 0 and continue left. If all digits were 9, return a new array, one longer, with 1 in front.",
    "coreIdeaHinglish": "Right se left iterate karo. Agar digit 9 se chhota hai, seedha +1 karo aur return karo. Agar 9 hai, 0 karo aur carry aage le jao. Sab 9 the? Ek jagah lambi nayi array banao aur sabse aage 1 rakho.",
    "approach": [
      "Go from the last digit to the first",
      "If digits[i] < 9: digits[i]++ and return digits",
      "Otherwise digits[i] = 0 (the carry goes on to the left)",
      "After the loop all digits were 9: return a new int[digits.length + 1] with res[0] = 1"
    ],
    "time": "O(n)",
    "space": "O(n) if every digit is 9 (a new array), O(1) otherwise",
    "pitfalls": [
      "Return inside the loop as soon as carry stops — don't keep going",
      "All-9 case: digits is all zeros and one place too short, so the answer needs a longer array",
      "The new array is only reached when ALL digits were 9: a new int[] is all zeros, so only res[0] = 1 has to be set"
    ],
    "code": "for(int i=digits.length-1;i>=0;i--){\n    if(digits[i]<9){ digits[i]++; return digits; }\n    digits[i]=0;\n}\nint[] res=new int[digits.length+1]; res[0]=1;\nreturn res;",
    "variants": [
      "Add Binary (LC 67)",
      "Add Strings (LC 415)"
    ],
    "summary": "Increment a non-negative integer represented as an array of digits by one."
  },
  {
    "id": 2013,
    "name": "Detect Squares",
    "difficulty": "Medium",
    "pattern": "Math & Geometry",
    "trigger": [
      "count axis-aligned squares from a point set",
      "online add/count operations on points"
    ],
    "coreIdea": "For query (px, py): each point (x, py) in the same row, x ≠ px, is the corner next to it and gives side = |x - px|. The two missing corners are (px, py±side) and (x, py±side). Multiply their counts.",
    "coreIdeaHinglish": "Query (px, py) ke liye: same y wale har point (x, py) ko side ka doosra corner maano (x ≠ px). Side = |x - px|. Baaki do corners (px, py±side) aur (x, py±side) ke counts nikalo aur multiply karo.",
    "approach": [
      "Pack each point into one long key: x in the upper 32 bits, y in the lower 32",
      "add(x, y): raise the count of (x, y) in counter, and add x to the list of row y in pby",
      "count(px, py): go over each x in row py, skip x == px; side = Math.abs(x - px)",
      "For dy = side and dy = -side: ans += count of (px, py + dy) * count of (x, py + dy)"
    ],
    "time": "O(n) per query",
    "space": "O(n)",
    "pitfalls": [
      "Skip points with x == px: the side would be 0, which is not a square",
      "Check both above and below the query row (py+side and py-side)",
      "Points can repeat: the row list holds a point once for every time it was added, so multiply only the counts of the other two corners"
    ],
    "code": "Map<Long,Integer> counter=new HashMap<>();\nMap<Integer,List<Integer>> pby=new HashMap<>();\n\nvoid add(int x, int y){\n    long key=((long)x<<32)|((long)y&0xFFFFFFFFL);\n    counter.merge(key,1,Integer::sum);\n    pby.computeIfAbsent(y,k->new ArrayList<>()).add(x);\n}\nint count(int px, int py){\n    int ans=0;\n    for(int x:pby.getOrDefault(py,List.of())){\n        if(x==px) continue;\n        int side=Math.abs(x-px);\n        for(int dy:new int[]{side,-side}){\n            long k2=((long)px<<32)|((long)(py+dy)&0xFFFFFFFFL);\n            long k3=((long)x<<32)|((long)(py+dy)&0xFFFFFFFFL);\n            ans+=counter.getOrDefault(k2,0)*counter.getOrDefault(k3,0);\n        }\n    }\n    return ans;\n}",
    "variants": [
      "Valid Square (LC 593)",
      "Count Lattice Points Inside a Circle (LC 2249)"
    ],
    "summary": "Design a system to add 2D integer points and count how many axis-aligned squares can be formed by stored points."
  }
]);
