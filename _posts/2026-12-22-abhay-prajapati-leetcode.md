---
title: "Abhay Prajapati on LeetCode: abhaypry, 370 problems solved"
description: "Abhay Prajapati's LeetCode is abhaypry: 370 problems solved, 365 of them in C++. Stats by topic, practice tips and a sliding window bug explained."
tags: [abhay-prajapati, leetcode, dsa, cpp, profiles]
image: /assets/blog/abhay-prajapati-leetcode-cover.jpg
image_alt: "Abhay Prajapati sitting in a lounge"
last_modified_at: 2027-01-01
section: about
faq:
  - q: "What is Abhay Prajapati's LeetCode username?"
    a: "abhaypry."
  - q: "Where are his solutions?"
    a: "Some are on GitHub in LeetCode-Questions and DSA-Codes."
---

My LeetCode profile is **[leetcode.com/u/abhaypry](https://leetcode.com/u/abhaypry/)**. As of **1 January 2027** I've solved **370 problems**, and **365** of them are in **C++**.

**[Open abhaypry on LeetCode →](https://leetcode.com/u/abhaypry/)**

## My LeetCode stats

| Difficulty | Solved |
|---|---|
| Easy | 184 |
| Medium | 146 |
| Hard | 40 |
| **Total** | **370** |

Half of these are Medium or Hard. The live count is on my profile, so it may be higher by the time you read this.

### By topic

| Topic | Solved |
|---|---|
| Array | 213 |
| String | 86 |
| Hash table | 81 |
| Two pointers | 46 |
| Dynamic programming | 41 |
| Depth-first search | 40 |
| Binary search | 27 |
| Greedy | 24 |
| Backtracking | 21 |

One problem can have several topics, so these add up to more than 370. The table also shows my gap: I've done ten times more array problems than backtracking ones. If your own table looks like this, you've been choosing what's comfortable too.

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

**The line people get wrong** is `left = max(left, last[c] + 1)`. Many write only `left = last[c] + 1`. Try it on `"abba"`:

| Step | Letter | `left` with max | `left` without max |
|---|---|---|---|
| 1 | a | 0 | 0 |
| 2 | b | 0 | 0 |
| 3 | b | 2 | 2 |
| 4 | a | **2** | **1** (moved backwards) |

Without `max`, the window slides back and counts "bba", which has two b's. You'd get 3, but the answer is 2. When your sliding window is almost right, test it with a word that reads the same both ways.

For the order to learn topics in, see my [DSA roadmap](/blog/dsa-roadmap-beginners/).

## FAQ

**What is Abhay Prajapati's LeetCode username?**
abhaypry.

**Where are his solutions?**
Some are on GitHub in [LeetCode-Questions](https://github.com/abhaypry/LeetCode-Questions) and [DSA-Codes](https://github.com/abhaypry/DSA-Codes).

*See also: [GitHub](/blog/abhay-prajapati-github/) and [all official links](/blog/abhay-prajapati-social-links/).*
