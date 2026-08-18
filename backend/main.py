from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import agents, auth, chat, close_cycles, dashboard, gl_accounts, invites, members, recon_sessions, skills, ws


def create_app() -> FastAPI:
    app = FastAPI(title="CloseRoom API")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(invites.router)
    app.include_router(members.router)
    app.include_router(close_cycles.router)
    app.include_router(gl_accounts.router)
    app.include_router(recon_sessions.router)
    app.include_router(dashboard.router)
    app.include_router(chat.router)
    app.include_router(skills.router)
    app.include_router(agents.router)
    app.include_router(ws.router)

    @app.get("/")
    def read_root():
        return {"status": "ok"}

    return app


app = create_app()
