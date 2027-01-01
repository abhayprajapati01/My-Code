---
title: "20 final-year project ideas that aren't another library management system"
description: "Twenty final-year project ideas for computer engineering and IT students, sorted by skill, with what makes each one stand out in a viva."
tags: [projects, engineering, students, programming, placements, final-year-project, project-ideas]
seo_title: "20 final-year project ideas for computer engineering"
keywords: ["final year project ideas", "final year project ideas for computer engineering", "final year project for it students", "unique project ideas for students", "major project ideas for cse"]
last_modified_at: 2027-01-01
image: /assets/blog/final-year-project-ideas-computer-cover.jpg
image_alt: "An Arduino project with a sensor and wires"
faq:
  - q: "Which language should I use?"
    a: "The one your team knows best. The deadline matters more than the trend."
  - q: "Can I use AI tools to build it?"
    a: "If your college allows it, yes. Make sure you can explain every part."
section: career
---

Your examiner has seen the library management system a hundred times. A good project solves **one small, real problem** for people you can actually talk to.

## Web and mobile

1. **Canteen pre-order app** with a pickup time slot
2. **Lost and found** for your campus, with photo matching
3. **Hostel complaint tracker** that shows how long each issue has been open
4. **Shared auto or carpool finder** for students
5. **Medicine reminder for grandparents,** in Gujarati or Hindi, with voice

## AI and data

6. **Crop disease detector** from a leaf photo
7. **Fake job post detector** for Indian job messages
8. **Notes to quiz** generator from a PDF
9. **Local-language complaint sorter** for a municipality
10. **Electricity bill predictor** from past usage
{: start="6"}

## Hardware and IoT

11. **Water tank level alert** for a housing society
12. **Classroom energy saver** that switches off lights in empty rooms
13. **Low-cost air quality monitor** with a public map
14. **Bus arrival display** for your college route
{: start="11"}

## Security and systems

15. **Phishing link checker** as a browser extension
16. **QR code safety scanner** that shows where a link goes before opening it
17. **Password strength trainer** that explains why
18. **Document verification** using digital signatures
{: start="15"}

## Tools for developers

19. **Code review helper** for beginners
20. **API uptime monitor** with alerts on Telegram
{: start="19"}

## How to choose

Score each idea from 1 to 5 on these:

- Can I **finish** a basic version in six weeks?
- Can I get **10 real users** to try it?
- Is the **data** available and legal to use?
- Can I explain it in **one sentence**?

Choose the highest total, not the fanciest name.

## From idea to first version: a worked example

Most projects die because the first version is too big. Take idea 20, the **API uptime monitor**. The full dream has accounts, charts and a phone app. The first version only needs to answer one question: *is the site up, and did that change?*

That fits in 24 lines of Python, with nothing to install:

```python
import json, time, urllib.request
from pathlib import Path

SITES = ["https://www.python.org", "https://example.com/missing-page"]
STATE = Path("state.json")

def check(url):
    start = time.perf_counter()
    try:
        with urllib.request.urlopen(url, timeout=10) as r:
            ok = r.status == 200
    except OSError:
        ok = False
    return ok, round((time.perf_counter() - start) * 1000)

old = json.loads(STATE.read_text()) if STATE.exists() else {}
new = {}
for url in SITES:
    ok, ms = check(url)
    new[url] = ok
    if old.get(url, True) != ok:
        print("ALERT:", url, "is back up" if ok else "is DOWN")
    print("up  " if ok else "down", ms, "ms", url)
STATE.write_text(json.dumps(new))
```

The first run printed this:

```text
up   356 ms https://www.python.org
ALERT: https://example.com/missing-page is DOWN
down 260 ms https://example.com/missing-page
```

On the second run the alert was gone, because the site was *still* down and nothing had changed. That is the one clever part. Without the saved state, you'd get the same alert every minute.

Now you have something that works, and a clear list of what to add:

| Week | Add |
|---|---|
| 1 | The script above, run by hand |
| 2 | Run it every five minutes, and save the history in a database |
| 3 | Send the alert to Telegram |
| 4 | A simple web page with the last 24 hours |
| 5 | Ask ten people to add their own sites, then fix what confuses them |
| 6 | Report, demo video and practice viva |

If you fall behind in week 4, you still have a working project. That's the point of this order.

**A question to expect:** "What if your own internet goes down?" With this version, every site would look down at once. Saying that yourself, along with how you'd fix it, is worth more than another feature.

### The same trick for other ideas

- **Canteen pre-order:** first version is one canteen, five items and no payment.
- **Crop disease detector:** first version tells apart two diseases on one crop.
- **Water tank alert:** first version lights an LED. No app.

## What impresses in a viva

1. **A live demo.** Record a video too, in case the Wi-Fi fails.
2. **One hard decision** and why you made it.
3. **Honest limits.** "It fails in poor light" sounds more credible than "100% accurate".
4. **Real feedback** from real users.

## Before you submit

Download your project into an empty folder on a different computer and follow your own README. I didn't do that with [my Chrome extension](/blog/reduce-white-point-chrome-extension/), and the copy on GitHub couldn't be installed because some files were missing. It's a ten-minute check.

## Avoid this trap

Don't buy a ready-made project. Examiners ask why you wrote a line, and it goes badly from there.

## FAQ

**Which language should I use?**
The one your team knows best. The deadline matters more than the trend.

**Can I use AI tools to build it?**
If your college allows it, yes. Make sure you can explain every part.

I studied at [U. V. Patel College of Engineering](/blog/uv-patel-college-of-engineering/). Keep your code in Git from day one, with [these commands](/blog/git-commands-for-beginners/).

*How this was made: Claude, an AI tool, ran the tests and helped draft this update.*

---

*Cover photo: [Arduino UNO + HC-SR04 + HC 05 + breadboard - side view 02](<https://commons.wikimedia.org/w/index.php?curid=75720540>) by Pradana Aumars (talk · contribs), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons. Cropped.*
