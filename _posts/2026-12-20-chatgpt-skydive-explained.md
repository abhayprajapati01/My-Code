---
title: "ChatGPT Skydive explained: OpenAI's voice-controlled computer use for Mac"
description: "What ChatGPT Skydive is, how its live-video computer control works, what an hour really costs, whether it works on Windows, and how safe it is."
tags: [ai, chatgpt, openai, productivity, tools]
image: /assets/blog/chatgpt-skydive-cover.jpg
image_alt: "An open MacBook Air, a phone and a notebook on a wooden table"
last_modified_at: 2027-01-01
seo_title: "ChatGPT Skydive: price, Windows, setup and safety"
keywords: ["chatgpt skydive", "what is chatgpt skydive", "chatgpt skydive windows", "chatgpt skydive price", "openai skydive"]
section: ai
faq:
  - q: "Is ChatGPT Skydive free?"
    a: "Not normally. It's included with ChatGPT Pro and Business Premium. The free trial for Plus and Business Standard users was announced to end on 2 January 2027."
  - q: "Does Skydive work on Windows?"
    a: "It launched on the Mac. Reviews say it began reaching the Windows app on 18 December 2026. Update the official app to check."
  - q: "Can Skydive see my passwords?"
    a: "It sees whatever is on your screen while a session runs. OpenAI says it doesn't save the video. Even so, close password managers and private windows before you start."
  - q: "How do I stop Skydive?"
    a: "Click Stop, press Esc twice quickly, or move your mouse to take over."
---

On 14 December 2026, OpenAI launched **Skydive**, a new mode in the ChatGPT app for Mac. You talk to your computer (or type), and ChatGPT moves the mouse, clicks, types and switches apps for you while you watch. It can also point at things on your screen, circle buttons and leave notes, so you can learn to do the task yourself.

ChatGPT could already "use a computer" before. What's new is the **speed** and the **way it sees your screen**. I went through OpenAI's launch notes and the early coverage. Here's what you need to know, in plain words.

> **Updated 1 January 2027:** the free holiday trial was announced to end on **2 January**. Skydive is also reported to be reaching the Windows app. I haven't used it myself. This post is based on OpenAI's notes and other people's tests.

## What is ChatGPT Skydive?

Skydive is OpenAI's real-time **computer use** feature for the ChatGPT desktop app on macOS. Think of it as a co-pilot that sits on top of your Mac:

- **You speak or type** what you want: "Pull the totals from this PDF into my spreadsheet and make a chart in Keynote."
- **It does the clicks and typing** on your own screen, across different apps.
- **Or it shows you how.** Ask "Where is the layer mask button?" and it circles the button instead of clicking it.

It runs on **GPT-6.1 Terra**, according to OpenAI's system card appendix as reported by [9to5Mac](https://9to5mac.com/2026/12/14/openai-launches-skydive-a-new-way-to-control-your-mac-by-voice-with-chatgpt/) and [DataCamp](https://www.datacamp.com/blog/openai-skydive). It doesn't yet use the newer GPT-6.3 Astra.

## Watch Skydive in action

Here is OpenAI's official launch video, showing the real feature on a Mac:

<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/PTuBIC_1tmc?rel=0" title="Meet Skydive in ChatGPT — official video by OpenAI" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
<p class="video-cap">Video: “Meet Skydive in ChatGPT” by OpenAI, embedded from <a href="https://www.youtube.com/watch?v=PTuBIC_1tmc" target="_blank" rel="noopener">YouTube</a>.</p>

## How Skydive works: a live video instead of screenshots

