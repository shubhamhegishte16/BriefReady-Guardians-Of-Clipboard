from dataclasses import dataclass
from app.schemas.brief import (
    ClarificationQuestion,
    PriorityLevel,
    ProjectDomain,
    VerifiedRequirementItem,
)

RUBRIC_VERSION = "1.0.0"


@dataclass(frozen=True)
class MandatoryRubricCheck:
    key: str
    title: str
    description: str
    keywords: tuple[str, ...]
    question: str
    priority: PriorityLevel
    reason: str


DOMAIN_RUBRICS: dict[ProjectDomain, dict[str, str | list[str]]] = {
    "Website": {
        "focus": "Web architecture, pages/routes, responsive UI, content readiness, SEO, integrations, hosting, and launch timeline.",
        "critical_checks": [
            "Required pages and user flows (landing, catalog, checkout, forms, admin)",
            "Content & media readiness (copy, product photos, brand assets)",
            "Technical stack, CMS vs custom build, and responsive breakpoints",
            "Integrations (payment gateways, analytics, email/CRM, third-party APIs)",
            "Domain, hosting, SSL, and maintenance expectations",
            "Target launch deadline and budget range",
        ],
    },
    "Mobile App": {
        "focus": "Target platforms (iOS, Android, cross-platform), core screens, authentication, offline/sync, backend APIs, and store publishing.",
        "critical_checks": [
            "Target platforms (iOS, Android, or both) and OS version support",
            "User authentication, profiles, and data privacy/permissions",
            "Core feature flows, push notifications, and offline behavior",
            "Backend API, database, and third-party SDK integrations",
            "Design system / UI assets availability",
            "App Store / Google Play account setup, timeline, and budget",
        ],
    },
    "Branding": {
        "focus": "Brand positioning, target audience, visual identity deliverables, file formats, usage guidelines, and collateral scope.",
        "critical_checks": [
            "Brand personality, values, and target audience",
            "Core identity deliverables (logo variations, color palette, typography)",
            "Brand guidelines document scope",
            "Optional collateral (pitch decks, social media kits, packaging, stationery)",
            "Competitor references, visual inspirations, or things to avoid",
            "Revision rounds, source file formats, timeline, and budget",
        ],
    },
    "General Software": {
        "focus": "Core business workflow, user roles, data model, integrations, deployment environment, security, and acceptance criteria.",
        "critical_checks": [
            "Primary problem statement and user roles/permissions",
            "Core functional workflows and edge cases",
            "External system/API integrations and data import/export needs",
            "Deployment target (cloud, on-premise, desktop, web) and scalability",
            "Security, compliance, and authentication requirements",
            "Timeline milestones, budget, and post-launch support",
        ],
    },
}

_COMMON_BUDGET = MandatoryRubricCheck(
    key="budget",
    title="Project Budget Range",
    description="No concrete numeric budget or budget range was provided.",
    keywords=("budget", "cost", "price", "pricing", "quote", "$", "usd", "inr", "eur"),
    question="What is your target budget range for this project?",
    priority="P0",
    reason="Budget determines technical scope, architecture, and build vs. buy trade-offs.",
)

_COMMON_TIMELINE = MandatoryRubricCheck(
    key="timeline",
    title="Target Launch Timeline",
    description="No concrete target launch date or milestone schedule was specified.",
    keywords=("timeline", "deadline", "launch", "date", "week", "month", "day", "schedule"),
    question="Do you have a specific target launch date or key milestone deadline?",
    priority="P0",
    reason="Timeline drives sprint planning, team capacity, and MVP prioritization.",
)

