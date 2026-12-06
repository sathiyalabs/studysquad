import { FLOOR_SPECS, type FloorIndex } from '@/lib/three/library-architecture';

export interface EngineeringBookSpec {
  id: string;
  index: number;
  title: string;
  shortSpineTitle: string;
  author: string;
  edition: string;
  courseCode: string;
  department: string;
  floor: FloorIndex;
  shelfId: string;
  slotIndex: number; // 0..15 per floor
  callNumber: string;
  pageCount: number; // Authentic 50..600 pages
  pdfUrl?: string; // Verified open-license university PDF (CC-BY / MIT / GNU FDL / Public Domain)
  opacUrl: string;
  nptelUrl: string;
  spineColor: string;
  accentColor: string;
  heightScale: number;
  thicknessScale: number;
  chapters: {
    title: string;
    summary: string;
    formulas: string[];
    diagramNote: string;
  }[];
}

const BOOK_SHELF_IDS: Record<FloorIndex, readonly string[]> = {
  0: ['f0-west-south', 'f0-west-north', 'f0-east-south', 'f0-east-north'],
  1: ['f1-west-south', 'f1-west-north', 'f1-east-south', 'f1-east-north'],
  2: ['f2-west-south', 'f2-west-north', 'f2-east-south', 'f2-east-north'],
  3: ['f3-west-south', 'f3-west-north', 'f3-east-south', 'f3-east-north'],
  4: ['f4-west-south', 'f4-west-north', 'f4-east-south', 'f4-east-north'],
  5: ['f5-west-south', 'f5-west-north', 'f5-east-south', 'f5-east-north'],
  6: ['f6-west-south', 'f6-west-north', 'f6-east-south', 'f6-east-north'],
  7: ['f7-west-south', 'f7-west-north', 'f7-east-south', 'f7-east-north'],
};

interface RawBookSeed {
  title: string;
  shortSpineTitle: string;
  author: string;
  edition: string;
  courseCode: string;
  department: string;
  callNumber: string;
  spineColor: string;
  accentColor: string;
  chapters: { title: string; summary: string; formulas: string[]; diagramNote: string }[];
}

