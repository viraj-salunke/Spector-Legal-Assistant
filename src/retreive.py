from pathlib import Path
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_pinecone import PineconeRerank, PineconeVectorStore

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
USE_RERANK = False  # turn on for final tests and demos

store = PineconeVectorStore(
    index_name="specter-v2",
    embedding=GoogleGenerativeAIEmbeddings(
        model="gemini-embedding-001", output_dimensionality=768),
)
retriever = store.as_retriever(
    search_kwargs={"k": 10, "filter": {"status": "active"}}
).with_retry(stop_after_attempt=4, wait_exponential_jitter=True)
reranker = PineconeRerank(model="bge-reranker-v2-m3", top_n=5)

rewriter = ChatGoogleGenerativeAI(model="gemini-flash-lite-latest")

def legal_query(query):
    return str(rewriter.invoke(
        "Rewrite this situation as a short Indian legal search query, "
        "naming the likely offence or right in statute language. "
        f"Return only the query.\n\n{query}"
    ).text).strip()

def retrieve(query):
    found = {}
    for i, q in enumerate((query, legal_query(query))):
        try:
            results = retriever.invoke(q)[:5]
        except Exception as e:
            if i == 0:
                raise
            print(f"Rewritten query failed: {q!r}\n{e}")
            continue
        for d in results:
            key = (d.metadata["act"], d.metadata["section"], d.metadata["part"])
            found.setdefault(key, d)
    docs = list(found.values())
    if USE_RERANK:
        return list(reranker.compress_documents(docs, query))
    return docs

if __name__ == "__main__":
    while True:
        q = input("\nYour situation (or 'exit'): ").strip()
        if q.lower() == "exit":
            break
        if q:
            for d in retrieve(q):
                print(d.metadata["act"], d.metadata["section"])