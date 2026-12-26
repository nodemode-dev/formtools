from app.core import registry
from app.core.registry import Tool
from app.tools.remote import session
from app.tools.remote.router import router

registry.register(Tool(id="remote", title="Remote Help", routers=(router,), shutdown=session.shutdown))
