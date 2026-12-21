from fastapi.testclient import TestClient
from app.main import app
from app.schemas.brief import (
    DeliverableItem,
    GeminiAnalysisOutput,
    ProjectOverview,
    RequirementItem,
)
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
