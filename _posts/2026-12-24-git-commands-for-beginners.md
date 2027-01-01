---
title: "Broke your Git repo? 12 commands to save you, and how to undo anything"
description: "The 12 Git commands beginners use every day, plus how to undo a commit, recover deleted work and fix a merge conflict without panic."
tags: [git, github, programming, developers, how-to, git-commands, undo-commit]
seo_title: "Git commands for beginners: 12 to know, plus undo"
keywords: ["git commands for beginners", "basic git commands", "how to undo a git commit", "git merge conflict fix", "git fetch vs git pull"]
last_modified_at: 2027-01-01
image: /assets/blog/git-commands-for-beginners-cover.jpg
image_alt: "Source code on a dark screen"
faq:
  - q: "What's the difference between Git and GitHub?"
    a: "Git is the tool on your computer. GitHub is a website that hosts Git projects. Here's mine."
  - q: "git fetch or git pull?"
    a: "Fetch downloads changes without touching your files. Pull downloads and merges them."
section: career
---

Git feels scary until you learn one fact: **once something is committed, it's very hard to lose.** So commit often.

## The everyday 8

```bash
git clone <url>          # copy a project to your computer
git status               # what has changed? Run this constantly
git add .                # choose the changes to save
git commit -m "message"  # save them
git push                 # send to GitHub
git pull                 # get other people's changes
git switch -c new-idea   # make a branch and move to it
git log --oneline        # see the history
```

## Undo almost anything

| Problem | Command |
|---|---|
| Unstage a file | `git restore --staged file.txt` |
| Throw away changes in a file | `git restore file.txt` |
| Undo the last commit, keep the work | `git reset --soft HEAD~1` |
| Undo a commit you've already pushed | `git revert <commit-id>` |

**Careful:** `git restore file.txt` deletes unsaved changes for good. And don't use `git reset --hard` unless you're sure, as it does the same to everything uncommitted.

## "I've lost my commit!"

You probably haven't. Here is a real example from a small test project, with Git 2.53. It had three commits:

```text
1559ae1 Fix cart total for quantity
5e1133f Add cart total
288be13 Add home page
```

Then I ran the command everyone fears, `git reset --hard HEAD~2`. Two commits and the `cart.js` file were gone, and `git log` showed only one line:

```text
288be13 Add home page
```

But `git reflog` still remembered everything:

```text
288be13 HEAD@{0}: reset: moving to HEAD~2
1559ae1 HEAD@{1}: commit: Fix cart total for quantity
5e1133f HEAD@{2}: commit: Add cart total
288be13 HEAD@{3}: commit (initial): Add home page
```

Read it from the top. Line 0 is the mistake, so **line 1 is the moment just before it**. Bring that commit back on a new branch:

```bash
git switch -c rescue 1559ae1
```

All three commits and `cart.js` came back. Your IDs will be different, so copy the one from your own list.

## "I hadn't committed it!"

This is harder, but there's one more chance. If you ran `git add` on the file before losing it, Git kept a copy:

```bash
git fsck --lost-found
```

In my test it printed this:

```text
dangling blob 1b290a1805c49608e58b69bffde73f081aea6d0c
```

`git show 1b290a1` then printed the lost text, and you can save it with `git show 1b290a1 > draft.txt`. The file's name is lost, so with many results you have to open them one by one.

If you never ran `git add`, Git can't help. Try your editor instead. VS Code keeps a local history in its **Timeline** panel.

## Fixing a merge conflict

A conflict means two branches changed the same line. In my test, one branch added tax and the other added a 10% discount. Git stopped and wrote both into the file:

```text
<<<<<<< HEAD
total = price * qty + tax
=======
total = price * qty * 0.9
>>>>>>> discount
```

The top part is your branch. The bottom part is the one you're merging in.

1. Decide what the line should be. Here **neither side is right alone**, because the shop needs both: `total = price * qty * 0.9 + tax`.
2. Write that line and delete the three marker lines.
3. Run `git add` on the file, then `git commit`.

Don't just keep "yours" to make the error go away. That's how someone else's work disappears.

If you panic halfway, `git merge --abort` takes you back to the start.

## Three habits

- **Pull before you start** and push when you stop.
- **Write useful messages.** "Fix login error on empty email" beats "changes".
- **Never commit passwords or API keys.** Put them in a file listed in `.gitignore`. If one slips out, change the key. Deleting the commit isn't enough.

## FAQ

**What's the difference between Git and GitHub?**
Git is the tool on your computer. GitHub is a website that hosts Git projects. [Here's mine](/blog/abhay-prajapati-github/).

**`git fetch` or `git pull`?**
Fetch downloads changes without touching your files. Pull downloads and merges them.

*The tests above were run on my laptop with help from Claude, an AI tool.*

---

*Free book: [Pro Git](https://git-scm.com/book/en/v2).*

*Cover photo: [Colorful lines of code (Unsplash)](<https://commons.wikimedia.org/wiki/File:Colorful_lines_of_code_(Unsplash).jpg>) by Ilya Pavlov ilyapavlov, [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en), via Wikimedia Commons. Cropped.*
