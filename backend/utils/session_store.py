from __future__ import annotations

import asyncio
from typing import Dict, List, Optional

from models.schemas import Session, SessionStatus


class SessionStore:
    """Thread-safe in-memory session store backed by asyncio.Lock."""

    def __init__(self) -> None:
        self._store: Dict[str, Session] = {}
        self._lock = asyncio.Lock()

    async def create(self, session: Session) -> None:
        async with self._lock:
            self._store[session.id] = session

    async def get(self, session_id: str) -> Optional[Session]:
        async with self._lock:
            return self._store.get(session_id)

    async def list_all(self) -> List[Session]:
        async with self._lock:
            sessions = list(self._store.values())
        sessions.sort(key=lambda s: s.created_at, reverse=True)
        return sessions

    async def update(self, session_id: str, updates: dict) -> None:
        async with self._lock:
            session = self._store.get(session_id)
            if session is None:
                return
            # Build a new Session by merging current data with updates
            current_data = session.model_dump()
            for key, value in updates.items():
                if key in current_data:
                    current_data[key] = value
            self._store[session_id] = Session(**current_data)

    # Synchronous convenience wrappers used in non-async contexts
    def create_sync(self, session: Session) -> None:
        self._store[session.id] = session

    def get_sync(self, session_id: str) -> Optional[Session]:
        return self._store.get(session_id)

    def list_all_sync(self) -> List[Session]:
        sessions = list(self._store.values())
        sessions.sort(key=lambda s: s.created_at, reverse=True)
        return sessions

    def update_sync(self, session_id: str, updates: dict) -> None:
        session = self._store.get(session_id)
        if session is None:
            return
        current_data = session.model_dump()
        for key, value in updates.items():
            if key in current_data:
                current_data[key] = value
        self._store[session_id] = Session(**current_data)


session_store = SessionStore()