![Diagram comparing the old screenshot loop with Skydive's live video stream](/assets/blog/chatgpt-skydive-how-it-works.webp)

This is the real change. ChatGPT's older computer-use feature worked in a slow loop:

1. Take a screenshot.
2. Think about it.
3. Click or type.
4. Wait, take another screenshot, and repeat.

The model was effectively blind between pictures. Skydive watches a **live video stream of your desktop**. Your voice streams in at the same time, and its actions stream out while it keeps watching. So it can react the moment a menu opens or a page finishes loading, without waiting for the next snapshot. OpenAI says it rebuilt the connection between ChatGPT and the Mac to make this possible ([The Decoder](https://the-decoder.com/openai-launches-skydive-to-let-chatgpt-control-computers-via-live-video/)).

You can switch between talking and typing in the same session. Early guides say **Command + D** toggles between them.

## How fast is it?

![Bar charts: reaction speed 1x, 17x, 26x and benchmark time 11 minutes versus 2 minutes](/assets/blog/chatgpt-skydive-speed.webp)

OpenAI's headline numbers:

- **17× faster reactions** on the Default setting and **26× faster** on the Fastest setting. This measures the time from noticing something new on screen to clicking it, compared with the old computer-use feature.
- **About 2 minutes per task instead of 11** on the OSWorld 2.1 computer-use benchmark. OpenAI also says it often starts working before you've finished your sentence.

Two honest caveats:

- These are **OpenAI's own figures**. At the time of writing there are no independent tests, and OpenAI didn't publish an accuracy score for the benchmark run.
- **Slow apps are still slow.** If a website takes five seconds to load, Skydive waits five seconds too.

There are also two speed settings. **Model speed** is Default for everyone, or **Fastest** on the Pro 500 plan only (it burns your allowance much faster). **Action speed** (Deliberate, Balanced or Fast) controls how quickly it clicks and types. DataCamp recommends starting on *Deliberate* so you can follow along.

## How to set up Skydive on your Mac

![Four steps: update the app, allow permissions, open Skydive, say what you want](/assets/blog/chatgpt-skydive-setup.webp)

1. **Update the ChatGPT Mac app** and sign in with an eligible plan (see below). The rollout is gradual, so the option may take a few days to appear.
2. **Allow the macOS permissions** it asks for:
   - **Screen Recording**, so it can see your screen
   - **Accessibility**, so it can click and type
   - **Microphone**, if you want to use your voice

   You can change these later in *System Settings → Privacy & Security*.
3. **Open Skydive.** Click its icon in the ChatGPT app (reports place it near your profile or at the bottom of the sidebar), or use the keyboard shortcut. Early guides list **Control + Space** as the default. A small panel appears at the top of your screen.
4. **Say or type what you want**, and watch.

A good first session: ask it to *show* you something ("Where do I add a pivot table?"), then try one small action you can undo, then practise stopping it.

## What can you use it for?

Examples from OpenAI's launch and early guides:

- **Learning new software.** "Show me where the layer mask button is", and it circles it on screen.
- **Work across several apps.** Copy figures from a PDF into a spreadsheet, then turn them into a chart in your slides.
- **Boring file chores.** Rename a whole folder of files to one pattern.
- **Standing instructions.** For example: "Always save exports to the Reports folder on my Desktop."
- **Accessibility.** OpenAI's launch video features two disability advocates. For people who find a mouse or keyboard hard to use, voice control of the whole computer can make a real difference.

## Is Skydive safe? Privacy and controls

![Safety flow: you ask, live safety check, pause to review, done; plus stop controls and data policy](/assets/blog/chatgpt-skydive-safety.webp)

Letting an AI drive your computer sounds scary, so this part matters most.

**It pauses before risky actions.** Before sending a message or permanently deleting files, Skydive stops for a few seconds and asks you to review.

**A live safety check watches it.** Planned actions and what you say are checked in real time, and can be blocked before they happen.

**You can always take over:**

- Press the **Stop** button in the Skydive panel.
- Press **Esc twice** quickly. (If your cursor is in Skydive's own text box, Esc can clear your draft, so use Stop there.)
- **Move your mouse** to take control. Sources differ on how complete this is: OpenAI's help text says some actions may keep going.

**What happens to your data:** OpenAI says Skydive does **not save** your screen video, screenshots or microphone audio, and doesn't plan to train its models on them. One exception: if a safety check flags a session, OpenAI may keep a **text log** (a transcript, a text description of the screen and a list of actions).

**Known limits.** OpenAI's own safety report says its red-team testing doesn't prove it's safe against every attack. Some test findings still worked after fixes. Treat it like a fast, helpful intern, not a trusted adult.

My advice: **close password managers, banking tabs and private chats** before starting a session. **Mute the mic** when you're not talking (listening counts against your allowance). And **watch anything that sends or deletes**.

## Who can use Skydive, and how much does it cost?

![Weekly Skydive hours by plan: Pro 500 25h, Pro 200 10h, Pro 100 5h, Business Premium 5h, Plus trial 1h](/assets/blog/chatgpt-skydive-plans.webp)

At launch, Skydive is included in:

| Plan | Price (per month, as reported) | Max Skydive time per week* |
|---|---|---|
| Pro 100 | $100 | ~5 hours |
| Pro 200 | $200 | ~10 hours |
| Pro 500 | $500 | ~25 hours (~2.7 on Fastest) |
| Business Premium | $100–125 per seat | ~5 hours |

\*If you spend your whole weekly ChatGPT/Codex allowance on Skydive. It shares the allowance with everything else, and **listening counts too**.

A few more things to know:

- **Free, Go and Plus plans** don't get it as standard. There's a **holiday trial**: Plus and Business Standard users get **up to one hour a week free until 2 January**, according to [9to5Mac](https://9to5mac.com/2026/12/14/openai-launches-skydive-a-new-way-to-control-your-mac-by-voice-with-chatgpt/) and [The Decoder](https://the-decoder.com/openai-launches-skydive-to-let-chatgpt-control-computers-via-live-video/).
- **Regions:** Pro access isn't available yet in the **EEA, UK or Switzerland**. Business Premium works worldwide.
- **Windows:** it launched on the Mac. Later reviews say it reached the Windows app from **18 December**, though one site still lists it as Mac only. Update your ChatGPT app and look for it in the sidebar. Don't download "Skydive for Windows" from any other website.

### What does an hour really cost?

The plans look very different, so I worked out the price per hour. A month has about 4.33 weeks:

| Plan | Most hours per month | Price per hour |
|---|---|---|
| Pro 100 | about 22 | about $4.60 |
| Pro 200 | about 43 | about $4.60 |
| Pro 500 | about 108 | about $4.60 |

They come out **the same**. A bigger plan gives you more time, not cheaper time. That's also the best case, because it assumes you use your whole allowance on Skydive and nothing else. Use it for two hours a month on Pro 100 and each hour costs you $50.

So count the hours you'd really use before you upgrade.

## Skydive vs other AI agents

Skydive is built for work **in front of you, on your own screen, in real time**. That's different from "background" agents that go off and work on their own cloud computer while you do something else, such as OpenAI's own ChatGPT Dots and several competing browser agents. If you want to watch, learn and steer as it goes, Skydive fits. If you want to hand off a long task and come back later, a background agent may suit you better.

## My take

Skydive is the first time AI computer use feels like it runs at **human speed** instead of a slideshow. The "show me where it is" mode is a great way to learn new software, and the accessibility angle is genuinely important.

It's still early, though. It's expensive outside the trial, Mac-first, the speed numbers come from OpenAI itself, and you should watch it closely around anything personal. I'd try it on low-stakes jobs first (tidying files, learning an app, building a chart) before trusting it with email or money.

Have you tried Skydive yet? Tell me what worked for you on [X](https://x.com/abhaypry) or through my [portfolio](/portfolio/).

## Quick answers

**Is ChatGPT Skydive free?**
Not normally. It's included with ChatGPT Pro and Business Premium. The free trial for Plus and Business Standard users was announced to end on 2 January 2027.

**Does Skydive work on Windows?**
It launched on the Mac. Reviews say it began reaching the Windows app on 18 December 2026. Update the official app to check.

**Can Skydive see my passwords?**
It sees whatever is on your screen while a session runs. OpenAI says it doesn't save the video. Even so, close password managers and private windows before you start.

**How do I stop Skydive?**
Click Stop, press Esc twice quickly, or move your mouse to take over.

---

*Sources: OpenAI's [Skydive announcement](https://openai.com/index/meet-skydive/), plus reporting by [9to5Mac](https://9to5mac.com/2026/12/14/openai-launches-skydive-a-new-way-to-control-your-mac-by-voice-with-chatgpt/), [MacRumors](https://www.macrumors.com/2026/12/14/openai-skydive-real-time-mac-control/), [The Decoder](https://the-decoder.com/openai-launches-skydive-to-let-chatgpt-control-computers-via-live-video/), [DataCamp](https://www.datacamp.com/blog/openai-skydive), [Bloomberg](https://www.bloomberg.com/news/articles/2026-12-14/openai-s-skydive-will-let-users-control-computers-by-voice-at-human-speed) and [CNBC](https://www.cnbc.com/2026/12/14/openai-rolls-out-skydive-lets-users-control-computer-by-talking-to-it.html). Windows details: [Tom's Guide](https://www.tomsguide.com/ai/chatgpt/openais-skydive-lets-chatgpt-control-your-windows-pc-heres-why-im-not-ready-to-trust-it), [PCWorld](https://www.pcworld.com/article/3314093/chatgpt-just-showed-microsoft-what-copilot-should-have-been.html). Checked on 1 January 2027; plans and limits may change. The diagrams are my own. Claude, an AI tool from a competing company, helped draft this update.*

*Cover photo: [Late 2010 MacBook Air](<https://commons.wikimedia.org/w/index.php?curid=55091684>) by Alejandro Escamilla, [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en), via Wikimedia Commons. Cropped.*
