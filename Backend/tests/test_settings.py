from fastapi.testclient import TestClient
import pytest
from app.main import app
from app.services import brief_store, settings_store, template_store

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
    template_store.init_templates_db(test_db)
    settings_store.init_settings_db(test_db)


def test_get_default_settings_before_saving():
    r = client.get("/api/settings")
    assert r.status_code == 200
    data = r.json()
    assert data["profile"] == {
        "displayName": "",
        "email": "",
        "workspaceLabel": "Local Workspace",
    }
    assert data["appearance"] == "light"
    assert data["defaultDomain"] == "Website"
    assert data["includeClientQuotes"] is True
    assert data["includeSuggestedDeliverables"] is True
    assert data["displayClarificationQuestions"] is True
    assert data["detailLevel"] == "Balanced"
    assert data["updatedAt"] is None


def test_save_partial_update_and_reset_settings():
    full_payload = {
        "profile": {
            "displayName": "Asha Mehta",
            "email": "asha@briefready.test",
            "workspaceLabel": "Studio Workspace",
        },
        "appearance": "dark",
        "defaultDomain": "UI/UX",
        "includeClientQuotes": False,
        "includeSuggestedDeliverables": False,
        "displayClarificationQuestions": True,
        "detailLevel": "Detailed",
    }
    r_put = client.put("/api/settings", json=full_payload)
    assert r_put.status_code == 200
    saved = r_put.json()
    assert saved["profile"] == full_payload["profile"]
    assert saved["appearance"] == "dark"
    assert saved["defaultDomain"] == "UI/UX"
    assert saved["includeClientQuotes"] is False
    assert saved["includeSuggestedDeliverables"] is False
    assert saved["displayClarificationQuestions"] is True
    assert saved["detailLevel"] == "Detailed"
    assert saved["updatedAt"] is not None

    # Partial update preserves untouched fields including nested profile fields
    r_patch = client.put(
        "/api/settings",
        json={
            "profile": {"displayName": "Asha M."},
            "detailLevel": "Concise",
        },
    )
    assert r_patch.status_code == 200
    patched = r_patch.json()
    assert patched["profile"] == {
        "displayName": "Asha M.",
        "email": "asha@briefready.test",
        "workspaceLabel": "Studio Workspace",
    }
    assert patched["appearance"] == "dark"
    assert patched["defaultDomain"] == "UI/UX"
    assert patched["detailLevel"] == "Concise"

    # Reset restores defaults and persists timestamp
    r_reset = client.post("/api/settings/reset")
    assert r_reset.status_code == 200
    reset = r_reset.json()
    assert reset["profile"] == {
        "displayName": "",
        "email": "",
        "workspaceLabel": "Local Workspace",
    }
    assert reset["appearance"] == "light"
    assert reset["defaultDomain"] == "Website"
    assert reset["includeClientQuotes"] is True
    assert reset["includeSuggestedDeliverables"] is True
    assert reset["displayClarificationQuestions"] is True
    assert reset["detailLevel"] == "Balanced"
    assert reset["updatedAt"] is not None

    # Confirm persisted on GET
    assert client.get("/api/settings").json()["appearance"] == "light"


def test_invalid_settings_inputs_return_422():
    assert client.put("/api/settings", json={"appearance": "sepia"}).status_code == 422
    assert (
        client.put("/api/settings", json={"defaultDomain": "Blockchain"}).status_code
        == 422
    )
    assert client.put("/api/settings", json={"detailLevel": "Extreme"}).status_code == 422
    assert (
        client.put("/api/settings", json={"profile": {"email": "not-an-email"}}).status_code
        == 422
    )
    assert client.put("/api/settings", json={"appearance": None}).status_code == 422
    assert client.put("/api/settings", json={"profile": None}).status_code == 422
    assert (
        client.put("/api/settings", json={"profile": {"displayName": None}}).status_code
        == 422
    )
    assert (
        client.put("/api/settings", json={"includeClientQuotes": "yes"}).status_code
        == 422
    )


def test_storage_stats_and_clear_briefs_isolation():
    # Empty state
    r_initial = client.get("/api/settings/storage")
    assert r_initial.status_code == 200
    initial = r_initial.json()
    assert initial["storageEngine"] == "SQLite"
    assert initial["databaseBytes"] > 0
    assert initial["briefsCount"] == 0
    assert initial["customTemplatesCount"] == 0
    assert initial["builtInTemplatesCount"] == 6
    assert initial["settingsPersisted"] is False

    # Seed 1 brief, 1 custom template, and custom settings
    client.post(
        "/api/briefs",
        json={
            "id": "brief-settings-1",
            "title": "Demo Brief",
            "subtitle": "Sub",
            "domain": "Website",
            "status": "Draft",
            "createdAt": "2026-12-21T10:00:00Z",
            "updatedAt": "2026-12-21T10:00:00Z",
            "clientMessage": "Hello",
            "requirements": [],
            "scopeLedger": [],
            "deliverables": [],
            "clarificationQuestions": [],
        },
    )
    client.post(
        "/api/templates",
        json={
            "id": "tpl-custom-settings-1",
            "title": "Custom Template",
            "description": "Custom description",
            "category": "Web Development",
        },
    )
    client.put(
        "/api/settings",
        json={"appearance": "dark", "profile": {"displayName": "Owner"}},
    )

    stats = client.get("/api/settings/storage").json()
    assert stats["briefsCount"] == 1
    assert stats["customTemplatesCount"] == 1
    assert stats["builtInTemplatesCount"] == 6
    assert stats["settingsPersisted"] is True
    assert stats["databaseBytes"] > 0

    # Clearing all briefs must NOT delete templates or settings
    r_clear = client.delete("/api/briefs")
    assert r_clear.status_code == 200
    assert r_clear.json()["deleted_count"] == 1

    after_clear = client.get("/api/settings/storage").json()
    assert after_clear["briefsCount"] == 0
    assert after_clear["customTemplatesCount"] == 1
    assert after_clear["settingsPersisted"] is True
    assert client.get("/api/templates/tpl-custom-settings-1").status_code == 200
    assert client.get("/api/settings").json()["appearance"] == "dark"
    assert client.get("/api/settings").json()["profile"]["displayName"] == "Owner"


def test_app_info_never_exposes_gemini_secret(monkeypatch):
    fake_secret = "AIza-TOP-SECRET-TEST-KEY-987654321"
    monkeypatch.setenv("GEMINI_API_KEY", fake_secret)

    r_set = client.get("/api/settings/info")
    assert r_set.status_code == 200
    body_text = r_set.text
    info = r_set.json()
    assert info["version"] == "1.0.0"
    assert info["storageEngine"] == "SQLite"
    assert info["geminiModel"] == "gemini-3.5-flash-lite"
    assert info["geminiConfigured"] is True
    assert info["authMode"] == "zero-login-local"
    assert fake_secret not in body_text
    assert "api_key" not in body_text.lower()
    assert "apikey" not in body_text.lower()

    monkeypatch.setenv("GEMINI_API_KEY", "   ")
    r_empty = client.get("/api/settings/info")
    assert r_empty.status_code == 200
    assert r_empty.json()["geminiConfigured"] is False
