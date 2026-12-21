from fastapi.testclient import TestClient
import pytest
from app.main import app
from app.services import brief_store, template_store

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_db(tmp_path, monkeypatch):
    test_db = tmp_path / "test_briefready.db"
    monkeypatch.setattr(brief_store, "_DEFAULT_DB_PATH", test_db)
    brief_store.init_db(test_db)
    template_store.init_templates_db(test_db)


def _sample_custom_template(template_id: str | None = "tpl-custom-saas"):
    payload = {
        "title": "SaaS Landing Page Brief",
        "description": "Conversion-focused landing page, pricing table, and analytics setup.",
        "category": "Web Development",
        "iconKey": "custom",
        "sampleRequest": "Build a modern SaaS landing page with pricing tiers and demo booking.",
        "includedSections": [
            "Hero & Value Proposition",
            "Pricing & CTA Flow",
            "Analytics & Lead Capture",
        ],
        "defaultRequirements": [
            {
                "title": "Hero & Value Proposition",
                "description": "Clear messaging above the fold.",
                "classification": "Confirmed",
                "evidenceQuote": "modern SaaS landing page",
            }
        ],
        "defaultDeliverables": [
            {
                "title": "Responsive Landing Page",
                "description": "Mobile-ready marketing site.",
                "completed": False,
                "priority": "P0",
                "sourceType": "Requested",
            }
        ],
        "defaultQuestions": [
            {
                "question": "Which CRM should receive demo form leads?",
                "reason": "Needed for form webhook setup.",
                "answered": False,
                "priority": "P1",
            }
        ],
        "defaultScopeLedger": [
            {
                "item": "Landing page & pricing section",
                "status": "In Scope",
                "notes": "Single launch page",
            }
        ],
    }
    if template_id is not None:
        payload["id"] = template_id
    return payload


def test_list_templates_returns_six_builtin_defaults():
    r = client.get("/api/templates")
    assert r.status_code == 200
    data = r.json()
    assert data["total"] == 6
    ids = {t["id"] for t in data["templates"]}
    assert ids == {
        "tpl-ecommerce-website",
        "tpl-business-website",
        "tpl-fitness-mobile-app",
        "tpl-brand-identity",
        "tpl-digital-marketing",
        "tpl-general-software",
    }
    assert all(t["isCustom"] is False for t in data["templates"])


def test_builtin_template_preserves_full_structure():
    r = client.get("/api/templates/tpl-ecommerce-website")
    assert r.status_code == 200
    tpl = r.json()
    assert tpl["title"] == "E-commerce Website Brief"
    assert tpl["category"] == "Web Development"
    assert tpl["domain"] == "E-commerce Website"
    assert tpl["iconKey"] == "cart"
    assert tpl["isCustom"] is False
    assert len(tpl["includedSections"]) == 5
    assert len(tpl["defaultRequirements"]) == 4
    assert len(tpl["defaultDeliverables"]) == 3
    assert len(tpl["defaultQuestions"]) == 2
    assert len(tpl["defaultScopeLedger"]) == 3


def test_custom_template_crud_lifecycle():
    # Create with explicit id
    payload = _sample_custom_template("tpl-custom-saas")
    r_create = client.post("/api/templates", json=payload)
    assert r_create.status_code == 201
    created = r_create.json()
    assert created["id"] == "tpl-custom-saas"
    assert created["isCustom"] is True
    assert created["domain"] == "Website"  # Derived from Web Development category
    assert created["createdAt"]
    assert created["updatedAt"]

    # Create without id auto-generates id
    r_auto = client.post("/api/templates", json=_sample_custom_template(None))
    assert r_auto.status_code == 201
    auto_tpl = r_auto.json()
    assert auto_tpl["id"].startswith("tpl-custom-")
    assert auto_tpl["isCustom"] is True

    # List includes 6 built-in + 2 custom = 8
    r_list = client.get("/api/templates")
    assert r_list.status_code == 200
    assert r_list.json()["total"] == 8

    # Get single custom template
    r_get = client.get("/api/templates/tpl-custom-saas")
    assert r_get.status_code == 200
    assert r_get.json()["title"] == "SaaS Landing Page Brief"

    # Update custom template (partial update preserves other fields)
    r_put = client.put(
        "/api/templates/tpl-custom-saas",
        json={
            "title": "SaaS Launch Page Brief",
            "category": "Marketing",
            "domain": "Marketing",
        },
    )
    assert r_put.status_code == 200
    updated = r_put.json()
    assert updated["title"] == "SaaS Launch Page Brief"
    assert updated["category"] == "Marketing"
    assert updated["domain"] == "Marketing"
    assert updated["isCustom"] is True
    assert updated["description"] == payload["description"]
    assert len(updated["defaultDeliverables"]) == 1
    assert len(updated["defaultQuestions"]) == 1
    assert len(updated["defaultScopeLedger"]) == 1

    # Delete custom template
    r_del = client.delete("/api/templates/tpl-custom-saas")
    assert r_del.status_code == 200
    assert r_del.json() == {"status": "deleted", "id": "tpl-custom-saas"}
    assert client.get("/api/templates/tpl-custom-saas").status_code == 404

    # Built-ins remain intact (+ 1 remaining auto custom = 7)
    assert client.get("/api/templates").json()["total"] == 7


