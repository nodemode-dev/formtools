import asyncio
from typing import Literal

from fastapi import APIRouter, Request, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

from app.core import config, window_key
from app.core.errors import ApiError
from app.tools.remote import fetch, session

router = APIRouter(prefix="/api/remote")


class View(BaseModel):
    address: str = Field(max_length=100)
    code: str = Field(max_length=60)


class Answer(BaseModel):
    id: str = Field(pattern=r"^[rf]\d{1,12}$")
    allow: bool


class Ask(BaseModel):
    right: Literal["view", "control", "files"]


class SendFile(BaseModel):
    path: str = Field(max_length=4000)


@router.get("/status")
def remote_status(request: Request) -> dict:
    window_key.require(request)
    return session.state()


@router.get("/program")
def remote_program() -> dict:
    return fetch.status()


@router.post("/install")
def remote_install(request: Request) -> dict:
    window_key.require(request)
    now = session.current()
    if now is not None and now.live:
        raise ApiError(409, "Remote Help is running. Stop it first.")
    return fetch.start()


@router.post("/share")
def remote_share(request: Request) -> dict:
    window_key.require(request)
    session.begin("share")
    return session.state()


@router.post("/view")
def remote_view(body: View, request: Request) -> dict:
    window_key.require(request)
    session.begin("view", body.address, body.code, request.headers.get("origin", ""))
    return session.state()


@router.post("/answer")
def remote_answer(body: Answer, request: Request) -> dict:
    window_key.require(request)
    session.live().answer(body.id, body.allow)
    return session.state()


@router.post("/ask")
def remote_ask(body: Ask, request: Request) -> dict:
    window_key.require(request)
    session.live().ask(body.right)
    return session.state()


@router.post("/take")
def remote_take(body: Ask, request: Request) -> dict:
    window_key.require(request)
    session.live().take_back(body.right)
    return session.state()


@router.post("/file")
def remote_file(body: SendFile, request: Request) -> dict:
    window_key.require(request)
    session.live().send_file(body.path)
    return session.state()


@router.post("/stop")
def remote_stop(request: Request) -> dict:
    window_key.require(request)
    now = session.current()
    if now is not None:
        now.stop("You stopped Remote Help.")
    return session.state()


@router.websocket("/stream")
async def remote_stream(ws: WebSocket) -> None:
    await ws.accept()
    if config.is_android() or not await window_key.socket_is_window(ws, "type", "key"):
        await ws.close(code=4403)
        return
    changed = session.hub.join()
    session.window_left()

    async def outbound() -> None:
        while True:
            await changed.wait()
            changed.clear()
            await ws.send_json(await asyncio.to_thread(session.state))

    sender = asyncio.create_task(outbound())
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        sender.cancel()
        session.hub.leave(changed)
        session.window_left()
