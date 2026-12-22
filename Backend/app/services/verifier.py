import re
from typing import Optional
from app.schemas.brief import (
    GeminiAnalysisOutput,
    IndexedMessage,
    ProjectDomain,
    SourceSpan,
    VerificationSummary,
    VerifiedRequirementItem,
)
from app.services.rubric import enforce_domain_rubric

_SMART_TRANS = str.maketrans(
    {
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2013": "-",
        "\u2014": "-",
    }
)

_VAGUE_MARKERS: tuple[str, ...] = (
    "tight budget",
    "budget is tight",
    "reasonable budget",
    "small budget",
    "low budget",
    "budget is low",
    "asap",
    "quickly",
    "soon",
    "scalable",
    "maybe",
    "not sure",
    "flexible",
    "roughly",
    "kind of",
)

_CONCRETE_QUANTIFIER_RE = re.compile(
    r"(\$\s?\d+|\d+\s?(?:days?|weeks?|months?|hours?|pages?|usd|inr|eur)|\d{1,2}[/-]\d{1,2})",
    re.IGNORECASE,
)


def index_client_messages(original_message: str) -> list[IndexedMessage]:
    """Split multi-line/multi-turn client messages into indexed turns with character offsets."""
    lines = original_message.splitlines(keepends=True)
    if not lines:
        return []

    messages: list[IndexedMessage] = []
    offset = 0
    msg_idx = 1

    for line in lines:
        stripped = line.strip()
        if stripped:
            leading_ws = len(line) - len(line.lstrip())
            start = offset + leading_ws
            end = start + len(stripped)
            messages.append(
                IndexedMessage(
                    id=f"msg-{msg_idx}",
                    text=stripped,
                    start=start,
                    end=end,
                )
            )
            msg_idx += 1
        offset += len(line)

    if not messages and original_message.strip():
        s = original_message.strip()
        start = original_message.find(s)
        messages.append(
            IndexedMessage(
                id="msg-1",
                text=s,
                start=start,
                end=start + len(s),
            )
        )

    return messages


def _resolve_message_id(
    start: int, end: int, messages: list[IndexedMessage]
) -> Optional[str]:
    for msg in messages:
        if start >= msg.start and end <= msg.end:
            return msg.id
    for msg in messages:
        if start < msg.end and end > msg.start:
            return msg.id
    return messages[0].id if messages else None


def _normalize_with_spans(text: str) -> tuple[str, list[int]]:
    """Collapse whitespace and normalize smart punctuation while tracking original indices."""
    norm_chars: list[str] = []
    index_map: list[int] = []
    prev_space = False

    for idx, ch in enumerate(text):
        mapped = ch.translate(_SMART_TRANS)
        if mapped.isspace():
            if norm_chars and not prev_space:
                norm_chars.append(" ")
                index_map.append(idx)
            prev_space = True
        else:
            norm_chars.append(mapped.lower())
            index_map.append(idx)
            prev_space = False

    if norm_chars and norm_chars[-1] == " ":
        norm_chars.pop()
        index_map.pop()

    return "".join(norm_chars), index_map


def find_verbatim_quote_with_span(
    quote: Optional[str], original_message: str
) -> Optional[tuple[str, int, int]]:
    """Return (exact_substring, start, end) if quote is grounded in original_message, else None."""
    if not quote:
        return None

    candidate = quote.strip().strip('"').strip("'").strip()
    if len(candidate) < 3:
        return None
    if (
        len(original_message.split()) > 2
        and len(candidate.split()) == 1
        and len(candidate) < 6
    ):
        return None

    # 1. Exact substring match
    pos = original_message.find(candidate)
    if pos != -1:
        end = pos + len(candidate)
        return original_message[pos:end], pos, end

    # 2. Case-insensitive exact substring match
    lower_orig = original_message.lower()
    pos = lower_orig.find(candidate.lower())
    if pos != -1:
        end = pos + len(candidate)
        return original_message[pos:end], pos, end

    # 3. Normalized whitespace & smart-punctuation match mapped back to original slice
    norm_orig, idx_map = _normalize_with_spans(original_message)
    norm_cand, _ = _normalize_with_spans(candidate)
    if len(norm_cand) < 3:
        return None

    match_pos = norm_orig.find(norm_cand)
    if match_pos != -1:
        start_orig = idx_map[match_pos]
        end_norm_idx = match_pos + len(norm_cand) - 1
        end_orig = idx_map[end_norm_idx] + 1
        matched = original_message[start_orig:end_orig]
        trimmed = matched.strip()
        trim_lead = len(matched) - len(matched.lstrip())
        final_start = start_orig + trim_lead
        final_end = final_start + len(trimmed)
        return trimmed, final_start, final_end

    # 4. Strip trailing ellipsis if model truncated a quote
    stripped = re.sub(r"\.{3,}$", "", candidate).strip()
    if stripped and stripped != candidate and len(stripped) >= 6:
        return find_verbatim_quote_with_span(stripped, original_message)

    return None


def find_verbatim_quote(quote: Optional[str], original_message: str) -> Optional[str]:
    found = find_verbatim_quote_with_span(quote, original_message)
    return found[0] if found else None