def test_search_and_category_filtering():
    client.post(
        "/api/templates",
        json=_sample_custom_template("tpl-custom-saas"),
    )

    # Category filter
    r_web = client.get("/api/templates", params={"category": "Web Development"})
    assert r_web.status_code == 200
    web_ids = {t["id"] for t in r_web.json()["templates"]}
    assert web_ids == {
        "tpl-ecommerce-website",
        "tpl-business-website",
        "tpl-custom-saas",
    }

    # "All Templates" behaves as unfiltered
    r_all = client.get("/api/templates", params={"category": "All Templates"})
    assert r_all.status_code == 200
    assert r_all.json()["total"] == 7

    # Search filter (case-insensitive)
    r_search = client.get("/api/templates", params={"q": "fitness"})
    assert r_search.status_code == 200
    assert r_search.json()["total"] == 1
    assert r_search.json()["templates"][0]["id"] == "tpl-fitness-mobile-app"

    # Combined search + category filter
    r_combo = client.get(
        "/api/templates",
        params={"q": "landing", "category": "Web Development"},
    )
    assert r_combo.status_code == 200
    assert r_combo.json()["total"] == 1
    assert r_combo.json()["templates"][0]["id"] == "tpl-custom-saas"

    # Mismatched combination returns empty
    r_none = client.get(
        "/api/templates",
        params={"q": "landing", "category": "Branding & Design"},
    )
    assert r_none.status_code == 200
    assert r_none.json() == {"templates": [], "total": 0}


def test_builtin_templates_are_protected():
    # Cannot create with a built-in ID
    r_create = client.post(
        "/api/templates",
        json=_sample_custom_template("tpl-ecommerce-website"),
    )
    assert r_create.status_code == 403

    # Cannot update a built-in template
    r_put = client.put(
        "/api/templates/tpl-ecommerce-website",
        json={"title": "Hacked Title"},
    )
    assert r_put.status_code == 403

    # Cannot delete a built-in template
    r_del = client.delete("/api/templates/tpl-ecommerce-website")
    assert r_del.status_code == 403

    # Verify built-in template is unchanged
    r_get = client.get("/api/templates/tpl-ecommerce-website")
    assert r_get.status_code == 200
    assert r_get.json()["title"] == "E-commerce Website Brief"


def test_duplicate_custom_id_returns_409():
    payload = _sample_custom_template("tpl-custom-dup")
    assert client.post("/api/templates", json=payload).status_code == 201
    assert client.post("/api/templates", json=payload).status_code == 409


def test_invalid_inputs_and_missing_ids():
    # Missing IDs -> 404
    assert client.get("/api/templates/does-not-exist").status_code == 404
    assert (
        client.put("/api/templates/does-not-exist", json={"title": "Updated"}).status_code
        == 404
    )
    assert client.delete("/api/templates/does-not-exist").status_code == 404

    # Invalid category -> 422
    bad_cat = _sample_custom_template("tpl-bad-cat")
    bad_cat["category"] = "Nonexistent Category"
    assert client.post("/api/templates", json=bad_cat).status_code == 422

    # Whitespace-only title -> 422
    bad_title = _sample_custom_template("tpl-bad-title")
    bad_title["title"] = "   "
    assert client.post("/api/templates", json=bad_title).status_code == 422

    # Invalid requirement classification -> 422
    bad_req = _sample_custom_template("tpl-bad-req")
    bad_req["defaultRequirements"][0]["classification"] = "Invalid"
    assert client.post("/api/templates", json=bad_req).status_code == 422

    # Explicit null title on PUT -> 422
    client.post("/api/templates", json=_sample_custom_template("tpl-null-check"))
    r_null = client.put("/api/templates/tpl-null-check", json={"title": None})
    assert r_null.status_code == 422
