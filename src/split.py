import json
import re
from pathlib import Path

PROCESSED = Path(__file__).resolve().parent.parent / "data" / "processed"
SECTION = re.compile(r"^(?:\d+\[)?(\d{1,3})([A-Z]{0,2})\.\s*(?=\D)", re.MULTILINE)
HEADING = re.compile(r"^(?:CHAPTER|PART)\s+([IVXL]+[A-Z]?)\b", re.MULTILINE)

def split_act(act, text):
    starts, last = [], (0, "")
    for m in SECTION.finditer(text):
        key = (int(m.group(1)), m.group(2))
        if key > last and key[0] - last[0] <= 15:   # numbers must move forward
            starts.append((f"{key[0]}{key[1]}", m.start()))
            last = key

    headings = [(m.start(), m.group(1)) for m in HEADING.finditer(text)]
    chunks = []
    for i, (number, begin) in enumerate(starts):
        end = starts[i + 1][1] if i + 1 < len(starts) else len(text)
        chunks.append({
            "act": act,
            "chapter": next((h for p, h in reversed(headings) if p < begin), ""),
            "section": number,
            "text": HEADING.split(text[begin:end])[0].strip(),
        })
    return chunks

def main():
    chunks = []
    for path in sorted(PROCESSED.glob("*.txt")):
        found = split_act(path.stem, path.read_text(encoding="utf-8"))
        last = found[-1]["section"] if found else "none"
        print(f"{path.stem}: {len(found)} sections, last is {last}")
        chunks.extend(found)

    (PROCESSED / "chunks.json").write_text(
        json.dumps(chunks, indent=2, ensure_ascii=False), encoding="utf-8"
    )

if __name__ == "__main__":
    main()