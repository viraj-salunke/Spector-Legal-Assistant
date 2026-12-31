import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOPICS = {
    "crime": ["Nyaya Sanhita", "Suraksha Sanhita", "Sakshya",
              "Corruption", "NDPS"],
    "cyber": ["Information Technology"],
    "women": ["Domestic Violence", "Sexual Harassment", "Sexual Offences",
              "Juvenile Justice"],
    "consumer": ["Consumer Protection", "Contract Act"],
    "traffic": ["Motor Vehicles"],
    "rights": ["Constitution", "Right to Information", "Scheduled Castes"],
    "old": ["Penal Code", "Criminal Procedure", "Evidence Act"],
}

chunks = json.loads(
    (ROOT / "data" / "processed" / "chunks.json").read_text(encoding="utf-8"))
out = ROOT / "frontend" / "laws"
out.mkdir(exist_ok=True)

used = set()
for topic, names in TOPICS.items():
    acts = {}
    for c in chunks:
        if not any(n in c["act"] for n in names):
            continue
        used.add(c["act"])
        if len(c["text"]) < 200 and re.search(r"Rep\.\s*by", c["text"]):
            continue  # empty repealed entries
        sections = acts.setdefault(c["act"], {})
        old = sections.get(c["section"], "")
        sections[c["section"]] = (old + "\n" + c["text"]).strip()
    (out / f"{topic}.json").write_text(
        json.dumps(acts, ensure_ascii=False), encoding="utf-8")
    print(topic, {a: len(s) for a, s in acts.items()})

shutil.copy(ROOT / "data" / "mapping.json", out / "mapping.json")
print("Not exported:", {c["act"] for c in chunks} - used or "none")