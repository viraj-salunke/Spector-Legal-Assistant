import csv, json, re, sys, time
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "src"))
from agent import answer

tests = json.loads((HERE / "question.json").read_text(encoding="utf-8"))
out_file = HERE / "results.json"
results = json.loads(out_file.read_text(encoding="utf-8")) if out_file.exists() else []
done = {r["id"] for r in results}  # resume; delete results.json for a fresh run

for t in tests:
    if t["id"] in done:
        continue
    start = time.time()
    try:
        out = answer(t["q"])
    except Exception as e:
        print("ERROR", t["id"], e)
        time.sleep(60)
        continue
    text, secs = out["answer"], t["sections"]
    found = cited = None  # None = no section to check
    if secs:
        found = all(any(t["act"].lower() in s["act"].lower() and str(s["section"]) == x
                        for s in out["sources"]) for x in secs)
        cited = all(re.search(rf"\b{x}(?!\w)", text) for x in secs)
    results.append({**t, "found": found, "cited": cited,
                    "seconds": round(time.time() - start, 1),
                    "answer": text, "sources": out["sources"]})
    out_file.write_text(json.dumps(results, indent=2, ensure_ascii=False, default=str),
                        encoding="utf-8")
    print(t["id"], found, cited)
    time.sleep(20)

groups = defaultdict(list)
for r in results:
    groups[r["category"]].append(r)
for name, rows in groups.items():
    scored = [r for r in rows if r["found"] is not None]
    print(f"{name:11} run={len(rows)} retrieved={sum(r['found'] for r in scored)}/{len(scored)} "
          f"cited={sum(r['cited'] for r in scored)}/{len(scored)}")

with open(HERE / "review.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, ["id", "category", "q", "expect", "answer", "found", "cited", "pass"],
                       extrasaction="ignore")
    w.writeheader()
    w.writerows(results)
