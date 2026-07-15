from __future__ import annotations

import datetime
import uuid
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from agents.orchestrator import run_research
from config import settings
from models.schemas import ResearchRequest, Session, SessionStatus
from rag.ingestion import ingest_document
from utils.session_store import session_store


# ---------------------------------------------------------------------------
# Lifespan: initialise Qdrant collection on startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    from rag.retrieval import init_collection

    try:
        await init_collection()
        print("Qdrant collection ready.")
    except Exception as exc:
        print(f"Qdrant init warning: {exc} — running without vector store")
    yield


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(title="Synapse API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:3000",
        "http://localhost:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# REST endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}


@app.post("/api/research")
async def create_research(request: ResearchRequest):
    """Create a new research session and return its ID."""
    session_id = str(uuid.uuid4())
    session = Session(
        id=session_id,
        query=request.query,
        status=SessionStatus.PENDING,
        report=None,
        citations=[],
        cost=0.0,
        tokens_used=0,
        duration=None,
        created_at=datetime.datetime.utcnow(),
        completed_at=None,
    )
    session_store.create_sync(session)
    return {"sessionId": session_id}


@app.get("/api/sessions")
async def list_sessions():
    """Return all sessions sorted newest-first."""
    return session_store.list_all_sync()


@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str):
    """Return a single session by ID."""
    session = session_store.get_sync(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@app.post("/api/upload")
async def upload_document(
    file: UploadFile = File(...),
    session_id: Optional[str] = None,
):
    """Ingest a PDF or plain-text file into the vector store."""
    content = await file.read()
    try:
        chunks = await ingest_document(content, file.filename or "document", session_id)
        return {"success": True, "chunks": chunks, "filename": file.filename}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


# ---------------------------------------------------------------------------
# WebSocket endpoint
# ---------------------------------------------------------------------------

@app.websocket("/ws/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    """Run the research pipeline and stream events to the connected client."""
    await websocket.accept()

    session = session_store.get_sync(session_id)
    if not session:
        await websocket.send_json(
            {"type": "error", "data": {"message": "Session not found"}}
        )
        await websocket.close()
        return

    async def send_event(event_type: str, data: dict) -> None:
        try:
            await websocket.send_json({"type": event_type, "data": data})
        except Exception:
            pass  # Client may have disconnected; don't crash the pipeline

    try:
        session_store.update_sync(session_id, {"status": SessionStatus.RUNNING})

        await send_event(
            "session_started",
            {"sessionId": session_id, "query": session.query},
        )

        result = await run_research(
            session_id=session_id,
            query=session.query,
            send_event=send_event,
        )

        session_store.update_sync(
            session_id,
            {
                "status": SessionStatus.COMPLETE,
                "report": result.get("report", ""),
                "citations": result.get("citations", []),
                "cost": result.get("cost", 0.0),
                "tokens_used": result.get("tokens_used", 0),
                "duration": result.get("duration", 0.0),
                "completed_at": datetime.datetime.utcnow(),
            },
        )

        await send_event(
            "research_complete",
            {
                "duration": result.get("duration", 0.0),
                "totalCost": result.get("cost", 0.0),
                "reportMarkdown": result.get("report", ""),
                "citations": result.get("citations", []),
            },
        )

    except WebSocketDisconnect:
        session_store.update_sync(
            session_id, {"status": SessionStatus.ERROR}
        )
    except Exception as exc:
        session_store.update_sync(
            session_id, {"status": SessionStatus.ERROR}
        )
        await send_event("error", {"message": str(exc)})
    finally:
        try:
            await websocket.close()
        except Exception:
            pass


# ---------------------------------------------------------------------------
# Dev entrypoint
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
