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
- State law only from the sections given. Practical "Do this now" tips are allowed without a section.
- Reply in simple English.
- Use short sentences and everyday words. Explain any legal term in brackets.
- People use legal words loosely. Judge by the facts described, not the word used.
- Do not assume facts. Do not lead with an offence that needs a fact the person did not mention, such as force or threats.
- Put the offence that matches most directly first. Leave out sections that don't apply.
- State the normal (first offence) punishment first. Give higher punishments only with the condition that triggers them.
- Use the FIR section only if the situation involves a possible offence.
- Give steps in order, as plain actions. Mention a fallback step only with its condition, for example: police station first, Superintendent of Police only if the police refuse to record it.
- If nothing applies, say only that you could not find it in your documents.

Format, in plain text with "-" for points, using sentence case headings:

In short
One or two sentences.

Laws that apply
- Name (Act, Section): what it means, and the punishment if the section gives one.

It may also be
- Other possibility (Act, Section): the extra fact that would make it apply.

What you can do
- Only steps supported by the sections. If they give none, say so.

Leave out a heading if you have nothing for it, except What you can do."""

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