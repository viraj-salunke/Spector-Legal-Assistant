import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOPICS = {
    "crime": ["Nyaya Sanhita", "Suraksha Sanhita", "Sakshya"],
    "cyber": ["Information Technology"],
    "women": ["Domestic Violence", "Sexual Harassment", "Sexual Offences"],
    "consumer": ["Consumer Protection"],
    "traffic": ["Motor Vehicles"],
    "rights": ["Constitution", "Right to Information", "Scheduled Castes"],
}

chunks = json.loads(
    (ROOT / "data" / "processed" / "chunks.json").read_text(encoding="utf-8"))
out = ROOT / "frontend" / "laws"
out.mkdir(exist_ok=True)

for topic, names in TOPICS.items():
    acts = {}
    for c in chunks:
        if any(n in c["act"] for n in names):
            sections = acts.setdefault(c["act"], {})
            old = sections.get(c["section"], "")
            sections[c["section"]] = (old + "\n" + c["text"]).strip()
    (out / f"{topic}.json").write_text(
        json.dumps(acts, ensure_ascii=False), encoding="utf-8")
    print(topic, {a: len(s) for a, s in acts.items()})