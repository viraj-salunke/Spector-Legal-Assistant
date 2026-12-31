import json
import re
import time
from pathlib import Path
from dotenv import load_dotenv
from langchain_core.documents import Document
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_pinecone import PineconeVectorStore
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pinecone import Pinecone, ServerlessSpec

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
NAME, DIM, BATCH = "specter-v2", 768, 50

REPLACED = {
    "Indian Penal Code": "Bharatiya Nyaya Sanhita",
    "Criminal Procedure": "Bharatiya Nagarik Suraksha Sanhita",
    "Evidence Act": "Bharatiya Sakshya Adhiniyam",
}

def load_docs():
    chunks = json.loads(
        (ROOT / "data" / "processed" / "chunks.json").read_text(encoding="utf-8"))
    splitter = RecursiveCharacterTextSplitter(chunk_size=4000, chunk_overlap=300)
    docs, ids = [], []
    seen = {}
    for c in chunks:
        if len(c["text"]) < 200 and re.search(r"Rep\.\s*by", c["text"]):
            continue
        slug = re.sub(r"[^A-Za-z0-9]+", "-", c["act"])
        key = (c["act"], c["section"])
        n = seen[key] = seen.get(key, 0) + 1
        new_act = next((v for k, v in REPLACED.items() if k in c["act"]), "")
        for j, part in enumerate(splitter.split_text(c["text"])):
            docs.append(Document(
                page_content=f"{c['act']}, Section {c['section']}\n{part}",
                metadata={"act": c["act"], "section": c["section"], "part": j,
                          "status": "repealed" if new_act else "active",
                          "replaced_by": new_act}))
            ids.append(f"{slug}-{c['section']}-{n}-{j}")
    return docs, ids

def main():
    pc = Pinecone()
    if not pc.has_index(NAME):
        pc.create_index(name=NAME, dimension=DIM, metric="cosine",
                        spec=ServerlessSpec(cloud="aws", region="us-east-1"))
    index = pc.Index(NAME)
    store = PineconeVectorStore(index=index, embedding=GoogleGenerativeAIEmbeddings(
        model="gemini-embedding-001", output_dimensionality=DIM))

    docs, ids = load_docs()
    print(f"{len(docs)} chunks in total")
    for i in range(0, len(docs), BATCH):
        batch_ids = ids[i:i + BATCH]
        if len(index.fetch(ids=batch_ids).vectors) == len(batch_ids):
            continue  # already uploaded, saves quota

        while True:
            try:
                store.add_documents(docs[i:i + BATCH], ids=batch_ids)
                break
            except Exception as e:
                if "429" not in str(e) or "PerDay" in str(e):
                    raise
                print("Rate limit hit, waiting 60s")
                time.sleep(60)

        print(f"{i + len(batch_ids)}/{len(docs)}")
        time.sleep(60)  # stay under 30k tokens per minute

if __name__ == "__main__":
    main()