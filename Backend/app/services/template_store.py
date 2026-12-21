import json
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from app.schemas.template import (
    CATEGORY_DEFAULT_DOMAIN,
    TemplateClarificationQuestion,
    TemplateCreateRequest,
    TemplateDeliverableItem,
    TemplateRecord,
    TemplateRequirementItem,
    TemplateScopeLedgerItem,
    TemplateUpdateRequest,
)
from app.services import brief_store

BUILT_IN_TEMPLATES: tuple[TemplateRecord, ...] = (
    TemplateRecord(
        id="tpl-ecommerce-website",
        title="E-commerce Website Brief",
        description="Online stores, product catalogues and payment integrations.",
        category="Web Development",
        domain="E-commerce Website",
        iconKey="cart",
        isCustom=False,
        sampleRequest=(
            "Build an online store with product catalogue pages, category filters, "
            "shopping cart, and secure checkout payments. Include order confirmation "
            "emails and mobile-responsive design."
        ),
        includedSections=[
            "Storefront & Navigation",
            "Product Catalogue & Variants",
            "Cart & Checkout Flow",
            "Payment & Shipping Setup",
            "Hosting & Launch Timeline",
        ],
        defaultRequirements=[
            TemplateRequirementItem(
                title="Responsive product catalogue",
                description="Category filtering, search, and detailed product pages.",
                classification="Confirmed",
                evidenceQuote="product catalogue pages, category filters",
            ),
            TemplateRequirementItem(
                title="Payment gateway selection",
                description="Confirm Stripe, Razorpay, PayPal, or local provider.",
                classification="Unclear",
                evidenceQuote="secure checkout payments",
            ),
            TemplateRequirementItem(
                title="Shipping & tax rules",
                description="Delivery zones, flat-rate vs live carrier rates, and taxes.",
                classification="Missing",
            ),
            TemplateRequirementItem(
                title="Inventory import format",
                description="Confirm whether product SKU data will be provided in CSV.",
                classification="Unverified",
            ),
        ],
        defaultScopeLedger=[
            TemplateScopeLedgerItem(
                item="Storefront, product pages, cart & checkout UI",
                status="In Scope",
                notes="Core MVP customer journey",
            ),
            TemplateScopeLedgerItem(
                item="Payment gateway & webhook integration",
                status="Needs Confirmation",
                notes="Awaiting merchant account credentials",
            ),
            TemplateScopeLedgerItem(
                item="Product photography & copywriting",
                status="Out of Scope",
                notes="Expected to be supplied by client",
            ),
        ],
        defaultDeliverables=[
            TemplateDeliverableItem(
                title="Storefront wireframes & UI design",
                description="Homepage, catalogue, product detail, and checkout screens.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="Responsive e-commerce web app",
                description="Deployed storefront connected to test payment mode.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="Admin order & product handoff guide",
                description="Short guide for adding SKUs and processing orders.",
                completed=False,
            ),
        ],
        defaultQuestions=[
            TemplateClarificationQuestion(
                question="Which payment gateway and currencies must be supported at launch?",
                reason="Determines API integration effort and compliance checks.",
                answered=False,
            ),
            TemplateClarificationQuestion(
                question="Approximately how many products and variants are in the initial catalogue?",
                reason="Impacts database seeding, filtering, and asset optimization.",
                answered=False,
            ),
        ],
    ),
    TemplateRecord(
        id="tpl-business-website",
        title="Business Website Brief",
        description="Corporate websites, service pages and contact forms.",
        category="Web Development",
        domain="Website",
        iconKey="briefcase",
        isCustom=False,
        sampleRequest=(
            "Create a clean corporate website to showcase our company services, "
            "case studies, team overview, and a lead-capture contact form."
        ),
        includedSections=[
            "Site Map & Core Pages",
            "Service Showcase",
            "Lead Capture Form",
            "CMS & Content Ownership",
            "SEO & Performance Basics",
        ],
        defaultRequirements=[
            TemplateRequirementItem(
                title="Core company pages",
                description="Home, About, Services, and Contact pages.",
                classification="Confirmed",
                evidenceQuote="company services, team overview, and a lead-capture contact form",
            ),
            TemplateRequirementItem(
                title="CMS editing requirements",
                description="Confirm if non-technical staff need to edit text and case studies.",
                classification="Unclear",
            ),
            TemplateRequirementItem(
                title="Domain & hosting ownership",
                description="Specify registrar access and preferred deployment host.",
                classification="Missing",
            ),
        ],
        defaultScopeLedger=[
            TemplateScopeLedgerItem(
                item="Responsive marketing website (up to 6 pages)",
                status="In Scope",
                notes="Includes desktop, tablet, and mobile layouts",
            ),
            TemplateScopeLedgerItem(
                item="Contact form email notifications & spam protection",
                status="In Scope",
                notes="Requires destination email address",
            ),
            TemplateScopeLedgerItem(
                item="Custom CRM pipeline integration",
                status="Needs Confirmation",
                notes="Optional add-on if HubSpot/Salesforce is used",
            ),
        ],
        defaultDeliverables=[
            TemplateDeliverableItem(
                title="Site map & responsive design mockups",
                description="Approved layout structure and brand styling.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="Production website deployment",
                description="SSL, mobile QA, and basic on-page SEO metadata.",
                completed=False,
            ),
        ],
        defaultQuestions=[
            TemplateClarificationQuestion(
                question="Will final copy and brand imagery be ready before development begins?",
                reason="Prevents schedule delays during page assembly.",
                answered=False,
            ),
            TemplateClarificationQuestion(
                question="Do you need a CMS or blog section for ongoing updates?",
                reason="Determines whether headless CMS setup is needed.",
                answered=False,
            ),
        ],
    ),
    TemplateRecord(
        id="tpl-fitness-mobile-app",
        title="Fitness Tracking Mobile App",
        description="Fitness tracking, user accounts and activity monitoring.",
        category="Mobile Applications",
        domain="Mobile App",
        iconKey="dumbbell",
        isCustom=False,
        sampleRequest=(
            "Build a mobile app for logging daily workouts, monitoring nutrition goals, "
            "and viewing weekly activity progress with user accounts and push reminders."
        ),
        includedSections=[
            "Platform Targets (iOS / Android)",
            "User Accounts & Onboarding",
            "Workout & Activity Logging",
            "Reminders & Analytics",
            "App Store Release Scope",
        ],
        defaultRequirements=[
            TemplateRequirementItem(
                title="Workout & nutrition tracking",
                description="Daily logs with exercise history and simple progress charts.",
                classification="Confirmed",
                evidenceQuote="logging daily workouts, monitoring nutrition goals",
            ),
            TemplateRequirementItem(
                title="Target mobile platforms",
                description="Clarify Android-only MVP vs simultaneous iOS and Android release.",
                classification="Unclear",
            ),
            TemplateRequirementItem(
                title="Wearable integrations",
                description="Apple Health / Google Fit sync not yet specified.",
                classification="Missing",
            ),
        ],
        defaultScopeLedger=[
            TemplateScopeLedgerItem(
                item="Authentication, onboarding, workout logs & charts",
                status="In Scope",
                notes="Core MVP user flow",
            ),
            TemplateScopeLedgerItem(
                item="Push notification reminders",
                status="Needs Confirmation",
                notes="Confirm frequency and user preference controls",
            ),
            TemplateScopeLedgerItem(
                item="Real-time personal trainer video coaching",
                status="Out of Scope",
                notes="Recommended for a later phase",
            ),
        ],
        defaultDeliverables=[
            TemplateDeliverableItem(
                title="Interactive mobile UI prototype",
                description="Onboarding, home dashboard, logging, and profile screens.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="MVP mobile build & testing instructions",
                description="Installable test build for stakeholder review.",
                completed=False,
            ),
        ],
        defaultQuestions=[
            TemplateClarificationQuestion(
                question="Should the first release target Android only, iOS only, or both?",
                reason="Affects architecture, testing matrix, and store submission fees.",
                answered=False,
            ),
            TemplateClarificationQuestion(
                question="Do users need offline logging support without internet access?",
                reason="Requires local sync and conflict-resolution logic.",
                answered=False,
            ),
        ],
    ),
    TemplateRecord(
        id="tpl-brand-identity",
        title="Brand Identity Design",
        description="Logo design, typography, colour palettes and brand guidelines.",
        category="Branding & Design",
        domain="Branding & Design",
        iconKey="nib",
        isCustom=False,
        sampleRequest=(
            "Develop a cohesive visual identity including primary and secondary logo marks, "
            "color palette, typography pairings, and a concise brand guidelines document."
        ),
        includedSections=[
            "Brand Positioning & Audience",
            "Logo System & Variations",
            "Color Palette & Typography",
            "Guidelines Document",
            "Revision Rounds & File Formats",
        ],
        defaultRequirements=[
            TemplateRequirementItem(
                title="Core visual identity kit",
                description="Logo variations, primary/secondary colors, and font pairings.",
                classification="Confirmed",
                evidenceQuote="logo marks, color palette, typography pairings",
            ),
            TemplateRequirementItem(
                title="Collateral & social templates",
                description="Confirm if pitch decks, business cards, or social headers are included.",
                classification="Unclear",
            ),
            TemplateRequirementItem(
                title="Reference brands & visual direction",
                description="Need examples of brands the client admires or wants to avoid.",
                classification="Missing",
            ),
        ],
        defaultScopeLedger=[
            TemplateScopeLedgerItem(
                item="2–3 logo concepts + final vector suite (SVG, PNG, PDF)",
                status="In Scope",
                notes="Includes dark and light lockups",
            ),
            TemplateScopeLedgerItem(
                item="Concise brand guidelines PDF",
                status="In Scope",
                notes="Usage rules, spacing, color codes, typography",
            ),
            TemplateScopeLedgerItem(
                item="Printed packaging & stationery production",
                status="Out of Scope",
                notes="Vendor printing handled separately",
            ),
        ],
        defaultDeliverables=[
            TemplateDeliverableItem(
                title="Moodboard & creative direction",
                description="Two visual direction options prior to logo exploration.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="Final logo & asset package",
                description="Exported web and print-ready vector files.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="Brand guidelines PDF",
                description="Typography, palette values, and clear usage guidance.",
                completed=False,
            ),
        ],
        defaultQuestions=[
            TemplateClarificationQuestion(
                question="How many revision rounds should be included in the agreed fee?",
                reason="Protects timeline and design iteration scope.",
                answered=False,
            ),
            TemplateClarificationQuestion(
                question="Who is your primary target audience and what tone should the brand convey?",
                reason="Guides typography, color contrast, and visual personality.",
                answered=False,
            ),
        ],
    ),
    TemplateRecord(
        id="tpl-digital-marketing",
        title="Digital Marketing Campaign",
        description="Campaign objectives, target audience and marketing deliverables.",
        category="Marketing",
        domain="Marketing",
        iconKey="chart",
        isCustom=False,
        sampleRequest=(
            "Plan a multi-channel digital marketing campaign to boost awareness and generate "
            "leads over 6 weeks, covering social content, ad creative briefs, and KPI reporting."
        ),
        includedSections=[
            "Campaign Goals & KPIs",
            "Target Audience Personas",
            "Channel Mix & Calendar",
            "Creative Assets & Copy",
            "Budget & Reporting Cadence",
        ],
        defaultRequirements=[
            TemplateRequirementItem(
                title="Campaign goal & duration",
                description="Six-week lead generation and brand awareness campaign.",
                classification="Confirmed",
                evidenceQuote="boost awareness and generate leads over 6 weeks",
            ),
            TemplateRequirementItem(
                title="Paid advertising budget",
                description="Monthly ad spend allocation separate from agency/creative fee.",
                classification="Missing",
            ),
            TemplateRequirementItem(
                title="Target social & search channels",
                description="Confirm priority among Instagram, LinkedIn, Google Ads, or Email.",
                classification="Unclear",
            ),
        ],
        defaultScopeLedger=[
            TemplateScopeLedgerItem(
                item="Campaign strategy & 6-week content calendar",
                status="In Scope",
                notes="Includes posting cadence and messaging pillars",
            ),
            TemplateScopeLedgerItem(
                item="Paid media ad spend management",
                status="Needs Confirmation",
                notes="Client ad account access required",
            ),
            TemplateScopeLedgerItem(
                item="Video shoot production",
                status="Out of Scope",
                notes="Static & motion-lite templates only unless quoted",
            ),
        ],
        defaultDeliverables=[
            TemplateDeliverableItem(
                title="Campaign strategy & audience brief",
                description="Positioning, target segments, funnel stages, and KPIs.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="Creative brief & content calendar",
                description="Scheduled post concepts, captions, and CTAs.",
                completed=False,
            ),
        ],
        defaultQuestions=[
            TemplateClarificationQuestion(
                question="What single conversion metric defines success for this campaign?",
                reason="Ensures creative, landing pages, and reporting align.",
                answered=False,
            ),
            TemplateClarificationQuestion(
                question="Is there a separate budget reserved for paid ad spend?",
                reason="Clarifies whether organic reach or paid acquisition is primary.",
                answered=False,
            ),
        ],
    ),
    TemplateRecord(
        id="tpl-general-software",
        title="General Software Project",
        description="Software requirements, features and technical expectations.",
        category="General Projects",
        domain="General Software",
        iconKey="code",
        isCustom=False,
        sampleRequest=(
            "Outline a custom web application with user roles, core workflow automation, "
            "reporting dashboard, and reliable deployment requirements."
        ),
        includedSections=[
            "Problem Statement & Goals",
            "User Roles & Permissions",
            "Core Functional Modules",
            "Integrations & Security",
            "Milestones & Acceptance Criteria",
        ],
        defaultRequirements=[
            TemplateRequirementItem(
                title="User authentication & roles",
                description="Standard login with role-based access levels.",
                classification="Confirmed",
                evidenceQuote="custom web application with user roles",
            ),
            TemplateRequirementItem(
                title="Third-party API integrations",
                description="Confirm external services, webhooks, or legacy data imports.",
                classification="Unclear",
            ),
            TemplateRequirementItem(
                title="Security & compliance standards",
                description="Specify GDPR, SOC 2, SSO, or internal audit expectations.",
                classification="Missing",
            ),
            TemplateRequirementItem(
                title="Target user concurrency",
                description="Estimated active users to validate hosting tier.",
                classification="Unverified",
            ),
        ],
        defaultScopeLedger=[
            TemplateScopeLedgerItem(
                item="Core application architecture & database schema",
                status="In Scope",
                notes="Scoped to Phase 1 MVP modules",
            ),
            TemplateScopeLedgerItem(
                item="Role-based dashboard & reporting view",
                status="In Scope",
                notes="Standard exportable CSV views",
            ),
            TemplateScopeLedgerItem(
                item="Legacy system data migration",
                status="Needs Confirmation",
                notes="Depends on source format quality",
            ),
        ],
        defaultDeliverables=[
            TemplateDeliverableItem(
                title="Technical requirements specification",
                description="Architecture diagram, data model, and API contract.",
                completed=False,
            ),
            TemplateDeliverableItem(
                title="Working staging environment",
                description="Deployable MVP build for user acceptance testing.",
                completed=False,
            ),
        ],
        defaultQuestions=[
            TemplateClarificationQuestion(
                question="Who are the key user roles and what actions should each role perform?",
                reason="Defines authorization boundaries before backend schema design.",
                answered=False,
            ),
            TemplateClarificationQuestion(
                question="What is the hard launch deadline or milestone driving this project?",
                reason="Helps separate MVP must-haves from Phase 2 enhancements.",
                answered=False,
            ),
        ],
    ),
)

