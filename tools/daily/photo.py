"""Find and prepare real, openly licensed cover photos from Wikimedia Commons.

  python tools/daily/photo.py cats "Eiffel Tower" ["Paris at night" ...]
      Lists photo categories whose names start with these words. Works when search is busy.
  python tools/daily/photo.py find <workdir> "Category:Name" ["search words" ...]
      Takes category names or search words.
      Writes <workdir>/sheet.png (numbered thumbnails) and <workdir>/found.json.
  python tools/daily/photo.py use <slug> "File:Name.jpg" [vertical 0-1]
      Saves assets/blog/<slug>-cover.jpg and prints the credit line for the post.
"""
import io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
API = "https://commons.wikimedia.org/w/api.php?"
# Wikimedia asks automated tools to say who they are. The site owner agreed to give the website address.
UA = {"User-Agent": "BlogCoverFinder/1.0 (https://www.abhayprajapati.in/) Python-urllib/3"}
# Free licences only. NonCommercial and NoDerivatives never match.
FREE = re.compile(r"^(CC BY(-SA)? \d(\.\d)?( \w+)?|CC0|Public domain|GODL-India)$", re.I)
AI = re.compile(r"\bAI[- ]generated|midjourney|stable diffusion|dall[- ·]?e\b|artificial intelligence generated|generative ai", re.I)
W, H = 1200, 630
PREVIEWS = 10  # keep requests to Wikimedia low


def get(url, pause=1.2):
    for n in range(6):
        try:
            data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()
            time.sleep(pause)
            return data
        except urllib.error.HTTPError as e:
            wait = e.headers.get("Retry-After") or ""
            print("HTTP", e.code, "from", url.split("/")[2], "- asked to wait", wait or "?", "s", flush=True)
            secs = int(wait) if wait.isdigit() else 0
            if e.code not in (429, 503) or n == 5 or secs > 120:  # long wait asked: stop, never retry early
                raise
            time.sleep(max(secs + 1, 5 * (n + 1)))
        except urllib.error.URLError as e:
            print("Could not reach", url.split("/")[2], "-", e.reason, flush=True)
            raise


def api(**p):
    base = dict(action="query", format="json", prop="imageinfo|categories", cllimit="max",
                iiprop="url|size|mime|extmetadata", iiurlwidth=1280)
    for n in range(4):
        d = json.loads(get(API + urllib.parse.urlencode({**base, **p})))
        if "error" not in d:
            if "query" not in d:
                print("no matches in Commons for this search. Reply keys:", list(d), d.get("warnings", ""))
            return list(d.get("query", {}).get("pages", {}).values())
        code = d["error"].get("code", "")
        print("Commons error:", code, str(d["error"].get("info"))[:200], flush=True)
        if "too-busy" in code:  # their search is overloaded: leave it alone, categories do not use it
            return None
        time.sleep(10 * (n + 1))
    sys.exit("Commons kept refusing. This is not a lack of photos.")


def category(name):
    title = "Category:" + name[:1].upper() + name[1:]
    return api(generator="categorymembers", gcmtitle=title, gcmtype="file", gcmlimit=40)


def cats(prefixes):
    for q in prefixes:
        q = q[:1].upper() + q[1:]
        p = dict(action="query", format="json", list="allcategories", acprefix=q, acprop="size", aclimit=200)
        rows = json.loads(get(API + urllib.parse.urlencode(p))).get("query", {}).get("allcategories", [])
        rows = sorted((x for x in rows if x.get("files", 0) >= 3), key=lambda x: -x["files"])[:25]
        print("##", q, "" if rows else "- no categories, try other words")
        for x in rows:
            print(f"Category:{x['*']} | {x['files']} files")


def info(page):
    i = page.get("imageinfo", [None])[0]
    if not i:
        return None
    m = i.get("extmetadata", {})
    g = lambda k: re.sub(r"\s+", " ", re.sub("<[^>]+>", "", str(m.get(k, {}).get("value", "")))).strip()
    cats = " ".join(c["title"] for c in page.get("categories", []))
    text = " ".join([page["title"], g("ImageDescription"), g("Credit"), g("Artist"), cats])
    why = None
    if i.get("mime") != "image/jpeg":
        why = "not a JPG photo"
    elif not FREE.match(g("LicenseShortName")):
        why = "licence not allowed: " + g("LicenseShortName")
    elif AI.search(text):
        why = "looks AI-generated"
    elif i["width"] <= 1280:  # no resized copy exists, and full originals are strictly limited
        why = "too small"
    return dict(title=page["title"], w=i["width"], h=i["height"], lic=g("LicenseShortName"),
                licurl=m.get("LicenseUrl", {}).get("value", ""), by=g("Artist") or "unknown author",
                desc=g("ImageDescription")[:200], date=g("DateTimeOriginal")[:20], page=i["descriptionurl"],
                src=i.get("thumburl", ""), why=why)


