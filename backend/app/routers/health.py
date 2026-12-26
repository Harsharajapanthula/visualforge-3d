"""Health and system status endpoints."""

from fastapi import APIRouter
from app.config import get_settings

router = APIRouter(prefix="/api/health", tags=["Health"])


@router.get("")
def health_check() -> dict:
    settings = get_settings()
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "ai_provider": settings.ai_provider,
        "has_openai_key": bool(settings.openai_api_key),
    }
