import json
import re
from pathlib import Path

PROCESSED = Path(__file__).resolve().parent.parent / "data" / "processed"
SECTION = re.compile(
    r"(?:^[\uf02a*]*(?:\d+\[|\d(?=\d{3}[A-Z]{0,2}\.))?(\d{1,3})([A-Z]{0,2})\.\s*(?=\D)"
    r"|^\d+\[(\d{1,3})([A-Z]{0,2})\s+(?=[A-Z][a-z])"
    r"|\](\d{1,3})([A-Z]{0,2})\.\s*(?=\[\s*[A-Z]))",
    re.MULTILINE,
)
HEADING = re.compile(r"^(?:CHAPTER|PART)\s+([IVXL]+[A-Z]?)\b", re.MULTILINE)
TAIL = re.compile(
    r"^(?:\d+\[)*(?:the\s+)?(?:(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|[ivx]+|\d+)\s+)?schedule(?:\]*|\s*\.—.*)?$"
    r"|^(?:\d+\[)*statement\s+of\s+objects\s+and\s+reasons\s*$",
    re.IGNORECASE | re.MULTILINE,
)

def cut_tail(text):
    halfway = len(text) // 2
    for m in TAIL.finditer(text):
        if m.start() >= halfway:
            return text[:m.start()].rstrip()
    return text

def match_section(m):
    if m.group(1):
        return int(m.group(1)), m.group(2), m.start()
    if m.group(3):
        return int(m.group(3)), m.group(4), m.start()
    return int(m.group(5)), m.group(6), m.start() + 1

def split_act(act, text):
    text = cut_tail(text)
    starts, last = [], (0, "")
    for m in SECTION.finditer(text):
        num, suffix, pos = match_section(m)
        key = (num, suffix)
        limit = 60 if "contract act" in act.lower() else 15
        if key > last and key[0] - last[0] <= limit:
            starts.append((f"{key[0]}{key[1]}", pos))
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