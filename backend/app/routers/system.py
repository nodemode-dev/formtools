from fastapi import APIRouter
from fastapi.responses import PlainTextResponse

from app.core import config, registry, window_key
from app.core.errors import ApiError

router = APIRouter(prefix="/api")
NOTICES_CAP = 16 * 1024 * 1024
NOTICES_HEADERS = {"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}


@router.get("/health")
def health() -> dict:
    return {"ok": True, "app": config.APP_NAME, "version": config.VERSION}


@router.get("/capabilities")
def capabilities() -> dict:
    return {
        "version": config.VERSION,
        "tools": [tool.id for tool in registry.tools()],
        "formats": registry.formats(),
        "os": config.os_name(),
        "secondWindowClaim": window_key.STATE["secondClaim"],
    }


@router.get("/notices", response_class=PlainTextResponse)
def notices() -> PlainTextResponse:
    try:
        with open(config.notices_path(), encoding="utf-8") as handle:
            text = handle.read(NOTICES_CAP + 1)
    except OSError:
        raise ApiError(404, "The third-party notices are not in this build")
    if len(text) > NOTICES_CAP:
        raise ApiError(500, "The third-party notices file is larger than expected")
    return PlainTextResponse(text, headers=NOTICES_HEADERS)


@router.post("/window/key")
def claim_window_key() -> dict:
    if window_key.stdout_mode():
        raise ApiError(404, "nothing is served at that address")
    key = window_key.claim()
    if key is None:
        raise ApiError(409, "The window key was already given out for this launch")
    return {"key": key}