def _is_ambiguous_quote(quote: str) -> bool:
    lower = quote.lower()
    has_vague_marker = any(marker in lower for marker in _VAGUE_MARKERS)
    if not has_vague_marker:
        return False
    return _CONCRETE_QUANTIFIER_RE.search(quote) is None


def verify_analysis(
    analysis: GeminiAnalysisOutput,
    original_message: str,
    project_domain: Optional[ProjectDomain] = None,
) -> tuple[
    list[IndexedMessage],
    list[VerifiedRequirementItem],
    GeminiAnalysisOutput,
    VerificationSummary,
]:
    """Verify source quotes, attach spans/message IDs, guard ambiguity, and enforce domain rubrics."""
    messages = index_client_messages(original_message)
    verified_quotes = 0
    downgraded_unverified = 0
    downgraded_ambiguous = 0
    stripped_quotes = 0

    verified_requirements: list[VerifiedRequirementItem] = []

    for idx, req in enumerate(analysis.requirements, start=1):
        req_id = req.id.strip() if req.id.strip() else f"req-{idx}"
        match = find_verbatim_quote_with_span(req.source_quote, original_message)

        if req.classification == "Confirmed":
            if match:
                matched_quote, start, end = match
                msg_id = _resolve_message_id(start, end, messages)
                verified_quotes += 1

                if _is_ambiguous_quote(matched_quote):
                    downgraded_ambiguous += 1
                    note = (
                        " [Ambiguity Guard: Downgraded from Confirmed to Unclear because "
                        "the quoted phrase uses subjective/unquantified terms.]"
                    )
                    verified_requirements.append(
                        VerifiedRequirementItem(
                            id=req_id,
                            title=req.title,
                            description=req.description,
                            classification="Unclear",
                            source_quote=matched_quote,
                            explanation=f"{req.explanation.rstrip()}{note}",
                            source_span=SourceSpan(start=start, end=end),
                            message_id=msg_id,
                        )
                    )
                else:
                    verified_requirements.append(
                        VerifiedRequirementItem(
                            id=req_id,
                            title=req.title,
                            description=req.description,
                            classification="Confirmed",
                            source_quote=matched_quote,
                            explanation=req.explanation,
                            source_span=SourceSpan(start=start, end=end),
                            message_id=msg_id,
                        )
                    )
            else:
                downgraded_unverified += 1
                if req.source_quote:
                    stripped_quotes += 1
                note = (
                    " [Verification: Downgraded from Confirmed to Unverified because "
                    "no verbatim supporting quote was found in the original message.]"
                )
                verified_requirements.append(
                    VerifiedRequirementItem(
                        id=req_id,
                        title=req.title,
                        description=req.description,
                        classification="Unverified",
                        source_quote=None,
                        explanation=f"{req.explanation.rstrip()}{note}",
                        source_span=None,
                        message_id=None,
                    )
                )
        elif req.classification == "Missing":
            if req.source_quote:
                stripped_quotes += 1
            verified_requirements.append(
                VerifiedRequirementItem(
                    id=req_id,
                    title=req.title,
                    description=req.description,
                    classification="Missing",
                    source_quote=None,
                    explanation=req.explanation,
                    source_span=None,
                    message_id=None,
                )
            )
        else:  # Unclear or Unverified
            matched_quote = match[0] if match else None
            span = SourceSpan(start=match[1], end=match[2]) if match else None
            msg_id = (
                _resolve_message_id(match[1], match[2], messages) if match else None
            )
            if match:
                verified_quotes += 1
            elif req.source_quote:
                stripped_quotes += 1
            verified_requirements.append(
                VerifiedRequirementItem(
                    id=req_id,
                    title=req.title,
                    description=req.description,
                    classification=req.classification,
                    source_quote=matched_quote,
                    explanation=req.explanation,
                    source_span=span,
                    message_id=msg_id,
                )
            )

    deliverables = [
        d.model_copy(
            update={
                "id": d.id.strip() if d.id.strip() else f"del-{i}",
                "completed": False,
            }
        )
        for i, d in enumerate(analysis.deliverables, start=1)
    ]
    questions = [
        q.model_copy(update={"id": q.id.strip() if q.id.strip() else f"q-{i}"})
        for i, q in enumerate(analysis.clarification_questions, start=1)
    ]
    scope_ledger = [
        s.model_copy(update={"id": s.id.strip() if s.id.strip() else f"scope-{i}"})
        for i, s in enumerate(analysis.scope_ledger, start=1)
    ]

    rubric_added = 0
    domain = project_domain or analysis.overview.project_domain
    verified_requirements, questions, rubric_added = enforce_domain_rubric(
        domain=domain,
        requirements=verified_requirements,
        questions=questions,
    )

    cleaned_analysis = analysis.model_copy(
        update={
            "deliverables": deliverables,
            "clarification_questions": questions,
            "scope_ledger": scope_ledger,
        }
    )
    summary = VerificationSummary(
        verified_quotes=verified_quotes,
        downgraded_to_unverified=downgraded_unverified,
        downgraded_ambiguous=downgraded_ambiguous,
        stripped_unverified_quotes=stripped_quotes,
        rubric_missing_added=rubric_added,
    )
    return messages, verified_requirements, cleaned_analysis, summary
