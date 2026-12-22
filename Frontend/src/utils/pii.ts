export interface PiiReplacement {
  placeholder: string;
  original: string;
  start: number;
  end: number;
}

export interface MaskedPiiResult {
  maskedText: string;
  replacements: PiiReplacement[];
}

const PII_PATTERNS: { type: string; regex: RegExp }[] = [
  {
    type: "EMAIL",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    type: "URL",
    regex: /\bhttps?:\/\/[^\s<>()]+/gi,
  },
  {
    type: "PHONE",
    regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{5}[\s.-]?\d{5}|\d{10})\b/g,
  },
  {
    type: "HANDLE",
    regex: /(?<![A-Za-z0-9._%+-])@[A-Za-z0-9_]{2,30}\b/g,
  },
];

export function maskPiiWithMap(text: string): MaskedPiiResult {
  const matches: { start: number; end: number; type: string; original: string }[] =
    [];

  PII_PATTERNS.forEach(({ type, regex }) => {
    const re = new RegExp(regex.source, regex.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      const overlaps = matches.some(
        (existing) => start < existing.end && end > existing.start
      );
      if (!overlaps) {
        matches.push({ start, end, type, original: m[0] });
      }
    }
  });

  matches.sort((a, b) => a.start - b.start);

  const counters: Record<string, number> = {};
  const replacements: PiiReplacement[] = [];
  let cursor = 0;
  let masked = "";

  matches.forEach((m) => {
    counters[m.type] = (counters[m.type] ?? 0) + 1;
    const placeholder = `[${m.type}_${counters[m.type]}]`;
    masked += text.slice(cursor, m.start) + placeholder;
    replacements.push({
      placeholder,
      original: m.original,
      start: m.start,
      end: m.end,
    });
    cursor = m.end;
  });

  masked += text.slice(cursor);
  return { maskedText: masked, replacements };
}

export function unmaskText(
  text: string,
  replacements: PiiReplacement[]
): string {
  let result = text;
  replacements.forEach(({ placeholder, original }) => {
    result = result.split(placeholder).join(original);
  });
  return result;
}
