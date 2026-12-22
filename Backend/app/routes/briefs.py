from typing import Literal, Optional
from fastapi import APIRouter, Header, HTTPException, Query, status
from app.schemas.brief import BriefListResponse, ProjectBriefRecord
from app.services import brief_store

router = APIRouter(prefix="/api/briefs", tags=["briefs"])


def _resolve_session_id(x_session_id: Optional[str]) -> str:
    cleaned = (x_session_id or "").strip()
    return cleaned[:64] if cleaned else brief_store.DEFAULT_SESSION_ID


@router.get("", response_model=BriefListResponse)
async def get_all_briefs(
    q: Optional[str] = Query(default=None, description="Search title, subtitle, or domain"),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_filter: Optional[Literal["all", "7d", "30d", "older"]] = Query(default="all"),
    x_session_id: Optional[str] = Header(default=None),
) -> BriefListResponse:
    session_id = _resolve_session_id(x_session_id)
    items = brief_store.list_briefs(
        search=q,
        status=status_filter,
        date_filter=date_filter,
        session_id=session_id,
    )
    return BriefListResponse(briefs=items, total=len(items))


@router.get("/{brief_id}", response_model=ProjectBriefRecord)
async def get_single_brief(
    brief_id: str,
    x_session_id: Optional[str] = Header(default=None),
) -> ProjectBriefRecord:
    brief = brief_store.get_brief(brief_id, session_id=_resolve_session_id(x_session_id))
    if not brief:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Brief '{brief_id}' not found.",
        )
    return brief


@router.post("", response_model=ProjectBriefRecord, status_code=status.HTTP_201_CREATED)
async def create_or_save_brief(
    payload: ProjectBriefRecord,
    x_session_id: Optional[str] = Header(default=None),
) -> ProjectBriefRecord:
    return brief_store.upsert_brief(
        payload, session_id=_resolve_session_id(x_session_id)
    )


@router.put("/{brief_id}", response_model=ProjectBriefRecord)
async def update_brief(
    brief_id: str,
    payload: ProjectBriefRecord,
    x_session_id: Optional[str] = Header(default=None),
) -> ProjectBriefRecord:
    if payload.id != brief_id:
        payload = payload.model_copy(update={"id": brief_id})
    return brief_store.upsert_brief(
        payload, session_id=_resolve_session_id(x_session_id)
    )


@router.post(
    "/{brief_id}/duplicate",
    response_model=ProjectBriefRecord,
    status_code=status.HTTP_201_CREATED,
)
async def duplicate_existing_brief(
    brief_id: str,
    x_session_id: Optional[str] = Header(default=None),
) -> ProjectBriefRecord:
    duplicated = brief_store.duplicate_brief(
        brief_id, session_id=_resolve_session_id(x_session_id)
    )
    if not duplicated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Brief '{brief_id}' not found.",
        )
    return duplicated


@router.delete("/{brief_id}")
async def remove_brief(
    brief_id: str,
    x_session_id: Optional[str] = Header(default=None),
) -> dict[str, str]:
    deleted = brief_store.delete_brief(
        brief_id, session_id=_resolve_session_id(x_session_id)
    )
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Brief '{brief_id}' not found.",
        )
    return {"status": "deleted", "id": brief_id}


@router.delete("")
async def clear_all_briefs(
    x_session_id: Optional[str] = Header(default=None),
) -> dict[str, int | str]:
    removed_count = brief_store.clear_briefs(
        session_id=_resolve_session_id(x_session_id)
    )
    return {"status": "cleared", "deleted_count": removed_count}