_BUILT_IN_BY_ID: dict[str, TemplateRecord] = {
    tpl.id: tpl for tpl in BUILT_IN_TEMPLATES
}
BUILT_IN_TEMPLATE_IDS: frozenset[str] = frozenset(_BUILT_IN_BY_ID.keys())


def _resolve_db_path(db_path: Optional[Path] = None) -> Path:
    return db_path if db_path is not None else brief_store._DEFAULT_DB_PATH


def _get_connection(db_path: Optional[Path] = None) -> sqlite3.Connection:
    resolved = _resolve_db_path(db_path)
    resolved.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(resolved), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    return conn


def init_templates_db(db_path: Optional[Path] = None) -> None:
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS templates (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                domain TEXT NOT NULL,
                icon_key TEXT NOT NULL,
                is_custom INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                payload_json TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_templates_updated_at ON templates(updated_at DESC)"
        )
        conn.commit()


def is_builtin_template(template_id: str) -> bool:
    return template_id in BUILT_IN_TEMPLATE_IDS


def _row_to_template(row: sqlite3.Row) -> TemplateRecord:
    return TemplateRecord.model_validate_json(row["payload_json"])


def _matches_filters(
    template: TemplateRecord,
    search: Optional[str],
    category: Optional[str],
) -> bool:
    if category and category not in ("All Templates", "All Categories"):
        if template.category != category:
            return False

    if search and search.strip():
        needle = search.strip().lower()
        haystack = " ".join(
            [
                template.title,
                template.description,
                template.category,
                template.domain,
            ]
        ).lower()
        if needle not in haystack:
            return False

    return True


