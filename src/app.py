import json
import logging
import time
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from agent import answer, stream_events

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"
app = FastAPI(title="Specter")

hits = []

def check_limit():
    now = time.time()
    hits[:] = [t for t in hits if now - t < 60]
    if len(hits) >= 5:
        raise HTTPException(429, "Too many questions. Try again in a minute.")
    hits.append(now)

class HistoryTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=12000)

class Question(BaseModel):
    question: str = Field(min_length=2, max_length=1000)
    web: bool = False
    history: list[HistoryTurn] = Field(default_factory=list, max_length=10)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/ask")
def ask(q: Question):
    check_limit()
    try:
        return answer(q.question.strip(), q.web, [t.model_dump() for t in q.history])
    except Exception:
        logging.exception("ask failed")
        raise HTTPException(503, "Specter is busy. Please try again in a minute.")

@app.post("/ask/stream")
def ask_stream(q: Question):
    check_limit()
    question = q.question.strip()
    use_web = q.web
    history = [t.model_dump() for t in q.history]

    def event_generator():
        try:
            for event in stream_events(question, web=use_web, history=history):
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
        except Exception:
            logging.exception("ask stream failed")
            err = {"type": "error", "message": "Specter is busy. Please try again in a minute."}
            yield f"data: {json.dumps(err, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )

# keep this last, so it doesn't hide the routes above
if FRONTEND.exists():
    app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")