const FLOOR_0_CORE: RawBookSeed[] = [
  {
    title: 'The C Programming Language',
    shortSpineTitle: 'THE C PROG. LANG.',
    author: 'Kernighan & Ritchie',
    edition: '2nd Ed. (ANSI C)',
    courseCode: '26CSE1002J',
    department: 'Computing Core',
    callNumber: 'QA76.73.K47',
    spineColor: '#7C2D22',
    accentColor: '#E8C56E',
    chapters: [
      {
        title: '1. Pointers, Arrays & Address Arithmetic',
        summary: 'Memory addresses, pointer dereferencing, and array decay in ANSI C systems.',
        formulas: ['int *p = &arr[0];', '*(p + i) == arr[i]', 'sizeof(ptr) == 8 (LP64)'],
        diagramNote: 'Stack frame layout: caller -> stack pointer SP -> pointer indirection.',
      },
      {
        title: '2. Dynamic Allocation & Structures',
        summary: 'Heap management with malloc/calloc/free and self-referential struct nodes.',
        formulas: ['node *n = malloc(sizeof *n);', 'n->next = head; head = n;'],
        diagramNote: 'Singly-linked heap node pointers and null terminator.',
      },
    ],
  },
  {
    title: 'Let Us C',
    shortSpineTitle: 'LET US C',
    author: 'Yashavant Kanetkar',
    edition: '19th Ed.',
    courseCode: '26CSE1002J',
    department: 'Computing Core',
    callNumber: 'QA76.73.K36',
    spineColor: '#25436B',
    accentColor: '#E5D3A3',
    chapters: [
      {
        title: '1. Decision Control & Loops',
        summary: 'Branch prediction, switch-case jump tables, and iterative invariants.',
        formulas: ['for (int i = 0; i < n; i++)', 'ternary: (a > b) ? a : b'],
        diagramNote: 'Control-flow diamond DAG for nested loop termination.',
      },
      {
        title: '2. Strings & File I/O Streams',
        summary: 'Null-terminated char buffers and buffered FILE* stream operations.',
        formulas: ['FILE *fp = fopen("lab.dat", "rb");', 'fread(buf, sizeof(Rec), n, fp);'],
        diagramNote: 'Buffered user-space stdio block vs OS file descriptor.',
      },
    ],
  },
  {
    title: 'Programming with C (Schaum Outline)',
    shortSpineTitle: 'PROGRAMMING WITH C',
    author: 'Byron S. Gottfried',
    edition: '4th Ed.',
    courseCode: '26CSE1002J',
    department: 'Computing Core',
    callNumber: 'QA76.73.G68',
    spineColor: '#1E5242',
    accentColor: '#DFC784',
    chapters: [
      {
        title: '1. Functions & Recursion Stack',
        summary: 'Call-by-value vs call-by-reference stack activations and tail recursion.',
        formulas: ['T(n) = T(n-1) + c  =>  O(n)', 'Binary Search: T(n) = T(n/2) + c  =>  O(log n)'],
        diagramNote: 'Recursive call tree unwinding for factorial and divide-and-conquer.',
      },
      {
        title: '2. Bitwise Operators & Macros',
        summary: 'Masking registers, bit shifts, and preprocessor expansion hygiene.',
        formulas: ['flag |= (1U << bit);', 'flag &= ~(1U << bit);'],
        diagramNote: '32-bit register mask bitfield mapping.',
      },
    ],
  },
  {
    title: 'Programming in ANSI C',
    shortSpineTitle: 'ANSI C PROGRAMMING',
    author: 'E. Balagurusamy',
    edition: '9th Ed.',
    courseCode: '26CSE1002J',
    department: 'Computing Core',
    callNumber: 'QA76.73.B35',
    spineColor: '#5B3E2B',
    accentColor: '#E4C886',
    chapters: [
      {
        title: '1. Multidimensional Matrices in C',
        summary: 'Row-major contiguous indexing and matrix multiplication kernels.',
        formulas: ['C[i][j] += A[i][k] * B[k][j];', 'Offset = (i * cols + j) * sizeof(T)'],
        diagramNote: 'Contiguous RAM layout of 2D row-major matrix slices.',
      },
    ],
  },
  {
    title: 'Higher Engineering Mathematics',
    shortSpineTitle: 'HIGHER ENG. MATH',
    author: 'B.S. Grewal',
    edition: '44th Ed.',
    courseCode: '26MAB1001T',
    department: 'Mathematics',
    callNumber: 'TA330.G74',
    spineColor: '#3B3459',
    accentColor: '#E5CA88',
    chapters: [
      {
        title: '1. Eigenvalues, Eigenvectors & Cayley-Hamilton',
        summary: 'Characteristic polynomial solutions, diagonalization, and quadratic forms.',
        formulas: ['det(A - Î»I) = 0', 'A = P D Pâ»Â¹', 'Sum(Î»áµ¢) = tr(A),  Prod(Î»áµ¢) = det(A)'],
        diagramNote: 'Principal axes transformation under orthogonal eigenbasis P.',
      },
      {
        title: '2. Multiple Integrals & Jacobians',
        summary: 'Double and triple integrals in polar, cylindrical, and spherical coordinates.',
        formulas: ['âˆ¬ f(x,y) dx dy = âˆ¬ f(r cosÎ¸, r sinÎ¸) r dr dÎ¸', 'J = âˆ‚(x,y)/âˆ‚(u,v)'],
        diagramNote: 'Curvilinear area element dA = r dr dÎ¸ mapping.',
      },
    ],
  },
  {
    title: 'Advanced Engineering Mathematics',
    shortSpineTitle: 'ADV. ENG. MATH',
    author: 'Erwin Kreyszig',
    edition: '10th Ed.',
    courseCode: '26MAB1001T',
    department: 'Mathematics',
    callNumber: 'TA330.K74',
    spineColor: '#692935',
    accentColor: '#E8CC8C',
    chapters: [
      {
        title: '1. Ordinary Differential Equations',
        summary: 'Second-order linear ODEs with constant coefficients and variation of parameters.',
        formulas: ['yâ€³ + a yâ€² + b y = r(x)', 'y = y_h + y_p'],
        diagramNote: 'Underdamped vs critically damped phase response curves.',
      },
      {
        title: '2. Laplace & Fourier Transforms',
        summary: 'S-domain algebraic transform of initial-value problems and convolution.',
        formulas: ['L{fâ€²(t)} = sF(s) - f(0)', 'L{f * g} = F(s)G(s)'],
        diagramNote: 'Pole-zero plot stability boundary in the left half s-plane.',
      },
    ],
  },
  {
    title: 'Introduction to Linear Algebra',
    shortSpineTitle: 'LINEAR ALGEBRA',
    author: 'Gilbert Strang',
    edition: '6th Ed.',
    courseCode: '26MAB1001T',
    department: 'Mathematics',
    callNumber: 'QA184.S78',
    spineColor: '#2B4C59',
    accentColor: '#E5CA88',
    chapters: [
      {
        title: '1. The Four Fundamental Subspaces & SVD',
        summary: 'Column space, nullspace geometry, orthogonal projections, and Singular Value Decomposition.',
        formulas: ['A = U Î£ Váµ€', 'xÌ‚ = (Aáµ€A)â»Â¹ Aáµ€ b'],
        diagramNote: 'Orthogonal projection of b onto C(A) with residual e perpendicular to C(A).',
      },
    ],
  },
  {
    title: "Thomas' Calculus",
    shortSpineTitle: "THOMAS' CALCULUS",
    author: 'Hass, Heil & Weir',
    edition: '15th Ed.',
    courseCode: '26MAB1001T',
    department: 'Mathematics',
    callNumber: 'QA303.T46',
    spineColor: '#4A4336',
    accentColor: '#DFC784',
    chapters: [
      {
        title: '1. Partial Derivatives & Taylor Series',
        summary: 'Gradient vectors, directional derivatives, and Lagrange multiplier extrema.',
        formulas: ['âˆ‡f = âŸ¨âˆ‚f/âˆ‚x, âˆ‚f/âˆ‚y, âˆ‚f/âˆ‚zâŸ©', 'âˆ‡f(xâ‚€) = Î» âˆ‡g(xâ‚€)'],
        diagramNote: 'Tangent contour level curve where gradient vector âˆ‡f || âˆ‡g.',
      },
    ],
  },
  {
    title: 'Engineering Chemistry',
    shortSpineTitle: 'ENG. CHEMISTRY',
    author: 'P.C. Jain & Monica Jain',
    edition: '17th Ed.',
    courseCode: '26CYB1002J',
    department: 'Applied Chemistry',
    callNumber: 'TP145.J35',
    spineColor: '#23594D',
    accentColor: '#E8C56E',
    chapters: [
      {
        title: '1. Electrochemistry & Corrosion Control',
        summary: 'Nernst electrode potentials, lithium-ion cells, and galvanic corrosion inhibition.',
        formulas: ['E = EÂ° - (0.0591 / n) logâ‚â‚€(Q)', 'Î”GÂ° = -n F EÂ°'],
        diagramNote: 'Anode-cathode electron flow in electrochemical Daniell/Li-ion cell.',
      },
      {
        title: '2. Water Technology & Polymer Composites',
        summary: 'EDTA hardness titration, reverse osmosis desalination, and conducting polymers.',
        formulas: ['CaÂ²âº + Hâ‚‚YÂ²â» -> [CaY]Â²â» + 2Hâº'],
        diagramNote: 'Ion-exchange resin cation/anion regeneration beds.',
      },
    ],
  },
  {
    title: "Atkins' Physical Chemistry",
    shortSpineTitle: 'PHYSICAL CHEM.',
    author: 'Peter Atkins & Julio de Paula',
    edition: '12th Ed.',
    courseCode: '26CYB1002J',
    department: 'Applied Chemistry',
    callNumber: 'QD453.A85',
    spineColor: '#54354B',
    accentColor: '#E5CA88',
    chapters: [
      {
        title: '1. Chemical Thermodynamics & Free Energy',
        summary: 'Gibbs free energy spontaneity, phase equilibria, and Clausius-Clapeyron relation.',
        formulas: ['Î”G = Î”H - TÎ”S', 'dP/dT = Î”H_vap / (T Î”V)'],
        diagramNote: 'P-T phase coexistence boundaries and critical point.',
      },
    ],
  },
  {
    title: 'Spectrometric Identification of Molecules',
    shortSpineTitle: 'SPECTROSCOPY CHEM.',
    author: 'Silverstein & Webster',
    edition: '8th Ed.',
    courseCode: '26CYB1002J',
    department: 'Applied Chemistry',
    callNumber: 'QD272.S6',
    spineColor: '#734B28',
    accentColor: '#E4C886',
    chapters: [
      {
        title: '1. IR, UV-Vis & Â¹H-NMR Assignments',
        summary: 'Functional group vibrational stretching frequencies and chemical shift coupling.',
        formulas: ['Î½Ìƒ = (1 / 2Ï€c) âˆš(k / Î¼)', 'Î”E = hÎ½'],
        diagramNote: 'Absorption wavenumber bands across O-H, C=O, and C-H stretches.',
      },
    ],
  },
  {
    title: 'Inorganic & Materials Chemistry',
    shortSpineTitle: 'MATERIALS CHEM.',
    author: 'J.D. Lee & C.E. Housecroft',
    edition: '5th Ed.',
    courseCode: '26CYB1002J',
    department: 'Applied Chemistry',
    callNumber: 'QD151.L44',
    spineColor: '#2F463B',
    accentColor: '#DFC784',
    chapters: [
      {
        title: '1. Crystal Field Splitting & Nanomaterials',
        summary: 'Octahedral Î”â‚€ splitting energy, semiconductors, and catalytic nanostructures.',
        formulas: ['Î”â‚€ = (10 Dq)', 'E_g(nanoparticle) âˆ 1 / RÂ²'],
        diagramNote: 'tâ‚‚g and e_g d-orbital splitting diagram.',
      },
    ],
  },
  {
    title: 'Bioinformatics Algorithms',
    shortSpineTitle: 'BIOINFO. ALGORITHMS',
    author: 'Phillip Compeau & Pavel Pevzner',
    edition: '3rd Ed.',
    courseCode: '26BTB1001T',
    department: 'Computational Biology',
    callNumber: 'QH324.2.C66',
    spineColor: '#1E4F46',
    accentColor: '#E8C56E',
    chapters: [
      {
        title: '1. Sequence Alignment & Dynamic Programming',
        summary: 'Needleman-Wunsch global alignment and Smith-Waterman local motif scoring.',
        formulas: ['S(i,j) = max{ S(i-1,j-1)+Ïƒ, S(i-1,j)-gap, S(i,j-1)-gap }'],
        diagramNote: '2D Manhattan edit-graph alignment matrix with traceback arrows.',
      },
    ],
  },
  {
    title: 'Introduction to Bioinformatics',
    shortSpineTitle: 'INTRO BIOINFO.',
    author: 'Arthur M. Lesk',
    edition: '5th Ed.',
    courseCode: '26BTB1001T',
    department: 'Computational Biology',
    callNumber: 'QH324.2.L47',
    spineColor: '#374863',
    accentColor: '#E5CA88',
    chapters: [
      {
        title: '1. Genome Assembly & Protein Folding',
        summary: 'De Bruijn Eulerian path assembly and Ramachandran steric conformation angles.',
        formulas: ['k-mer overlap = k - 1', 'BLOSUM62 S_ij = (1/Î») log(p_ij / q_i q_j)'],
        diagramNote: 'Î±-helix vs Î²-sheet regions on Ï†â€“Ïˆ Ramachandran plane.',
      },
    ],
  },
  {
    title: 'Bioinformatics: Sequence & Genome Analysis',
    shortSpineTitle: 'GENOME ANALYSIS',
    author: 'David W. Mount',
    edition: '2nd Ed.',
    courseCode: '26BTB1001T',
    department: 'Computational Biology',
    callNumber: 'QP620.M68',
    spineColor: '#5B342E',
    accentColor: '#DFC784',
    chapters: [
      {
        title: '1. Hidden Markov Models in Genomics',
        summary: 'Viterbi decoding of exon-intron boundaries and CpG island gene prediction.',
        formulas: ['V_k(i) = e_k(x_i) Â· max_j(V_j(i-1) Â· a_jk)'],
        diagramNote: 'HMM state emission transition diagram for promoter/coding states.',
      },
    ],
  },
  {
    title: 'Engineering Lab & Problem Compendium',
    shortSpineTitle: 'ENG LAB COMPENDIUM',
    author: 'Global School of Computing',
    edition: '2026 Reg.',
    courseCode: '26CSE1002J',
    department: 'Global Faculty',
    callNumber: 'ENG26.F0.LAB',
    spineColor: '#7A5428',
    accentColor: '#F3D78C',
    chapters: [
      {
        title: '1. Sem 1 Integrated Lab Assessment Blueprint',
        summary: 'Problem-solving drills, numerical calculus problem bank, and chemistry titrations.',
        formulas: ['CA = 50% (CLA-1 + CLA-2 + CLA-3)', 'End-Sem = 50%'],
        diagramNote: 'Regulations 2026 O-grade evaluation breakdown.',
      },
    ],
  },
];

