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
};

// Used both to hide a word ("f.u.c.k") and as ordinary punctuation ("shit...now").
const SEPARATORS = new Set(['*', '.', '-', '_']);

// No ordinary word contains these, so they also match inside a longer word ("fucking").
const BLOCKED_STEMS = [
  'fuck',
  'fck',
  'motherfuk',
  'bitch',
  'chutiya',
  'madarchod',
  'bhenchod',
  'bhosdike',
];

// These must be the whole word, because they hide inside ordinary ones: "grape",
// "skyscraper", "Kshitij", "retardant". Add new forms (plurals and so on) here.
const BLOCKED_WORDS = new Set([
  'fuk',
  'fuks',
  'fuked',
  'fuking',
  'sht',
  'shit',
  'shits',
  'shitty',
  'shitting',
  'shitter',
  'shittier',
  'shittiest',
  'shitless',
  'shitface',
  'shitfaced',
  'shite',
  'shithead',
  'shitheads',
  'shithole',
  'shitholes',
  'shithouse',
  'shitshow',
  'shitload',
  'bullshit',
  'bullshits',
  'bullshitted',
  'bullshitter',
  'bullshitting',
  'apeshit',
  'chickenshit',
  'dumbshit',
  'horseshit',
  'dipshit',
  'dipshits',
  'asshole',
  'assholes',
  'bastard',
  'bastards',
  'dickhead',
  'dickheads',
  'cunt',
  'cunts',
  'cunty',
  'cunting',
  'slut',
  'sluts',
  'slutty',
  'whore',
  'whores',
  'faggot',
  'faggots',
  'nigger',
  'niggers',
  'nigga',
  'niggas',
  'retard',
  'retards',
  'retarded',
  'kys',
  'killyourself',
  'rape',
  'raped',
  'rapes',
  'raping',
  'rapist',
  'rapists',
  'porn',
  'porno',
  'pornhub',
  'nude',
  'nudes',
  'harami',
  'haramis',
]);

const BLOCKED_PHRASES = /\bkill yourself\b/;

export function normalizeForModeration(input: string, separator: '' | ' ' = ''): string {
  // A "!" that ends a word is punctuation ("shit!"), not a stand-in for "i" ("b!tch").
  const lower = input.toLowerCase().replace(/[!|]+(?![!|a-z0-9])/g, ' ');
  let mapped = '';
  for (const ch of lower) {
    mapped += SEPARATORS.has(ch) ? separator : (LEET_MAP[ch] ?? ch);
  }
  // Collapse spaced obfuscation like "f u c k" and repeated chars like "fuuuuck"
  const collapsedSpaces = mapped.replace(/\b([a-z])\s+(?=[a-z]\b)/g, '$1');
  const deduped = collapsedSpaces.replace(/(.)\1{2,}/g, '$1');
  return deduped;
}

function findBlockedTerm(normalized: string): string | undefined {
  const words = normalized.split(/[^a-z0-9]+/).filter(Boolean);
  const phrase = BLOCKED_PHRASES.exec(words.join(' '))?.[0];
  if (phrase) return phrase;

  for (const word of words) {
    if (BLOCKED_WORDS.has(word)) return word;
    const stem = BLOCKED_STEMS.find((s) => word.includes(s));
    if (stem) return stem;
  }
  return undefined;
}

export function classifyTextLocally(input: string): ModerationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { flagged: false, reason: 'clean', confidence: 0 };
  }

  // Words are never joined across real spaces: "finish the" contains "sht".
  const readings = [
    normalizeForModeration(trimmed, ''), // separators hide a word: "f.u.c.k"
    normalizeForModeration(trimmed, ' '), // separators end a word: "shit...now"
    // "what a s h i t": without dropping the "a", the letters collapse to "ashit".
    normalizeForModeration(trimmed.replace(/\b[ai] (?=[a-z]\b)/i, ''), ' '),
  ];
  const matchedTerm = readings.map(findBlockedTerm).find(Boolean);

  if (matchedTerm) {
    return {
      flagged: true,
      reason: 'Abusive, profane, or harassing language detected by AI guard',
      confidence: 0.98,
      matchedTerm,
    };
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
