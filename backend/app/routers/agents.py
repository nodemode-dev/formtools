from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.core import window_key
from app.routers.terminal import require_local
from app.services import agent_programs, consent

router = APIRouter(prefix="/api/agents", tags=["agents"])


class Access(BaseModel):
    access: str


class InstallBody(BaseModel):
    kind: Literal["claude", "codex", "cursor", "antigravity", "grok", "opencode", "ollama"]
    cols: int = Field(100, ge=10, le=500)
    rows: int = Field(30, ge=4, le=200)


class Answer(BaseModel):
    answer: str


@router.get("/requests")
def list_requests(request: Request) -> dict:
    window_key.require(request)
    return {**consent.state(), "requests": consent.pending()}


@router.get("/status")
def agent_status(request: Request, fresh: bool = False) -> dict:
    window_key.require(request)
    return agent_programs.programs(fresh)


@router.post("/install")
def install_agent(body: InstallBody, request: Request) -> dict:
    require_local(request)
    try:
        return agent_programs.install_tab(body.kind, body.cols, body.rows)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except OSError as exc:
        raise HTTPException(status_code=500, detail=f"The install could not start: {exc}")


@router.put("/access")
def set_access(body: Access, request: Request) -> dict:
    window_key.require(request)
    return {"ok": True, **consent.set_access(body.access)}


@router.post("/requests/{request_id}")
def answer_request(request_id: str, body: Answer, request: Request) -> dict:
    window_key.require(request)
    return consent.answer(request_id, body.answer)
