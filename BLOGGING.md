# How to post on the blog

Your blog lives at **https://www.abhayprajapati.in/blog/**. GitHub builds it for you: add a file, and about a minute later the post is live. Nothing to install.

> **Easier way:** use your dashboard at https://www.abhayprajapati.in/backyard-of-site/ (see DASHBOARD.md). The steps below still work from github.com.

## Write a new post (from your phone or laptop)

1. Open https://github.com/abhayprajapati01/My-Code/tree/main/_posts
2. Click **Add file → Create new file**.
3. Name the file `YYYY-MM-DD-short-title.md`, using today's date, for example:
   `2027-01-05-what-i-learned-building-dashboards.md`
   The part after the date becomes the web address:
   `abhayprajapati.in/blog/what-i-learned-building-dashboards/`
   Use lowercase words joined by hyphens.
4. Paste this at the top, then write your post under it:

```markdown
---
title: "What I learned building production dashboards"
description: "One or two sentences that sum up the post. Google shows this under the title in results."
tags: [angular, career]
---

Your first paragraph goes here.

## A heading

More text. **Bold**, *italic*, [a link](https://example.com).

- A list item
- Another one
```

5. Click **Commit changes**. Done.

## Optional extras in the top block

```yaml
seo_title: "Slow Wi-Fi at home? How to fix it"   # title for Google, under 60 characters. The post keeps its own title
keywords: ["slow wifi fix", "how to increase wifi speed"]   # phrases people search. The first is the one the dashboard tracks
image: /assets/blog/my-cover.jpg   # cover image (also used when the post is shared)
image_alt: "What the image shows"
last_modified_at: 2027-02-01       # add this when you update an old post
```

To add an image, upload it to `assets/blog/` first (Add file → Upload files), then use it in a post with:

```markdown
![What the image shows](/assets/blog/my-photo.jpg)
```

## Writing tips that help Google rank you

- **Write about real experience.** What you built, broke, fixed or learned. Google rewards first-hand content.
- **Put the main topic in the title and first paragraph.** Example: "How I built a Flutter app with Firebase".
- **Always fill in `description`.** Keep it under about 155 characters.
- **Use `##` headings** to break up long posts.
- **Link to your other posts and your portfolio** where it makes sense.
- **Post regularly.** One good post a month beats ten rushed ones.
- **Share each post** on LinkedIn, X and Instagram with the link. Visits and links from real people help ranking.

## After posting

- Google finds new posts through `sitemap.xml`, which updates on its own.
- To speed things up, open Google Search Console → **URL Inspection**, paste the post's link and click **Request indexing**.

## Hide or delete a post

- **Unpublish without deleting:** add `published: false` to the top block.
- **Delete:** open the file on GitHub, click the trash icon and commit.

## Ads (Google AdSense)

Ads are off until `adsense:` in `_config.yml` has your publisher ID and at least one ad unit number. They show only on blog posts, never on the homepage, portfolio, dashboard or profile posts.

1. Put your publisher ID in `client` (like `ca-pub-1234567890123456`). This also fills in `ads.txt`.
2. After Google approves the site, create two **Display** ad units in AdSense and put their numbers in `slot_in_article` and `slot_end`.
3. To keep one post free of ads, add `ads: false` to its top block.

**Never click your own ads or ask others to.** Google closes accounts for it.

## Daily automatic posts

A cloud scheduled task (https://claude.ai/code/routines) writes posts every morning at 6 AM and publishes them. To pause it, change the time or read a run, open that page.

The scripts it uses are in `tools/daily/`: `photo.py` finds openly licensed real photos, `check.py` refuses posts with missing tags, sources, credits or repeated topics, and `publish.py` publishes only that day's checked posts, 20 a day at most.
