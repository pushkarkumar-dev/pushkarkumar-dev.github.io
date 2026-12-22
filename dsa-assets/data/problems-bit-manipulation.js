// Bit Manipulation — 8 problems
window.PROBLEMS = (window.PROBLEMS || []).concat([
  {
    "id": 191,
    "name": "Number of 1 Bits",
    "difficulty": "Easy",
    "pattern": "Bit Manipulation",
    "trigger": [
      "count set bits",
      "Hamming weight",
      "popcount"
    ],
    "coreIdea": "Look at the last bit with n & 1 and add it to the count, then shift n right by one with >>>. Stop when n is 0.",
    "coreIdeaHinglish": "n & 1 se last bit dekho aur count me jodo, phir n ko >>> se ek bit right shift karo. Jab n 0 ho jaye, ruk jao. Simple aur fast.",
    "approach": [
      "res = 0",
      "While n != 0: res += n & 1, then n >>>= 1",
      "Return res"
    ],
    "time": "O(1): at most 32 passes, one per bit up to the highest set bit",
    "space": "O(1)",
    "pitfalls": [
      "Add n & 1 BEFORE the shift: shifting first throws the lowest bit away",
      "Use >>> and not >>: int is signed, and >> fills a negative number with 1s, so the loop would never end",
      "Integer.bitCount(n) works too, but interviewers want to see the loop. n &= n - 1 is another way: one pass per set bit"
    ],
    "code": "int res=0;\nwhile(n!=0){ res+=n&1; n>>>=1; }\nreturn res;",
    "variants": [
      "Counting Bits (LC 338)",
      "Hamming Distance (LC 461)"
    ],
    "summary": "Count the number of '1' bits (Hamming weight) in the binary representation of a 32-bit integer."
  },
  {
    "id": 338,
    "name": "Counting Bits",
    "difficulty": "Easy",
    "pattern": "Bit Manipulation",
    "trigger": [
      "count set bits for every number 0..n",
      "DP on bit patterns",
      "popcount array in O(n)"
    ],
    "coreIdea": "dp[i] = dp[i >> 1] + (i & 1). Right-shifting drops the LSB; the remainder tells us if there's one extra set bit.",
    "coreIdeaHinglish": "dp[i] = dp[i >> 1] + (i & 1). i ko right shift karo — ek bit drop ho gaya. Agar i odd tha toh +1, otherwise +0. Linear time mein 0 se n tak sab set-bit counts nikal aate hain.",
    "approach": [
      "dp = new int[n+1], all zeros",
      "For i from 1 to n: dp[i] = dp[i >> 1] + (i & 1)",
      "Return dp"
    ],
    "time": "O(n)",
    "space": "O(n)",
    "pitfalls": [
      "dp[0] = 0 base case (0 has no set bits)",
      "i >> 1 not i - 1 — we're exploiting bit structure, not adjacent values",
      "Works because i >> 1 always has a precomputed answer (it's smaller than i)"
    ],
    "code": "int[] dp=new int[n+1];\nfor(int i=1;i<=n;i++) dp[i]=dp[i>>1]+(i&1);\nreturn dp;",
    "variants": [
      "Number of 1 Bits (LC 191)",
      "Sum of All Subset XOR Totals (LC 1863)"
    ],
    "summary": "For every number from 0 to n, return how many 1 bits it has in its binary representation."
  },
  {
    "id": 190,
    "name": "Reverse Bits",
    "difficulty": "Easy",
    "pattern": "Bit Manipulation",
    "trigger": [
      "reverse all 32 bits of an unsigned integer",
      "bit reversal"
    ],
    "coreIdea": "Build result by extracting the LSB of n (n & 1) and OR-ing it into the left-shifted result. Repeat 32 times.",
    "coreIdeaHinglish": "32 baar loop karo. Har baar result ko left shift karo aur n ka LSB OR karo. n ko right shift karo. Exactly 32 iterations — leading zeros bhi matter karte hain.",
    "approach": [
      "res = 0",
      "32 times: res = (res << 1) | (n & 1), then n >>>= 1",
      "Return res"
    ],
    "time": "O(1) — exactly 32 iters",
    "space": "O(1)",
    "pitfalls": [
      "Always loop exactly 32 times (even after n becomes 0 — leading zeros matter in output)",
      "Shift result left FIRST, then OR the new bit (not the other way around)",
      "An int holds exactly 32 bits, so no mask is needed; the result may print as a negative number"
    ],
    "code": "int res=0;\nfor(int i=0;i<32;i++){ res=(res<<1)|(n&1); n>>>=1; }\nreturn res;",
    "variants": [
      "Number of 1 Bits (LC 191)",
      "Bitwise AND of Numbers Range (LC 201)"
    ],
    "summary": "Reverse all 32 bits of an unsigned integer."
  },
  {
    "id": 268,
    "name": "Missing Number",
    "difficulty": "Easy",
    "pattern": "Bit Manipulation",
    "trigger": [
      "find missing number in 0..n",
      "XOR trick for missing element",
      "sum formula"
    ],
    "coreIdea": "XOR all indices 0..n with all array values. Numbers present cancel their index; the one missing index remains.",
    "coreIdeaHinglish": "0 se n tak sab indices ko XOR karo, phir array ke saare values ko bhi XOR karo. Jo number dono mein hai woh cancel ho jaata hai — jo bacha woh missing number hai.",
    "approach": [
      "res = 0",
      "XOR every i from 0 to n into res (n = nums.length, included)",
      "XOR every number of the array into res",
      "Return res: only the missing number is left"
    ],
    "time": "O(n)",
    "space": "O(1)",
    "pitfalls": [
      "Loop to i <= nums.length, not <: n itself can be the missing number",
      "XOR approach avoids overflow vs. sum formula in languages with fixed-width ints",
      "Alternatively: n * (n + 1) / 2 minus the sum of nums — simpler but less impressive"
    ],
    "code": "int res=0;\nfor(int i=0;i<=nums.length;i++) res^=i;\nfor(int n:nums) res^=n;\nreturn res;",
    "variants": [
      "Find the Duplicate Number (LC 287)",
      "Single Number (LC 136)"
    ],
    "summary": "Find the one missing number from a range [0, n] given n distinct numbers drawn from that range."
  },
  {
    "id": 7,
    "name": "Reverse Integer",
    "difficulty": "Medium",
    "pattern": "Bit Manipulation",
    "trigger": [
      "reverse digits of a 32-bit signed integer",
      "handle integer overflow",
      "digit manipulation"
    ],
    "coreIdea": "Pop digits from right (x % 10) and push onto res. After full reversal, put the sign back, check 32-bit signed bounds and return 0 if out of range.",
    "coreIdeaHinglish": "x % 10 se ek-ek digit nikalo aur res = res * 10 + digit se build karo. x /= 10 karte jao. Jab x == 0 ruk jao. Phir sign lagao aur check karo — 32-bit range se bahar hai? Toh 0 return karo.",
    "approach": [
      "sign = -1 if n < 0, else 1; x = Math.abs((long) n)",
      "res = 0, as a long",
      "While x > 0: res = res * 10 + x % 10, then x /= 10",
      "res *= sign; return 0 if it is above Integer.MAX_VALUE or below Integer.MIN_VALUE, else (int) res"
    ],
    "time": "O(log x)",
    "space": "O(1)",
    "pitfalls": [
      "Check 32-bit overflow AFTER building the full reversed number",
      "Keep res a long: an int would wrap around while you build it, and the range check could never notice",
      "Don't forget the sign when returning"
    ],
    "code": "long res=0; int sign=n<0?-1:1; long x=Math.abs((long)n);\nwhile (x>0) { res=res*10+x%10; x/=10; }\nres*=sign;\nreturn (res>Integer.MAX_VALUE||res<Integer.MIN_VALUE) ? 0 : (int)res;",
    "variants": [
      "Palindrome Number (LC 9)",
      "Reverse Integer — follow-up: no string conversion"
    ],
    "summary": "Reverse the digits of a 32-bit signed integer and return 0 if the result overflows."
  },
  {
    "id": 371,
    "name": "Sum of Two Integers",
    "difficulty": "Medium",
    "pattern": "Bit Manipulation",
    "trigger": [
      "add without + or - operators",
      "simulate addition with XOR and AND",
      "carry propagation via bits"
    ],
    "coreIdea": "XOR gives sum without carry. AND << 1 gives the carry. Loop until carry is zero. An int wraps at 32 bits by itself, so negative numbers work too.",
    "coreIdeaHinglish": "XOR se carry ke bina sum nikalte hain. AND << 1 se carry milta hai. Carry ko sum mein add karte rehte hain jab tak carry 0 na ho. Java ka int khud 32 bit pe wrap hota hai, isliye negative numbers bhi bina mask ke chalte hain.",
    "approach": [
      "While b != 0: carry = (a & b) << 1",
      "Then a = a ^ b and b = carry",
      "Return a"
    ],
    "time": "O(1)",
    "space": "O(1)",
    "pitfalls": [
      "Work out carry BEFORE you change a: both lines need the old a",
      "Loop while b != 0, not b > 0: b and the carry can be negative. Nothing else is needed for negative numbers",
      "b holds the carry; loop until carry is 0"
    ],
    "code": "while(b!=0){ int carry=(a&b)<<1; a=a^b; b=carry; }\nreturn a;",
    "variants": [
      "Number of 1 Bits (LC 191)",
      "Missing Number (LC 268)"
    ],
    "summary": "Compute the sum of two integers without using the + or − operators."
  },
  {
    "id": 89,
    "name": "Gray Code",
    "difficulty": "Medium",
    "pattern": "Bit Manipulation",
    "trigger": [
      "Gray code sequence",
      "consecutive integers differ by exactly one bit",
      "generate n-bit Gray code"
    ],
    "coreIdea": "The i-th Gray code is simply i ^ (i >> 1). No complex generation needed.",
    "coreIdeaHinglish": "i-th Gray code = i XOR (i right shift 1). Formula yaad karo. 0 se 2^n - 1 tak generate karo — consecutive elements exactly ek bit se differ karte hain.",
    "approach": [
      "res = empty list",
      "For i from 0 to 2^n - 1, so while i < (1 << n): add i ^ (i >> 1) to res",
      "Return res"
    ],
    "time": "O(2^n)",
    "space": "O(2^n)",
    "pitfalls": [
      "Formula is i ^ (i >> 1) — memorize it, don't derive under pressure",
      "Result has 2^n elements starting with 0",
      "Sequence wraps around: last and first element also differ by exactly 1 bit"
    ],
    "code": "List<Integer> res=new ArrayList<>();\nfor (int i=0;i<(1<<n);i++) res.add(i^(i>>1));\nreturn res;",
    "variants": [
      "Number of 1 Bits (LC 191)",
      "Circular Permutation in Binary Representation (LC 1238)"
    ],
    "summary": "Generate an n-bit Gray code sequence where consecutive values differ by exactly one bit."
  },
  {
    "id": 137,
    "name": "Single Number II",
    "difficulty": "Medium",
    "pattern": "Bit Manipulation",
    "trigger": [
      "every element appears 3 times except one",
      "find the unique element with mod-3 bit counting"
    ],
    "coreIdea": "Count each bit modulo 3, all 32 at once, with two masks: ones holds the bits seen once, twos the bits seen twice. The third time clears both. What stays in ones is the unique number.",
    "coreIdeaHinglish": "Do mask rakho: ones me woh bits jo ek baar aayi, twos me jo do baar aayi. Teesri baar aane par dono se hat jaati hain — tripled numbers cancel out. Akhir me ones hi unique number hai.",
    "approach": [
      "ones = 0, twos = 0",
      "For each n: ones = (ones ^ n) & ~twos, then twos = (twos ^ n) & ~ones",
      "Return ones"
    ],
    "time": "O(n): one pass",
    "space": "O(1)",
    "pitfalls": [
      "Works because 3k mod 3 = 0 — any tripled number's contribution cancels out",
      "Update ones first and use the NEW ones for twos: the old one gives wrong answers",
      "Another way is to count each of the 32 bits on its own, mod 3: easier to recall, but 32 steps per number"
    ],
    "code": "int ones=0, twos=0;\nfor(int n:nums){ ones=(ones^n)&~twos; twos=(twos^n)&~ones; }\nreturn ones;",
    "variants": [
      "Single Number (LC 136)",
      "Single Number III (LC 260)"
    ],
    "summary": "Find the only element that appears once in an array where every other element appears exactly three times."
  }
]);