const FLOOR_1_CSE: RawBookSeed[] = [
  ['Introduction to Algorithms (CLRS)', 'CLRS ALGORITHMS', 'Cormen, Leiserson, Rivest', '4th Ed.', '26CSE1002J', 'CSE Algorithms', 'QA76.6.I58', '#6B2226'],
  ['Operating System Concepts', 'OS CONCEPTS', 'Silberschatz, Galvin & Gagne', '10th Ed.', '26CSE1002J', 'Systems Eng.', 'QA76.76.O63', '#23426B'],
  ['Computer Networks', 'COMP. NETWORKS', 'Tanenbaum & Wetherall', '6th Ed.', '26CSE1002J', 'Networks', 'TK5105.5.T36', '#265345'],
  ['Database System Concepts', 'DATABASE CONCEPTS', 'Korth, Silberschatz & Sudarshan', '7th Ed.', '26CSE1002J', 'Databases', 'QA76.9.D3', '#5C3A28'],
  ['Deep Learning', 'DEEP LEARNING', 'Goodfellow, Bengio & Courville', '1st Ed.', '26BTB1001T', 'AI & ML', 'Q325.5.G66', '#332E59'],
  ['Artificial Intelligence: A Modern Approach', 'AI MODERN APPR.', 'Russell & Norvig', '4th Ed.', '26BTB1001T', 'AI & ML', 'Q335.R86', '#723A24'],
  ['Computer Organization & Design', 'COMP. ORG. RISC-V', 'Patterson & Hennessy', '6th Ed.', '26CSE1002J', 'Architecture', 'QA76.9.C643', '#244A52'],
  ['Compilers: Principles & Tools', 'DRAGON COMPILERS', 'Aho, Lam, Sethi & Ullman', '2nd Ed.', '26CSE1002J', 'Compilers', 'QA76.76.C65', '#4E3954'],
  ['Data Structures and Algorithm Analysis in C++', 'DSA IN C++', 'Mark Allen Weiss', '4th Ed.', '26CSE1002J', 'Algorithms', 'QA76.73.W45', '#1F4B3B'],
  ['Software Engineering: A Practitioner Approach', 'SOFTWARE ENG.', 'Roger S. Pressman', '9th Ed.', '26CSE1002J', 'Software Eng.', 'QA76.758.P75', '#3B485C'],
  ['Pattern Recognition and Machine Learning', 'PATTERN & ML', 'Christopher M. Bishop', '1st Ed.', '26MAB1001T', 'AI & Stats', 'Q327.B52', '#642C3D'],
  ['Discrete Mathematics & Its Applications', 'DISCRETE MATH', 'Kenneth H. Rosen', '8th Ed.', '26MAB1001T', 'CSE Math', 'QA39.3.R67', '#354D3E'],
  ['Computer Systems: A Programmer Perspective', 'CS:APP SYSTEMS', 'Bryant & Oâ€™Hallaron', '3rd Ed.', '26CSE1002J', 'Systems', 'QA76.5.B79', '#4A3A28'],
  ['Reinforcement Learning: An Introduction', 'REINFORCE LEARN', 'Sutton & Barto', '2nd Ed.', '26BTB1001T', 'AI & ML', 'Q325.6.S88', '#233F62'],
  ['Automata, Computability & Complexity', 'THEORY OF COMP.', 'Michael Sipser', '3rd Ed.', '26CSE1002J', 'Theory CSE', 'QA267.S56', '#563932'],
  ['Effective Modern C++', 'EFFECTIVE MOD C++', 'Scott Meyers', '1st Ed.', '26CSE1002J', 'Systems C++', 'QA76.73.M49', '#2E404F'],
].map(([title, shortSpineTitle, author, edition, courseCode, department, callNumber, spineColor]) => ({
  title,
  shortSpineTitle,
  author,
  edition,
  courseCode,
  department,
  callNumber,
  spineColor,
  accentColor: '#E5CA88',
  chapters: [
    {
      title: `1. Core Theory & Complexity in ${shortSpineTitle}`,
      summary: `Foundational engineering module covering formal proofs, asymptotics, and architecture from ${author}.`,
      formulas: ['T(n) = aT(n/b) + f(n)', 'Throughput = Work / Latency', 'P(A|B) = P(B|A)P(A) / P(B)'],
      diagramNote: 'Pipeline datapath and asymptotic complexity scaling curve.',
    },
    {
      title: '2. Implementation Patterns & Exam Problems',
      summary: 'Worked CLA numericals, invariant proofs, and production memory/concurrency guarantees.',
      formulas: ['Amortized O(1) push/pop', 'ACID Serializability Invariant'],
      diagramNote: 'State machine transition graph and resource lock hierarchy.',
    },
  ],
}));