def list_templates(
    search: Optional[str] = None,
    category: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> list[TemplateRecord]:
    init_templates_db(db_path)

    query_parts = ["SELECT payload_json FROM templates WHERE 1=1"]
    params: list[str] = []

    if category and category not in ("All Templates", "All Categories"):
        query_parts.append("AND category = ?")
        params.append(category)

    if search and search.strip():
        like = f"%{search.strip().lower()}%"
        query_parts.append(
            "AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ? OR LOWER(domain) LIKE ?)"
        )
        params.extend([like, like, like, like])

    query_parts.append("ORDER BY updated_at DESC")

    with _get_connection(db_path) as conn:
        rows = conn.execute(" ".join(query_parts), params).fetchall()

    builtin_items = [
        tpl.model_copy(deep=True)
        for tpl in BUILT_IN_TEMPLATES
        if _matches_filters(tpl, search=search, category=category)
    ]
    custom_items = [_row_to_template(r) for r in rows]

    return [*builtin_items, *custom_items]


def get_template(
    template_id: str,
    db_path: Optional[Path] = None,
) -> Optional[TemplateRecord]:
    builtin = _BUILT_IN_BY_ID.get(template_id)
    if builtin is not None:
        return builtin.model_copy(deep=True)

    init_templates_db(db_path)
    with _get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT payload_json FROM templates WHERE id = ?",
            (template_id,),
        ).fetchone()
    return _row_to_template(row) if row else None


