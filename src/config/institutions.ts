/**
 * Colleges and universities students can pick from.
 *
 * Colleges and universities across India, any year and any programme. This list holds names only,
 * so students can find their campus quickly. StudySquad has no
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
  { id: 'srm-vadapalani', name: 'SRM Institute of Science and Technology, Vadapalani', short: 'SRM Vadapalani', city: 'Chennai', country: 'India' },
  { id: 'srm-ncr', name: 'SRM Institute of Science and Technology, Delhi-NCR Campus', short: 'SRM NCR', city: 'Ghaziabad', country: 'India' },
  { id: 'srm-ap', name: 'SRM University, AP', short: 'SRM AP', city: 'Amaravati', country: 'India' },
  { id: 'iit-madras', name: 'Indian Institute of Technology Madras', short: 'IIT Madras', city: 'Chennai', country: 'India' },
  { id: 'iit-bombay', name: 'Indian Institute of Technology Bombay', short: 'IIT Bombay', city: 'Mumbai', country: 'India' },
  { id: 'iit-delhi', name: 'Indian Institute of Technology Delhi', short: 'IIT Delhi', city: 'New Delhi', country: 'India' },
  { id: 'iit-kanpur', name: 'Indian Institute of Technology Kanpur', short: 'IIT Kanpur', city: 'Kanpur', country: 'India' },
  { id: 'iit-kharagpur', name: 'Indian Institute of Technology Kharagpur', short: 'IIT Kharagpur', city: 'Kharagpur', country: 'India' },
  { id: 'iit-roorkee', name: 'Indian Institute of Technology Roorkee', short: 'IIT Roorkee', city: 'Roorkee', country: 'India' },
  { id: 'iit-guwahati', name: 'Indian Institute of Technology Guwahati', short: 'IIT Guwahati', city: 'Guwahati', country: 'India' },
  { id: 'iit-hyderabad', name: 'Indian Institute of Technology Hyderabad', short: 'IIT Hyderabad', city: 'Hyderabad', country: 'India' },
  { id: 'iit-bhu', name: 'Indian Institute of Technology (BHU) Varanasi', short: 'IIT BHU', city: 'Varanasi', country: 'India' },
  { id: 'iit-ism', name: 'Indian Institute of Technology (Indian School of Mines) Dhanbad', short: 'IIT ISM Dhanbad', city: 'Dhanbad', country: 'India' },
  { id: 'iit-indore', name: 'Indian Institute of Technology Indore', short: 'IIT Indore', city: 'Indore', country: 'India' },
  { id: 'iit-gandhinagar', name: 'Indian Institute of Technology Gandhinagar', short: 'IIT Gandhinagar', city: 'Gandhinagar', country: 'India' },
  { id: 'iit-palakkad', name: 'Indian Institute of Technology Palakkad', short: 'IIT Palakkad', city: 'Palakkad', country: 'India' },
  { id: 'iit-tirupati', name: 'Indian Institute of Technology Tirupati', short: 'IIT Tirupati', city: 'Tirupati', country: 'India' },
  { id: 'iisc', name: 'Indian Institute of Science', short: 'IISc', city: 'Bengaluru', country: 'India' },
  { id: 'iiser-pune', name: 'Indian Institute of Science Education and Research Pune', short: 'IISER Pune', city: 'Pune', country: 'India' },
  { id: 'nit-trichy', name: 'National Institute of Technology Tiruchirappalli', short: 'NIT Trichy', city: 'Tiruchirappalli', country: 'India' },
  { id: 'nitk', name: 'National Institute of Technology Karnataka, Surathkal', short: 'NITK Surathkal', city: 'Mangaluru', country: 'India' },
  { id: 'nit-warangal', name: 'National Institute of Technology Warangal', short: 'NIT Warangal', city: 'Warangal', country: 'India' },
  { id: 'nit-calicut', name: 'National Institute of Technology Calicut', short: 'NIT Calicut', city: 'Kozhikode', country: 'India' },
  { id: 'nit-rourkela', name: 'National Institute of Technology Rourkela', short: 'NIT Rourkela', city: 'Rourkela', country: 'India' },
  { id: 'nit-puducherry', name: 'National Institute of Technology Puducherry', short: 'NIT Puducherry', city: 'Karaikal', country: 'India' },
  { id: 'mnnit', name: 'Motilal Nehru National Institute of Technology Allahabad', short: 'MNNIT', city: 'Prayagraj', country: 'India' },
  { id: 'vnit', name: 'Visvesvaraya National Institute of Technology', short: 'VNIT Nagpur', city: 'Nagpur', country: 'India' },
  { id: 'iiit-hyderabad', name: 'International Institute of Information Technology, Hyderabad', short: 'IIIT Hyderabad', city: 'Hyderabad', country: 'India' },
  { id: 'iiit-bangalore', name: 'International Institute of Information Technology Bangalore', short: 'IIIT Bangalore', city: 'Bengaluru', country: 'India' },
  { id: 'iiit-delhi', name: 'Indraprastha Institute of Information Technology Delhi', short: 'IIIT Delhi', city: 'New Delhi', country: 'India' },
  { id: 'iiitdm-kancheepuram', name: 'Indian Institute of Information Technology, Design and Manufacturing, Kancheepuram', short: 'IIITDM Kancheepuram', city: 'Chennai', country: 'India' },
  { id: 'bits-pilani', name: 'Birla Institute of Technology and Science, Pilani', short: 'BITS Pilani', city: 'Pilani', country: 'India' },
  { id: 'bits-goa', name: 'Birla Institute of Technology and Science, Pilani, K K Birla Goa Campus', short: 'BITS Goa', city: 'Goa', country: 'India' },
  { id: 'bits-hyderabad', name: 'Birla Institute of Technology and Science, Pilani, Hyderabad Campus', short: 'BITS Hyderabad', city: 'Hyderabad', country: 'India' },
  { id: 'anna-university', name: 'Anna University', city: 'Chennai', country: 'India' },
  { id: 'ceg', name: 'College of Engineering, Guindy', short: 'CEG', city: 'Chennai', country: 'India' },
  { id: 'mit-chennai', name: 'Madras Institute of Technology', short: 'MIT Chennai', city: 'Chennai', country: 'India' },
  { id: 'vit-vellore', name: 'Vellore Institute of Technology, Vellore', short: 'VIT Vellore', city: 'Vellore', country: 'India' },
  { id: 'vit-chennai', name: 'Vellore Institute of Technology, Chennai', short: 'VIT Chennai', city: 'Chennai', country: 'India' },
  { id: 'vit-ap', name: 'VIT-AP University', short: 'VIT-AP', city: 'Amaravati', country: 'India' },
  { id: 'vit-bhopal', name: 'VIT Bhopal University', short: 'VIT Bhopal', city: 'Bhopal', country: 'India' },
  { id: 'sathyabama', name: 'Sathyabama Institute of Science and Technology', short: 'Sathyabama', city: 'Chennai', country: 'India' },
  { id: 'ssn', name: 'Sri Sivasubramaniya Nadar College of Engineering', short: 'SSN', city: 'Chennai', country: 'India' },
  { id: 'rajalakshmi', name: 'Rajalakshmi Engineering College', short: 'REC', city: 'Chennai', country: 'India' },
  { id: 'hindustan', name: 'Hindustan Institute of Technology and Science', short: 'HITS', city: 'Chennai', country: 'India' },
  { id: 'crescent', name: 'B.S. Abdur Rahman Crescent Institute of Science and Technology', short: 'Crescent', city: 'Chennai', country: 'India' },
  { id: 'saveetha', name: 'Saveetha Institute of Medical and Technical Sciences', short: 'Saveetha', city: 'Chennai', country: 'India' },
  { id: 'sastra', name: 'SASTRA Deemed University', short: 'SASTRA', city: 'Thanjavur', country: 'India' },
  { id: 'psg-tech', name: 'PSG College of Technology', short: 'PSG Tech', city: 'Coimbatore', country: 'India' },
  { id: 'gct-coimbatore', name: 'Government College of Technology, Coimbatore', short: 'GCT', city: 'Coimbatore', country: 'India' },
  { id: 'cit-coimbatore', name: 'Coimbatore Institute of Technology', short: 'CIT', city: 'Coimbatore', country: 'India' },
  { id: 'kct', name: 'Kumaraguru College of Technology', short: 'KCT', city: 'Coimbatore', country: 'India' },
  { id: 'tce', name: 'Thiagarajar College of Engineering', short: 'TCE', city: 'Madurai', country: 'India' },
  { id: 'amrita-coimbatore', name: 'Amrita Vishwa Vidyapeetham, Coimbatore', short: 'Amrita', city: 'Coimbatore', country: 'India' },
  { id: 'loyola-chennai', name: 'Loyola College', city: 'Chennai', country: 'India' },
  { id: 'presidency-chennai', name: 'Presidency College', city: 'Chennai', country: 'India' },
  { id: 'mcc', name: 'Madras Christian College', short: 'MCC', city: 'Chennai', country: 'India' },
  { id: 'stella-maris', name: 'Stella Maris College', city: 'Chennai', country: 'India' },
  { id: 'cet-trivandrum', name: 'College of Engineering Trivandrum', short: 'CET', city: 'Thiruvananthapuram', country: 'India' },
  { id: 'cusat', name: 'Cochin University of Science and Technology', short: 'CUSAT', city: 'Kochi', country: 'India' },
  { id: 'rvce', name: 'RV College of Engineering', short: 'RVCE', city: 'Bengaluru', country: 'India' },
  { id: 'bmsce', name: 'BMS College of Engineering', short: 'BMSCE', city: 'Bengaluru', country: 'India' },
  { id: 'pes', name: 'PES University', city: 'Bengaluru', country: 'India' },
  { id: 'christ-bengaluru', name: 'Christ University', city: 'Bengaluru', country: 'India' },
  { id: 'manipal', name: 'Manipal Institute of Technology', short: 'MIT Manipal', city: 'Manipal', country: 'India' },
  { id: 'osmania', name: 'Osmania University', city: 'Hyderabad', country: 'India' },
  { id: 'jntuh', name: 'Jawaharlal Nehru Technological University Hyderabad', short: 'JNTUH', city: 'Hyderabad', country: 'India' },
  { id: 'cbit', name: 'Chaitanya Bharathi Institute of Technology', short: 'CBIT', city: 'Hyderabad', country: 'India' },
  { id: 'uohyd', name: 'University of Hyderabad', short: 'UoH', city: 'Hyderabad', country: 'India' },
  { id: 'coep', name: 'COEP Technological University', short: 'COEP', city: 'Pune', country: 'India' },
  { id: 'sppu', name: 'Savitribai Phule Pune University', short: 'SPPU', city: 'Pune', country: 'India' },
  { id: 'vjti', name: 'Veermata Jijabai Technological Institute', short: 'VJTI', city: 'Mumbai', country: 'India' },
  { id: 'mumbai-university', name: 'University of Mumbai', city: 'Mumbai', country: 'India' },
  { id: 'xaviers-mumbai', name: 'St. Xavier\'s College, Mumbai', short: 'St. Xavier\'s', city: 'Mumbai', country: 'India' },
  { id: 'du', name: 'University of Delhi', short: 'DU', city: 'New Delhi', country: 'India' },
  { id: 'srcc', name: 'Shri Ram College of Commerce', short: 'SRCC', city: 'New Delhi', country: 'India' },
  { id: 'stephens', name: 'St. Stephen\'s College', city: 'New Delhi', country: 'India' },
  { id: 'miranda', name: 'Miranda House', city: 'New Delhi', country: 'India' },
  { id: 'lsr', name: 'Lady Shri Ram College for Women', short: 'LSR', city: 'New Delhi', country: 'India' },
  { id: 'dtu', name: 'Delhi Technological University', short: 'DTU', city: 'New Delhi', country: 'India' },
  { id: 'nsut', name: 'Netaji Subhas University of Technology', short: 'NSUT', city: 'New Delhi', country: 'India' },
  { id: 'jnu', name: 'Jawaharlal Nehru University', short: 'JNU', city: 'New Delhi', country: 'India' },
  { id: 'jamia', name: 'Jamia Millia Islamia', short: 'JMI', city: 'New Delhi', country: 'India' },
  { id: 'amity-noida', name: 'Amity University, Noida', short: 'Amity', city: 'Noida', country: 'India' },
  { id: 'snu', name: 'Shiv Nadar University', short: 'SNU', city: 'Greater Noida', country: 'India' },
  { id: 'amu', name: 'Aligarh Muslim University', short: 'AMU', city: 'Aligarh', country: 'India' },
  { id: 'bhu', name: 'Banaras Hindu University', short: 'BHU', city: 'Varanasi', country: 'India' },
  { id: 'thapar', name: 'Thapar Institute of Engineering and Technology', short: 'Thapar', city: 'Patiala', country: 'India' },
  { id: 'pec', name: 'Punjab Engineering College', short: 'PEC', city: 'Chandigarh', country: 'India' },
  { id: 'chandigarh-university', name: 'Chandigarh University', short: 'CU', city: 'Mohali', country: 'India' },
  { id: 'lpu', name: 'Lovely Professional University', short: 'LPU', city: 'Phagwara', country: 'India' },
  { id: 'jadavpur', name: 'Jadavpur University', city: 'Kolkata', country: 'India' },
  { id: 'kiit', name: 'Kalinga Institute of Industrial Technology', short: 'KIIT', city: 'Bhubaneswar', country: 'India' },
  { id: 'aiims-delhi', name: 'All India Institute of Medical Sciences, New Delhi', short: 'AIIMS Delhi', city: 'New Delhi', country: 'India' },
  { id: 'cmc-vellore', name: 'Christian Medical College, Vellore', short: 'CMC Vellore', city: 'Vellore', country: 'India' },
  { id: 'mmc-chennai', name: 'Madras Medical College', short: 'MMC', city: 'Chennai', country: 'India' },
  { id: 'nlsiu', name: 'National Law School of India University', short: 'NLSIU', city: 'Bengaluru', country: 'India' },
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
  'B.Tech / B.E. Chemical',
  'B.Tech / B.E. Aerospace',
  'B.Arch',
  'B.Des',
  'B.Pharm',
  'B.Sc. (any subject)',
  'BCA',
  'B.Com',
  'BBA',
  'B.A. (any subject)',
  'MBBS',
  'B.Sc. Nursing',
  'LLB / BA LLB',
  'M.A.',
  'M.Tech / M.E.',
  'M.Sc.',
  'MCA',
  'MBA',
  'PhD',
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
