import asyncio
import json
from fastapi.testclient import TestClient
from google.genai import errors
import pytest
from app.main import app
from app.schemas.brief import (
    DeliverableItem,
    GeminiAnalysisOutput,
    ProjectOverview,
    RequirementItem,
)
from app.services import gemini
from app.services.verifier import verify_analysis

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["model"] == "gemini-3.5-flash-lite"


def test_analyze_rejects_empty_message():
    response = client.post(
        "/api/analyze",
        json={"client_message": "   ", "project_domain": "Website"},
    )
    assert response.status_code == 422


def test_analyze_rejects_invalid_domain():
    response = client.post(
        "/api/analyze",
        json={
            "client_message": "Build a website for my shop.",
            "project_domain": "Blockchain",
        },
    )
    assert response.status_code == 422


def test_verifier_downgrades_ungrounded_confirmed_and_preserves_verbatim_quote():
    original = "Build a modern e-commerce website for my clothing brand in 3 weeks."
    raw = GeminiAnalysisOutput(
        overview=ProjectOverview(
            project_title="Clothing Store Website",
            project_summary="E-commerce website for a clothing brand.",
            project_domain="Website",
            main_objective="Launch an online clothing store.",
        ),
        requirements=[
            RequirementItem(
                id="req-1",
                title="E-commerce website",
                description="Build an e-commerce website for clothing.",
                classification="Confirmed",
                source_quote="modern e-commerce website for my clothing brand",
                explanation="Explicitly requested by the client.",
            ),
            RequirementItem(
                id="req-2",
                title="Stripe payment integration",
                description="Use Stripe for checkout.",
                classification="Confirmed",
                source_quote="We must use Stripe for payments",
                explanation="Assumed Stripe integration.",
            ),
            RequirementItem(
                id="req-3",
                title="Budget range",
                description="Client budget is not specified.",
                classification="Missing",
                source_quote="invented quote",
                explanation="No budget mentioned.",
            ),
        ],
        deliverables=[
            DeliverableItem(
                id="del-1",
                title="Storefront UI",
                description="Responsive storefront pages.",
                priority="P0",
                source_type="Requested",
                completed=True,
            )
        ],
        clarification_questions=[],
        scope_ledger=[],
    )

    verified, summary = verify_analysis(raw, original)

    assert verified.requirements[0].classification == "Confirmed"
    assert (
        verified.requirements[0].source_quote
        == "modern e-commerce website for my clothing brand"
    )
    assert verified.requirements[1].classification == "Unverified"
    assert verified.requirements[1].source_quote is None
    assert "Downgraded from Confirmed to Unverified" in verified.requirements[1].explanation
    assert verified.requirements[2].source_quote is None
    assert verified.deliverables[0].completed is False
    assert summary.verified_quotes == 1
    assert summary.downgraded_to_unverified == 1
    assert summary.stripped_unverified_quotes == 2


def _sample_gemini_json() -> str:
    return json.dumps(
        {
            "overview": {
                "project_title": "Sample Store",
                "project_summary": "Online store for apparel.",
                "project_domain": "Website",
                "main_objective": "Launch e-commerce storefront.",
            },
            "requirements": [
                {
                    "id": "req-1",
                    "title": "Storefront",
                    "description": "Build a modern website.",
                    "classification": "Confirmed",
                    "source_quote": "modern website",
                    "explanation": "Explicitly requested.",
                }
            ],
            "deliverables": [],
            "clarification_questions": [],
            "scope_ledger": [],
        }
    )


def _make_api_error(code: int, status: str, message: str) -> errors.APIError:
    err = errors.APIError.__new__(errors.APIError)
    Exception.__init__(err, message)
    err.code = code
    err.status = status
    err.message = message
    return err


def test_gemini_succeeds_on_first_attempt(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-real")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    calls = 0
    sleeps: list[float] = []

    def fake_call(_api_key: str, _model: str, _prompt: str) -> str:
        nonlocal calls
        calls += 1
        return _sample_gemini_json()

    async def fake_sleep(seconds: float) -> None:
        sleeps.append(seconds)

    monkeypatch.setattr(gemini, "_call_gemini_sync", fake_call)
    monkeypatch.setattr(gemini.asyncio, "sleep", fake_sleep)

    parsed, model_used = asyncio.run(
        gemini.analyze_with_gemini("Build a modern website.", "Website")
    )
    assert calls == 1
    assert sleeps == []
    assert model_used == "gemini-3.5-flash-lite"
    assert parsed.overview.project_title == "Sample Store"


def test_gemini_retries_once_on_503_then_succeeds(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-real")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    calls = 0
    sleeps: list[float] = []

    def fake_call(_api_key: str, _model: str, _prompt: str) -> str:
        nonlocal calls
        calls += 1
        if calls == 1:
            raise _make_api_error(503, "UNAVAILABLE", "High demand")
        return _sample_gemini_json()

    async def fake_sleep(seconds: float) -> None:
        sleeps.append(seconds)

    monkeypatch.setattr(gemini, "_call_gemini_sync", fake_call)
    monkeypatch.setattr(gemini.asyncio, "sleep", fake_sleep)

    parsed, model_used = asyncio.run(
        gemini.analyze_with_gemini("Build a modern website.", "Website")
    )
    assert calls == 2
    assert sleeps == [1.0]
    assert model_used == "gemini-3.5-flash-lite"
    assert parsed.overview.project_title == "Sample Store"


def test_gemini_returns_503_after_all_retries_exhausted(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-real")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    calls = 0
    sleeps: list[float] = []

    def fake_call(_api_key: str, _model: str, _prompt: str) -> str:
        nonlocal calls
        calls += 1
        raise _make_api_error(503, "UNAVAILABLE", "High demand")

    async def fake_sleep(seconds: float) -> None:
        sleeps.append(seconds)

    monkeypatch.setattr(gemini, "_call_gemini_sync", fake_call)
    monkeypatch.setattr(gemini.asyncio, "sleep", fake_sleep)

    response = client.post(
        "/api/analyze",
        json={"client_message": "Build a modern website.", "project_domain": "Website"},
    )
    assert response.status_code == 503
    assert response.json()["detail"] == (
        "Gemini is temporarily experiencing high demand. Please try again shortly."
    )
    assert "test-key-not-real" not in response.text
    assert calls == 3
    assert sleeps == [1.0, 2.0]


@pytest.mark.parametrize(
    "code,status_text,expected_http",
    [
        (429, "RESOURCE_EXHAUSTED", 503),
        (401, "UNAUTHENTICATED", 502),
        (403, "PERMISSION_DENIED", 502),
    ],
)
def test_gemini_does_not_retry_quota_or_auth_errors(
    monkeypatch, code: int, status_text: str, expected_http: int
):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-real")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    calls = 0
    sleeps: list[float] = []

    def fake_call(_api_key: str, _model: str, _prompt: str) -> str:
        nonlocal calls
        calls += 1
        raise _make_api_error(code, status_text, f"Error {code}")

    async def fake_sleep(seconds: float) -> None:
        sleeps.append(seconds)

    monkeypatch.setattr(gemini, "_call_gemini_sync", fake_call)
    monkeypatch.setattr(gemini.asyncio, "sleep", fake_sleep)

    with pytest.raises(gemini.GeminiServiceError) as exc_info:
        asyncio.run(gemini.analyze_with_gemini("Build a modern website.", "Website"))

    assert calls == 1
    assert sleeps == []
    assert exc_info.value.status_code == expected_http
    assert "test-key-not-real" not in exc_info.value.message
