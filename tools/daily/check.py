"""Check new posts before publishing: python tools/daily/check.py YYYY-MM-DD
Looks only at posts not yet on origin/main. Prints one line per problem; exit code 1 if any."""
import glob, hashlib, os, re, subprocess, sys
import yaml
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGES = {"/", "/about/", "/blog/", "/portfolio/", "/privacy/", "/blog/subscribe/"}
MIN_WORDS = 700
# Raw HTML, hidden characters, template code and kramdown attributes (list numbering is fine).
UNSAFE = re.compile(r'<\s*/?\s*[a-z!?]|&(#|colon|tab|newline)|javascript:|\{%|\{\{|\{:(?!\s*start="\d+"\s*\})', re.I)


def strip_safe(body):
    """Drop code samples and <https://...> link targets, where HTML is only shown as text."""
    body = re.sub(r"^```[^`\n]*\n.*?^```[ \t]*$", "", body, flags=re.S | re.M)
    body = re.sub(r"(?<![\\`])`[^`\n]+`(?!`)", "", body)
    return re.sub(r"\]\(<https?://[^>\s]+>", "](", body)


def flat(value):
    """All text in the front matter, including nested lists such as faq."""
    if isinstance(value, dict):
        return " ".join(flat(x) for kv in value.items() for x in kv)
    if isinstance(value, list):
        return " ".join(map(flat, value))
    return str(value)


def load(path):
    s = open(path, encoding="utf-8").read().replace("\r\n", "\n")
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", s, re.S)
    if not m:
        raise ValueError("no front matter block")
    return yaml.safe_load(m[1]), m[2]


def new_posts(day):
    live = set(subprocess.run(["git", "ls-tree", "--name-only", "origin/main", "_posts/"], cwd=ROOT,
                              capture_output=True, text=True, encoding="utf-8", check=True).stdout.split("\n"))
    files = sorted(glob.glob(os.path.join(ROOT, "_posts", day + "-*.md")))
    return [f for f in files if "_posts/" + os.path.basename(f) not in live]


