from typing import Literal, Optional
from fastapi import APIRouter, HTTPException, Query, status
from app.schemas.brief import BriefListResponse, ProjectBriefRecord
from app.services import brief_store

router = APIRouter(prefix="/api/briefs", tags=["briefs"])


@router.get("", response_model=BriefListResponse)
async def get_all_briefs(
    q: Optional[str] = Query(default=None, description="Search title, subtitle, or domain"),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_filter: Optional[Literal["all", "7d", "30d", "older"]] = Query(default="all"),
) -> BriefListResponse:
    items = brief_store.list_briefs(
        search=q,
        status=status_filter,
        date_filter=date_filter,
    )
    return BriefListResponse(briefs=items, total=len(items))


@router.get("/{brief_id}", response_model=ProjectBriefRecord)
async def get_single_brief(brief_id: str) -> ProjectBriefRecord:
    brief = brief_store.get_brief(brief_id)
    if not brief:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Brief '{brief_id}' not found.",
        )
    return brief


@router.post("", response_model=ProjectBriefRecord, status_code=status.HTTP_201_CREATED)
async def create_or_save_brief(payload: ProjectBriefRecord) -> ProjectBriefRecord:
    return brief_store.upsert_brief(payload)


@router.put("/{brief_id}", response_model=ProjectBriefRecord)
async def update_brief(
    brief_id: str, payload: ProjectBriefRecord
) -> ProjectBriefRecord:
    if payload.id != brief_id:
        payload = payload.model_copy(update={"id": brief_id})
    return brief_store.upsert_brief(payload)


@router.post(
    "/{brief_id}/duplicate",
    response_model=ProjectBriefRecord,
    status_code=status.HTTP_201_CREATED,
)
async def duplicate_existing_brief(brief_id: str) -> ProjectBriefRecord:
    duplicated = brief_store.duplicate_brief(brief_id)
    if not duplicated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Brief '{brief_id}' not found.",
        )
    return duplicated


@router.delete("/{brief_id}")
async def remove_brief(brief_id: str) -> dict[str, str]:
    deleted = brief_store.delete_brief(brief_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Brief '{brief_id}' not found.",
        )
    return {"status": "deleted", "id": brief_id}


@router.delete("")
async def clear_all_briefs() -> dict[str, int | str]:
    removed_count = brief_store.clear_briefs()
    return {"status": "cleared", "deleted_count": removed_count}
