"""Publish today's checked posts.
  python tools/daily/publish.py start      get the latest site, refuse if the folder is not safe to publish from
  python tools/daily/publish.py push       check, commit only today's new posts and covers, push, check live
  python tools/daily/publish.py push --dry-run    everything except commit and push"""
import datetime, os, re, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import ROOT, check, load

REPO = "https://github.com/abhayprajapati01/My-Code"
OWNER = "abhayprajapati01"
SITE = "https://www.abhayprajapati.in"
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
DAY = datetime.datetime.now(IST).date().isoformat()  # the site runs on India time
CLOUD = os.environ.get("CLAUDE_CODE_REMOTE") == "true"  # cloud run: fresh checkout, its own GitHub access
LIMIT = 1  # posts a day. Many short posts at once led AdSense to reject the site for "low value content"


def git(*a, ok=True):
    r = subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    if ok and r.returncode:
        shown = " ".join(x for x in a if "credential" not in x)[:60]
        sys.exit(f"git {shown} failed: {r.stderr.strip()[-400:]}")
    return r.stdout.strip()


def ready():
    if git("diff", "--cached", "--name-only"):
        sys.exit("STOP: there are staged changes that are not mine.")
    git("fetch", "-q", "origin", "+refs/heads/main:refs/remotes/origin/main")
    if git("branch", "--show-current") != "main":
        if not CLOUD or git("log", "--oneline", "origin/main..HEAD"):
            sys.exit("STOP: folder is not on the main branch.")
        git("checkout", "-q", "-B", "main", "origin/main")
    if git("log", "--oneline", "origin/main..main"):
        sys.exit("STOP: main has commits that were never pushed. Pushing would publish them too.")
    git("merge", "--ff-only", "-q", "origin/main")


def done_today():
    return len([x for x in git("ls-tree", "--name-only", "origin/main", "_posts/").split("\n") if "/" + DAY + "-" in x])


def status(url):
    try:
        req = urllib.request.Request(url + "?n=" + str(time.time()), headers={"User-Agent": "publish-check/1.0"})
        return urllib.request.urlopen(req, timeout=20).status
    except Exception as e:
        return getattr(e, "code", 0)


def main(mode, dry):
    ready()
    n = done_today()
    print(f"{DAY}: {n} posts already live today, room for {max(0, LIMIT - n)}")
    if mode == "start":
        return
    new, bad = check(DAY)
    if bad or not new:
        sys.exit("Not published.\n" + ("\n".join(bad) or "No new posts."))
    if n + len(new) > LIMIT:
        sys.exit(f"STOP: {len(new)} new posts would pass the daily limit of {LIMIT}.")
    files, slugs = [], []
    for f in new:
        d, _ = load(f)
        files += ["_posts/" + os.path.basename(f), d["image"][1:]]
        slugs.append(os.path.basename(f)[11:-3])
    if dry:
        print("Dry run, would publish:\n" + "\n".join(files))
        return
    git("add", "--", *files)
    git("commit", "-q", "-m", f"Daily posts for {DAY} ({len(new)})", "-m",
        "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>", "--", *files)
    push = ["push", "origin", "main:main"]
    helper = '!f() { test "$1" = get && echo username=%s && echo "password=$(gh auth token --user %s)"; }; f' % (OWNER, OWNER)
    if not CLOUD:
        push = ["-c", "credential.helper=", "-c", "credential.helper=" + helper, "push", REPO, "main:main"]
    git(*push)
    git("fetch", "-q", "origin", "+refs/heads/main:refs/remotes/origin/main")
    left = [f"{SITE}/blog/{s}/" for s in slugs] + [f"{SITE}/assets/blog/{s}-cover.jpg" for s in slugs]
    for _ in range(30):
        left = [u for u in left if status(u) != 200]
        if not left:
            break
        time.sleep(10)
    print(f"Pushed {len(new)} posts.", "All live." if not left else "NOT LIVE YET:\n" + "\n".join(left))
    print("\n".join(f"{SITE}/blog/{s}/" for s in slugs))
    sys.exit(1 if left else 0)


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in ("start", "push"):
        sys.exit(__doc__)
    main(sys.argv[1], "--dry-run" in sys.argv)
