import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.core import android, config, errors, registry, runtime
from app.core.guard import HostGuard
from app.core.window_key import WindowKeyGuard
from app.routers import agents as agents_router, claude_code, fs, jobs, live, mcp, providers, system, terminal
from app.services import agents, claude_code as claude_service, keys, terminal as terminal_service

log = logging.getLogger("formtools")


@asynccontextmanager
async def lifespan(_: FastAPI):
    data = config.data_dir()
    runtime.start_logging(data)
    if not config.is_android():
        keys.start()
    for name, reason in registry.failed().items():
        log.error("tool %s is not available: %s", name, reason)
    agents.clear()
    terminal_service.bind(asyncio.get_running_loop())
    asyncio.get_running_loop().run_in_executor(None, registry.startup)
    yield
    claude_service.stop(quiet=True)
    terminal_service.close_all()
    registry.shutdown()
    runtime.stop_logging()


def build() -> FastAPI:
    registry.discover()
    app = FastAPI(title=config.APP_NAME, version=config.VERSION, lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    errors.install(app)
    app.include_router(system.router)
    app.include_router(fs.router)
    app.include_router(mcp.router)
    app.include_router(live.router)
    app.include_router(agents_router.router)
    app.include_router(terminal.router)
    app.include_router(claude_code.router)
    app.include_router(claude_code.window_router)
    app.include_router(jobs.router)
    app.include_router(providers.router)
    for router in registry.routers():
        app.include_router(router)
    dist = config.dist_dir()
    if dist is not None:
        app.mount("/", StaticFiles(directory=str(dist), html=True), name="ui")
    app.add_middleware(WindowKeyGuard)
    if config.is_android():
        app.add_middleware(android.AndroidGuard)
    app.add_middleware(HostGuard)
    return app


app = build()
