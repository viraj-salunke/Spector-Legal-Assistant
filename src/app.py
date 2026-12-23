import logging
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from generate import answer

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"
app = FastAPI(title="Specter")

class Question(BaseModel):
    question: str = Field(min_length=5, max_length=1000)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/ask")
def ask(q: Question):
    try:
        return answer(q.question.strip())
    except Exception:
        logging.exception("ask failed")
        raise HTTPException(503, "Specter is busy. Please try again in a minute.")

# keep this last, so it doesn't hide the routes above
if FRONTEND.exists():
    app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")