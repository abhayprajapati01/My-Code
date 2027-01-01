---
title: "DSA roadmap: what to learn first, what to skip, and how many problems you need"
description: "A 16-week DSA roadmap for beginners: topics in order, how many problems to solve, what to do when you're stuck, and what you can skip at first."
tags: [dsa, leetcode, programming, placements, students, dsa-roadmap, data-structures, coding-interview]
seo_title: "DSA roadmap for beginners: 16-week plan"
keywords: ["dsa roadmap for beginners", "dsa roadmap", "how to start dsa", "dsa topics in order", "how many leetcode problems to solve"]
last_modified_at: 2027-01-01
image: /assets/blog/dsa-roadmap-beginners-cover.jpg
image_alt: "Whiteboard with diagrams and notes"
faq:
  - q: "Which language is best for DSA?"
    a: "C++, Java or Python. Choose the one you know best."
  - q: "Can I get a job without DSA?"
    a: "Yes. Many companies and startups care more about projects. For large product companies, you'll need it."
section: career
---

You don't need 1,000 problems. For most placement interviews, **150 to 200 problems that you truly understand** beat 600 copied ones.

I practise in **C++**, and you can see [my LeetCode here](/blog/abhay-prajapati-leetcode/). Any main language works. Pick one and stop comparing.

## The 16-week order

| Weeks | Topic | Problems |
|---|---|---|
| 1 to 2 | Arrays, strings, time complexity | 25 |
| 3 | Hashing | 12 |
| 4 | Two pointers, sliding window | 15 |
| 5 | Binary search | 12 |
| 6 | Stacks and queues | 12 |
| 7 | Linked lists | 12 |
| 8 | Recursion and backtracking | 12 |
| 9 to 10 | Trees and BSTs | 20 |
| 11 | Heaps | 8 |
| 12 to 13 | Graphs: BFS, DFS, shortest path | 18 |
| 14 to 15 | Dynamic programming | 20 |
| 16 | Mixed practice with a timer | 15 |

That's about 180 problems, or roughly **two a day** with a day off each week.

## What to do when you're stuck

1. Try for **25 minutes**. Write the brute force, even if it's slow.
2. Read **one hint**, not the solution.
3. Still stuck? Read the solution, close it, and **write it from memory**.
4. Solve it again after **3 days**, and again after **2 weeks**.

Step 4 is where the learning happens. Most people skip it.

## Skip these at first

Segment trees, Fenwick trees, advanced string algorithms and very hard DP. They're great for contests, and rare in fresher interviews.

## Learn patterns, not problems

After each problem, write one line: *"Sorted array and a target, so binary search."* After 100 problems, those lines are worth more than your solve count.

## Why this matters: a test you can run

"Find two numbers that add up to a target" has an obvious answer: try every pair. It also has a better one: remember the numbers you've already seen in a hash map. I timed both in Python 3.11 on my laptop, for the worst case where no pair exists:

| Numbers in the list | Try every pair | Hash map |
|---|---|---|
| 1,000 | 46 ms | 0.1 ms |
| 5,000 | 1,346 ms | 1.4 ms |
| 10,000 | 5,038 ms | 2.6 ms |

Look at the last two rows. The list **doubled**, and the slow version took almost **four times** as long. The fast one only doubled. That is what O(n²) and O(n) mean in practice.

The fast version is short:

```python
def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return seen[target - x], i
        seen[x] = i
```

In an interview, give the slow answer first, say why it's slow, then improve it. That shows how you think.

## A sample day

Two problems a day sounds vague, so here is one way to spend 90 minutes:

- **10 minutes:** solve an old problem again from memory.
- **35 minutes:** one new problem, with the 25-minute rule above.
- **35 minutes:** a second one on the same topic.
- **10 minutes:** write the one-line pattern for each.

On a bad day, do only the first step. It keeps the habit alive.

## Common mistakes

- Doing only easy problems because they feel good
- Watching videos without coding
- Ignoring **why** a solution is O(n log n)
- Practising in silence. Interviews want you to **talk while you think**

## FAQ

**Which language is best for DSA?**
C++, Java or Python. Choose the one you know best.

**Can I get a job without DSA?**
Yes. Many companies and startups care more about projects. For large product companies, you'll need it.

New to coding altogether? Start with my [Python roadmap](/blog/python-roadmap-2027/).

*The tests above were run on my laptop with help from Claude, an AI tool.*

---

*Cover photo: [A white board](<https://commons.wikimedia.org/wiki/File:A_white_board.jpg>) by Umar2z, [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en), via Wikimedia Commons. Cropped.*
