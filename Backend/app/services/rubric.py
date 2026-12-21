from app.schemas.brief import ProjectDomain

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


def build_domain_guidance(domain: ProjectDomain) -> str:
    rubric = DOMAIN_RUBRICS[domain]
    checks = "\n".join(f"- {item}" for item in rubric["critical_checks"])
    return (
        f"Selected Domain: {domain}\n"
        f"Domain Focus: {rubric['focus']}\n"
        f"Key areas to evaluate for missing or unclear details:\n{checks}"
    )