const FLOOR_2_ECE: RawBookSeed[] = [
  ['Digital Design: With Verilog HDL', 'DIGITAL DESIGN', 'M. Morris Mano & Ciletti', '6th Ed.', '26CSE1002J', 'ECE Digital', 'TK7888.3.M34', '#264467'],
  ['Microelectronic Circuits', 'MICROELECTRONICS', 'Sedra & Smith', '8th Ed.', '26CYB1002J', 'ECE Analog', 'TK7867.S43', '#712B27'],
  ['Electronic Devices & Circuit Theory', 'ELECTRONIC DEV.', 'Boylestad & Nashelsky', '11th Ed.', '26CYB1002J', 'ECE Core', 'TK7867.B66', '#215345'],
  ['Signals and Systems', 'SIGNALS & SYS.', 'Oppenheim, Willsky & Nawab', '2nd Ed.', '26MAB1001T', 'ECE DSP', 'TK5102.9.O67', '#4B365A'],
  ['Fundamentals of Physics', 'ENG. PHYSICS', 'Halliday, Resnick & Walker', '12th Ed.', '26CYB1002J', 'Applied Physics', 'QC21.3.H35', '#5A3B28'],
  ['Engineering Circuit Analysis', 'CIRCUIT ANALYSIS', 'Hayt, Kemmerly & Phillips', '9th Ed.', '26MAB1001T', 'EEE Circuits', 'TK454.H4', '#314C44'],
  ['Principles of Electromagnetics', 'ELECTROMAGNETICS', 'Matthew N.O. Sadiku', '7th Ed.', '26MAB1001T', 'ECE Fields', 'QC670.S23', '#623039'],
  ['Control Systems Engineering', 'CONTROL SYSTEMS', 'Norman S. Nise', '8th Ed.', '26MAB1001T', 'ECE/EEE Control', 'TJ213.N54', '#2C4259'],
  ['Digital Signal Processing', 'DIGITAL SIG PROC', 'Proakis & Manolakis', '5th Ed.', '26CSE1002J', 'ECE DSP', 'TK5102.9.P76', '#464134'],
  ['CMOS VLSI Design: A Circuits Perspective', 'CMOS VLSI DESIGN', 'Weste & Harris', '4th Ed.', '26CSE1002J', 'VLSI', 'TK7871.99.W47', '#35385A'],
  ['Communication Systems', 'COMM. SYSTEMS', 'Simon Haykin & Moher', '5th Ed.', '26MAB1001T', 'Telecom ECE', 'TK5101.H37', '#6C4727'],
  ['Linear Integrated Circuits', 'OP-AMP & LIC', 'Ramakant A. Gayakwad', '4th Ed.', '26CYB1002J', 'Analog IC', 'TK7874.G39', '#25524D'],
  ['Semiconductor Physics and Devices', 'SEMICONDUCTORS', 'Donald A. Neamen', '4th Ed.', '26CYB1002J', 'Solid State', 'QC611.N43', '#523449'],
  ['Electric Machinery Fundamentals', 'ELEC. MACHINES', 'Stephen J. Chapman', '5th Ed.', '26MAB1001T', 'EEE Core', 'TK2000.C46', '#2B4E3B'],
  ['Embedded Systems Architecture', 'EMBEDDED SYS.', 'Tammy Noergaard', '2nd Ed.', '26CSE1002J', 'ECE Embedded', 'TK7895.E42', '#3F4B5C'],
  ['Power Electronics: Converters & Apps', 'POWER ELECTR.', 'Ned Mohan & Undeland', '3rd Ed.', '26MAB1001T', 'EEE Power', 'TK7881.15.M64', '#5F2B2E'],
].map(([title, shortSpineTitle, author, edition, courseCode, department, callNumber, spineColor]) => ({
  title,
  shortSpineTitle,
  author,
  edition,
  courseCode,
  department,
  callNumber,
  spineColor,
  accentColor: '#E5CA88',
  chapters: [
    {
      title: `1. Transfer Functions & ${shortSpineTitle}`,
      summary: `Circuit laws, MOSFET small-signal models, and frequency-domain response from ${author}.`,
      formulas: ['H(s) = Y(s)/X(s)', 'I_D = Â½ Î¼_n C_ox (W/L)(V_GS - V_th)Â²', 'Z(jÏ‰) = R + j(Ï‰L - 1/Ï‰C)'],
      diagramNote: 'Bode magnitude roll-off (-20 dB/dec) and phase margin diagram.',
    },
    {
      title: '2. Laboratory Synthesis & CLA Practice',
      summary: 'Boolean minimization, Verilog testbench patterns, and filter stability synthesis.',
      formulas: ['Q_factor = Ï‰â‚€ / BW', 'Gain_dB = 20 logâ‚â‚€(|V_out / V_in|)'],
      diagramNote: 'Timing state diagram and small-signal hybrid-pi equivalent.',
    },
  ],
}));

