---
title: "How this blog runs for free on GitHub Pages, and 5 things that caught me out"
description: "The exact setup behind this blog: Jekyll on GitHub Pages, one text file per post, no server. Plus five mistakes to avoid if you copy it."
tags: [github-pages, jekyll, blogging, web-development, how-to]
seo_title: "Free blog with GitHub Pages and Jekyll: my setup"
keywords: ["free blog github pages", "jekyll blog setup", "github pages scheduled posts", "jekyll future posts not showing", "host a blog for free"]
image: /assets/blog/free-blog-github-pages-jekyll-cover.jpg
image_alt: "A glass of water next to an open laptop on a wooden table"
section: career
faq:
  - q: "Is GitHub Pages really free?"
    a: "Yes for a public repository. I pay only for my own domain name, and you can use the free github.io address instead."
  - q: "Can GitHub Pages schedule a post?"
    a: "Not by itself. It builds when you push a change, so a future post needs something to start a new build on that day."
---

This blog has no server, no database and no WordPress. Each post is **one text file** in a GitHub repository. When I add a file, GitHub turns it into a page in about a minute. Hosting costs nothing. I pay only for the domain name.

Here is the setup, and five things that went wrong or surprised me.

## The parts

| Part | Job | Cost |
|---|---|---|
| GitHub repository | Holds every post and image | Free |
| Jekyll | Turns text files into web pages | Free |
| GitHub Pages | Builds and hosts the site | Free |
| My own domain | The address you typed | Yearly fee |

My last three builds took between **41 and 56 seconds** from push to live.

## What a post looks like

The file name holds the date and the web address: `2027-01-08-my-post.md`. The top block holds the details, and the rest is plain text with simple marks for headings and links.

```markdown
---
title: "My first post"
description: "One sentence for Google."
tags: [blogging]
---

Hello. This is **bold** and this is a [link](https://example.com).
```

To start your own:

1. Create a public repository called `yourname.github.io`.
2. Add a `_config.yml` file with your site's title.
3. Make a `_posts` folder and add one file like the one above.
4. Open **Settings → Pages** and choose your main branch.

Your site appears at `https://yourname.github.io`. If you've never used Git, you can do all of this in the browser.

## 1. Future posts can go live immediately

I wanted to write several posts and release them on different days. I expected a post with next week's date to stay hidden until then.

Jekyll does that on your own computer. GitHub Pages is different: users report that it **shows** future posts unless you tell it not to. So I added this to `_config.yml`:

```yaml
future: false
```

If you schedule anything, add that line first.

## 2. Nothing happens on the day by itself

Hiding a future post is only half the job. GitHub Pages builds the site **when you push a change**. If nobody pushes on that date, the post stays hidden.

You need something to start a build. A small scheduled job that pushes an empty commit is enough. This post was released that way.

## 3. My preview had no styling

When I opened a local copy of the site, it was plain black text on white. The live site was fine.

The cause was a security rule in my page header called `upgrade-insecure-requests`. It tells the browser to load everything over HTTPS. My local preview runs on plain HTTP, so the browser refused to load the stylesheet.

I now remove that one rule in the preview copy only. The live site keeps it.

## 4. Hiding a post leaves broken links behind

You can hide a post without deleting it:

```yaml
published: false
```

The page then returns a "not found" error, and **every link to it breaks**. When I hid a group of older posts, I had to search the other posts for links to them. I now run a small script that checks every internal link before I publish.

## 5. There is no form or email list

GitHub Pages only serves files. It can't receive a form or store an email address. My sign-up form uses an outside service that forwards each entry to my inbox.

Decide this early. If you need comments, logins or payments, you'll need an outside service for each one, and each has its own limits and privacy rules to read.

## Should you use it?

**Yes, if** you're a student or developer, you like plain text, and you want a site that costs nothing and doubles as proof that you can use Git.

**No, if** you want to drag and drop a design, or several people who don't know Git need to write posts.

For a portfolio with a blog attached, I'd choose it again. Everything is plain text, so moving to another host later means copying a folder.

*Related: [Git commands for beginners](/blog/git-commands-for-beginners/) and [my GitHub profile](/blog/abhay-prajapati-github/).*

*How this was made: this is my own site's setup. I used Claude, an AI tool, to help build parts of it and draft this post.*

---

*Sources: [this site's code](https://github.com/abhayprajapati01/My-Code), [Jekyll's documentation on posts](https://jekyllrb.com/docs/posts/), [a guide to future posts on GitHub Pages](https://sangsoonam.github.io/2018/12/27/writing-upcoming-posts-in-github-pages.html).*

*Cover photo: [A clear glass of water sits next to a laptop](<https://commons.wikimedia.org/wiki/File:A_clear_glass_of_water_sits_next_to_a_laptop.jpg>) by Shixart1985, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0), via Wikimedia Commons. Cropped.*
