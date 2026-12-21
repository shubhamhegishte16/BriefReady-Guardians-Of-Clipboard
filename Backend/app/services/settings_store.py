import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from app.schemas.settings import (
    AppInfoResponse,
    AppSettingsRecord,
    SettingsUpdateRequest,
    StorageStatsResponse,
    UserProfile,
)
from app.services import brief_store
from app.services.gemini import REQUIRED_MODEL
from app.services.template_store import BUILT_IN_TEMPLATES

DEFAULT_SETTINGS_ID = "default"
APP_VERSION = "1.0.0"

_DEFAULT_SETTINGS = AppSettingsRecord(
    profile=UserProfile(
        displayName="",
        email="",
        workspaceLabel="Local Workspace",
    ),
    appearance="light",
    defaultDomain="Website",
    includeClientQuotes=True,
    includeSuggestedDeliverables=True,
    displayClarificationQuestions=True,
    detailLevel="Balanced",
    updatedAt=None,
)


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


def init_settings_db(db_path: Optional[Path] = None) -> None:
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS settings (
                id TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def get_default_settings() -> AppSettingsRecord:
    return _DEFAULT_SETTINGS.model_copy(deep=True)


def get_settings(db_path: Optional[Path] = None) -> AppSettingsRecord:
    init_settings_db(db_path)
    with _get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT payload_json FROM settings WHERE id = ?",
            (DEFAULT_SETTINGS_ID,),
        ).fetchone()
    if not row:
        return get_default_settings()
    return AppSettingsRecord.model_validate_json(row["payload_json"])


def _upsert_settings(
    record: AppSettingsRecord,
    db_path: Optional[Path] = None,
) -> AppSettingsRecord:
    init_settings_db(db_path)
    now_iso = datetime.now(timezone.utc).isoformat()
    normalized = record.model_copy(update={"updatedAt": now_iso})
    payload_json = json.dumps(normalized.model_dump())

    with _get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO settings (id, payload_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                payload_json = excluded.payload_json,
                updated_at = excluded.updated_at
            """,
            (DEFAULT_SETTINGS_ID, payload_json, now_iso),
        )
        conn.commit()

    return normalized


def save_settings(
    payload: SettingsUpdateRequest,
    db_path: Optional[Path] = None,
) -> AppSettingsRecord:
    current = get_settings(db_path=db_path)
    updates = payload.model_dump(exclude_unset=True)

    non_nullable = {
        "profile",
        "appearance",
        "defaultDomain",
        "includeClientQuotes",
        "includeSuggestedDeliverables",
        "displayClarificationQuestions",
        "detailLevel",
    }
    for key in non_nullable:
        if key in updates and updates[key] is None:
            raise ValueError(f"Field '{key}' cannot be null.")

    if "profile" in updates:
        profile_updates = updates.pop("profile")
        for pkey in ("displayName", "email", "workspaceLabel"):
            if pkey in profile_updates and profile_updates[pkey] is None:
                raise ValueError(f"Profile field '{pkey}' cannot be null.")
        merged_profile = current.profile.model_copy(update=profile_updates)
        updates["profile"] = UserProfile.model_validate(merged_profile.model_dump())

    merged = current.model_copy(update=updates)
    validated = AppSettingsRecord.model_validate(merged.model_dump())
    return _upsert_settings(validated, db_path=db_path)


def reset_settings(db_path: Optional[Path] = None) -> AppSettingsRecord:
    return _upsert_settings(get_default_settings(), db_path=db_path)


def _table_exists(conn: sqlite3.Connection, table_name: str) -> bool:
    row = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
        (table_name,),
    ).fetchone()
    return row is not None


def get_storage_stats(db_path: Optional[Path] = None) -> StorageStatsResponse:
    resolved = _resolve_db_path(db_path)
    init_settings_db(resolved)

    with _get_connection(resolved) as conn:
        briefs_count = (
            int(conn.execute("SELECT COUNT(*) FROM briefs").fetchone()[0])
            if _table_exists(conn, "briefs")
            else 0
        )
        custom_templates_count = (
            int(
                conn.execute(
                    "SELECT COUNT(*) FROM templates WHERE is_custom = 1"
                ).fetchone()[0]
            )
            if _table_exists(conn, "templates")
            else 0
        )
        settings_persisted = (
            conn.execute(
                "SELECT 1 FROM settings WHERE id = ?",
                (DEFAULT_SETTINGS_ID,),
            ).fetchone()
            is not None
        )

    database_bytes = resolved.stat().st_size if resolved.exists() else 0

    return StorageStatsResponse(
        storageEngine="SQLite",
        databaseBytes=database_bytes,
        briefsCount=briefs_count,
        customTemplatesCount=custom_templates_count,
        builtInTemplatesCount=len(BUILT_IN_TEMPLATES),
        settingsPersisted=settings_persisted,
    )


def get_app_info() -> AppInfoResponse:
    gemini_configured = bool(os.getenv("GEMINI_API_KEY", "").strip())
    return AppInfoResponse(
        appName="BriefReady API",
        version=APP_VERSION,
        storageEngine="SQLite",
        geminiModel=REQUIRED_MODEL,
        geminiConfigured=gemini_configured,
        authMode="zero-login-local",
    )