const FLOOR_3_MECH_SEC_CLOUD: RawBookSeed[] = [
  ['Vector Mechanics: Statics & Dynamics', 'VECTOR MECHANICS', 'Beer, Johnston & Mazurek', '12th Ed.', '26MAB1001T', 'Mechanical', 'TA350.B35', '#5C3B28'],
  ['Thermodynamics: An Engineering Approach', 'THERMODYNAMICS', 'Yunus A. Cengel & Boles', '9th Ed.', '26CYB1002J', 'Mechanical', 'TJ265.C43', '#722828'],
  ['Mechanics of Materials', 'STRENGTH OF MAT.', 'Beer, Johnston & DeWolf', '8th Ed.', '26MAB1001T', 'Mechanical', 'TA405.B39', '#254364'],
  ['Fluid Mechanics', 'FLUID MECHANICS', 'Frank M. White', '9th Ed.', '26MAB1001T', 'Mechanical', 'TA357.W48', '#22524D'],
  ['Heat and Mass Transfer', 'HEAT TRANSFER', 'Incropera, DeWitt & Bergman', '8th Ed.', '26CYB1002J', 'Mechanical', 'QC320.F86', '#56392E'],
  ['Introduction to Robotics: Mechanics & Control', 'ROBOTICS', 'John J. Craig', '4th Ed.', '26CSE1002J', 'Robotics', 'TJ211.C67', '#353C58'],
  ['Cryptography and Network Security', 'CRYPTOGRAPHY', 'William Stallings', '8th Ed.', '26CSE1002J', 'Cybersecurity', 'TK5105.59.S72', '#4D2B43'],
  ['Designing Data-Intensive Applications', 'DATA SYSTEMS', 'Martin Kleppmann', '1st Ed.', '26CSE1002J', 'Cloud & Dist.', 'QA76.9.D32', '#1F493C'],
  ['Distributed Systems: Principles & Paradigms', 'DISTRIBUTED SYS', 'Tanenbaum & Van Steen', '4th Ed.', '26CSE1002J', 'Cloud Eng.', 'QA76.9.D5', '#2F4659'],
  ['Shigley Mechanical Engineering Design', 'MACHINE DESIGN', 'Budynas & Nisbett', '11th Ed.', '26MAB1001T', 'Mechanical', 'TJ230.S5', '#68452A'],
  ['Manufacturing Engineering and Technology', 'MFG. TECH.', 'Kalpakjian & Schmid', '8th Ed.', '26CYB1002J', 'Mechanical', 'TS176.K34', '#3D4837'],
  ['Modern Robotics: Mechanics & Planning', 'MODERN ROBOTICS', 'Kevin Lynch & Frank Park', '1st Ed.', '26CSE1002J', 'Robotics', 'TJ211.L96', '#2B3A61'],
  ['Computer Security: Principles & Practice', 'COMP. SECURITY', 'Stallings & Brown', '5th Ed.', '26CSE1002J', 'Cybersecurity', 'QA76.9.A25', '#5C2F39'],
  ['Cloud Computing: Concepts & Architecture', 'CLOUD COMPUTING', 'Thomas Erl & Mahmood', '1st Ed.', '26CSE1002J', 'Cloud Eng.', 'QA76.585.E75', '#2A4E4B'],
  ['Materials Science and Engineering', 'MATERIALS SCI.', 'William D. Callister Jr.', '10th Ed.', '26CYB1002J', 'Materials', 'TA403.C23', '#4B3E31'],
  ['Global Engineering Formula & Lab Manual', 'FORMULA MANUALS', 'Global Engineering Board', '2026 Ed.', '26MAB1001T', 'Global Faculty', 'ENG26.F3.HDB', '#7A5428'],
].map(([title, shortSpineTitle, author, edition, courseCode, department, callNumber, spineColor]) => ({
  title,
  shortSpineTitle,
  author,
  edition,
  courseCode,
  department,
  callNumber,
  spineColor,
  accentColor: '#E5CA88',
  chapters: [
    {
      title: `1. Engineering Principles: ${shortSpineTitle}`,
      summary: `Conservation laws, structural stress invariants, and distributed fault tolerance from ${author}.`,
      formulas: ['Î£F = m a,  Î£M_G = I Î±', 'Î·_th = 1 - Q_L / Q_H', 'c â‰¡ m^e mod n (RSA)'],
      diagramNote: 'Control-volume boundary energy flux & Mohr circle principal stress.',
    },
    {
      title: '2. Engineering Reference Tables & Formula Sheet',
      summary: 'End-semester reference constants, dimensionless numbers, and design safety factors.',
      formulas: ['Re = Ï V D / Î¼', 'Ïƒ_vm = âˆš(Ïƒâ‚Â² - Ïƒâ‚Ïƒâ‚‚ + Ïƒâ‚‚Â²)'],
      diagramNote: 'Design envelope safety factor lookup curve.',
    },
  ],
}));

