import re
from typing import Literal, Optional
from pydantic import BaseModel, Field, StrictBool, field_validator

AppearanceMode = Literal["light", "dark"]
SettingsDomain = Literal[
    "Website",
    "Mobile App",
    "UI/UX",
    "General Software",
]
DetailLevel = Literal["Concise", "Balanced", "Detailed"]

_BASIC_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _validate_optional_email(value: str) -> str:
    cleaned = value.strip()
    if cleaned and any(ch.isupper() for ch in cleaned):
        raise ValueError("Email address must not contain capital letters.")
    if cleaned and not _BASIC_EMAIL_RE.match(cleaned):
        raise ValueError("Please provide a valid email address.")
    return cleaned


class UserProfile(BaseModel):
    displayName: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=254)
    workspaceLabel: str = Field(default="Local Workspace", max_length=120)

    @field_validator("displayName")
    @classmethod
    def clean_display_name(cls, value: str) -> str:
        return value.strip()

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _validate_optional_email(value)

    @field_validator("workspaceLabel")
    @classmethod
    def clean_workspace_label(cls, value: str) -> str:
        cleaned = value.strip()
        return cleaned or "Local Workspace"


class UserProfileUpdate(BaseModel):
    displayName: Optional[str] = Field(default=None, max_length=120)
    email: Optional[str] = Field(default=None, max_length=254)
    workspaceLabel: Optional[str] = Field(default=None, max_length=120)

    @field_validator("displayName")
    @classmethod
    def clean_display_name(cls, value: Optional[str]) -> Optional[str]:
        return None if value is None else value.strip()

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: Optional[str]) -> Optional[str]:
        return None if value is None else _validate_optional_email(value)

    @field_validator("workspaceLabel")
    @classmethod
    def clean_workspace_label(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or "Local Workspace"


class AppSettingsRecord(BaseModel):
    """Single-user BriefReady preferences persisted under settings.id = 'default'."""

    profile: UserProfile = Field(default_factory=UserProfile)
    appearance: AppearanceMode = "light"
    defaultDomain: SettingsDomain = "Website"
    includeClientQuotes: bool = True
    includeSuggestedDeliverables: bool = True
    displayClarificationQuestions: bool = True
    detailLevel: DetailLevel = "Balanced"
    updatedAt: Optional[str] = None


class SettingsUpdateRequest(BaseModel):
    """Full or partial settings update payload."""

    profile: Optional[UserProfileUpdate] = None
    appearance: Optional[AppearanceMode] = None
    defaultDomain: Optional[SettingsDomain] = None
    includeClientQuotes: Optional[StrictBool] = None
    includeSuggestedDeliverables: Optional[StrictBool] = None
    displayClarificationQuestions: Optional[StrictBool] = None
    detailLevel: Optional[DetailLevel] = None


class StorageStatsResponse(BaseModel):
    storageEngine: str = "SQLite"
    databaseBytes: int = Field(..., ge=0)
    briefsCount: int = Field(..., ge=0)
    customTemplatesCount: int = Field(..., ge=0)
    builtInTemplatesCount: int = Field(..., ge=0)
    settingsPersisted: bool = False


class AppInfoResponse(BaseModel):
    appName: str = "BriefReady API"
    version: str
    storageEngine: str = "SQLite"
    geminiModel: str
    geminiConfigured: bool
    authMode: str = "zero-login-local"
