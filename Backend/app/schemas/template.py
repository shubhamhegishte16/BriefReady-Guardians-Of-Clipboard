from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator
from app.schemas.brief import (
    DeliverableSourceType,
    PriorityLevel,
    RequirementClassification,
    ScopeStatus,
)

TemplateCategory = Literal[
    "Web Development",
    "Mobile Applications",
    "Branding & Design",
    "Marketing",
    "General Projects",
]

TemplateDomain = Literal[
    "Website",
    "Mobile App",
    "Branding",
    "UI/UX",
    "General Software",
    "E-commerce Website",
    "Branding & Design",
    "Marketing",
]

TemplateIconKey = Literal[
    "cart",
    "briefcase",
    "dumbbell",
    "nib",
    "chart",
    "code",
    "custom",
]

CATEGORY_DEFAULT_DOMAIN: dict[TemplateCategory, TemplateDomain] = {
    "Web Development": "Website",
    "Mobile Applications": "Mobile App",
    "Branding & Design": "Branding & Design",
    "Marketing": "Marketing",
    "General Projects": "General Software",
}


class TemplateRequirementItem(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(default="", max_length=1000)
    classification: RequirementClassification = "Unclear"
    evidenceQuote: Optional[str] = Field(default=None, max_length=1000)
    explanation: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Requirement title cannot be empty.")
        return cleaned


class TemplateScopeLedgerItem(BaseModel):
    item: str = Field(..., min_length=1, max_length=240)
    status: ScopeStatus = "Needs Confirmation"
    notes: str = Field(default="", max_length=600)

    @field_validator("item")
    @classmethod
    def validate_item(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Scope item cannot be empty.")
        return cleaned


class TemplateDeliverableItem(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(default="", max_length=600)
    completed: bool = False
    priority: Optional[PriorityLevel] = None
    sourceType: Optional[DeliverableSourceType] = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Deliverable title cannot be empty.")
        return cleaned


class TemplateClarificationQuestion(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)
    reason: str = Field(default="", max_length=600)
    answered: bool = False
    answer: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[PriorityLevel] = None

    @field_validator("question")
    @classmethod
    def validate_question(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Clarification question cannot be empty.")
        return cleaned


class TemplateRecord(BaseModel):
    """Full BriefTemplate payload returned by the Templates API."""

    id: str = Field(..., min_length=1, max_length=120)
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=1000)
    category: TemplateCategory
    domain: TemplateDomain
    iconKey: TemplateIconKey = "custom"
    isCustom: bool = True
    sampleRequest: str = Field(default="", max_length=5000)
    includedSections: list[str] = Field(default_factory=list)
    defaultRequirements: list[TemplateRequirementItem] = Field(default_factory=list)
    defaultDeliverables: list[TemplateDeliverableItem] = Field(default_factory=list)
    defaultQuestions: list[TemplateClarificationQuestion] = Field(default_factory=list)
    defaultScopeLedger: list[TemplateScopeLedgerItem] = Field(default_factory=list)
    createdAt: Optional[str] = None
    updatedAt: Optional[str] = None


class TemplateCreateRequest(BaseModel):
    """Payload to create a persistent custom template."""

    id: Optional[str] = Field(default=None, max_length=120)
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=1000)
    category: TemplateCategory
    domain: Optional[TemplateDomain] = None
    iconKey: TemplateIconKey = "custom"
    sampleRequest: str = Field(default="", max_length=5000)
    includedSections: list[str] = Field(default_factory=list)
    defaultRequirements: list[TemplateRequirementItem] = Field(default_factory=list)
    defaultDeliverables: list[TemplateDeliverableItem] = Field(default_factory=list)
    defaultQuestions: list[TemplateClarificationQuestion] = Field(default_factory=list)
    defaultScopeLedger: list[TemplateScopeLedgerItem] = Field(default_factory=list)

    @field_validator("id")
    @classmethod
    def normalize_id(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("title", "description")
    @classmethod
    def validate_non_empty_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned

    @field_validator("includedSections")
    @classmethod
    def clean_sections(cls, value: list[str]) -> list[str]:
        return [s.strip() for s in value if s and s.strip()]


class TemplateUpdateRequest(BaseModel):
    """Payload to update an existing custom template."""

    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, min_length=1, max_length=1000)
    category: Optional[TemplateCategory] = None
    domain: Optional[TemplateDomain] = None
    iconKey: Optional[TemplateIconKey] = None
    sampleRequest: Optional[str] = Field(default=None, max_length=5000)
    includedSections: Optional[list[str]] = None
    defaultRequirements: Optional[list[TemplateRequirementItem]] = None
    defaultDeliverables: Optional[list[TemplateDeliverableItem]] = None
    defaultQuestions: Optional[list[TemplateClarificationQuestion]] = None
    defaultScopeLedger: Optional[list[TemplateScopeLedgerItem]] = None

    @field_validator("title", "description")
    @classmethod
    def validate_optional_non_empty_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned

    @field_validator("includedSections")
    @classmethod
    def clean_optional_sections(cls, value: Optional[list[str]]) -> Optional[list[str]]:
        if value is None:
            return None
        return [s.strip() for s in value if s and s.strip()]


class TemplateListResponse(BaseModel):
    templates: list[TemplateRecord]
    total: int
