import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.routes.analysis import router as analysis_router
from app.routes.briefs import router as briefs_router
from app.routes.settings import router as settings_router
from app.routes.templates import router as templates_router
from app.services.brief_store import init_db
from app.services.settings_store import init_settings_db
from app.services.template_store import init_templates_db

# Load Backend/.env explicitly so running from root or Backend/ works identically
_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=_ENV_PATH)

MAX_REQUEST_BYTES = 512 * 1024  # 512 KB cap for JSON payloads


def _get_allowed_origins() -> list[str]:
    raw = os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


app = FastAPI(
    title="BriefReady API",
    version="1.0.0",
    description="FastAPI backend for BriefReady Workspace analysis powered by Gemini 3.5 Flash-Lite.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept", "X-Session-ID"],
)


@app.get("/")
async def root() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "briefready-backend",
        "health": "/api/health",
    }


@app.middleware("http")
async def enforce_request_size_limit(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > MAX_REQUEST_BYTES:
                return JSONResponse(
                    status_code=413,
                    content={"detail": "Request payload is too large."},
                )
        except ValueError:
            return JSONResponse(
                status_code=400,
                content={"detail": "Invalid Content-Length header."},
            )
    elif request.method in ("POST", "PUT", "PATCH"):
        body = await request.body()
        if len(body) > MAX_REQUEST_BYTES:
            return JSONResponse(
                status_code=413,
                content={"detail": "Request payload is too large."},
            )
    return await call_next(request)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, _exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred."},
    )


init_db()
init_templates_db()
init_settings_db()
app.include_router(analysis_router)
app.include_router(briefs_router)
app.include_router(templates_router)
app.include_router(settings_router)
