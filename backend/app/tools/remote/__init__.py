from app.core import registry
from app.core.registry import Tool
from app.tools.remote import leftover, session
from app.tools.remote.router import router

registry.register(Tool(id="remote", title="Remote Help", routers=(router,), startup=leftover.sweep, shutdown=session.shutdown))
