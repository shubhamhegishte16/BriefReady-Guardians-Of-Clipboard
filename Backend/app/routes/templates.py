from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from app.schemas.template import (
    TemplateCreateRequest,
    TemplateListResponse,
    TemplateRecord,
    TemplateUpdateRequest,
)
from app.services import template_store

router = APIRouter(prefix="/api/templates", tags=["templates"])


@router.get("", response_model=TemplateListResponse)
async def get_all_templates(
    q: Optional[str] = Query(
        default=None,
        description="Search title, description, category, or domain",
    ),
    category: Optional[str] = Query(
        default=None,
        description="Filter templates by category",
    ),
) -> TemplateListResponse:
    items = template_store.list_templates(search=q, category=category)
    return TemplateListResponse(templates=items, total=len(items))


@router.get("/{template_id}", response_model=TemplateRecord)
async def get_single_template(template_id: str) -> TemplateRecord:
    template = template_store.get_template(template_id)
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Template '{template_id}' not found.",
        )
    return template


@router.post(
    "",
    response_model=TemplateRecord,
    status_code=status.HTTP_201_CREATED,
)
async def create_template(payload: TemplateCreateRequest) -> TemplateRecord:
    try:
        return template_store.create_custom_template(payload)
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except FileExistsError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


@router.put("/{template_id}", response_model=TemplateRecord)
async def update_template(
    template_id: str,
    payload: TemplateUpdateRequest,
) -> TemplateRecord:
    try:
        updated = template_store.update_custom_template(template_id, payload)
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc

    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Template '{template_id}' not found.",
        )
    return updated


@router.delete("/{template_id}")
async def remove_template(template_id: str) -> dict[str, str]:
    try:
        deleted = template_store.delete_custom_template(template_id)
    except PermissionError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(exc),
        ) from exc

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Template '{template_id}' not found.",
        )
    return {"status": "deleted", "id": template_id}
