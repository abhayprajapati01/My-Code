---
title: "Abhay Prajapati on LeetCode: abhaypry, 369 problems solved"
description: "Abhay Prajapati's LeetCode is abhaypry: 369 problems solved, mostly in C++, with the 365 Days Badge. Stats, topics and practice tips."
tags: [abhay-prajapati, leetcode, dsa, cpp, profiles]
image: /assets/blog/abhay-prajapati-leetcode-cover.jpg
image_alt: "Abhay Prajapati on LeetCode, abhaypry"
section: about
---

My LeetCode profile is **[leetcode.com/u/abhaypry](https://leetcode.com/u/abhaypry/)**. As of **22 December 2026** I've solved **369 problems**, almost all of them in **C++**.

**[Open abhaypry on LeetCode →](https://leetcode.com/u/abhaypry/)**

## My LeetCode stats

| Difficulty | Solved |
|---|---|
| Easy | 184 |
| Medium | 145 |
| Hard | 40 |
| **Total** | **369** |

Half of these are Medium or Hard. The live count is on my profile, so it may be higher by the time you read this.

## Badges

- **365 Days Badge**
- **100 Days** and **50 Days** badges for 2026
- **200, 100 and 50 Days** badges for 2025
- A January LeetCoding Challenge badge

## What I practise

- **Graphs:** BFS and DFS
- **Dynamic programming**
- **Sliding window** and two pointers

## Tips if you're starting

1. **Learn patterns, not answers.** Solve five sliding window problems in a row and the sixth looks familiar.
2. **Set a time limit.** If you're stuck after 30 to 40 minutes, read the solution, close it, and write it yourself.
3. **Come back to it.** Solve the same problem again after a week.
4. **Move to Medium early.** You don't need to finish every Easy problem first.
5. **Keep one language.** For me that's C++. If you prefer Python, my [Python roadmap](/blog/python-roadmap-2027/) covers the basics.

### A sliding window template in C++

```cpp
int longestUnique(const string& s) {
    vector<int> last(256, -1);
    int best = 0, left = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        unsigned char c = s[right];
        left = max(left, last[c] + 1);
        last[c] = right;
        best = max(best, right - left + 1);
    }
    return best;
}
```

This finds the longest substring without repeating characters, in one pass.

## FAQ

**What is Abhay Prajapati's LeetCode username?**
abhaypry.

**Where are his solutions?**
Some are on GitHub in [LeetCode-Questions](https://github.com/abhaypry/LeetCode-Questions) and [DSA-Codes](https://github.com/abhaypry/DSA-Codes).

*See also: [GitHub](/blog/abhay-prajapati-github/) and [all official links](/blog/abhay-prajapati-social-links/).*
