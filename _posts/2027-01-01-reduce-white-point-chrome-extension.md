---
title: "I built a Chrome extension like iPhone's Reduce White Point. Testing it found 3 problems"
description: "How my Chrome extension dims bright pages like iPhone's Reduce White Point, what it does to real pixel values, and three problems found in testing."
tags: [chrome-extension, javascript, css, programming, side-project]
seo_title: "Reduce White Point for Chrome: how I built it"
keywords: ["reduce white point chrome extension", "dim bright screen chrome", "chrome extension manifest v3 example", "css filter breaks position fixed", "could not load icon specified in icons"]
image: /assets/blog/reduce-white-point-chrome-extension-cover.jpg
image_alt: "Small laptop with a glowing screen sitting on top of a larger laptop"
section: career
faq:
  - q: "Does Chrome have a Reduce White Point setting?"
    a: "Not under that name. An extension can get a similar effect by drawing a see-through dark layer over each page."
  - q: "Why does a CSS filter break a fixed header?"
    a: "A filter on the body makes the body the reference box for fixed elements inside it, so they scroll away with the page. Putting the filter on the html element avoids this."
---

iPhones have a setting called **Reduce White Point** that makes bright whites softer. I wanted the same thing in Chrome, so I built a small extension called [White Point Reducer](https://github.com/abhaypry/Reduce-white-point-Extension). It dims pages, adds a warm tint, and changes contrast or removes colour.

For this post I had it tested in a clean Chrome 159 profile, starting from the files on GitHub. The dimming works. Testing also turned up **three problems**, and one of them stopped it from installing at all. Two are now fixed on GitHub.

![The extension popup with sliders for white point, blue light and contrast](/assets/blog/reduce-white-point-popup.png)

## How it works

The idea is simple. The extension puts two see-through layers on top of every page:

```js
// dimming
`rgba(0,0,0,${settings.dimmer})`

// warm tint
`rgba(255,140,0,${settings.blueLight})`
```

Both layers use `position: fixed` to cover the window, and `pointer-events: none` so your clicks pass through to the page. Contrast and grayscale are different. They use a CSS `filter`.

When you move a slider, the popup sends the new value straight to every open tab. It saves the value only after you stop moving for **300 milliseconds**. Chrome limits how often an extension may write to synced storage, and a slider can fire dozens of times a second.

## What it does to real pixels

To see the effect in numbers, I used a plain page with a white background, a grey box and dark text, then read the colours from screenshots.

| Part of the page | Normal | Dimmed by 30% |
|---|---|---|
| White background | 255 | 178 |
| Grey box | 128 | 89 |
| Dark text | 34 | 24 |

Everything drops by the same 30%. So this is a dimmer for the whole page, not something that touches only the whites. You notice it most on white because white has the furthest to fall.

The **Night** preset adds the warm tint. White becomes red 175, green 156, blue 133. Blue falls the most, which is why the page looks brown.

![The same test page before and after the Night preset](/assets/blog/reduce-white-point-before-after.png)

## Problem 1: it did not install (fixed)

Loading the folder from GitHub gave this error:

```text
Could not load icon 'icons/icon-16.png' specified in 'icons'.
```

The manifest listed three icon files, but the `icons` folder was never uploaded. Chrome refused the whole extension because of it.

**The fix:** I removed the `"icons"` block from `manifest.json`. A fresh download now loads, and Chrome shows a plain default icon until I add real ones.

**The lesson:** "it works on my computer" proves nothing about the copy on GitHub. Download your own project into an empty folder and follow your own README.

## Problem 2: fixed headers scrolled away (fixed)

Many sites have a header that stays at the top while you scroll. With contrast or grayscale on, that header **scrolled off the screen**.

| Setting | Header position after scrolling 500px |
|---|---|
| Contrast normal | 0 (correct) |
| Contrast lowered | -500 (gone) |
| Grayscale on | -500 (gone) |

The cause was this rule:

```css
body { filter: contrast(0.95) !important; }
```

Under the CSS specification, a filter makes its element the reference box for any fixed element inside it. The header is then fixed to the **body**, not the window, and the body scrolls.

The specification makes one exception: the root element of the page. So the fix was one word.

```css
html { filter: contrast(0.95) !important; }
```

After that change, the header stayed at 0 in all three tests. The filter now covers the tint layers too, which shifts the Night colours by a few points out of 255. You won't see it.

## Problem 3: the numbers on the sliders are confusing (not fixed yet)

Choose the Night preset and the popup shows **37%** for White Point. The real dimming is **30%**.

The slider stops at 0.8, because full black would be useless, and the label shows how far along the slider you are. So 0.3 out of 0.8 appears as 37%. My README says 30%, which is the real value, so the two don't match. Contrast has the same issue: normal contrast shows as 50%.

A better label would show the real effect, with normal contrast as 100%.

## Where it cannot help

- It works on normal web pages only. Chrome's own pages, such as settings, are not covered.
- It cannot dim other apps or the browser's toolbar.
- It needs access to every site you visit, because it draws on every page. Read an extension's code or reviews before you allow that, including mine.

## What I'd do first next time

1. Test the download, not the working folder.
2. Keep a small test page with a fixed header, a video and a long scroll.
3. Write down what each number on screen means before drawing the slider.

The first two fixes went to GitHub on 1 January 2027. To try it, download the code, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the folder.

*Related: [Git commands that save a broken project](/blog/git-commands-for-beginners/) and [final-year project ideas](/blog/final-year-project-ideas-computer/).*

*How this was made: the extension is mine. I used Claude, an AI tool, to run the tests and help draft this post.*

---

*Sources: [W3C Filter Effects](https://drafts.csswg.org/filter-effects-2/), [Chrome's guide to manifest icons](https://developer.chrome.com/docs/extensions/reference/manifest/icons), [the extension's code](https://github.com/abhaypry/Reduce-white-point-Extension).*

*Cover photo: [Acer Aspire One Netbook first impressions](<https://commons.wikimedia.org/wiki/Special:Redirect/page/156189060>) by Ryan McFarland, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), via Wikimedia Commons. Cropped.*