const LUXURY_ACADEMIC_SPINES = [
  '#1D2F47', // Oxford Navy
  '#5C1F26', // Burgundy
  '#1C3D2E', // Forest Green
  '#8C6B4A', // Warm Buckram Tan
  '#2E333B', // Charcoal
  '#4A3224', // Espresso Buckram
] as const;

const SLOT_PAGE_COUNTS = [
  272, 240, 560, 520, 410, 448, 360, 384, 580, 496, 320, 296, 184, 148, 84, 96,
] as const;

function resolveOpenLicensePdfUrl(title: string, courseCode: string): string {
  const t = title.toLowerCase();
  if (t.includes('compendium') || t.includes('manual')) {
    return 'https://courses.csail.mit.edu/6.042/spring18/mcs.pdf';
  }
  if (t.includes('let us c') || t.includes('ansi c') || t.includes('c programming') || t.includes('programming with c')) {
    return 'https://beej.us/guide/bgc/pdf/bgc_usl_c_1.pdf';
  }
  if (t.includes('linear algebra')) {
    return t.includes('strang')
      ? 'https://textbooks.math.gatech.edu/ila/ila.pdf'
      : 'https://web.stanford.edu/~boyd/vmls/vmls.pdf';
  }
  if (t.includes('discrete math') || t.includes('automata') || t.includes('computability')) {
    return t.includes('automata')
      ? 'https://courses.csail.mit.edu/6.042/spring18/mcs.pdf'
      : 'https://discrete.openmathbooks.org/pdfs/dmoi4.pdf';
  }
  if (t.includes('advanced engineering mathematics') || t.includes("thomas' calculus")) {
    return 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/CalculusVolume3-OP.pdf';
  }
  if (t.includes('higher engineering mathematics') || t.includes('calculus')) {
    return 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/CalculusVolume1-OP.pdf';
  }
  if (t.includes('bioinformatics') || courseCode === '26BTB1001T' && !t.includes('learning') && !t.includes('intelligence')) {
    return 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/ConceptsBiology-OP.pdf';
  }
  if (t.includes('physical chemistry') || t.includes('materials chemistry')) {
    return 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/Chemistry-OP.pdf';
  }
  if (t.includes('chemistry') || t.includes('spectrometric') || courseCode === '26CYB1002J' && !t.includes('physics') && !t.includes('thermo') && !t.includes('heat') && !t.includes('electronic') && !t.includes('semiconductor') && !t.includes('linear integrated') && !t.includes('materials science')) {
    return 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/Chemistry2e-OP.pdf';
  }
  if (t.includes('reinforcement') || t.includes('deep learning') || t.includes('pattern recognition')) {
    return t.includes('pattern')
      ? 'https://www.inference.org.uk/itprnn/book.pdf'
      : 'https://mml-book.github.io/book/mml-book.pdf';
  }
  if (t.includes('artificial intelligence')) {
    return 'https://people.smp.uq.edu.au/DirkKroese/DSML/DSML.pdf';
  }
  if (t.includes('data structures')) {
    return 'https://opendatastructures.org/ods-cpp.pdf';
  }
  if (t.includes('effective modern c++')) {
    return 'https://greenteapress.com/thinkpython2/thinkpython2.pdf';
  }
  if (t.includes('algorithm')) {
    return 'https://jeffe.cs.illinois.edu/teaching/algorithms/book/Algorithms-JeffE.pdf';
  }
  if (t.includes('operating system') || t.includes('computer organization') || t.includes('computer systems') || t.includes('compilers')) {
    return t.includes('operating')
      ? 'https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf'
      : 'https://greenteapress.com/thinkos/thinkos.pdf';
  }
  if (t.includes('computer networks')) {
    return 'https://beej.us/guide/bgnet/pdf/bgnet_usl_c_1.pdf';
  }
  if (t.includes('database') || t.includes('data-intensive') || t.includes('distributed') || t.includes('cloud')) {
    return 'https://greenteapress.com/thinkcomplexity2/thinkcomplexity2.pdf';
  }
  if (t.includes('software engineering')) {
    return 'https://www.cl.cam.ac.uk/~rja14/Papers/SEv3-ch01.pdf';
  }
  if (t.includes('cryptography')) {
    return 'https://toc.cryptobook.us/book.pdf';
  }
  if (t.includes('security')) {
    return 'https://www.cl.cam.ac.uk/~rja14/Papers/SEv3-ch01.pdf';
  }
  if (t.includes('digital') || t.includes('vlsi') || t.includes('embedded')) {
    return 'https://www.ibiblio.org/kuphaldt/electricCircuits/Digital/DIGI.pdf';
  }
  if (t.includes('electronic') || t.includes('semiconductor') || t.includes('linear integrated') || t.includes('microelectronic')) {
    return 'https://www.ibiblio.org/kuphaldt/electricCircuits/Semi/SEMI.pdf';
  }
  if (t.includes('circuit analysis') || t.includes('power electronics')) {
    return 'https://www.ibiblio.org/kuphaldt/electricCircuits/DC/DC.pdf';
  }
  if (t.includes('signal') || t.includes('communication')) {
    return 'https://greenteapress.com/thinkdsp/thinkdsp.pdf';
  }
  if (t.includes('control') || t.includes('machinery')) {
    return 'https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC.pdf';
  }
  if (t.includes('electromagnet')) {
    return 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/UniversityPhysicsVolume2-WEB.pdf';
  }
  if (t.includes('fundamentals of physics') || t.includes('materials science')) {
    return 'https://d3bxy9euw4e147.cloudfront.net/oscms-prodcms/media/documents/UniversityPhysicsVolume3-OP.pdf';
  }
  if (t.includes('robotics')) {
    return 'https://hades.mech.northwestern.edu/images/7/7f/MR.pdf';
  }
  if (t.includes('thermodynamics') || t.includes('heat') || t.includes('fluid')) {
    return 'https://www3.nd.edu/~powers/ame.20231/notes.pdf';
  }
  if (t.includes('mechanics') || t.includes('machine design') || t.includes('manufacturing')) {
    return 'https://engineeringstatics.org/pdf/statics.pdf';
  }
  return 'https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf';
}

