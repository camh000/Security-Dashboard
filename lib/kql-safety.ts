const FORBIDDEN = /(^|\s)(\.set|\.append|\.create|\.drop|\.alter|\.ingest|\.export|external_table)\b/i;
const HAS_LIMIT = /\b(take|limit)\s+\d+/i;

export type KqlValidation =
  | { ok: true; query: string }
  | { ok: false; reason: string };

export function validateKql(rawQuery: string, opts?: { defaultCap?: number }): KqlValidation {
  const trimmed = rawQuery.trim();
  if (!trimmed) return { ok: false, reason: "Query is empty." };
  if (trimmed.length > 16_384) return { ok: false, reason: "Query exceeds 16 KB." };
  if (FORBIDDEN.test(trimmed)) {
    return {
      ok: false,
      reason: "Control commands (.set/.create/.drop/.alter/.ingest/.export) are not allowed.",
    };
  }
  const cap = opts?.defaultCap ?? 5000;
  const query = HAS_LIMIT.test(trimmed) ? trimmed : `${trimmed}\n| take ${cap}`;
  return { ok: true, query };
}
