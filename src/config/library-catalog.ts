/**
 * StudySquad library catalogue.
 *
 * Every entry is one of:
 * - an openly licensed book (the licence allows sharing), which StudySquad may show in its reader;
 * - a public-domain work, linked at its source;
 * - a free-to-read book that its author hosts (all rights reserved), linked only, never copied;
 * - a free course platform, linked;
 * - an original StudySquad sample (notes and practice questions written for this site).
 *
 * To add a resource, add an object to LIBRARY_RESOURCES. See docs/ADDING_RESOURCES.md.
 * Never add a copyrighted book unless its licence or its owner allows it.
 */

export type ResourceKind = 'textbook' | 'notes' | 'practice' | 'reading' | 'course';

export type SubjectKey =
  | 'mathematics'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'programming'
  | 'computer-science'
  | 'electronics'
  | 'mechanical'
  | 'data-science'
  | 'economics'
  | 'psychology'
  | 'literature'
  | 'general';

export type Level = 'first-year' | 'undergraduate' | 'advanced' | 'everyone';

export type LicenseKind = 'open' | 'public-domain' | 'free-to-read' | 'original';

export interface ResourceLicense {
  kind: LicenseKind;
  /** Human name, such as "CC BY 4.0". */
  name: string;
  url?: string;
}

export interface ResourceSection {
  heading: string;
  /** Paragraphs. Lines starting with "- " become bullet points, lines starting with "```" open code. */
  body: string[];
}

export interface PracticeQuestion {
  question: string;
  answer: string;
}

export interface LibraryResource {
  id: string;
  title: string;
  authors: string[];
  kind: ResourceKind;
  subjects: SubjectKey[];
  level: Level;
  /** One or two sentences written for StudySquad. */
  summary: string;
  license: ResourceLicense;
  source: { name: string; url: string };
  /** Where to read it. For PDFs this is the file at its source. */
  readUrl?: string;
  format: 'pdf' | 'web' | 'course';
  /** Openly licensed PDF that StudySquad's 3D library may stream through its proxy. */
  readerPdfUrl?: string;
  pages?: number;
  /** Original StudySquad content (notes and practice). */
  sections?: ResourceSection[];
  questions?: PracticeQuestion[];
  /** Marks example content that is here to show how the library works. */
  sample?: boolean;
}

export const KIND_LABELS: Record<ResourceKind, string> = {
  textbook: 'Textbooks',
  notes: 'Notes and revision',
  practice: 'Practice questions',
  reading: 'Fiction and reading',
  course: 'Free courses',
};

export const KIND_SINGULAR: Record<ResourceKind, string> = {
  textbook: 'Textbook',
  notes: 'Revision notes',
  practice: 'Practice set',
  reading: 'Reading',
  course: 'Course platform',
};

export const SUBJECT_LABELS: Record<SubjectKey, string> = {
  mathematics: 'Mathematics',
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  programming: 'Programming',
  'computer-science': 'Computer science',
  electronics: 'Electronics',
  mechanical: 'Mechanical',
  'data-science': 'Data science',
  economics: 'Economics',
  psychology: 'Psychology',
  literature: 'Literature',
  general: 'General',
};

export const LEVEL_LABELS: Record<Level, string> = {
  'first-year': 'Years 1 and 2',
  undergraduate: 'Years 2 to 4',
  advanced: 'Final year and beyond',
  everyone: 'Any year',
};

export const LICENSE_KIND_LABELS: Record<LicenseKind, string> = {
  open: 'Open licence',
  'public-domain': 'Public domain',
  'free-to-read': 'Free to read at source',
  original: 'Original StudySquad sample',
};

