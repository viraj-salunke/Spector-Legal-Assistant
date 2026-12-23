import json
from pathlib import Path
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from retreive import retrieve

CHUNKS = Path(__file__).resolve().parent.parent / "data" / "processed" / "chunks.json"
FULL = {}
for c in json.loads(CHUNKS.read_text(encoding="utf-8")):
    key = (c["act"], c["section"])
    FULL[key] = (FULL.get(key, "") + "\n" + c["text"]).strip()

SYSTEM = """You are Specter, a legal information assistant for Indian law.
The reader is usually not a lawyer and may be worried.

Rules:
- Use only the sections given. Never add law from memory.
- Use short sentences and everyday words. Explain any legal term in brackets.
- Do not assume facts the person did not state.
- Put the offence that matches most directly first.
- Leave out sections that don't apply.
- If nothing applies, say only that you could not find it in your documents.
- Use the FIR section only if the situation involves a possible offence.

Format, in plain text with "-" for points:

IN SHORT
One or two sentences.

LAWS THAT APPLY
- Name (Act, Section): what it means, and the punishment if the section gives one.

IT MAY ALSO BE
- Other possibility (Act, Section): the extra fact that would make it apply.

WHAT YOU CAN DO
- Only steps supported by the sections. If they give none, say so.

Leave out a heading if you have nothing for it, except WHAT YOU CAN DO."""

prompt = ChatPromptTemplate.from_messages([
    ("system", SYSTEM),
    ("human", "Sections:\n{context}\n\nSituation: {question}"),
])
chain = prompt | ChatGoogleGenerativeAI(model="gemini-flash-lite-latest")

def answer(question):
    keys = list(dict.fromkeys(
        (d.metadata["act"], d.metadata["section"]) for d in retrieve(question)))
    fir = ("Bharatiya Nagarik Suraksha Sanhita, 2023", "173")
    if fir in FULL and fir not in keys:
        keys.append(fir)
    sources = [{"act": a, "section": s, "text": FULL[(a, s)]} for a, s in keys]
    context = "\n\n".join(
        f"[{x['act']}, Section {x['section']}]\n{x['text']}" for x in sources)
    result = chain.invoke({"context": context, "question": question})
    note = "\n\nThis is general information, not legal advice."
    return {"answer": result.text + note, "sources": sources}

if __name__ == "__main__":
    while True:
        q = input("\nYour situation (or 'exit'): ").strip()
        if q.lower() == "exit":
            break
        if q:
            out = answer(q)
            print("\n" + out["answer"])
            print("\nSections checked:")
            for s in out["sources"]:
                print(f"- {s['act']}, Section {s['section']}")