def check(day):
    new, bad = new_posts(day), []
    with open(os.path.join(ROOT, "_data", "sections.yml"), encoding="utf-8") as fh:
        sections = {s["key"] for s in yaml.safe_load(fh)}
    hidden = set()  # posts with "published: false": their pages do not exist
    names = {os.path.basename(f) for f in new}
    slugs, titles, kws, covers = {}, {}, {}, {}
    for f in glob.glob(os.path.join(ROOT, "_posts", "*.md")):
        b = os.path.basename(f)
        slug = b[11:-3]
        slugs.setdefault(slug, []).append(b)
        try:
            d, _ = load(f)
        except Exception as e:
            if b in names:
                bad.append(f"{b}: cannot read front matter: {e}")
            continue
        if d.get("published") is False:
            hidden.add(slug)
        titles.setdefault(str(d.get("title", "")).lower(), []).append(b)
        titles.setdefault(str(d.get("seo_title", d.get("title", ""))).lower(), []).append(b)
        if d.get("keywords"):
            kws.setdefault(str(d["keywords"][0]).lower(), []).append(b)
    for f in glob.glob(os.path.join(ROOT, "assets", "blog", "*-cover.jpg")):
        covers.setdefault(hashlib.md5(open(f, "rb").read()).hexdigest(), []).append(os.path.basename(f))
    for f in new:
        b = os.path.basename(f)
        slug = b[11:-3]
        say = lambda t: bad.append(f"{b}: {t}")
        try:
            d, body = load(f)
        except Exception:
            continue
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug) or len(slug) > 60:
            say("slug must be lowercase words joined by hyphens, 60 characters at most")
        if len(slugs[slug]) > 1:
            say("slug already used")
        for k in ("title", "description", "tags", "seo_title", "keywords", "image", "image_alt", "faq"):
            if not d.get(k):
                say("missing " + k)
        if d.get("section") not in sections:
            say("section must be one of: " + ", ".join(sorted(sections)))
        if not 70 <= len(str(d.get("description", ""))) <= 160:
            say(f"description is {len(str(d.get('description', '')))} characters, needs 70-160")
        if len(str(d.get("seo_title", ""))) > 60:
            say("seo_title over 60 characters")
        for k in ("title", "seo_title"):
            if len(set(titles.get(str(d.get(k, "")).lower(), []))) > 1:
                say(k + " already used by another post")
        tags, kw, faq = d.get("tags") or [], d.get("keywords") or [], d.get("faq") or []
        if not 3 <= len(tags) <= 6 or any(not re.fullmatch(r"[a-z0-9-]+", str(t)) for t in tags):
            say("needs 3-6 lowercase tags")
        if not 3 <= len(kw) <= 6:
            say("needs 3-6 keywords")
        elif len(kws[str(kw[0]).lower()]) > 1:
            say("main keyword already targeted by another post")
        if len(faq) < 2 or any(not isinstance(q, dict) or not q.get("q") or not q.get("a") for q in faq):
            say("needs at least 2 FAQ entries with q and a")
        img = f"/assets/blog/{slug}-cover.jpg"
        if d.get("image") != img:
            say("image must be " + img)
        elif not os.path.exists(ROOT + img):
            say("cover file missing")
        else:
            if Image.open(ROOT + img).size != (1200, 630):
                say("cover is not 1200x630")
            if os.path.getsize(ROOT + img) > 400_000:
                say("cover over 400 KB")
            if len(covers[hashlib.md5(open(ROOT + img, "rb").read()).hexdigest()]) > 1:
                say("cover photo already used by another post")
        if not re.search(r"^\*Cover photo: \[.+?\]\(<https://commons\.wikimedia\.org/.+?>\) by .+via Wikimedia Commons\..*\*$", body, re.M):
            say("photo credit line missing")
        src = re.search(r"^\*Sources: .+", body, re.M)
        if not src or len(set(re.findall(r"\]\(<?https?://([^/)>]+)", src[0]))) < 2:
            say("needs a *Sources: ...* line linking at least 2 different sites")
        text = re.sub(r"^\*(Sources|Cover photo):.*$", "", body, flags=re.M)
        words = len(re.findall(r"\w+", re.sub(r"\]\([^)]*\)", "]", text)))
        if words < MIN_WORDS:
            say(f"only {words} words, needs {MIN_WORDS}")
        if len(re.findall(r"^## ", body, re.M)) < 3:
            say("needs at least 3 ## headings")
        if re.search(r"^# ", body, re.M):
            say("no # heading inside the post")
        # Checked in code samples too: Jekyll runs template code even there.
        if re.search(r"<\s*(script|iframe|object|embed|style|form)\b|\son\w+\s*=|javascript:|\{%|\{\{", body, re.I):
            say("raw scripts, embeds or template code are not allowed")
        for where, found in (("post", UNSAFE.search(strip_safe(body))), ("top block", UNSAFE.search(flat(d)))):
            if found:
                say(f"raw HTML or template code is not allowed (in the {where}: {found[0]!r})")
        if re.search(r"\b(TODO|TKTK|lorem ipsum|as an AI)\b", body, re.I):
            say("placeholder text left in")
        links = re.findall(r"\]\((/[^)#\s]*)", body)
        if not any(x.startswith("/blog/") for x in links):
            say("needs a link to a related post")
        for x in links:
            if x in PAGES or x.startswith("/assets/") and os.path.exists(ROOT + x):
                continue
            m = re.fullmatch(r"/blog/([^/]+)/", x)
            if not m or m[1] not in slugs or m[1] in hidden:
                say("broken internal link " + x)
    return new, bad


if __name__ == "__main__":
    if len(sys.argv) != 2 or not re.fullmatch(r"\d{4}-\d\d-\d\d", sys.argv[1]):
        sys.exit(__doc__)
    new, bad = check(sys.argv[1])
    print("\n".join(bad) or "No problems.")
    print(len(new), "new posts")
    sys.exit(1 if bad or not new else 0)
