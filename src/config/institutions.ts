/**
 * Colleges and universities students can pick from.
 *
 * This list holds names only, so students can find their campus quickly. StudySquad has no
 * partnership with, and no endorsement from, any institution here. Anyone can add their college:
 * add an entry below, or choose "My college isn't listed" in the app.
 *
 * Source: the institutions' own public names. Last edited Dec 2026.
 */

export interface Institution {
  id: string;
  name: string;
  /** Short name students use, if any. */
  short?: string;
  city: string;
  country: string;
}

export const INSTITUTIONS: Institution[] = [
  { id: 'srm-ktr', name: 'SRM Institute of Science and Technology, Kattankulathur', short: 'SRM KTR', city: 'Chennai', country: 'India' },
  { id: 'srm-ramapuram', name: 'SRM Institute of Science and Technology, Ramapuram', short: 'SRM Ramapuram', city: 'Chennai', country: 'India' },
  { id: 'iit-madras', name: 'Indian Institute of Technology Madras', short: 'IIT Madras', city: 'Chennai', country: 'India' },
  { id: 'iit-bombay', name: 'Indian Institute of Technology Bombay', short: 'IIT Bombay', city: 'Mumbai', country: 'India' },
  { id: 'iit-delhi', name: 'Indian Institute of Technology Delhi', short: 'IIT Delhi', city: 'New Delhi', country: 'India' },
  { id: 'iit-kharagpur', name: 'Indian Institute of Technology Kharagpur', short: 'IIT Kharagpur', city: 'Kharagpur', country: 'India' },
  { id: 'iisc', name: 'Indian Institute of Science', short: 'IISc', city: 'Bengaluru', country: 'India' },
  { id: 'nit-trichy', name: 'National Institute of Technology Tiruchirappalli', short: 'NIT Trichy', city: 'Tiruchirappalli', country: 'India' },
  { id: 'anna-university', name: 'Anna University', city: 'Chennai', country: 'India' },
  { id: 'ceg', name: 'College of Engineering, Guindy', short: 'CEG', city: 'Chennai', country: 'India' },
  { id: 'vit-vellore', name: 'Vellore Institute of Technology, Vellore', short: 'VIT Vellore', city: 'Vellore', country: 'India' },
  { id: 'vit-chennai', name: 'Vellore Institute of Technology, Chennai', short: 'VIT Chennai', city: 'Chennai', country: 'India' },
  { id: 'sathyabama', name: 'Sathyabama Institute of Science and Technology', short: 'Sathyabama', city: 'Chennai', country: 'India' },
  { id: 'ssn', name: 'Sri Sivasubramaniya Nadar College of Engineering', short: 'SSN', city: 'Chennai', country: 'India' },
  { id: 'psg-tech', name: 'PSG College of Technology', short: 'PSG Tech', city: 'Coimbatore', country: 'India' },
  { id: 'amrita-coimbatore', name: 'Amrita Vishwa Vidyapeetham, Coimbatore', short: 'Amrita', city: 'Coimbatore', country: 'India' },
  { id: 'manipal', name: 'Manipal Institute of Technology', short: 'MIT Manipal', city: 'Manipal', country: 'India' },
  { id: 'bits-pilani', name: 'Birla Institute of Technology and Science, Pilani', short: 'BITS Pilani', city: 'Pilani', country: 'India' },
  { id: 'du', name: 'University of Delhi', short: 'DU', city: 'New Delhi', country: 'India' },
  { id: 'mumbai-university', name: 'University of Mumbai', city: 'Mumbai', country: 'India' },
  { id: 'jadavpur', name: 'Jadavpur University', city: 'Kolkata', country: 'India' },
  { id: 'loyola-chennai', name: 'Loyola College', city: 'Chennai', country: 'India' },
  { id: 'christ-bengaluru', name: 'Christ University', city: 'Bengaluru', country: 'India' },
  { id: 'nus', name: 'National University of Singapore', short: 'NUS', city: 'Singapore', country: 'Singapore' },
  { id: 'toronto', name: 'University of Toronto', short: 'U of T', city: 'Toronto', country: 'Canada' },
  { id: 'ucl', name: 'University College London', short: 'UCL', city: 'London', country: 'United Kingdom' },
  { id: 'melbourne', name: 'University of Melbourne', city: 'Melbourne', country: 'Australia' },
  { id: 'mit', name: 'Massachusetts Institute of Technology', short: 'MIT', city: 'Cambridge, MA', country: 'United States' },
];

export const PROGRAMS = [
  'B.Tech / B.E. Computer Science',
  'B.Tech / B.E. Electronics and Communication',
  'B.Tech / B.E. Electrical and Electronics',
  'B.Tech / B.E. Mechanical',
  'B.Tech / B.E. Civil',
  'B.Tech / B.E. Biotechnology',
  'B.Tech / B.E. Information Technology',
  'B.Tech / B.E. Artificial Intelligence and Data Science',
  'B.Sc. (any subject)',
  'BCA',
  'B.Com',
  'BBA',
  'B.A. (any subject)',
  'MBBS',
  'M.Tech / M.E.',
  'M.Sc.',
  'MCA',
  'MBA',
  'Other',
] as const;

export const STUDY_YEARS = [1, 2, 3, 4, 5] as const;

function normalize(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

/** Finds institutions by name, short name or city. Short-name and prefix matches come first. */
export function searchInstitutions(query: string, list: Institution[] = INSTITUTIONS, limit = 8): Institution[] {
  const q = normalize(query.trim());
  if (!q) return list.slice(0, limit);
  const words = q.split(/\s+/);
  const scored: { inst: Institution; score: number }[] = [];
  for (const inst of list) {
    const name = normalize(inst.name);
    const short = normalize(inst.short ?? '');
    const hay = `${name} ${short} ${normalize(inst.city)} ${normalize(inst.country)}`;
    if (!words.every((w) => hay.includes(w))) continue;
    let score = 1;
    if (short && short.startsWith(q)) score += 6;
    if (name.startsWith(q)) score += 4;
    if (short === q) score += 10;
    scored.push({ inst, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.inst.name.localeCompare(b.inst.name))
    .slice(0, limit)
    .map((s) => s.inst);
}
