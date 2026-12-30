import re
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
PROCESSED = ROOT / "data" / "processed"
FOOTNOTE = re.compile(
    r"^\d+\.\s*(?:(?:Subs|Ins|Added|Omitted|Rep|The words)\b|(?:Cl|Cls)\.|Clause\s*\()"
)
START = re.compile(
    r"BE\s+it\s+(hereby\s+)?enacted|It\s+is\s+(hereby\s+)?enacted|WE,\s+THE\s+PEOPLE",
    re.IGNORECASE)

def clean_page(text):
    lines = []
    for line in text.splitlines():
        line = " ".join(line.split())
        if not line or line.isdigit() or "GAZETTE OF INDIA" in line.upper() or "Indian Kanoon -" in line:
            continue
        if FOOTNOTE.match(line):
            continue
        lines.append(line)
    return "\n".join(lines)

def main():
    PROCESSED.mkdir(parents=True, exist_ok=True)
    for pdf in sorted(RAW.glob("*.pdf")):
        with pymupdf.open(pdf) as doc:
            text = "\n".join(clean_page(p.get_text(sort=True)) for p in doc)

        start = START.search(text)
        if start:
            text = text[start.start():]
        else:
            print(f"{pdf.name}: start not found, check the contents list")

        (PROCESSED / f"{pdf.stem}.txt").write_text(text, encoding="utf-8")
        print(f"{pdf.name}: {len(text):,} characters")

if __name__ == "__main__":
    main()