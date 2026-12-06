export interface VaultResource {
  id: string;
  courseCode: string;
  title: string;
  provider: 'TheHelpers' | 'Global Faculty' | 'YouTube Revision';
  type: 'video' | 'notes';
  url: string;
}

export interface UploadedVaultFile {
  id: string;
  courseCode: string;
  unitNumber: number;
  fileName: string;
  fileType: string;
  sizeKb: number;
  dataUrl: string;
  uploadedAt: string;
}

export const CURATED_2026_VAULT_RESOURCES: VaultResource[] = [
  {
    id: 'vr-1',
    courseCode: '26CSE1002J',
    title: 'TheHelpers Portal — PPS C Programming Notes & PYQs',
    provider: 'TheHelpers',
    type: 'notes',
    url: 'https://thehelpers.tech',
  },
  {
    id: 'vr-2',
    courseCode: '26CSE1002J',
    title: '@thehelpersYT — C Pointers, Recursion & Dynamic Memory Marathon',
    provider: 'YouTube Revision',
    type: 'video',
    url: 'https://www.youtube.com/watch?v=zuegQmMdy8M',
  },
  {
    id: 'vr-3',
    courseCode: '26MAB1001T',
    title: 'Eigenvalues, Vector Spaces & Differential Calculus One-Shot',
    provider: 'YouTube Revision',
    type: 'video',
    url: 'https://www.youtube.com/watch?v=fNk_zzaMoSs',
  },
  {
    id: 'vr-4',
    courseCode: '26CYB1002J',
    title: 'TheHelpers — Chemistry for Computer Science Unit Notes & PYQs',
    provider: 'TheHelpers',
    type: 'notes',
    url: 'https://thehelpers.tech',
  },
  {
    id: 'vr-5',
    courseCode: '26BTB1001T',
    title: 'Computational Biology — Protein Prediction & AI/ML Revision',
    provider: 'TheHelpers',
    type: 'notes',
    url: 'https://www.youtube.com/@thehelpersYT',
  },
  {
    id: 'vr-6',
    courseCode: '26LCA1005J',
    title: 'Global Department of Language, Culture & Society — Syllabus',
    provider: 'Global Faculty',
    type: 'notes',
    url: 'https://ocw.mit.edu/courses/global-languages/',
  },
];

const VAULT_FILES_KEY = 'studysquad_vault_files_v1';

export function loadVaultFiles(): UploadedVaultFile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VAULT_FILES_KEY);
    return raw ? (JSON.parse(raw) as UploadedVaultFile[]) : [];
  } catch {
    return [];
  }
}

export function saveVaultFile(file: UploadedVaultFile): UploadedVaultFile[] {
  const current = loadVaultFiles();
  const next = [file, ...current].slice(0, 20);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VAULT_FILES_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function deleteVaultFile(id: string): UploadedVaultFile[] {
  const next = loadVaultFiles().filter((f) => f.id !== id);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(VAULT_FILES_KEY, JSON.stringify(next));
  }
  return next;
}
