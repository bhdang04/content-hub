"""Post text helper: hidden search text + hashtags to paste when you post, from what your own videos' search terms
and captions show. Pure functions; api/main.py feeds them the Studio posts."""
import re
from collections import Counter, defaultdict


NOT_GENERAL = {"no hands dance"}  # shortcut: a hand-kept list of one-dance terms the 3-sound bar lets through; add to it as they show up
MIN_SOUNDS = 3  # shortcut: fixed bar; lower it if too few terms survive, raise it if song names leak in


def post_text(posts, name="", handle="", terms=25, tags=5):
    """posts: (title, views, [(search term, share of that video's views)], sound id) per video.
    General terms only: a term must show up on videos using MIN_SOUNDS different sounds, so one dance's song name stays out.
    Returns {"variants": "name dance · name dance tutorial · name trend", "text": "general terms · handle", "hashtags": "#x #y"};
    terms ranked by the views they brought, hashtags = the ones you use most (ties: more views)."""
    score, sounds_with, used, seen = defaultdict(float), defaultdict(set), Counter(), defaultdict(float)
    for title, views, found, sound in posts:
        views = views or 0
        for term, share in found or []:
            t = " ".join(term.lower().split())
            score[t] += share * views
            sounds_with[t].add(sound)
        for tag in set(re.findall(r"#\w+", title or "")):
            used[tag.lower()] += 1
            seen[tag.lower()] += views
    base = re.sub(r"\s+(dance|trend)$", "", " ".join(name.lower().split()))  # "no hands dance" -> "no hands"
    mine = [f"{base} dance", f"{base} dance tutorial", f"{base} trend"] if base else []
    ranked = [t for t, _ in sorted(score.items(), key=lambda x: -x[1]) if t and t not in mine and t not in NOT_GENERAL and len(sounds_with[t]) >= MIN_SOUNDS]
    text = ranked[:terms] + ([handle] if handle else [])
    top = sorted(used, key=lambda t: (-used[t], -seen[t]))[:tags]
    return {"variants": " · ".join(mine), "text": " · ".join(text), "hashtags": " ".join(top)}


# self-check
_p = [("a #cali #easy", 1000, [("Easy Dance", 0.5), ("solo dance", 0.1), ("kiss kiss dance", 0.9)], "s1"),
      ("b #cali", 10, [("easy  dance", 1.0), ("Solo Dance", 1.0), ("kiss kiss dance", 1.0)], "s2"),
      ("c #solo", 5, [("easy dance", 0.2), ("solo dance", 0.2)], "s3"),
      ("d", None, None, "s1")]
_r = post_text(_p, "No Hands Dance", "me", terms=5, tags=2)
assert _r["variants"] == "no hands dance · no hands dance tutorial · no hands trend", _r
assert _r["text"] == "easy dance · solo dance · me", _r  # "kiss kiss dance" is on 2 sounds only
assert _r["hashtags"] == "#cali #easy", _r
assert "no hands dance" not in post_text([("t", 9, [("No Hands Dance", 1.0)], s) for s in "abc"])["text"]  # NOT_GENERAL
assert post_text([], "") == {"variants": "", "text": "", "hashtags": ""}