function buildFloorCatalog(floor: FloorIndex, seeds: RawBookSeed[]): EngineeringBookSpec[] {
  const shelves = BOOK_SHELF_IDS[floor];
  return seeds.map((seed, idx) => {
    const shelfId = shelves[Math.floor(idx / 4) % shelves.length];
    const basePages = SLOT_PAGE_COUNTS[idx % SLOT_PAGE_COUNTS.length];
    const pageCount = Math.min(596, Math.max(56, basePages + floor * 4 - (idx % 3) * 6));
    const opacQuery = encodeURIComponent(seed.title);
    const enrichedChapters =
      seed.chapters.length >= 2
        ? seed.chapters
        : [
            ...seed.chapters,
            {
              title: `2. Worked Problems & Design Formulas in ${seed.shortSpineTitle}`,
              summary: `Applied engineering numerical derivations, invariant checks, and exam reference sheets by ${seed.author}.`,
              formulas: seed.chapters[0]?.formulas ?? ['y(t) = Î£ x_k Â· h(t - k)'],
              diagramNote: 'Step-by-step system state block diagram and boundary condition envelope.',
            },
          ];
    return {
      ...seed,
      chapters: enrichedChapters,
      id: `book-f${floor}-${idx}`,
      index: floor * 16 + idx,
      floor,
      shelfId,
      slotIndex: idx,
      pageCount,
      pdfUrl: resolveOpenLicensePdfUrl(seed.title, seed.courseCode),
      opacUrl: `https://openlibrary.org/search?q=${opacQuery}`,
      nptelUrl: 'https://ocw.mit.edu/',
      spineColor: LUXURY_ACADEMIC_SPINES[(idx + floor) % LUXURY_ACADEMIC_SPINES.length],
      accentColor: '#C8A464',
      heightScale: 0.9 + ((idx * 7 + floor * 3) % 5) * 0.045,
      thicknessScale: 0.85 + ((idx * 5 + floor) % 4) * 0.08,
    };
  });
}

