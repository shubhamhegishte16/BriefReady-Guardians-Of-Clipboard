from fastapi.testclient import TestClient
import pytest
from app.main import app
from app.schemas.brief import (
    DeliverableItem,
    GeminiAnalysisOutput,
    ProjectOverview,
    RequirementItem,
)
from app.services import brief_store
from app.services.rate_limiter import SlidingWindowRateLimiter
from app.services.verifier import verify_analysis

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_db(tmp_path, monkeypatch):
    test_db = tmp_path / "test_phase_upgrades.db"
    monkeypatch.setattr(brief_store, "_DEFAULT_DB_PATH", test_db)
    brief_store.init_db(test_db)


def test_verifier_ambiguity_guard_and_span_offsets():
    original = (
        "Client [10:00 AM]: Build a modern website for my clothing brand.\n"
        "Client [10:02 AM]: My budget is tight and I need it quickly."
    )
    raw = GeminiAnalysisOutput(
        overview=ProjectOverview(
            project_title="Clothing Website",
            project_summary="E-commerce website.",
            project_domain="Website",
            main_objective="Launch store.",
        ),
        requirements=[
            RequirementItem(
                id="req-1",
                title="Clothing brand website",
                description="Website for clothing brand.",
                classification="Confirmed",
                source_quote="website for my clothing brand",
                explanation="Requested explicitly.",
            ),
            RequirementItem(
                id="req-2",
                title="Tight budget",
                description="Client has a tight budget.",
                classification="Confirmed",
                source_quote="My budget is tight",
                explanation="Mentioned budget.",
            ),
        ],
        deliverables=[
            DeliverableItem(
                id="del-1",
                title="Storefront",
                description="Main pages.",
                priority="P0",
                source_type="Requested",
            )
        ],
        clarification_questions=[],
        scope_ledger=[],
    )

    messages, reqs, cleaned, summary = verify_analysis(
        raw, original, project_domain="Website"
    )

    assert len(messages) == 2
    assert messages[0].id == "msg-1"
    assert messages[1].id == "msg-2"

    # req-1 stays Confirmed with exact span in msg-1
    assert reqs[0].classification == "Confirmed"
    assert reqs[0].message_id == "msg-1"
    assert reqs[0].source_span is not None
    assert (
        original[reqs[0].source_span.start : reqs[0].source_span.end]
        == "website for my clothing brand"
    )

    # req-2 downgraded by Ambiguity Guard to Unclear with span in msg-2
    assert reqs[1].classification == "Unclear"
    assert reqs[1].message_id == "msg-2"
    assert "Ambiguity Guard" in reqs[1].explanation
    assert summary.downgraded_ambiguous == 1

    # Rubric deterministically added missing Timeline & Hosting checks
    assert summary.rubric_missing_added >= 2
    rubric_ids = {r.id for r in reqs}
    assert "req-rubric-timeline" in rubric_ids
    assert "req-rubric-hosting" in rubric_ids
    assert len(cleaned.clarification_questions) >= 2


def test_rate_limiter_blocks_after_limit():
    limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=60)
    assert limiter.check("1.2.3.4")[0] is True
    assert limiter.check("1.2.3.4")[0] is True
    allowed, retry_after = limiter.check("1.2.3.4")
    assert allowed is False
    assert retry_after >= 1


def test_session_scoped_briefs_isolation(tmp_path, monkeypatch):
    test_db = tmp_path / "test_sessions.db"
    monkeypatch.setattr(brief_store, "_DEFAULT_DB_PATH", test_db)
    brief_store.init_db(test_db)

    brief = {
        "id": "brief-sess-1",
        "title": "Session A Brief",
        "subtitle": "Private to Session A",
        "domain": "Website",
        "status": "Ready",
        "createdAt": "2026-12-22T10:00:00Z",
        "updatedAt": "2026-12-22T10:00:00Z",
        "clientMessage": "Build a website.",
        "requirements": [],
        "scopeLedger": [],
        "deliverables": [],
        "clarificationQuestions": [],
    }
    r_save = client.post(
        "/api/briefs", json=brief, headers={"X-Session-ID": "session-a"}
    )
    assert r_save.status_code == 201

    assert (
        client.get("/api/briefs", headers={"X-Session-ID": "session-a"}).json()[
            "total"
        ]
        == 1
    )
    assert (
        client.get("/api/briefs", headers={"X-Session-ID": "session-b"}).json()[
            "total"
        ]
        == 0
    )
    assert (
        client.get(
            "/api/briefs/brief-sess-1", headers={"X-Session-ID": "session-b"}
        ).status_code
        == 404
    )


def test_detail_level_prompt_and_validation():
    from app.services.gemini import _build_system_instruction

    concise_prompt = _build_system_instruction("Website", "Concise")
    detailed_prompt = _build_system_instruction("Website", "Detailed")
    assert "DETAIL LEVEL = Concise" in concise_prompt
    assert "DETAIL LEVEL = Detailed" in detailed_prompt

    r_invalid = client.post(
        "/api/analyze",
        json={
            "client_message": "Build a website.",
            "project_domain": "Website",
            "detail_level": "Extreme",
        },
    )
    assert r_invalid.status_code == 422