MANDATORY_DOMAIN_CHECKS: dict[ProjectDomain, tuple[MandatoryRubricCheck, ...]] = {
    "Website": (
        _COMMON_BUDGET,
        _COMMON_TIMELINE,
        MandatoryRubricCheck(
            key="hosting",
            title="Domain & Hosting Setup",
            description="Hosting environment, domain ownership, and deployment preferences are unspecified.",
            keywords=("host", "hosting", "domain", "vercel", "netlify", "aws", "server", "cms"),
            question="Do you already have a domain and hosting provider, or should deployment setup be included?",
            priority="P1",
            reason="Hosting and CMS choices affect infrastructure setup and ongoing maintenance.",
        ),
    ),
    "Mobile App": (
        _COMMON_BUDGET,
        _COMMON_TIMELINE,
        MandatoryRubricCheck(
            key="platform",
            title="Target Mobile Platforms",
            description="Target mobile OS (iOS, Android, or cross-platform) needs explicit confirmation.",
            keywords=("ios", "android", "iphone", "platform", "cross-platform", "react native", "flutter"),
            question="Should the initial release target Android, iOS, or both platforms?",
            priority="P0",
            reason="Platform choice directly impacts architecture, app store accounts, and effort.",
        ),
    ),
    "Branding": (
        _COMMON_BUDGET,
        _COMMON_TIMELINE,
        MandatoryRubricCheck(
            key="audience",
            title="Target Audience & Brand Tone",
            description="Target audience persona and desired visual/brand tone are not clearly defined.",
            keywords=("audience", "customer", "persona", "tone", "demographic", "market"),
            question="Who is your primary target audience, and what 3 adjectives best describe your desired brand tone?",
            priority="P1",
            reason="Audience and tone anchor color, typography, and logo direction.",
        ),
    ),
    "General Software": (
        _COMMON_BUDGET,
        _COMMON_TIMELINE,
        MandatoryRubricCheck(
            key="deployment",
            title="Deployment & User Roles",
            description="Deployment environment (web, desktop, cloud, on-prem) and user role permissions are unspecified.",
            keywords=("deploy", "deployment", "cloud", "desktop", "web", "role", "permission", "admin"),
            question="Where should the software be hosted/deployed, and what distinct user roles or permissions are needed?",
            priority="P0",
            reason="Deployment target and access control shape core system architecture.",
        ),
    ),
}


def build_domain_guidance(domain: ProjectDomain) -> str:
    rubric = DOMAIN_RUBRICS[domain]
    checks = "\n".join(f"- {item}" for item in rubric["critical_checks"])
    return (
        f"Selected Domain: {domain} (Rubric v{RUBRIC_VERSION})\n"
        f"Domain Focus: {rubric['focus']}\n"
        f"Key areas to evaluate for missing or unclear details:\n{checks}"
    )


def enforce_domain_rubric(
    domain: ProjectDomain,
    requirements: list[VerifiedRequirementItem],
    questions: list[ClarificationQuestion],
) -> tuple[list[VerifiedRequirementItem], list[ClarificationQuestion], int]:
    """Deterministically ensure mandatory domain rubric checks are represented."""
    checks = MANDATORY_DOMAIN_CHECKS.get(domain, ())
    if not checks:
        return requirements, questions, 0

    existing_req_text = " ".join(
        f"{r.title} {r.description}".lower() for r in requirements
    )
    existing_q_text = " ".join(
        f"{q.question} {q.reason}".lower() for q in questions
    )

    updated_reqs = list(requirements)
    updated_qs = list(questions)
    added_count = 0

    for check in checks:
        has_req = any(kw in existing_req_text for kw in check.keywords)
        if not has_req:
            added_count += 1
            updated_reqs.append(
                VerifiedRequirementItem(
                    id=f"req-rubric-{check.key}",
                    title=check.title,
                    description=check.description,
                    classification="Missing",
                    source_quote=None,
                    explanation=f"[Rubric v{RUBRIC_VERSION}] Mandatory {domain} decision not found in client message.",
                    source_span=None,
                    message_id=None,
                )
            )
            existing_req_text += f" {check.title.lower()} {check.description.lower()}"

            has_q = any(kw in existing_q_text for kw in check.keywords)
            if not has_q:
                updated_qs.append(
                    ClarificationQuestion(
                        id=f"q-rubric-{check.key}",
                        question=check.question,
                        priority=check.priority,
                        reason=check.reason,
                    )
                )
                existing_q_text += f" {check.question.lower()}"

    return updated_reqs, updated_qs, added_count
