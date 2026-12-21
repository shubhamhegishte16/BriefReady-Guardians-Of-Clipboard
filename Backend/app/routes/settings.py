from fastapi import APIRouter, HTTPException, status
from app.schemas.settings import (
    AppInfoResponse,
    AppSettingsRecord,
    SettingsUpdateRequest,
    StorageStatsResponse,
)
from app.services import settings_store

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("", response_model=AppSettingsRecord)
async def get_current_settings() -> AppSettingsRecord:
    return settings_store.get_settings()


@router.put("", response_model=AppSettingsRecord)
async def update_current_settings(
    payload: SettingsUpdateRequest,
) -> AppSettingsRecord:
    try:
        return settings_store.save_settings(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc


@router.post("/reset", response_model=AppSettingsRecord)
async def reset_current_settings() -> AppSettingsRecord:
    return settings_store.reset_settings()


@router.get("/storage", response_model=StorageStatsResponse)
async def get_settings_storage_stats() -> StorageStatsResponse:
    return settings_store.get_storage_stats()


@router.get("/info", response_model=AppInfoResponse)
async def get_application_info() -> AppInfoResponse:
    return settings_store.get_app_info()
