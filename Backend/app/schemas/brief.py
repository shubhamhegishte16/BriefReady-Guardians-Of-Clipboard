from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator

ProjectDomain = Literal["Website", "Mobile App", "Branding", "General Software"]
DetailLevel = Literal["Concise", "Balanced", "Detailed"]
RequirementClassification = Literal["Confirmed", "Unclear", "Missing", "Unverified"]
PriorityLevel = Literal["P0", "P1", "P2"]
DeliverableSourceType = Literal["Requested", "Suggested"]
ScopeStatus = Literal["In Scope", "Out of Scope", "Needs Confirmation"]


class AnalyzeRequest(BaseModel):
    client_message: str = Field(
        ...,
        max_length=5000,
        description="Raw unstructured client request message.",
    )
    project_domain: ProjectDomain = Field(
        default="General Software",
        description="Selected project domain.",
    )
    detail_level: DetailLevel = Field(
        default="Balanced",
        description="Requested brief detail level.",
    )

    @field_validator("client_message")
    @classmethod
    def validate_non_empty_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Client message cannot be empty or whitespace only.")
        return cleaned


class ProjectOverview(BaseModel):
    project_title: str = Field(..., min_length=1, max_length=120)
    project_summary: str = Field(..., min_length=1, max_length=500)
    project_domain: ProjectDomain
    main_objective: str = Field(..., min_length=1, max_length=400)


class SourceSpan(BaseModel):
    start: int = Field(..., ge=0)
    end: int = Field(..., ge=0)


class IndexedMessage(BaseModel):
    id: str = Field(..., min_length=1)
    text: str
    start: int = Field(..., ge=0)
    end: int = Field(..., ge=0)


class RequirementItem(BaseModel):
    id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1, max_length=120)
    description: str = Field(..., min_length=1, max_length=600)
    classification: RequirementClassification
    source_quote: Optional[str] = Field(
        default=None,
        description="Exact verbatim quote from the original client message, or null if none exists.",
    )
    explanation: str = Field(..., min_length=1, max_length=500)


class VerifiedRequirementItem(RequirementItem):
    source_span: Optional[SourceSpan] = None
    message_id: Optional[str] = None


class DeliverableItem(BaseModel):
    id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1, max_length=120)
    description: str = Field(..., min_length=1, max_length=400)
    priority: PriorityLevel
    source_type: DeliverableSourceType = Field(
        description="Requested if explicitly asked by the client, Suggested if recommended by BriefReady."
    )
    completed: bool = False


class ClarificationQuestion(BaseModel):
    id: str = Field(..., min_length=1)
    question: str = Field(..., min_length=1, max_length=400)
    priority: PriorityLevel
    reason: str = Field(..., min_length=1, max_length=400)


class ScopeLedgerItem(BaseModel):
    id: str = Field(..., min_length=1)
    item: str = Field(..., min_length=1, max_length=160)
    status: ScopeStatus
    notes: str = Field(..., min_length=1, max_length=400)


class GeminiAnalysisOutput(BaseModel):
    """Structured schema enforced on Gemini 3.5 Flash-Lite responses."""

    overview: ProjectOverview
    requirements: list[RequirementItem] = Field(default_factory=list)
    deliverables: list[DeliverableItem] = Field(default_factory=list)
    clarification_questions: list[ClarificationQuestion] = Field(default_factory=list)
    scope_ledger: list[ScopeLedgerItem] = Field(default_factory=list)


class VerificationSummary(BaseModel):
    verified_quotes: int = 0
    downgraded_to_unverified: int = 0
    downgraded_ambiguous: int = 0
    stripped_unverified_quotes: int = 0
    rubric_missing_added: int = 0


class AnalyzeResponse(BaseModel):
    original_message: str
    messages: list[IndexedMessage] = Field(default_factory=list)
    overview: ProjectOverview
    requirements: list[VerifiedRequirementItem]
    deliverables: list[DeliverableItem]
    clarification_questions: list[ClarificationQuestion]
    scope_ledger: list[ScopeLedgerItem]
    verification_summary: VerificationSummary
    rubric_version: str
    model_used: str


BriefStatus = Literal["Ready", "In Progress", "Completed", "Draft"]


class FrontendRequirementItem(BaseModel):
    id: str
    title: str
    description: str
    classification: RequirementClassification
    evidenceQuote: Optional[str] = None
    explanation: Optional[str] = None
    sourceSpan: Optional[SourceSpan] = None
    messageId: Optional[str] = None


class FrontendScopeLedgerItem(BaseModel):
    id: str
    item: str
    status: ScopeStatus
    notes: str = ""


class FrontendDeliverableItem(BaseModel):
    id: str
    title: str
    description: str
    completed: bool = False
    priority: Optional[PriorityLevel] = None
    sourceType: Optional[DeliverableSourceType] = None


class FrontendClarificationQuestion(BaseModel):
    id: str
    question: str
    reason: str = ""
    answered: bool = False
    answer: Optional[str] = None
    priority: Optional[PriorityLevel] = None


class ProjectBriefRecord(BaseModel):
    """Full ProjectBrief payload persisted for Past Briefs & Brief Analysis."""

    id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1, max_length=200)
    subtitle: str = ""
    domain: str = Field(..., min_length=1, max_length=80)
    status: BriefStatus = "Draft"
    createdAt: str
    updatedAt: str
    clientMessage: str = ""
    isDraftFromBackendMissing: Optional[bool] = None
    sourceLabel: Optional[str] = None
    requirements: list[FrontendRequirementItem] = Field(default_factory=list)
    scopeLedger: list[FrontendScopeLedgerItem] = Field(default_factory=list)
    deliverables: list[FrontendDeliverableItem] = Field(default_factory=list)
    clarificationQuestions: list[FrontendClarificationQuestion] = Field(
        default_factory=list
    )


class BriefListResponse(BaseModel):
    briefs: list[ProjectBriefRecord]
    total: int

