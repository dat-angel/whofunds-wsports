#!/usr/bin/env python3
"""Look up existing Wayback Machine snapshots for every source_url in deals.csv.

Read-only: it asks the Wayback Machine's index (the CDX API,
https://web.archive.org/cdx/search/cdx?url=...) which snapshots already exist, and
falls back to https://archive.org/wayback/available?url=... if the index does not
answer. It never asks the Wayback Machine to save a page.

For each source it keeps the most recent snapshot that returned HTTP 200.
Writes archive_urls.json (source_url -> snapshot URL, or "" when none was found).
A URL whose lookup fails (network error or an unreadable reply) keeps its previous
entry, so a temporary outage never erases a known snapshot.
Then run: python3 build_deals.py && python3 build_page.py
"""
import csv, json, pathlib, sys, time, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
CACHE = HERE / "archive_urls.json"
CDX = "https://web.archive.org/cdx/search/cdx?"
AVAIL = "https://archive.org/wayback/available?url="
UA = {"User-Agent": "whofunds-wsports archive lookup (read-only)"}
DELAY = 1.5  # seconds between requests, to be polite

def get_json(url):
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            last = e
            time.sleep(4 * (attempt + 1))
    raise last

def lookup(u):
    """Return snapshot URL, "" if none exists, or raise if the lookup failed."""
    q = urllib.parse.urlencode({"url": u, "output": "json", "fl": "timestamp,original,statuscode",
                                "filter": "statuscode:200", "limit": "-1"})
    try:
        data = get_json(CDX + q)
        if not data:
            return ""
        ts, original = data[-1][0], data[-1][1]
        return f"https://web.archive.org/web/{ts}/{original}"
    except Exception:
        pass
    data = get_json(AVAIL + urllib.parse.quote(u, safe=""))
    snap = (data.get("archived_snapshots") or {}).get("closest") or {}
    if snap.get("available") and str(snap.get("status", "200")).startswith("2"):
        return snap["url"].replace("http://web.archive.org/", "https://web.archive.org/")
    return ""

def main():
    rows = list(csv.DictReader(open(HERE / "deals.csv", encoding="utf-8", newline="")))
    urls = list(dict.fromkeys(r["source_url"] for r in rows))
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    failed = []
    for i, u in enumerate(urls, 1):
        try:
            cache[u] = lookup(u)
            print(f"[{i}/{len(urls)}] {u} -> {cache[u] or '(no snapshot)'}", flush=True)
        except Exception as e:
            failed.append(u)
            print(f"[{i}/{len(urls)}] FAILED {u} ({e!r}); kept previous value", flush=True)
        time.sleep(DELAY)
    CACHE.write_text(json.dumps({u: cache.get(u, "") for u in urls}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    found = sum(1 for u in urls if cache.get(u))
    print(f"{found} of {len(urls)} unique source URLs have a snapshot; {len(failed)} lookups failed")
    return 1 if failed else 0

if __name__ == "__main__":
    sys.exit(main())
