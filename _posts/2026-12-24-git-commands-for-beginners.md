---
title: "Broke your Git repo? 12 commands to save you, and how to undo anything"
description: "The 12 Git commands beginners use every day, plus how to undo a commit, recover deleted work and fix a merge conflict without panic."
tags: [git, github, programming, developers, how-to, git-commands, undo-commit]
seo_title: "Git commands for beginners: 12 to know, plus undo"
keywords: ["git commands for beginners", "basic git commands", "how to undo a git commit", "git merge conflict fix", "git fetch vs git pull"]
last_modified_at: 2026-12-27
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

You probably haven't. Run:

```bash
git reflog
```

It lists everywhere you've been. Find the commit's ID, then bring it back on a new branch:

```bash
git switch -c rescue <commit-id>
```

## Fixing a merge conflict

Git marks the clash inside the file:

```text
<<<<<<< HEAD
your version
=======
their version
>>>>>>> other-branch
```

1. Keep the lines you want.
2. Delete the three marker lines.
3. Run `git add` on the file, then `git commit`.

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

---

*Free book: [Pro Git](https://git-scm.com/book/en/v2).*

*Cover photo: [Colorful lines of code (Unsplash)](<https://commons.wikimedia.org/wiki/File:Colorful_lines_of_code_(Unsplash).jpg>) by Ilya Pavlov ilyapavlov, [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en), via Wikimedia Commons. Cropped.*