def find(work, queries):
    os.makedirs(work, exist_ok=True)
    found, seen, skipped = [], set(), {}
    for q in queries:
        if q.startswith("Category:"):
            pages = category(q[9:])
        else:
            pages = api(generator="search", gsrsearch=q + " filetype:bitmap", gsrnamespace=6, gsrlimit=12)
            if pages is None:
                print(f"Search is busy. Trying Category:{q} instead. For more, use: cats \"{q}\"")
                pages = category(q)
        pages = sorted(pages or [], key=lambda p: p.get("index", 0))
        room = max(1, PREVIEWS // len(queries))
        if len(pages) > room and "index" not in pages[0]:
            pages = pages[::len(pages) // room]
        for p in pages:
            x = info(p)
            if x and x["why"]:
                skipped[x["why"]] = skipped.get(x["why"], 0) + 1
            if x and not x["why"] and x["title"] not in seen and len(found) < PREVIEWS:
                seen.add(x["title"])
                found.append(x)
    sheet = Image.new("RGB", (1200, 230 * max(1, -(-len(found) // 4))), "white")
    draw = ImageDraw.Draw(sheet)

    def thumb(x):
        small = re.sub(r"/\d+px-", "/330px-", x["src"]) if "/thumb/" in x["src"] else x["src"]
        try:
            return get(small, 0.5)
        except Exception as e:
            return e

    thumbs = [thumb(x) for x in found]
    for n, x in enumerate(found):
        at = (300 * (n % 4), 230 * (n // 4))
        try:
            im = Image.open(io.BytesIO(thumbs[n])).convert("RGB")
            im.thumbnail((290, 205))
            sheet.paste(im, (at[0], at[1] + 18))
        except Exception as e:
            print("thumbnail failed", n, e)
        draw.text(at, str(n), fill="black")
        print(f"{n} | {x['title']} | {x['lic']} | {x['w']}x{x['h']} | {x['date']} | {x['desc'][:110]}")
    sheet.save(os.path.join(work, "sheet.png"))
    json.dump(found, open(os.path.join(work, "found.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(found), "usable photos. Skipped:", skipped or "none")


def use(slug, title, vy=0.35):
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
        sys.exit("bad slug")
    x = info(api(titles=title)[0])
    if not x or x["why"]:
        sys.exit("Photo refused: " + (x["why"] if x else "not found"))
    im = Image.open(io.BytesIO(get(x["src"]))).convert("RGB")
    fit = im.width >= 900 and im.width / im.height >= 1.2
    if fit:
        s = max(W / im.width, H / im.height)
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        left, top = (im.width - W) // 2, round((im.height - H) * vy)
        out = im.crop((left, top, left + W, top + H))
    else:  # small or tall photo: keep it whole-ish on a blurred copy of itself
        s = max(W / im.width, H / im.height)
        bg = im.resize((round(im.width * s), round(im.height * s)))
        left, top = (bg.width - W) // 2, (bg.height - H) // 3
        out = ImageEnhance.Brightness(bg.crop((left, top, left + W, top + H)).filter(ImageFilter.GaussianBlur(38))).enhance(.5)
        if im.height > im.width:
            im = im.crop((0, 0, im.width, round(im.width * .88)))
        im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
        out.paste(im, ((W - im.width) // 2, 0))
    path = f"assets/blog/{slug}-cover.jpg"
    out.save(os.path.join(ROOT, path), quality=78, progressive=True, optimize=True)
    name = x["title"][5:].rsplit(".", 1)[0]
    name = re.sub(r"[\[\]*]", "", name[:70].rstrip() + ("…" if len(name) > 70 else ""))
    by = re.sub(r"[\[\]*<>]", "", x["by"])[:80]
    lic = f"[{x['lic']}]({x['licurl']})" if x["licurl"] else x["lic"]
    how = "Cropped" if fit else "Cropped, with a blurred background added"
    print("image: /" + path)
    print(f"*Cover photo: [{name}](<{x['page']}>) by {by}, {lic}, via Wikimedia Commons. {how}.*")


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) >= 2 and a[0] == "cats":
        cats(a[1:])
    elif len(a) >= 3 and a[0] == "find":
        find(a[1], a[2:])
    elif len(a) >= 3 and a[0] == "use":
        use(a[1], a[2], float(a[3]) if len(a) > 3 else 0.35)
    else:
        sys.exit(__doc__)
