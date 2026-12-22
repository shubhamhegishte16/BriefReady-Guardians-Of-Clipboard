import json
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional
from app.schemas.brief import ProjectBriefRecord

_DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "briefready.db"
DEFAULT_SESSION_ID = "default"


def _get_connection(db_path: Path = _DEFAULT_DB_PATH) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    return conn


def init_db(db_path: Path = _DEFAULT_DB_PATH) -> None:
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS briefs (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL DEFAULT 'default',
                title TEXT NOT NULL,
                subtitle TEXT NOT NULL,
                domain TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                payload_json TEXT NOT NULL
            )
            """
        )
        cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(briefs)").fetchall()
        }
        if "session_id" not in cols:
            conn.execute(
                "ALTER TABLE briefs ADD COLUMN session_id TEXT NOT NULL DEFAULT 'default'"
            )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_briefs_session_updated ON briefs(session_id, updated_at DESC)"
        )
        conn.commit()


def _row_to_brief(row: sqlite3.Row) -> ProjectBriefRecord:
    return ProjectBriefRecord.model_validate_json(row["payload_json"])


def list_briefs(
    search: Optional[str] = None,
    status: Optional[str] = None,
    date_filter: Optional[str] = None,
    db_path: Path = _DEFAULT_DB_PATH,
    *,
    session_id: str = DEFAULT_SESSION_ID,
) -> list[ProjectBriefRecord]:
    init_db(db_path)
    query_parts = ["SELECT payload_json FROM briefs WHERE session_id = ?"]
    params: list[str] = [session_id]

    if status and status != "All Statuses":
        query_parts.append("AND status = ?")
        params.append(status)

    if search and search.strip():
        like = f"%{search.strip().lower()}%"
        query_parts.append(
            "AND (LOWER(title) LIKE ? OR LOWER(subtitle) LIKE ? OR LOWER(domain) LIKE ?)"
        )
        params.extend([like, like, like])

    query_parts.append("ORDER BY updated_at DESC")

    with _get_connection(db_path) as conn:
        rows = conn.execute(" ".join(query_parts), params).fetchall()

    briefs = [_row_to_brief(r) for r in rows]

    if date_filter and date_filter != "all":
        now = datetime.now(timezone.utc)
        filtered: list[ProjectBriefRecord] = []
        for brief in briefs:
            try:
                created = datetime.fromisoformat(brief.createdAt.replace("Z", "+00:00"))
                if created.tzinfo is None:
                    created = created.replace(tzinfo=timezone.utc)
                age = now - created
                if date_filter == "7d" and age <= timedelta(days=7):
                    filtered.append(brief)
                elif date_filter == "30d" and age <= timedelta(days=30):
                    filtered.append(brief)
                elif date_filter == "older" and age > timedelta(days=30):
                    filtered.append(brief)
            except ValueError:
                filtered.append(brief)
        return filtered

    return briefs


def get_brief(
    brief_id: str,
    db_path: Path = _DEFAULT_DB_PATH,
    *,
    session_id: str = DEFAULT_SESSION_ID,
) -> Optional[ProjectBriefRecord]:
    init_db(db_path)
    with _get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT payload_json FROM briefs WHERE id = ? AND session_id = ?",
            (brief_id, session_id),
        ).fetchone()
    return _row_to_brief(row) if row else None


def upsert_brief(
    brief: ProjectBriefRecord,
    db_path: Path = _DEFAULT_DB_PATH,
    *,
    session_id: str = DEFAULT_SESSION_ID,
) -> ProjectBriefRecord:
    init_db(db_path)
    payload_json = json.dumps(brief.model_dump())
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO briefs (id, session_id, title, subtitle, domain, status, created_at, updated_at, payload_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                subtitle = excluded.subtitle,
                domain = excluded.domain,
                status = excluded.status,
                created_at = excluded.created_at,
                updated_at = excluded.updated_at,
                payload_json = excluded.payload_json
            WHERE briefs.session_id = excluded.session_id
            """,
            (
                brief.id,
                session_id,
                brief.title,
                brief.subtitle,
                brief.domain,
                brief.status,
                brief.createdAt,
                brief.updatedAt,
                payload_json,
            ),
        )
        conn.commit()
    return brief


def duplicate_brief(
    brief_id: str,
    db_path: Path = _DEFAULT_DB_PATH,
    *,
    session_id: str = DEFAULT_SESSION_ID,
) -> Optional[ProjectBriefRecord]:
    existing = get_brief(brief_id, db_path=db_path, session_id=session_id)
    if not existing:
        return None
    now_iso = datetime.now(timezone.utc).isoformat()
    new_id = f"brief-{uuid.uuid4().hex[:10]}"
    copy = existing.model_copy(
        update={
            "id": new_id,
            "title": f"{existing.title} (Copy)",
            "status": "Draft",
            "createdAt": now_iso,
            "updatedAt": now_iso,
        }
    )
    return upsert_brief(copy, db_path=db_path, session_id=session_id)


def delete_brief(
    brief_id: str,
    db_path: Path = _DEFAULT_DB_PATH,
    *,
    session_id: str = DEFAULT_SESSION_ID,
) -> bool:
    init_db(db_path)
    with _get_connection(db_path) as conn:
        cursor = conn.execute(
            "DELETE FROM briefs WHERE id = ? AND session_id = ?",
            (brief_id, session_id),
        )
        conn.commit()
        return cursor.rowcount > 0


def clear_briefs(
    db_path: Path = _DEFAULT_DB_PATH,
    *,
    session_id: str = DEFAULT_SESSION_ID,
) -> int:
    init_db(db_path)
    with _get_connection(db_path) as conn:
        cursor = conn.execute(
            "DELETE FROM briefs WHERE session_id = ?",
            (session_id,),
        )
        conn.commit()
        return cursor.rowcount
