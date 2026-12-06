export interface ModerationResult {
  flagged: boolean;
  reason: string;
  confidence: number;
  matchedTerm?: string;
}

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '!': 'i',
  '|': 'i',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  '5': 's',
  '$': 's',
  '7': 't',
  '+': 't',
  '8': 'b',
  '9': 'g',
  '*': '',
  '.': '',
  '-': '',
  '_': '',
};

const BLOCKED_TERMS = [
  'fuck',
  'fck',
  'fuk',
  'fucker',
  'fucking',
  'shit',
  'sht',
  'bitch',
  'btch',
  'asshole',
  'bastard',
  'dickhead',
  'cunt',
  'slut',
  'whore',
  'faggot',
  'nigger',
  'nigga',
  'retard',
  'kys',
  'kill yourself',
  'rape',
  'porn',
  'nude',
  'motherfucker',
  'chutiya',
  'madarchod',
  'bhenchod',
  'bhosdike',
  'harami',
];

export function normalizeForModeration(input: string): string {
  const lower = input.toLowerCase();
  let mapped = '';
  for (const ch of lower) {
    mapped += ch in LEET_MAP ? LEET_MAP[ch] : ch;
  }
  // Collapse spaced obfuscation like "f u c k" and repeated chars like "fuuuuck"
  const collapsedSpaces = mapped.replace(/\b([a-z])\s+(?=[a-z]\b)/g, '$1');
  const deduped = collapsedSpaces.replace(/(.)\1{2,}/g, '$1');
  return deduped;
}

export function classifyTextLocally(input: string): ModerationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { flagged: false, reason: 'clean', confidence: 0 };
  }

  const normalized = normalizeForModeration(trimmed);
  const compact = normalized.replace(/[^a-z0-9\s]/g, ' ');
  const noSpaces = normalized.replace(/[^a-z]/g, '');

  for (const term of BLOCKED_TERMS) {
    const cleanTerm = term.replace(/\s+/g, '');
    const wordRegex = new RegExp(`\\b${term.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (wordRegex.test(compact) || noSpaces.includes(cleanTerm)) {
      return {
        flagged: true,
        reason: 'Abusive, profane, or harassing language detected by AI guard',
        confidence: 0.98,
        matchedTerm: term,
      };
    }
  }

  return { flagged: false, reason: 'clean', confidence: 0 };
}

export async function moderateContent(text: string): Promise<ModerationResult> {
  // Tier 1: Instant zero-latency local classifier
  const local = classifyTextLocally(text);
  if (local.flagged) {
    return local;
  }

  // Tier 2: Optional Gemini contextual guard via /api/moderate
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (res.ok) {
        const data = (await res.json()) as ModerationResult;
        if (data.flagged) return data;
      }
    } catch {
      // Fail open on network hiccup after Tier 1 passed
    }
  }

  return { flagged: false, reason: 'clean', confidence: 0 };
}
