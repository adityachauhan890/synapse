from __future__ import annotations

import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class SessionStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETE = "complete"
    ERROR = "error"


class ResearchRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    query: str


class Citation(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: Optional[str] = None
    title: Optional[str] = None
    url: Optional[str] = None
    snippet: Optional[str] = None
    source: Optional[str] = None


class Session(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    query: str
    status: SessionStatus = SessionStatus.PENDING
    report: Optional[str] = None
    citations: list[Any] = Field(default_factory=list)
    cost: float = 0.0
    tokens_used: int = 0
    duration: Optional[float] = None
    created_at: datetime.datetime = Field(default_factory=datetime.datetime.utcnow)
    completed_at: Optional[datetime.datetime] = None
