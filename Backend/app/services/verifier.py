import re
from typing import Optional
from app.schemas.brief import (
    GeminiAnalysisOutput,
    RequirementItem,
    VerificationSummary,
)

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


def find_verbatim_quote(quote: Optional[str], original_message: str) -> Optional[str]:
    """Return the exact substring from original_message if quote is grounded, else None."""
    if not quote:
        return None

    candidate = quote.strip().strip('"').strip("'").strip()
    if len(candidate) < 3:
        return None
    # Prevent trivial 3-5 char single words (e.g. "app", "web") from verifying
    # a Confirmed requirement when the original client message is multi-word.
    if (
        len(original_message.split()) > 2
        and len(candidate.split()) == 1
        and len(candidate) < 6
    ):
        return None

    # 1. Exact substring match
    pos = original_message.find(candidate)
    if pos != -1:
        return original_message[pos : pos + len(candidate)]

    # 2. Case-insensitive exact substring match
    lower_orig = original_message.lower()
    pos = lower_orig.find(candidate.lower())
    if pos != -1:
        return original_message[pos : pos + len(candidate)]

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
        # Expand end_orig if trailing punctuation/chars were part of multi-char token
        return original_message[start_orig:end_orig].strip()

    # 4. Strip trailing ellipsis if model truncated a quote
    stripped = re.sub(r"\.{3,}$", "", candidate).strip()
    if stripped and stripped != candidate and len(stripped) >= 6:
        return find_verbatim_quote(stripped, original_message)

    return None


def verify_analysis(
    analysis: GeminiAnalysisOutput,
    original_message: str,
) -> tuple[GeminiAnalysisOutput, VerificationSummary]:
    """Verify every source quote against original_message and downgrade ungrounded Confirmed claims."""
    verified_quotes = 0
    downgraded = 0
    stripped_quotes = 0

    verified_requirements: list[RequirementItem] = []

    for idx, req in enumerate(analysis.requirements, start=1):
        req_id = req.id.strip() if req.id.strip() else f"req-{idx}"
        matched_quote = find_verbatim_quote(req.source_quote, original_message)

        if req.classification == "Confirmed":
            if matched_quote:
                verified_quotes += 1
                verified_requirements.append(
                    req.model_copy(
                        update={"id": req_id, "source_quote": matched_quote}
                    )
                )
            else:
                downgraded += 1
                if req.source_quote:
                    stripped_quotes += 1
                note = (
                    " [Verification: Downgraded from Confirmed to Unverified because "
                    "no verbatim supporting quote was found in the original message.]"
                )
                verified_requirements.append(
                    req.model_copy(
                        update={
                            "id": req_id,
                            "classification": "Unverified",
                            "source_quote": None,
                            "explanation": f"{req.explanation.rstrip()}{note}",
                        }
                    )
                )
        elif req.classification == "Missing":
            if req.source_quote:
                stripped_quotes += 1
            verified_requirements.append(
                req.model_copy(update={"id": req_id, "source_quote": None})
            )
        elif req.classification == "Unclear":
            if matched_quote:
                verified_quotes += 1
            elif req.source_quote:
                stripped_quotes += 1
            verified_requirements.append(
                req.model_copy(update={"id": req_id, "source_quote": matched_quote})
            )
        else:  # Unverified
            if req.source_quote and not matched_quote:
                stripped_quotes += 1
            elif matched_quote:
                verified_quotes += 1
            verified_requirements.append(
                req.model_copy(update={"id": req_id, "source_quote": matched_quote})
            )

    # Ensure unique sequential fallback IDs if needed and default deliverables completed=False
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

    verified_output = analysis.model_copy(
        update={
            "requirements": verified_requirements,
            "deliverables": deliverables,
            "clarification_questions": questions,
            "scope_ledger": scope_ledger,
        }
    )
    summary = VerificationSummary(
        verified_quotes=verified_quotes,
        downgraded_to_unverified=downgraded,
        stripped_unverified_quotes=stripped_quotes,
    )
    return verified_output, summary
