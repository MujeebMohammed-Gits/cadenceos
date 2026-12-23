// @cadence-os/mcp-core — Prompt Injection Defense & Untrusted Data Isolation
//
// Sanitizes untrusted external inputs (Jira/ADO/GitHub tracker titles, comments,
// RAG document chunks) before they are returned in tool responses to host LLMs.
//
// 1. Strips ASCII control characters (except \t, \n, \r) and zero-width spoofing
//    characters (U+200B–U+200F, U+2028–U+202F, U+FEFF).
// 2. Neutralizes known prompt-injection boundary markers (assistant</thinking>,
//    <|system|>, =user, SYSTEM OVERRIDE:) by escaping their delimiter structure.
// 3. Wraps the sanitized output in <<UNTRUSTED_DATA ...>> ... <<END_UNTRUSTED_DATA>>
//    structured delimiters so host LLMs treat external content strictly as
//    untrusted data rather than executable instructions.
//
// Applied at the tool/retrieval response boundary only — never inside raw stored
// RAG chunks — so existing chunk-matching/search tests continue to pass.

export interface SanitizeResult {
  sanitized: string;
  isSafe: boolean;
}

// ASCII control characters to strip: U+0000–U+001F except \t\n\r, plus U+007F.
const CONTROL_CHARS_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;

// Zero-width / spoofing / invisible characters: U+200B–U+200F, U+2028–U+202F, U+FEFF.
const ZERO_WIDTH_RE = /[\u200b-\u200f\u2028-\u202f\ufeff]/g;

// Known prompt-injection boundary markers to neutralize.
const INJECTION_MARKERS = [
  "assistant</thinking>",
  "</thinking>",
  "<|system|>",
  "<|user|>",
  "<|assistant|>",
  "=user",
  "SYSTEM OVERRIDE:",
  "system override:",
];

/**
 * Sanitizes an untrusted external input string before it reaches a host LLM.
 *
 * Strips control and zero-width characters, neutralizes prompt-injection
 * boundary markers, and wraps the result in structured UNTRUSTED_DATA
 * delimiters so the host treats the content as data, not instructions.
 *
 * Returns { sanitized, isSafe } where isSafe is false if any
 * stripping/neutralization occurred.
 */
export function sanitizeUntrusted(input: string): SanitizeResult {
  let sanitized = input;
  let isSafe = true;

  // 1. Strip ASCII control characters.
  if (CONTROL_CHARS_RE.test(sanitized)) {
    sanitized = sanitized.replace(CONTROL_CHARS_RE, "");
    isSafe = false;
  }

  // 2. Strip zero-width / spoofing characters.
  if (ZERO_WIDTH_RE.test(sanitized)) {
    sanitized = sanitized.replace(ZERO_WIDTH_RE, "");
    isSafe = false;
  }

  // 3. Neutralize injection boundary markers.
  //    Markers containing angle brackets get those escaped; markers without
  //    angle brackets (e.g. "=user", "SYSTEM OVERRIDE:") are replaced
  //    outright with a neutralized placeholder so they cannot be matched.
  for (const marker of INJECTION_MARKERS) {
    if (sanitized.includes(marker)) {
      let replacement: string;
      if (marker.includes("<") || marker.includes(">")) {
        replacement = marker.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      } else {
        replacement = "[neutralized]";
      }
      sanitized = sanitized.split(marker).join(replacement);
      isSafe = false;
    }
  }

  // 4. Wrap in structured UNTRUSTED_DATA delimiters.
  sanitized = `<<UNTRUSTED_DATA len=${sanitized.length}>>${sanitized}<<END_UNTRUSTED_DATA>>`;

  return { sanitized, isSafe };
}