def _insert_or_replace_custom(
    record: TemplateRecord,
    db_path: Optional[Path] = None,
) -> TemplateRecord:
    init_templates_db(db_path)
    now_iso = datetime.now(timezone.utc).isoformat()
    created_at = record.createdAt or now_iso
    updated_at = record.updatedAt or now_iso
    normalized = record.model_copy(
        update={
            "isCustom": True,
            "createdAt": created_at,
            "updatedAt": updated_at,
        }
    )
    payload_json = json.dumps(normalized.model_dump())

    with _get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO templates (
                id, title, description, category, domain, icon_key,
                is_custom, created_at, updated_at, payload_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                description = excluded.description,
                category = excluded.category,
                domain = excluded.domain,
                icon_key = excluded.icon_key,
                is_custom = excluded.is_custom,
                created_at = excluded.created_at,
                updated_at = excluded.updated_at,
                payload_json = excluded.payload_json
            """,
            (
                normalized.id,
                normalized.title,
                normalized.description,
                normalized.category,
                normalized.domain,
                normalized.iconKey,
                1,
                created_at,
                updated_at,
                payload_json,
            ),
        )
        conn.commit()

    return normalized


def create_custom_template(
    payload: TemplateCreateRequest,
    db_path: Optional[Path] = None,
) -> TemplateRecord:
    template_id = payload.id or f"tpl-custom-{uuid.uuid4().hex[:10]}"
    if is_builtin_template(template_id):
        raise PermissionError(
            f"Template ID '{template_id}' is reserved for a built-in template."
        )

    existing = get_template(template_id, db_path=db_path)
    if existing is not None:
        raise FileExistsError(f"Template '{template_id}' already exists.")

    now_iso = datetime.now(timezone.utc).isoformat()
    domain = payload.domain or CATEGORY_DEFAULT_DOMAIN[payload.category]

    record = TemplateRecord(
        id=template_id,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        domain=domain,
        iconKey=payload.iconKey,
        isCustom=True,
        sampleRequest=payload.sampleRequest.strip(),
        includedSections=payload.includedSections,
        defaultRequirements=payload.defaultRequirements,
        defaultDeliverables=payload.defaultDeliverables,
        defaultQuestions=payload.defaultQuestions,
        defaultScopeLedger=payload.defaultScopeLedger,
        createdAt=now_iso,
        updatedAt=now_iso,
    )
    return _insert_or_replace_custom(record, db_path=db_path)


def update_custom_template(
    template_id: str,
    payload: TemplateUpdateRequest,
    db_path: Optional[Path] = None,
) -> Optional[TemplateRecord]:
    if is_builtin_template(template_id):
        raise PermissionError(
            f"Built-in template '{template_id}' is read-only and cannot be modified."
        )

    existing = get_template(template_id, db_path=db_path)
    if existing is None:
        return None

    updates = payload.model_dump(exclude_unset=True)
    # Reject explicit nulls on required fields
    non_nullable = {
        "title",
        "description",
        "category",
        "domain",
        "iconKey",
        "sampleRequest",
        "includedSections",
        "defaultRequirements",
        "defaultDeliverables",
        "defaultQuestions",
        "defaultScopeLedger",
    }
    for key in non_nullable:
        if key in updates and updates[key] is None:
            raise ValueError(f"Field '{key}' cannot be null.")

    if "sampleRequest" in updates:
        updates["sampleRequest"] = updates["sampleRequest"].strip()

    updates["id"] = template_id
    updates["isCustom"] = True
    updates["createdAt"] = existing.createdAt
    updates["updatedAt"] = datetime.now(timezone.utc).isoformat()

    merged = existing.model_copy(update=updates)
    validated = TemplateRecord.model_validate(merged.model_dump())
    return _insert_or_replace_custom(validated, db_path=db_path)


def delete_custom_template(
    template_id: str,
    db_path: Optional[Path] = None,
) -> bool:
    if is_builtin_template(template_id):
        raise PermissionError(
            f"Built-in template '{template_id}' is read-only and cannot be deleted."
        )

    init_templates_db(db_path)
    with _get_connection(db_path) as conn:
        cursor = conn.execute(
            "DELETE FROM templates WHERE id = ?",
            (template_id,),
        )
        conn.commit()
        return cursor.rowcount > 0
