from fastapi import APIRouter, HTTPException
from app.schemas.brief import AnalyzeRequest, AnalyzeResponse
from app.services.gemini import REQUIRED_MODEL, GeminiServiceError, analyze_with_gemini
from app.services.verifier import verify_analysis

router = APIRouter(prefix="/api", tags=["analysis"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "briefready-backend",
        "model": REQUIRED_MODEL,
    }


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_request(payload: AnalyzeRequest) -> AnalyzeResponse:
    try:
        raw_analysis, model_used = await analyze_with_gemini(
            client_message=payload.client_message,
            project_domain=payload.project_domain,
        )
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    verified_analysis, verification_summary = verify_analysis(
        analysis=raw_analysis,
        original_message=payload.client_message,
    )

    return AnalyzeResponse(
        original_message=payload.client_message,
        overview=verified_analysis.overview,
        requirements=verified_analysis.requirements,
        deliverables=verified_analysis.deliverables,
        clarification_questions=verified_analysis.clarification_questions,
        scope_ledger=verified_analysis.scope_ledger,
        verification_summary=verification_summary,
        model_used=model_used,
    )
