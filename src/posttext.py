"""Post text helper: hidden search text + hashtags to paste when you post, from what your own videos' search terms
and captions show. Pure functions; api/main.py feeds them the Studio posts."""
import re
from collections import Counter, defaultdict


def post_text(posts, name="", handle="", terms=25, tags=5):
    """posts: (title, views, [(search term, share of that video's views)]) per video.
    Hidden text = name variants, then search terms (seen on 2+ videos) ranked by views they brought, then your handle.
    Hashtags = the ones you use most (ties: more views). Returns {"text": "a · b · c", "hashtags": "#x #y"}."""
    score, posts_with, used, seen = defaultdict(float), Counter(), Counter(), defaultdict(float)
    for title, views, found in posts:
        views = views or 0
        for term, share in found or []:
            t = " ".join(term.lower().split())
            score[t] += share * views
            posts_with[t] += 1
        for tag in set(re.findall(r"#\w+", title or "")):
            used[tag.lower()] += 1
            seen[tag.lower()] += views
    base = re.sub(r"\s+(dance|trend)$", "", " ".join(name.lower().split()))  # "no hands dance" -> "no hands"
    mine = [f"{base} dance", f"{base} dance tutorial", f"{base} trend"] if base else []
    ranked = [t for t, _ in sorted(score.items(), key=lambda x: -x[1]) if t and t not in mine and posts_with[t] >= 2]  # one-video terms are usually another song's name
    text = mine + ranked[:terms] + ([handle] if handle else [])
    top = sorted(used, key=lambda t: (-used[t], -seen[t]))[:tags]
    return {"text": " · ".join(text), "hashtags": " ".join(top)}


# self-check
_p = [("a #cali #easy", 1000, [("Easy Dance", 0.5), ("solo dance", 0.1), ("other song dance", 0.9)]),
      ("b #cali", 10, [("easy  dance", 1.0), ("Solo Dance", 1.0)]),
      ("c #solo", None, None)]
_r = post_text(_p, "No Hands Dance", "me", terms=5, tags=2)
assert _r["text"] == "no hands dance · no hands dance tutorial · no hands trend · easy dance · solo dance · me", _r
assert _r["hashtags"] == "#cali #easy", _r
assert post_text([], "") == {"text": "", "hashtags": ""}