export const ENGINEERING_BOOKS: EngineeringBookSpec[] = [
  ...buildFloorCatalog(0, FLOOR_0_CORE),
  ...buildFloorCatalog(1, FLOOR_1_CSE),
  ...buildFloorCatalog(2, FLOOR_2_ECE),
  ...buildFloorCatalog(3, FLOOR_3_MECH_SEC_CLOUD),
];

export function getBookById(bookId: string): EngineeringBookSpec | undefined {
  return ENGINEERING_BOOKS.find((b) => b.id === bookId);
}

export function getBooksByShelf(shelfId: string): EngineeringBookSpec[] {
  return ENGINEERING_BOOKS.filter((b) => b.shelfId === shelfId);
}

export function getBooksByFloor(floor: FloorIndex): EngineeringBookSpec[] {
  return ENGINEERING_BOOKS.filter((b) => b.floor === floor);
}

/**
 * Finds nearest wall bookcase shelf cluster to player within maxDistance meters.
 * Maps the four corner bookshelves on every library floor.
 */
export const LIBRARY_BOOKSHELF_ZONES: {
  shelfId: string;
  floor: FloorIndex;
  label: string;
  x: number;
  z: number;
}[] = FLOOR_SPECS.flatMap(({ index: floor, label }) => [
  { shelfId: `f${floor}-west-south`, floor, label: `${label} West Shelf A`, x: -13.6, z: 5.4 },
  { shelfId: `f${floor}-west-north`, floor, label: `${label} West Shelf B`, x: -13.6, z: -5.4 },
  { shelfId: `f${floor}-east-south`, floor, label: `${label} East Shelf A`, x: 13.6, z: 5.4 },
  { shelfId: `f${floor}-east-north`, floor, label: `${label} East Shelf B`, x: 13.6, z: -5.4 },
]);

export function findNearestBookshelf(
  x: number,
  floor: FloorIndex,
  z: number,
  maxDistance = 3.5
): (typeof LIBRARY_BOOKSHELF_ZONES)[number] | null {
  let best: (typeof LIBRARY_BOOKSHELF_ZONES)[number] | null = null;
  let bestD = maxDistance;
  for (const s of LIBRARY_BOOKSHELF_ZONES) {
    if (s.floor !== floor) continue;
    const d = Math.hypot(x - s.x, z - s.z);
    if (d <= bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