const CC_BY_4 = { kind: 'open', name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' } as const;
const CC_BY_SA_4 = { kind: 'open', name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' } as const;
const CC_BY_SA_3 = { kind: 'open', name: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' } as const;
const CC_BY_NC_SA_4 = { kind: 'open', name: 'CC BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' } as const;
const CC_BY_NC_3 = { kind: 'open', name: 'CC BY-NC 3.0', url: 'https://creativecommons.org/licenses/by-nc/3.0/' } as const;
const CC_BY_NC_ND_3 = { kind: 'open', name: 'CC BY-NC-ND 3.0', url: 'https://creativecommons.org/licenses/by-nc-nd/3.0/' } as const;
const CC_BY_2_5 = { kind: 'open', name: 'CC BY 2.5', url: 'https://creativecommons.org/licenses/by/2.5/' } as const;
const GFDL = { kind: 'open', name: 'GNU Free Documentation License', url: 'https://www.gnu.org/licenses/fdl-1.3.html' } as const;
const DSL = { kind: 'open', name: 'Design Science License', url: 'https://www.ibiblio.org/kuphaldt/electricCircuits/' } as const;
const PUBLIC_DOMAIN_US = {
  kind: 'public-domain',
  name: 'Public domain in the USA (check your country)',
  url: 'https://www.gutenberg.org/policy/permission.html',
} as const;
const AUTHOR_HOSTED = { kind: 'free-to-read', name: 'Free to read on the author’s site. All rights reserved.' } as const;
const ORIGINAL = { kind: 'original', name: 'Written for StudySquad. CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' } as const;

const OPENSTAX = 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/';

function gutenberg(id: number) {
  return { name: 'Project Gutenberg', url: `https://www.gutenberg.org/ebooks/${id}` };
}

export const LIBRARY_RESOURCES: LibraryResource[] = [
  // ---------- Openly licensed textbooks (shown in the 3D library reader) ----------
  {
    id: 'openstax-calculus-1',
    title: 'Calculus Volume 1',
    authors: ['Gilbert Strang', 'Edwin “Jed” Herman', 'OpenStax'],
    kind: 'textbook',
    subjects: ['mathematics'],
    level: 'first-year',
    summary: 'Limits, derivatives and integrals for a first calculus course, with worked examples and exercises.',
    license: CC_BY_4,
    source: { name: 'OpenStax', url: 'https://openstax.org/details/books/calculus-volume-1' },
    readUrl: `${OPENSTAX}CalculusVolume1-OP.pdf`,
    readerPdfUrl: `${OPENSTAX}CalculusVolume1-OP.pdf`,
    format: 'pdf',
  },
  {
    id: 'openstax-calculus-3',
    title: 'Calculus Volume 3',
    authors: ['Gilbert Strang', 'Edwin “Jed” Herman', 'OpenStax'],
    kind: 'textbook',
    subjects: ['mathematics'],
    level: 'undergraduate',
    summary: 'Vectors, partial derivatives, multiple integrals, vector calculus and second-order differential equations.',
    license: CC_BY_4,
    source: { name: 'OpenStax', url: 'https://openstax.org/details/books/calculus-volume-3' },
    readUrl: `${OPENSTAX}CalculusVolume3-OP.pdf`,
    readerPdfUrl: `${OPENSTAX}CalculusVolume3-OP.pdf`,
    format: 'pdf',
  },
  {
    id: 'ila-margalit-rabinoff',
    title: 'Interactive Linear Algebra',
    authors: ['Dan Margalit', 'Joseph Rabinoff'],
    kind: 'textbook',
    subjects: ['mathematics'],
    level: 'first-year',
    summary: 'Systems of equations, matrices, determinants, eigenvalues and orthogonality, taught with pictures first.',
    license: GFDL,
    source: { name: 'Georgia Tech', url: 'https://textbooks.math.gatech.edu/ila/' },
    readUrl: 'https://textbooks.math.gatech.edu/ila/ila.pdf',
    readerPdfUrl: 'https://textbooks.math.gatech.edu/ila/ila.pdf',
    format: 'pdf',
  },
  {
    id: 'mcs-mit',
    title: 'Mathematics for Computer Science',
    authors: ['Eric Lehman', 'F. Thomson Leighton', 'Albert R. Meyer'],
    kind: 'textbook',
    subjects: ['mathematics', 'computer-science'],
    level: 'undergraduate',
    summary: 'Proofs, number theory, graphs, counting and probability, from MIT’s 6.042 course.',
    license: CC_BY_SA_3,
    source: { name: 'MIT', url: 'https://courses.csail.mit.edu/6.042/spring18/' },
    readUrl: 'https://courses.csail.mit.edu/6.042/spring18/mcs.pdf',
    readerPdfUrl: 'https://courses.csail.mit.edu/6.042/spring18/mcs.pdf',
    format: 'pdf',
  },
  {
    id: 'dmoi-levin',
    title: 'Discrete Mathematics: An Open Introduction',
    authors: ['Oscar Levin'],
    kind: 'textbook',
    subjects: ['mathematics', 'computer-science'],
    level: 'first-year',
    summary: 'Logic, sets, counting, sequences, graph theory and proofs, with many exercises and hints.',
    license: CC_BY_SA_4,
    source: { name: 'Open Math Books', url: 'https://discrete.openmathbooks.org/' },
    readUrl: 'https://discrete.openmathbooks.org/pdfs/dmoi4.pdf',
    readerPdfUrl: 'https://discrete.openmathbooks.org/pdfs/dmoi4.pdf',
    format: 'pdf',
  },
  {
    id: 'openstax-chemistry-2e',
    title: 'Chemistry 2e',
    authors: ['Paul Flowers', 'Klaus Theopold', 'Richard Langley', 'William R. Robinson', 'OpenStax'],
    kind: 'textbook',
    subjects: ['chemistry'],
    level: 'first-year',
    summary: 'Atomic structure, bonding, thermochemistry, equilibrium, electrochemistry and more for a two-semester course.',
    license: CC_BY_4,
    source: { name: 'OpenStax', url: 'https://openstax.org/details/books/chemistry-2e' },
    readUrl: `${OPENSTAX}Chemistry2e-OP.pdf`,
    readerPdfUrl: `${OPENSTAX}Chemistry2e-OP.pdf`,
    format: 'pdf',
  },
  {
    id: 'openstax-concepts-biology',
    title: 'Concepts of Biology',
    authors: ['Samantha Fowler', 'Rebecca Roush', 'James Wise', 'OpenStax'],
    kind: 'textbook',
    subjects: ['biology'],
    level: 'first-year',
    summary: 'Cells, genetics, evolution and ecology for students who are not biology majors.',
    license: CC_BY_4,
    source: { name: 'OpenStax', url: 'https://openstax.org/details/books/concepts-biology' },
    readUrl: `${OPENSTAX}ConceptsBiology-OP.pdf`,
    readerPdfUrl: `${OPENSTAX}ConceptsBiology-OP.pdf`,
    format: 'pdf',
  },
  {
    id: 'openstax-university-physics-2',
    title: 'University Physics Volume 2',
    authors: ['Samuel J. Ling', 'Jeff Sanny', 'William Moebs', 'OpenStax'],
    kind: 'textbook',
    subjects: ['physics', 'electronics'],
    level: 'first-year',
    summary: 'Thermodynamics, electricity and magnetism for calculus-based physics.',
    license: CC_BY_4,
    source: { name: 'OpenStax', url: 'https://openstax.org/details/books/university-physics-volume-2' },
    readUrl: `${OPENSTAX}UniversityPhysicsVolume2-WEB.pdf`,
    readerPdfUrl: `${OPENSTAX}UniversityPhysicsVolume2-WEB.pdf`,
    format: 'pdf',
  },
  {
    id: 'openstax-university-physics-3',
    title: 'University Physics Volume 3',
    authors: ['Samuel J. Ling', 'Jeff Sanny', 'William Moebs', 'OpenStax'],
    kind: 'textbook',
    subjects: ['physics'],
    level: 'undergraduate',
    summary: 'Optics, relativity, quantum mechanics, condensed matter and nuclear physics.',
    license: CC_BY_4,
    source: { name: 'OpenStax', url: 'https://openstax.org/details/books/university-physics-volume-3' },
    readUrl: `${OPENSTAX}UniversityPhysicsVolume3-OP.pdf`,
    readerPdfUrl: `${OPENSTAX}UniversityPhysicsVolume3-OP.pdf`,
    format: 'pdf',
  },
  {
    id: 'beej-c',
    title: 'Beej’s Guide to C Programming',
    authors: ['Brian “Beej Jorgensen” Hall'],
    kind: 'textbook',
    subjects: ['programming'],
    level: 'first-year',
    summary: 'A friendly guide to C: variables, pointers, arrays, strings, structs, memory and files.',
    license: CC_BY_NC_ND_3,
    source: { name: 'beej.us', url: 'https://beej.us/guide/bgc/' },
    readUrl: 'https://beej.us/guide/bgc/pdf/bgc_usl_c_1.pdf',
    readerPdfUrl: 'https://beej.us/guide/bgc/pdf/bgc_usl_c_1.pdf',
    format: 'pdf',
  },
  {
    id: 'beej-network',
    title: 'Beej’s Guide to Network Programming',
    authors: ['Brian “Beej Jorgensen” Hall'],
    kind: 'textbook',
    subjects: ['programming', 'computer-science'],
    level: 'undergraduate',
    summary: 'Sockets in C: TCP and UDP, clients and servers, and how the internet’s plumbing fits together.',
    license: CC_BY_NC_ND_3,
    source: { name: 'beej.us', url: 'https://beej.us/guide/bgnet/' },
    readUrl: 'https://beej.us/guide/bgnet/pdf/bgnet_usl_c_1.pdf',
    readerPdfUrl: 'https://beej.us/guide/bgnet/pdf/bgnet_usl_c_1.pdf',
    format: 'pdf',
  },
  {
    id: 'think-python-2',
    title: 'Think Python, 2nd edition',
    authors: ['Allen B. Downey'],
    kind: 'textbook',
    subjects: ['programming'],
    level: 'first-year',
    summary: 'Learn to program in Python and to think like a computer scientist, one small idea at a time.',
    license: CC_BY_NC_3,
    source: { name: 'Green Tea Press', url: 'https://greenteapress.com/wp/think-python-2e/' },
    readUrl: 'https://greenteapress.com/thinkpython2/thinkpython2.pdf',
    readerPdfUrl: 'https://greenteapress.com/thinkpython2/thinkpython2.pdf',
    format: 'pdf',
  },
  {
    id: 'ods-cpp',
    title: 'Open Data Structures (C++ edition)',
    authors: ['Pat Morin'],
    kind: 'textbook',
    subjects: ['computer-science', 'programming'],
    level: 'undergraduate',
    summary: 'Lists, hash tables, trees, heaps and graphs, with running times and working C++ code.',
    license: CC_BY_2_5,
    source: { name: 'opendatastructures.org', url: 'https://opendatastructures.org/' },
    readUrl: 'https://opendatastructures.org/ods-cpp.pdf',
    readerPdfUrl: 'https://opendatastructures.org/ods-cpp.pdf',
    format: 'pdf',
  },
  {
    id: 'algorithms-erickson',
    title: 'Algorithms',
    authors: ['Jeff Erickson'],
    kind: 'textbook',
    subjects: ['computer-science'],
    level: 'undergraduate',
    summary: 'Recursion, dynamic programming, greedy algorithms, graphs and NP-hardness, from the University of Illinois.',
    license: CC_BY_4,
    source: { name: 'University of Illinois', url: 'https://jeffe.cs.illinois.edu/teaching/algorithms/' },
    readUrl: 'https://jeffe.cs.illinois.edu/teaching/algorithms/book/Algorithms-JeffE.pdf',
    readerPdfUrl: 'https://jeffe.cs.illinois.edu/teaching/algorithms/book/Algorithms-JeffE.pdf',
    format: 'pdf',
  },
  {
    id: 'think-os',
    title: 'Think OS',
    authors: ['Allen B. Downey'],
    kind: 'textbook',
    subjects: ['computer-science'],
    level: 'undergraduate',
    summary: 'A short introduction to operating systems: processes, virtual memory, files, threads and locks.',
    license: CC_BY_NC_SA_4,
    source: { name: 'Green Tea Press', url: 'https://greenteapress.com/wp/think-os/' },
    readUrl: 'https://greenteapress.com/thinkos/thinkos.pdf',
    readerPdfUrl: 'https://greenteapress.com/thinkos/thinkos.pdf',
    format: 'pdf',
  },
  {
    id: 'think-complexity-2',
    title: 'Think Complexity, 2nd edition',
    authors: ['Allen B. Downey'],
    kind: 'textbook',
    subjects: ['computer-science', 'data-science'],
    level: 'undergraduate',
    summary: 'Graphs, cellular automata, agent-based models and complex systems, explored in Python.',
    license: CC_BY_NC_SA_4,
    source: { name: 'Green Tea Press', url: 'https://greenteapress.com/wp/think-complexity-2e/' },
    readUrl: 'https://greenteapress.com/thinkcomplexity2/thinkcomplexity2.pdf',
    readerPdfUrl: 'https://greenteapress.com/thinkcomplexity2/thinkcomplexity2.pdf',
    format: 'pdf',
  },
  {
    id: 'think-dsp',
    title: 'Think DSP',
    authors: ['Allen B. Downey'],
    kind: 'textbook',
    subjects: ['electronics', 'data-science'],
    level: 'undergraduate',
    summary: 'Digital signal processing in Python: sounds, spectra, filters, convolution and the DFT.',
    license: CC_BY_NC_SA_4,
    source: { name: 'Green Tea Press', url: 'https://greenteapress.com/wp/think-dsp/' },
    readUrl: 'https://greenteapress.com/thinkdsp/thinkdsp.pdf',
    readerPdfUrl: 'https://greenteapress.com/thinkdsp/thinkdsp.pdf',
    format: 'pdf',
  },
  {
    id: 'lec-dc',
    title: 'Lessons in Electric Circuits, Volume I: DC',
    authors: ['Tony R. Kuphaldt'],
    kind: 'textbook',
    subjects: ['electronics'],
    level: 'first-year',
    summary: 'Ohm’s law, series and parallel circuits, network theorems, capacitors and inductors.',
    license: DSL,
    source: { name: 'ibiblio', url: 'https://www.ibiblio.org/kuphaldt/electricCircuits/' },
    readUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC.pdf',
    readerPdfUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC.pdf',
    format: 'pdf',
  },
  {
    id: 'lec-ac',
    title: 'Lessons in Electric Circuits, Volume II: AC',
    authors: ['Tony R. Kuphaldt'],
    kind: 'textbook',
    subjects: ['electronics'],
    level: 'undergraduate',
    summary: 'Reactance, impedance, resonance, transformers, polyphase power and filters.',
    license: DSL,
    source: { name: 'ibiblio', url: 'https://www.ibiblio.org/kuphaldt/electricCircuits/' },
    readUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC.pdf',
    readerPdfUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC.pdf',
    format: 'pdf',
  },
  {
    id: 'lec-semi',
    title: 'Lessons in Electric Circuits, Volume III: Semiconductors',
    authors: ['Tony R. Kuphaldt'],
    kind: 'textbook',
    subjects: ['electronics'],
    level: 'undergraduate',
    summary: 'Diodes, transistors, amplifiers, op-amps and power electronics.',
    license: DSL,
    source: { name: 'ibiblio', url: 'https://www.ibiblio.org/kuphaldt/electricCircuits/' },
    readUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI.pdf',
    readerPdfUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI.pdf',
    format: 'pdf',
  },
  {
    id: 'lec-digital',
    title: 'Lessons in Electric Circuits, Volume IV: Digital',
    authors: ['Tony R. Kuphaldt'],
    kind: 'textbook',
    subjects: ['electronics', 'computer-science'],
    level: 'first-year',
    summary: 'Number systems, logic gates, Boolean algebra, Karnaugh maps, flip-flops and counters.',
    license: DSL,
    source: { name: 'ibiblio', url: 'https://www.ibiblio.org/kuphaldt/electricCircuits/' },
    readUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI.pdf',
    readerPdfUrl: 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI.pdf',
    format: 'pdf',
  },
  {
    id: 'engineering-statics',
    title: 'Engineering Statics: Open and Interactive',
    authors: ['Daniel W. Baker', 'William Haynes'],
    kind: 'textbook',
    subjects: ['mechanical'],
    level: 'first-year',
    summary: 'Forces, moments, equilibrium, trusses, friction and centroids, with interactive figures online.',
    license: CC_BY_NC_SA_4,
    source: { name: 'engineeringstatics.org', url: 'https://engineeringstatics.org/' },
    readUrl: 'https://engineeringstatics.org/pdf/statics.pdf',
    readerPdfUrl: 'https://engineeringstatics.org/pdf/statics.pdf',
    format: 'pdf',
  },

  // ---------- Free to read at the author's site (linked, never copied) ----------
  {
    id: 'ostep',
    title: 'Operating Systems: Three Easy Pieces',
    authors: ['Remzi H. Arpaci-Dusseau', 'Andrea C. Arpaci-Dusseau'],
    kind: 'textbook',
    subjects: ['computer-science'],
    level: 'undergraduate',
    summary: 'Virtualization, concurrency and persistence. The authors give the chapters away free online.',
    license: AUTHOR_HOSTED,
    source: { name: 'University of Wisconsin', url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/' },
    readUrl: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
    format: 'web',
  },
  {
    id: 'vmls',
    title: 'Introduction to Applied Linear Algebra: Vectors, Matrices, and Least Squares',
    authors: ['Stephen Boyd', 'Lieven Vandenberghe'],
    kind: 'textbook',
    subjects: ['mathematics', 'data-science'],
    level: 'first-year',
    summary: 'Linear algebra for applications: clustering, least squares, data fitting and control.',
    license: AUTHOR_HOSTED,
    source: { name: 'Stanford University', url: 'https://web.stanford.edu/~boyd/vmls/' },
    readUrl: 'https://web.stanford.edu/~boyd/vmls/vmls.pdf',
    format: 'pdf',
  },
  {
    id: 'mml',
    title: 'Mathematics for Machine Learning',
    authors: ['Marc Peter Deisenroth', 'A. Aldo Faisal', 'Cheng Soon Ong'],
    kind: 'textbook',
    subjects: ['mathematics', 'data-science'],
    level: 'undergraduate',
    summary: 'The linear algebra, calculus and probability behind machine learning, then the models themselves.',
    license: AUTHOR_HOSTED,
    source: { name: 'mml-book.github.io', url: 'https://mml-book.github.io/' },
    readUrl: 'https://mml-book.github.io/book/mml-book.pdf',
    format: 'pdf',
  },
  {
    id: 'itila',
    title: 'Information Theory, Inference, and Learning Algorithms',
    authors: ['David J. C. MacKay'],
    kind: 'textbook',
    subjects: ['data-science', 'computer-science'],
    level: 'advanced',
    summary: 'Compression, error-correcting codes, Bayesian inference and neural networks in one classic book.',
    license: AUTHOR_HOSTED,
    source: { name: 'inference.org.uk', url: 'https://www.inference.org.uk/itprnn/book.pdf' },
    readUrl: 'https://www.inference.org.uk/itprnn/book.pdf',
    format: 'pdf',
  },
  {
    id: 'cvx-boyd',
    title: 'Convex Optimization',
    authors: ['Stephen Boyd', 'Lieven Vandenberghe'],
    kind: 'textbook',
    subjects: ['mathematics'],
    level: 'advanced',
    summary: 'Convex sets and functions, duality and algorithms, with applications across engineering.',
    license: AUTHOR_HOSTED,
    source: { name: 'Stanford University', url: 'https://web.stanford.edu/~boyd/cvxbook/' },
    readUrl: 'https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf',
    format: 'pdf',
  },

  // ---------- Free course platforms ----------
  {
    id: 'mit-ocw',
    title: 'MIT OpenCourseWare',
    authors: ['Massachusetts Institute of Technology'],
    kind: 'course',
    subjects: ['general', 'mathematics', 'computer-science', 'physics'],
    level: 'everyone',
    summary: 'Lecture notes, problem sets, exams and videos from thousands of MIT courses.',
    license: CC_BY_NC_SA_4,
    source: { name: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/' },
    readUrl: 'https://ocw.mit.edu/',
    format: 'course',
  },
  {
    id: 'nptel',
    title: 'NPTEL',
    authors: ['IITs and IISc'],
    kind: 'course',
    subjects: ['general', 'computer-science', 'electronics', 'mechanical', 'mathematics'],
    level: 'everyone',
    summary: 'Free video courses from India’s IITs and IISc, many mapped to engineering syllabi. Check NPTEL’s terms before reusing material.',
    license: { kind: 'free-to-read', name: 'Free to watch. See NPTEL’s own terms.' },
    source: { name: 'NPTEL', url: 'https://nptel.ac.in/' },
    readUrl: 'https://nptel.ac.in/',
    format: 'course',
  },
  {
    id: 'cs50x',
    title: 'CS50x: Introduction to Computer Science',
    authors: ['Harvard University'],
    kind: 'course',
    subjects: ['programming', 'computer-science'],
    level: 'first-year',
    summary: 'Harvard’s introduction to programming in C, Python, SQL and web development, free online.',
    license: CC_BY_NC_SA_4,
    source: { name: 'Harvard CS50', url: 'https://cs50.harvard.edu/x/' },
    readUrl: 'https://cs50.harvard.edu/x/',
    format: 'course',
  },
  {
    id: 'khan-academy',
    title: 'Khan Academy',
    authors: ['Khan Academy'],
    kind: 'course',
    subjects: ['mathematics', 'physics', 'chemistry', 'biology', 'economics'],
    level: 'everyone',
    summary: 'Short video lessons and practice for maths and science, useful for filling gaps from school.',
    license: { kind: 'free-to-read', name: 'Free to use. See Khan Academy’s terms.' },
    source: { name: 'Khan Academy', url: 'https://www.khanacademy.org/' },
    readUrl: 'https://www.khanacademy.org/',
    format: 'course',
  },

  // ---------- Fiction and general reading (public domain) ----------
  {
    id: 'gitanjali',
    title: 'Gitanjali',
    authors: ['Rabindranath Tagore'],
    kind: 'reading',
    subjects: ['literature'],
    level: 'everyone',
    summary: 'Tagore’s own English translation of his song offerings, the work behind his 1913 Nobel Prize.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(7164),
    readUrl: 'https://www.gutenberg.org/ebooks/7164',
    format: 'web',
  },
  {
    id: 'pride-and-prejudice',
    title: 'Pride and Prejudice',
    authors: ['Jane Austen'],
    kind: 'reading',
    subjects: ['literature'],
    level: 'everyone',
    summary: 'Elizabeth Bennet, Mr Darcy and a family of sisters, in one of the most-read novels in English.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(1342),
    readUrl: 'https://www.gutenberg.org/ebooks/1342',
    format: 'web',
  },
  {
    id: 'frankenstein',
    title: 'Frankenstein',
    authors: ['Mary Wollstonecraft Shelley'],
    kind: 'reading',
    subjects: ['literature'],
    level: 'everyone',
    summary: 'A young scientist builds a living being and cannot face what he has made. Often called the first science fiction novel.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(84),
    readUrl: 'https://www.gutenberg.org/ebooks/84',
    format: 'web',
  },
  {
    id: 'sherlock-holmes',
    title: 'The Adventures of Sherlock Holmes',
    authors: ['Arthur Conan Doyle'],
    kind: 'reading',
    subjects: ['literature'],
    level: 'everyone',
    summary: 'Twelve short detective stories. Each one fits into a study break.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(1661),
    readUrl: 'https://www.gutenberg.org/ebooks/1661',
    format: 'web',
  },
  {
    id: 'alice',
    title: 'Alice’s Adventures in Wonderland',
    authors: ['Lewis Carroll'],
    kind: 'reading',
    subjects: ['literature'],
    level: 'everyone',
    summary: 'Logic puzzles and wordplay disguised as a children’s story, written by a mathematician.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(11),
    readUrl: 'https://www.gutenberg.org/ebooks/11',
    format: 'web',
  },
  {
    id: 'great-expectations',
    title: 'Great Expectations',
    authors: ['Charles Dickens'],
    kind: 'reading',
    subjects: ['literature'],
    level: 'everyone',
    summary: 'An orphan named Pip comes into money from a secret benefactor and learns what it costs.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(1400),
    readUrl: 'https://www.gutenberg.org/ebooks/1400',
    format: 'web',
  },
  {
    id: 'metamorphosis',
    title: 'Metamorphosis',
    authors: ['Franz Kafka'],
    kind: 'reading',
    subjects: ['literature'],
    level: 'everyone',
    summary: 'A travelling salesman wakes up as a giant insect. Short enough to finish in an evening.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(5200),
    readUrl: 'https://www.gutenberg.org/ebooks/5200',
    format: 'web',
  },
  {
    id: 'origin-of-species',
    title: 'On the Origin of Species',
    authors: ['Charles Darwin'],
    kind: 'reading',
    subjects: ['biology', 'literature'],
    level: 'everyone',
    summary: 'Darwin’s 1859 argument for evolution by natural selection, readable without a biology background.',
    license: PUBLIC_DOMAIN_US,
    source: gutenberg(1228),
    readUrl: 'https://www.gutenberg.org/ebooks/1228',
    format: 'web',
  },

  // ---------- Original StudySquad notes (samples) ----------
  {
    id: 'notes-c-pointers',
    title: 'C pointers on one page',
    authors: ['StudySquad'],
    kind: 'notes',
    subjects: ['programming'],
    level: 'first-year',
    summary: 'Addresses, dereferencing, pointers and arrays, pass by reference, and the mistakes examiners look for.',
    license: ORIGINAL,
    source: { name: 'StudySquad', url: '/library/notes-c-pointers' },
    format: 'web',
    sample: true,
    sections: [
      {
        heading: 'The idea',
        body: [
          'Every variable lives at an address in memory. A pointer is a variable that stores an address.',
          '```\nint marks = 92;\nint *p = &marks;   /* p holds the address of marks */\nprintf("%d", *p);  /* *p reads the value there: 92 */\n*p = 95;           /* writes through the pointer: marks is now 95 */\n```',
          '- `&x` gives the address of `x`.',
          '- `*p` gives the value stored at the address in `p`.',
          '- In a declaration, `int *p` means “p points to an int”.',
        ],
      },
      {
        heading: 'Pointers and arrays',
        body: [
          'An array name used in an expression becomes a pointer to its first element, so `a[i]` and `*(a + i)` mean the same thing.',
          'Adding 1 to a pointer moves it by one element, not one byte: `p + 1` on an `int *` moves by `sizeof(int)` bytes.',
        ],
      },
      {
        heading: 'Pass by reference',
        body: [
          'C passes arguments by value. To let a function change the caller’s variable, pass its address.',
          '```\nvoid swap(int *a, int *b) {\n    int t = *a;\n    *a = *b;\n    *b = t;\n}\n/* call: swap(&x, &y); */\n```',
        ],
      },
      {
        heading: 'Mistakes to avoid',
        body: [
          '- Using a pointer before it points anywhere. Set it to a real address or to `NULL` first.',
          '- Returning the address of a local variable. It stops existing when the function returns.',
          '- Forgetting `free()` after `malloc()`, or using memory after freeing it.',
          '- Mixing up `*p++` (move the pointer, then read the old position) and `(*p)++` (add 1 to the value).',
        ],
      },
    ],
  },
  {
    id: 'notes-limits-derivatives',
    title: 'Limits and derivatives: a revision sheet',
    authors: ['StudySquad'],
    kind: 'notes',
    subjects: ['mathematics'],
    level: 'first-year',
    summary: 'The limit rules, the standard derivatives and the chain, product and quotient rules in one place.',
    license: ORIGINAL,
    source: { name: 'StudySquad', url: '/library/notes-limits-derivatives' },
    format: 'web',
    sample: true,
    sections: [
      {
        heading: 'Limits',
        body: [
          'The limit of f(x) as x approaches a is the value f(x) gets close to, whether or not f(a) exists.',
          '- Sums, products and quotients of limits follow the obvious rules, as long as you never divide by a limit of 0.',
          '- sin(x)/x → 1 as x → 0 (x in radians).',
          '- (1 + 1/n)^n → e as n → ∞.',
          '- For a 0/0 form, factor and cancel, or use L’Hôpital’s rule: lim f/g = lim f′/g′ when both f and g tend to 0 (or both to ∞).',
        ],
      },
      {
        heading: 'Standard derivatives',
        body: [
          '- d/dx xⁿ = n xⁿ⁻¹',
          '- d/dx eˣ = eˣ, and d/dx ln x = 1/x',
          '- d/dx sin x = cos x, and d/dx cos x = −sin x',
          '- d/dx tan x = sec² x',
        ],
      },
      {
        heading: 'Rules',
        body: [
          '- Product: (uv)′ = u′v + uv′',
          '- Quotient: (u/v)′ = (u′v − uv′) / v²',
          '- Chain: d/dx f(g(x)) = f′(g(x)) · g′(x)',
          'Example: d/dx sin(3x²) = cos(3x²) · 6x.',
        ],
      },
    ],
  },
  {
    id: 'notes-big-o',
    title: 'Big-O in ten minutes',
    authors: ['StudySquad'],
    kind: 'notes',
    subjects: ['computer-science', 'programming'],
    level: 'first-year',
    summary: 'What O(n) means, how to read loops, and the running times of the searches and sorts you will meet first.',
    license: ORIGINAL,
    source: { name: 'StudySquad', url: '/library/notes-big-o' },
    format: 'web',
    sample: true,
    sections: [
      {
        heading: 'What it measures',
        body: [
          'Big-O describes how the work an algorithm does grows as the input size n grows, ignoring constant factors. O(n) means the work grows at most in proportion to n.',
        ],
      },
      {
        heading: 'Reading code',
        body: [
          '- One loop over n items: O(n).',
          '- A loop inside a loop, each over n items: O(n²).',
          '- A loop that halves the remaining range each time: O(log n).',
          '- Steps that run one after another add up, and the largest term wins: O(n) + O(n²) is O(n²).',
        ],
      },
      {
        heading: 'Common running times',
        body: [
          '- Linear search: O(n).',
          '- Binary search on a sorted array: O(log n).',
          '- Bubble sort and insertion sort: O(n²) in the worst case.',
          '- Merge sort: O(n log n) in every case.',
          '- Looking up a key in a hash table: O(1) on average.',
        ],
      },
    ],
  },

  // ---------- Original StudySquad practice questions (samples) ----------
  {
    id: 'practice-c-pointers',
    title: 'C pointers: 8 practice questions',
    authors: ['StudySquad'],
    kind: 'practice',
    subjects: ['programming'],
    level: 'first-year',
    summary: 'Short questions on addresses, dereferencing and pointer arithmetic, with worked answers.',
    license: ORIGINAL,
    source: { name: 'StudySquad', url: '/library/practice-c-pointers' },
    format: 'web',
    sample: true,
    questions: [
      {
        question: 'int x = 5; int *p = &x; *p = *p + 2; What is the value of x?',
        answer: '7. p points to x, so *p = *p + 2 adds 2 to x.',
      },
      {
        question: 'int a[] = {10, 20, 30}; int *p = a; What does *(p + 2) evaluate to?',
        answer: '30. p + 2 points to a[2].',
      },
      {
        question: 'Why does swap(int a, int b) fail to swap the caller’s variables?',
        answer: 'C passes copies of the values. The function swaps its copies. Pass addresses instead: swap(int *a, int *b) called as swap(&x, &y).',
      },
      {
        question: 'On a system where sizeof(int) is 4, p is an int * holding address 1000. What address does p + 3 hold?',
        answer: '1012. Pointer arithmetic moves by whole elements: 1000 + 3 × 4.',
      },
      {
        question: 'What is wrong with: int *make(void) { int n = 4; return &n; }',
        answer: 'n is a local variable, so it no longer exists after make returns. The returned pointer dangles. Allocate with malloc, or return the value itself.',
      },
      {
        question: 'char s[] = "exam"; How many bytes does s occupy?',
        answer: '5. Four letters plus the terminating null character.',
      },
      {
        question: 'After int *p = malloc(10 * sizeof *p); what must you do when you are finished with the memory?',
        answer: 'Call free(p), and then stop using p (or set it to NULL) so you never touch freed memory.',
      },
      {
        question: 'int v[] = {1, 2, 3}; int *p = v; int y = *p++; What are y and *p afterwards?',
        answer: 'y is 1 and *p is 2. *p++ reads the value at p, then moves p to the next element.',
      },
    ],
  },
  {
    id: 'practice-derivatives',
    title: 'Differentiation drill: 8 questions',
    authors: ['StudySquad'],
    kind: 'practice',
    subjects: ['mathematics'],
    level: 'first-year',
    summary: 'Warm-up derivatives using the power, product, quotient and chain rules.',
    license: ORIGINAL,
    source: { name: 'StudySquad', url: '/library/practice-derivatives' },
    format: 'web',
    sample: true,
    questions: [
      { question: 'Differentiate f(x) = 4x³ − 2x + 7.', answer: 'f′(x) = 12x² − 2.' },
      { question: 'Differentiate f(x) = x² sin x.', answer: 'Product rule: f′(x) = 2x sin x + x² cos x.' },
      { question: 'Differentiate f(x) = e^(5x).', answer: 'Chain rule: f′(x) = 5e^(5x).' },
      { question: 'Differentiate f(x) = ln(x² + 1).', answer: 'f′(x) = 2x / (x² + 1).' },
      { question: 'Differentiate f(x) = (x + 1) / (x − 1).', answer: 'Quotient rule: f′(x) = ((x − 1) − (x + 1)) / (x − 1)² = −2 / (x − 1)².' },
      { question: 'Differentiate f(x) = √x.', answer: 'f(x) = x^(1/2), so f′(x) = 1 / (2√x).' },
      { question: 'Differentiate f(x) = cos(2x + 3).', answer: 'f′(x) = −2 sin(2x + 3).' },
      { question: 'Find the slope of y = x³ at x = 2.', answer: 'dy/dx = 3x², so the slope is 3 × 4 = 12.' },
    ],
  },
  {
    id: 'practice-big-o',
    title: 'Running times: 6 practice questions',
    authors: ['StudySquad'],
    kind: 'practice',
    subjects: ['computer-science'],
    level: 'first-year',
    summary: 'Read short loops and say how their work grows, then check the reasoning.',
    license: ORIGINAL,
    source: { name: 'StudySquad', url: '/library/practice-big-o' },
    format: 'web',
    sample: true,
    questions: [
      { question: 'for (i = 0; i < n; i++) sum += a[i]; What is the running time?', answer: 'O(n). The loop body runs n times.' },
      { question: 'for (i = 0; i < n; i++) for (j = 0; j < n; j++) count++; What is the running time?', answer: 'O(n²). The inner loop runs n times for each of the n outer iterations.' },
      { question: 'for (i = 1; i < n; i = i * 2) steps++; What is the running time?', answer: 'O(log n). i doubles each time, so the loop runs about log₂ n times.' },
      { question: 'Binary search needs a precondition. What is it?', answer: 'The array must be sorted.' },
      { question: 'An algorithm does 3n² + 100n + 5 steps. What is its Big-O?', answer: 'O(n²). Drop constants and lower-order terms.' },
      { question: 'Why is merge sort O(n log n)?', answer: 'It halves the array about log n times, and merging the pieces at each level costs O(n).' },
    ],
  },
];

export function getResourceById(id: string): LibraryResource | undefined {
  return LIBRARY_RESOURCES.find((r) => r.id === id);
}

export interface LibraryFilters {
  query?: string;
  kind?: ResourceKind | 'all';
  subject?: SubjectKey | 'all';
  level?: Level | 'all';
  license?: LicenseKind | 'all';
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'");
}

/** Filters and ranks resources. Every word in the query must match somewhere. */
export function filterResources(
  resources: LibraryResource[],
  filters: LibraryFilters
): LibraryResource[] {
  const words = normalize(filters.query ?? '')
    .split(/\s+/)
    .filter(Boolean);

  const scored: { r: LibraryResource; score: number }[] = [];
  for (const r of resources) {
    if (filters.kind && filters.kind !== 'all' && r.kind !== filters.kind) continue;
    if (filters.subject && filters.subject !== 'all' && !r.subjects.includes(filters.subject)) continue;
    if (filters.level && filters.level !== 'all' && r.level !== filters.level) continue;
    if (filters.license && filters.license !== 'all' && r.license.kind !== filters.license) continue;

    if (words.length === 0) {
      scored.push({ r, score: 0 });
      continue;
    }

    const title = normalize(r.title);
    const haystack = normalize(
      [r.title, r.authors.join(' '), r.summary, r.subjects.map((s) => SUBJECT_LABELS[s]).join(' '), r.source.name, KIND_SINGULAR[r.kind]].join(' ')
    );
    let score = 0;
    let all = true;
    for (const w of words) {
      if (!haystack.includes(w)) {
        all = false;
        break;
      }
      score += title.includes(w) ? 3 : 1;
    }
    if (all) scored.push({ r, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((s) => s.r);
}

/** Openly licensed PDFs that the 3D library reader may stream. */
export const READER_PDF_RESOURCES = LIBRARY_RESOURCES.filter(
  (r) => r.readerPdfUrl && r.license.kind === 'open'
);

/** Hosts the books proxy may fetch from. Derived from the catalogue so the two never drift. */
export const READER_PDF_HOSTS = new Set(
  READER_PDF_RESOURCES.map((r) => new URL(r.readerPdfUrl as string).hostname)
);
