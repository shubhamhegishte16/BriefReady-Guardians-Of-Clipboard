from fastapi.testclient import TestClient
import pytest
from app.main import app
from app.services import brief_store

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_db(tmp_path, monkeypatch):
    test_db = tmp_path / "test_briefready.db"
    monkeypatch.setattr(brief_store, "_DEFAULT_DB_PATH", test_db)
    monkeypatch.setattr(
        brief_store.list_briefs, "__defaults__", (None, None, None, test_db)
    )
    monkeypatch.setattr(brief_store.get_brief, "__defaults__", (test_db,))
    monkeypatch.setattr(brief_store.upsert_brief, "__defaults__", (test_db,))
    monkeypatch.setattr(brief_store.duplicate_brief, "__defaults__", (test_db,))
    monkeypatch.setattr(brief_store.delete_brief, "__defaults__", (test_db,))
    monkeypatch.setattr(brief_store.clear_briefs, "__defaults__", (test_db,))
    brief_store.init_db(test_db)


def _sample_brief(brief_id: str = "brief-test-1"):
    return {
        "id": brief_id,
        "title": "UrbanThread E-commerce Store",
        "subtitle": "Online clothing storefront with cart and checkout",
        "domain": "Website",
        "status": "Ready",
        "createdAt": "2026-12-21T10:00:00Z",
        "updatedAt": "2026-12-21T10:00:00Z",
        "clientMessage": "Build a modern clothing store website.",
        "sourceLabel": "AI Analysis",
        "requirements": [
            {
                "id": "req-1",
                "title": "Clothing store website",
                "description": "Modern e-commerce website for clothing.",
                "classification": "Confirmed",
                "evidenceQuote": "modern clothing store website",
            }
        ],
        "scopeLedger": [
            {
                "id": "scope-1",
                "item": "Product catalog",
                "status": "In Scope",
                "notes": "Confirmed by client",
            }
        ],
        "deliverables": [
            {
                "id": "del-1",
                "title": "Storefront UI",
                "description": "Responsive pages",
                "completed": False,
                "priority": "P0",
                "sourceType": "Requested",
            }
        ],
        "clarificationQuestions": [
            {
                "id": "q-1",
                "question": "Which payment gateway do you prefer?",
                "reason": "[P0] Required for checkout integration.",
                "answered": False,
                "priority": "P0",
            }
        ],
    }


def test_briefs_crud_lifecycle():
    # Empty initially
    r_empty = client.get("/api/briefs")
    assert r_empty.status_code == 200
    assert r_empty.json() == {"briefs": [], "total": 0}

    # Create
    payload = _sample_brief("brief-101")
    r_create = client.post("/api/briefs", json=payload)
    assert r_create.status_code == 201
    assert r_create.json()["id"] == "brief-101"

    # List & search
    r_list = client.get("/api/briefs", params={"q": "UrbanThread", "status": "Ready"})
    assert r_list.status_code == 200
    assert r_list.json()["total"] == 1

    # Get single
    r_get = client.get("/api/briefs/brief-101")
    assert r_get.status_code == 200
    assert r_get.json()["title"] == "UrbanThread E-commerce Store"

    # Update via PUT
    updated = {**payload, "title": "UrbanThread Updated", "status": "In Progress"}
    r_put = client.put("/api/briefs/brief-101", json=updated)
    assert r_put.status_code == 200
    assert r_put.json()["title"] == "UrbanThread Updated"

    # Duplicate
    r_dup = client.post("/api/briefs/brief-101/duplicate")
    assert r_dup.status_code == 201
    dup_data = r_dup.json()
    assert dup_data["id"] != "brief-101"
    assert dup_data["title"] == "UrbanThread Updated (Copy)"
    assert dup_data["status"] == "Draft"

    # Delete original
    r_del = client.delete("/api/briefs/brief-101")
    assert r_del.status_code == 200
    assert client.get("/api/briefs/brief-101").status_code == 404

    # Clear all remaining
    r_clear = client.delete("/api/briefs")
    assert r_clear.status_code == 200
    assert r_clear.json()["deleted_count"] == 1
    assert client.get("/api/briefs").json()["total"] == 0


def test_brief_not_found_returns_404():
    assert client.get("/api/briefs/nonexistent").status_code == 404
    assert client.post("/api/briefs/nonexistent/duplicate").status_code == 404
    assert client.delete("/api/briefs/nonexistent").status_code == 404
