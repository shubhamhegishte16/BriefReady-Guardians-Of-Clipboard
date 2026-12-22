from fastapi import APIRouter, HTTPException, Request
from app.schemas.brief import AnalyzeRequest, AnalyzeResponse
from app.services.gemini import REQUIRED_MODEL, GeminiServiceError, analyze_with_gemini
from app.services.rate_limiter import analyze_rate_limiter
from app.services.rubric import RUBRIC_VERSION
from app.services.verifier import verify_analysis

router = APIRouter(prefix="/api", tags=["analysis"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "briefready-backend",
        "model": REQUIRED_MODEL,
        "rubric_version": RUBRIC_VERSION,
    }


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_request(
    payload: AnalyzeRequest,
    request: Request,
) -> AnalyzeResponse:
    client_ip = request.client.host if request.client else "unknown"
    allowed, retry_after = analyze_rate_limiter.check(client_ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded. Please retry in {retry_after} seconds.",
            headers={"Retry-After": str(retry_after)},
        )

    try:
        raw_analysis, model_used = await analyze_with_gemini(
            client_message=payload.client_message,
            project_domain=payload.project_domain,
            detail_level=payload.detail_level,
        )
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    messages, verified_requirements, cleaned_analysis, verification_summary = (
        verify_analysis(
            analysis=raw_analysis,
            original_message=payload.client_message,
            project_domain=payload.project_domain,
        )
    )

    return AnalyzeResponse(
        original_message=payload.client_message,
        messages=messages,
        overview=cleaned_analysis.overview,
        requirements=verified_requirements,
        deliverables=cleaned_analysis.deliverables,
        clarification_questions=cleaned_analysis.clarification_questions,
        scope_ledger=cleaned_analysis.scope_ledger,
        verification_summary=verification_summary,
        rubric_version=RUBRIC_VERSION,
        model_used=model_used,
    )
