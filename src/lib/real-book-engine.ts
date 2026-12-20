import type { EngineeringBookSpec } from '@/config/engineering-books';

export interface BookChapterTocEntry {
  chapterIndex: number;
  title: string;
  startPage: number;
  endPage: number;
}

export interface VirtualBookPage {
  pageNumber: number;
  totalPages: number;
  chapterIndex: number;
  chapterTitle: string;
  sectionTitle: string;
  bodyParagraphs: string[];
  equations: string[];
  workedExample: {
    problem: string;
    solution: string;
  };
  schematicNote: string;
  isCoverPage: boolean;
}

interface AuthoredSection {
  title: string;
  summary: string;
  explanation: string;
  equations: string[];
  problem: string;
  solution: string;
  diagram: string;
}

export type BookDisciplineKey =
  | 'c'
  | 'math'
  | 'chem'
  | 'bio'
  | 'cs'
  | 'ece'
  | 'mech'
  | 'sec';

export function resolveBookDiscipline(book: EngineeringBookSpec): BookDisciplineKey {
  const code = book.courseCode.toUpperCase();
  const title = book.title.toLowerCase();
  const dept = book.department.toLowerCase();

  // Shelf books carry a plain department; map it first.
  if (dept === 'biology') return 'bio';
  if (dept === 'chemistry') return 'chem';
  if (dept === 'mathematics') return 'math';
  if (dept === 'physics' || dept === 'electronics') return 'ece';
  if (dept === 'mechanical') return 'mech';
  if (dept === 'programming' && /\bc\b|beej’s guide to c/i.test(book.title)) return 'c';
  if (dept === 'programming' || dept === 'computer science') return 'cs';

  if (
    title.includes('bioinformatics') ||
    title.includes('genome') ||
    dept.includes('computational biology') ||
    (code.includes('BTB') &&
      !title.includes('learning') &&
      !title.includes('intelligence'))
  ) {
    return 'bio';
  }
  if (
    title.includes('chemistry') ||
    title.includes('spectrometric') ||
    dept.includes('chemistry')
  ) {
    return 'chem';
  }
  if (
    code.includes('CSE1002') &&
    (title.includes('c programming') ||
      title.includes('let us c') ||
      title.includes('ansi c') ||
      title.includes('programming with c'))
  ) {
    return 'c';
  }
  if (
    code.includes('MAB') ||
    title.includes('calculus') ||
    title.includes('linear algebra') ||
    title.includes('discrete math') ||
    title.includes('mathematics')
  ) {
    return 'math';
  }
  if (title.includes('cryptography') || title.includes('security')) {
    return 'sec';
  }
  if (
    book.floor === 2 ||
    dept.includes('ece') ||
    dept.includes('eee') ||
    dept.includes('physics') ||
    dept.includes('vlsi') ||
    title.includes('circuit') ||
    title.includes('signal') ||
    title.includes('digital') ||
    title.includes('electromagnet') ||
    title.includes('control')
  ) {
    return 'ece';
  }
  if (
    dept.includes('mechanical') ||
    dept.includes('robotics') ||
    dept.includes('materials') ||
    title.includes('thermo') ||
    title.includes('fluid') ||
    title.includes('mechanics')
  ) {
    return 'mech';
  }
  return 'cs';
}

const DISCIPLINE_HANDBOOK_SECTIONS: Record<BookDisciplineKey, AuthoredSection[]> = {
  bio: [
    {
      title: 'Needleman-Wunsch Global Sequence Alignment',
      summary:
        'Dynamic programming aligns two full-length homologous DNA or protein sequences by computing optimal prefix scores across a two-dimensional edit grid.',
      explanation:
        'At cell (i, j), recurrence transitions evaluate diagonal nucleotide substitution using BLOSUM62 or PAM250 matrices against linear gap insertion and deletion penalties. Backtracking from the bottom-right terminal cell reconstructs conserved motifs and ancestral indels.',
      equations: [
        'F(i, j) = max{ F(i-1, j-1) + s(a_i, b_j), F(i-1, j) - d, F(i, j-1) - d }',
        'Gap affine cost: W(k) = g_open + (k - 1) * g_extend',
      ],
      problem: 'Score an aligned DNA motif of match=+2, mismatch=-1, gap=-2 across 8 identical bases and 2 indels.',
      solution: 'Net global alignment score evaluates to 8(2) - 2(2) = +12 bits across the full query.',
      diagram: 'Manhattan edit graph showing diagonal base match edges and vertical deletion arcs.',
    },
    {
      title: 'Smith-Waterman Local Motif Discovery',
      summary:
        'Unlike global alignment, local alignment zeroes negative cumulative scores so structurally conserved protein domains stand out cleanly inside unrelated genomes.',
      explanation:
        'Traceback begins at the highest-scoring interior matrix cell and terminates immediately upon encountering zero. BLAST accelerates Smith-Waterman queries heuristically via k-mer seed hashing and gapped X-drop extensions.',
      equations: [
        'H(i, j) = max{ 0, H(i-1, j-1) + s(a_i, b_j), H(i-1, j) - d, H(i, j-1) - d }',
        'E-value = K * m * n * exp(-lambda * S)',
      ],
      problem: 'Compute expected random hits for score S=42 when effective search space m*n = 10^8 and lambda=0.318, K=0.13.',
      solution: 'Karlin-Altschul expectation E = 0.13 * 10^8 * exp(-13.356) ≈ 0.020 statistically significant matches.',
      diagram: 'Seeded dot-plot matrix highlighting zero-floored high-scoring segment pair islands.',
    },
    {
      title: 'De Bruijn Graph Genome Assembly & k-mer Contigs',
      summary:
        'Short-read sequencing fragments DNA into overlapping k-mers, reformulating genome reconstruction into finding an Eulerian walk visiting every (k-1)-mer directed edge.',
      explanation:
        'Representing k-mers as directed edges rather than vertices collapses overlap resolution from intractable Hamiltonian paths to linear-time Eulerian traversal. Paired-end insert distances and coverage depth resolve repeat-induced graph bubbles.',
      equations: [
        'Edges |E| = distinct k-mers, Vertices |V| = unique (k-1)-mers',
        'Lander-Waterman coverage C = (L * N) / G',
      ],
      problem: 'Calculate expected fold sequencing depth C for 30M reads of length 150 bp covering a 4.5 Mbp bacterial chromosome.',
      solution: 'Coverage depth C = (150 * 30,000,000) / 4,500,000 = 1000x redundant read coverage.',
      diagram: 'Directed de Bruijn cycle merging homozygous SNPs before resolving tandem repeats.',
    },
    {
      title: 'Hidden Markov Models for Exon-Intron Gene Finding',
      summary:
        'Probabilistic Markov state topologies model genomic heterogeneity across CpG islands, promoter TATA boxes, donor/acceptor splice junctions, and noncoding introns.',
      explanation:
        'Given observed FASTA nucleotide emissions, the Viterbi algorithm decodes the maximum-a-posteriori hidden annotation path, while Forward-Backward posteriors measure splice-site confidence per exon.',
      equations: [
        'v_k(i) = e_k(x_i) * max_j(v_j(i-1) * a_jk)',
        'log P(X | theta) = sum_i log(sum_k alpha_k(i))',
      ],
      problem: 'Evaluate emission log-likelihood when a CpG transition occurs at probability a=0.72 and G emission e=0.38.',
      solution: 'Log2 contribution evaluates to log2(0.72 * 0.38) = -1.87 bits along the annotated Viterbi state.',
      diagram: 'State machine transitioning across 5-prime UTR, exon triplet codons, splice donor GT, and intron states.',
    },
    {
      title: 'Ramachandran Dihedral Angles & Protein Secondary Structure',
      summary:
        'Polypeptide backbone steric hindrance confines backbone phi (C-N-Ca-C) and psi (N-Ca-C-N) torsional rotations to distinct sterically allowed conformational islands.',
      explanation:
        'Right-handed alpha helices cluster tightly near (phi=-57 deg, psi=-47 deg), whereas parallel and antiparallel beta pleated sheets inhabit upper-left quadrants near (-130 deg, +135 deg).',
      equations: [
        'E_hb = sum q_i q_j / (4 pi eps r_ij)',
        'RMSD = sqrt((1/N) sum ||x_i - y_i||^2)',
      ],
      problem: 'Compute coordinate RMSD deviation across 4 conserved Ca atoms shifting by (0.3, 0.4, 0.5, 0.2) Angstrom.',
      solution: 'Mean squared shift (0.09+0.16+0.25+0.04)/4 = 0.135 => RMSD = 0.367 Angstrom.',
      diagram: 'Phi-psi conformational map separating right/left alpha helices from extended beta-strands.',
    },
    {
      title: 'Phred Sequencing Quality & Bayesian Variant Calling',
      summary:
        'Illumina optical base callers encode single-nucleotide substitution uncertainty logarithmically via Phred scores ahead of diploid variant genotyping.',
      explanation:
        'Quality filtering discards low-confidence base calls prior to BAM coordinate sorting, deduplication, and joint-likelihood SNP calling against reference GRCh38 assemblies.',
      equations: [
        'Q = -10 log10(P_err)',
        'P(G | Reads) = P(Reads | G) P(G) / sum_g P(Reads | g) P(g)',
      ],
      problem: 'Convert Phred base score Q=35 into base-call error rate and single-base accuracy.',
      solution: 'P_err = 10^(-3.5) = 0.000316 (99.9684% base confidence per read).',
      diagram: 'Base-quality distribution histogram along 150-cycle sequencing read cycles.',
    },
    {
      title: 'Primer Oligo Melting Temperature & PCR Annealing Windows',
      summary:
        'Triple-hydrogen-bonded GC pairs elevate DNA duplex stability, governing oligonucleotide primer annealing specificity in quantitative PCR assays.',
      explanation:
        'Balanced GC fractions between 45% and 55% with matched forward/reverse melting temperatures prevent primer-dimer hairpins and off-target amplicons.',
      equations: [
        'Tm = 64.9 + 41 * (G + C - 16.4) / L',
        'Amplicon yield N_c = N_0 * (1 + E)^c',
      ],
      problem: 'Estimate duplex Tm for a 22-mer primer carrying 6 Guanines and 6 Cytosines.',
      solution: 'Tm = 64.9 + 41 * (12 - 16.4) / 22 = 64.9 - 8.2 = 56.7 deg C.',
      diagram: 'Cooperative thermal DNA UV absorbance sigmoidal melt profile centered at Tm.',
    },
    {
      title: 'Phylogenetic Distance Matrices & UPGMA / Neighbor-Joining',
      summary:
        'Jukes-Cantor evolutionary distance corrections convert observed sequence divergence into additive branch lengths across orthologous species trees.',
      explanation:
        'Adjusting raw pairwise mismatches for multiple hits at identical sequence positions prevents branch-length underestimation across deeply diverged clades.',
      equations: [
        'd_JC = -(3/4) ln(1 - (4/3) p_diff)',
        'p_diff = mismatches / aligned_sites',
      ],
      problem: 'Compute Jukes-Cantor corrected evolutionary distance given 18% raw sequence divergence across 500 aligned bases.',
      solution: 'd_JC = -0.75 * ln(1 - 0.24) = 0.206 substitutions per site.',
      diagram: 'Rooted evolutionary phylogram clustering primate hemoglobin orthologs.',
    },
  ],
  chem: [
    {
      title: 'Nernst Electrode Potential & Lithium-Ion Concentration Cells',
      summary:
        'Electrochemical cell electromotive force deviates from standard electrode potentials whenever reacting ionic activities move away from unit molarity.',
      explanation:
        'Negative Gibbs free energy governs spontaneous electron transport from anode oxidation toward cathode reduction across solid-electrolyte interphases.',
      equations: [
        'E = E0 - (0.0591 / n) log10(Q)   [at 298 K]',
        'Delta G0 = -n F E0_cell',
      ],
      problem: 'Compute Zn/Cu Daniell cell voltage at 298 K when [Zn2+] = 0.50 M, [Cu2+] = 0.05 M, E0 = 1.10 V.',
      solution: 'Q = 0.50 / 0.05 = 10 => E = 1.10 - (0.0591/2) log10(10) = 1.070 V.',
      diagram: 'Anode-cathode electron flow across potassium-chloride salt bridge.',
    },
    {
      title: 'Crystal Field Stabilization in Octahedral Transition Complexes',
      summary:
        'Electrostatic repulsion from six octahedral ligands splits degenerate transition-metal d-orbitals into triply degenerate t2g lower states and doubly degenerate eg levels.',
      explanation:
        'Strong-field spectrochemical ligands expand delta_o beyond electron spin-pairing energy, producing low-spin diamagnetic geometries.',
      equations: [
        'CFSE = (-0.4 n_t2g + 0.6 n_eg) Delta_o',
        'mu_spin = sqrt(n(n + 2)) BM',
      ],
      problem: 'Find unpaired electron spin magnetic moment for high-spin octahedral Fe(II) d6 complex (n=4).',
      solution: 'mu = sqrt(4 * 6) = sqrt(24) = 4.90 Bohr Magnetons.',
      diagram: 'Octahedral axial eg lobes elevated above inter-axial t2g orbital triplet.',
    },
    {
      title: 'Arrhenius Reaction Kinetics & Catalytic Activation Barriers',
      summary:
        'Experimental reaction rate constants increase exponentially with Kelvin temperature as colliding reactants surmount transition-state activation thresholds.',
      explanation:
        'Heterogeneous catalysts open alternative surface adsorption mechanisms with lower activation barriers Ea while preserving overall thermodynamic enthalpy balance.',
      equations: [
        'k = A * exp(-Ea / (R T))',
        'ln(k2 / k1) = (Ea / R) * (1/T1 - 1/T2)',
      ],
      problem: 'Determine activation energy Ea (kJ/mol) when a reaction triples rate from 300 K to 320 K.',
      solution: 'Ea = 8.314 * ln(3) / (1/300 - 1/320) = 43.8 kJ/mol.',
      diagram: 'Potential-energy coordinate contrasting catalyzed vs uncatalyzed barrier height.',
    },
    {
      title: 'Beer-Lambert UV-Vis Conjugated Chromophore Spectroscopy',
      summary:
        'Monochromatic photon absorbance tracks molar chromophore concentration linearly across cuvette optical paths inside molecular spectrophotometers.',
      explanation:
        'Delocalized pi-electron conjugation shrinks HOMO-LUMO excitation gaps, red-shifting absorption peaks cleanly toward visible spectral bands.',
      equations: [
        'A = log10(I0 / I) = epsilon * c * l',
        'Delta E = h * c / lambda',
      ],
      problem: 'Find absorbance of a 2.5e-5 M solution (eps = 18000 L/mol/cm) in a 1 cm quartz cuvette.',
      solution: 'A = 18000 * 2.5e-5 * 1 = 0.450 absorbance units.',
      diagram: 'Dual-beam UV spectrophotometer splitting reference and sample optical cells.',
    },
    {
      title: 'Langmuir Surface Adsorption & Reverse Osmosis Desalination',
      summary:
        'Equilibrium gas or ion coverage on homogeneous catalytic sites reaches saturation plateau strictly at monolayer capacity.',
      explanation:
        'Industrial water treatment cascades ion-exchange resin beds ahead of semipermeable thin-film polyamide membranes driven beyond osmotic pressure.',
      equations: [
        'theta = (K P) / (1 + K P)',
        'Pi_osmotic = i * M * R * T',
      ],
      problem: 'Compute osmotic pressure of a 0.08 M NaCl aqueous feed at 298 K (i=1.9).',
      solution: 'Pi = 1.9 * 0.08 * 0.0821 * 298 = 3.72 atm.',
      diagram: 'Homogeneous surface monolayer sites at dynamic adsorption-desorption balance.',
    },
    {
      title: 'Gibbs Free Energy & Clausius-Clapeyron Phase Equilibria',
      summary:
        'Chemical spontaneity shifts cleanly at threshold inversion temperature T = dH / dS where enthalpic bond stabilization balances entropic disorder.',
      explanation:
        'Vapor pressure slopes trace latent vaporization enthalpies directly along solid-liquid-gas coexistence boundaries.',
      equations: [
        'Delta G = Delta H - T * Delta S',
        'ln(P2 / P1) = -(Delta H_vap / R) * (1/T2 - 1/T1)',
      ],
      problem: 'Find equilibrium transition temperature when dH = +42 kJ/mol and dS = +105 J/(mol K).',
      solution: 'T_eq = 42000 / 105 = 400.0 K (126.85 deg C).',
      diagram: 'Pressure-temperature phase diagram showing triple and critical coexistence points.',
    },
    {
      title: 'Henderson-Hasselbalch Buffer Equilibria & Titrations',
      summary:
        'Weak acid-conjugate base buffers resist sharp pH excursions cleanly across a two-unit plateau centered around their dissociation pKa.',
      explanation:
        'Glass pH electrodes detect potentiometric activity ratios during equivalence-point carbonate and EDTA complexometric hardness assays.',
      equations: [
        'pH = pKa + log10([A-] / [HA])',
        'Buffer capacity beta = dC_b / d(pH)',
      ],
      problem: 'Calculate acetate buffer pH when [CH3COO-] = 0.25 M and [CH3COOH] = 0.10 M (pKa = 4.76).',
      solution: 'pH = 4.76 + log10(2.5) = 4.76 + 0.398 = 5.16.',
      diagram: 'Sigmoidal acid-base titration plateau spanning pKa +/- 1.0 equivalence buffer zone.',
    },
    {
      title: 'Polymer Glass Transition & Crosslink Modulus',
      summary:
        'Chain-segment rotation freezes sharply below glass temperature Tg, converting flexible thermoplastics into stiff amorphous engineering glasses.',
      explanation:
        'Polydispersity index compares weight-average molecular weight Mw against number-average Mn from gel permeation chromatography curves.',
      equations: [
        'PDI = M_w / M_n >= 1.0',
        'sigma_rubber = nu * R * T * (alpha - alpha^(-2))',
      ],
      problem: 'Compute polydispersity index for a polyamide batch with Mn = 24,000 g/mol and Mw = 36,000 g/mol.',
      solution: 'PDI = 36000 / 24000 = 1.50.',
      diagram: 'Specific volume vs temperature inflection marking vitrification at Tg.',
    },
  ],
  c: [
    {
      title: 'Pointers, Address Arithmetic & Array Decay in ANSI C',
      summary:
        'Every variable in C occupies contiguous virtual bytes addressed uniformly through typed pointer offsets scaled automatically by sizeof(*ptr).',
      explanation:
        'Passing an array name decays to a pointer to its initial element, allowing uniform pointer-walker traversals without duplicating array payloads on call stacks.',
      equations: [
        'int *p = &arr[0];   assert(*(p + i) == arr[i]);',
        '(uintptr_t)(p + 1) - (uintptr_t)p == sizeof(*p)',
      ],
      problem: 'Given base double *d = 0x1000, determine exact byte address of d + 5.',
      solution: 'Each double takes 8 bytes: 0x1000 + 5 * 8 = 0x1000 + 40 = 0x1028.',
      diagram: 'Contiguous L1 cache word layout showing scaled pointer stride steps.',
    },
    {
      title: 'Dynamic Heap Allocation, Structs & Lifetime Hygiene',
      summary:
        'Explicit heap blocks allocated via malloc/calloc persist across function returns until released cleanly with matching free(ptr) calls.',
      explanation:
        'Immediately nullifying released pointers and validating allocation return status prevents dangling pointer dereferences and leak accumulation.',
      equations: [
        'Node *n = malloc(sizeof *n);  if (!n) return NULL;',
        'free(n);  n = NULL;',
      ],
      problem: 'Compute total bytes allocated for an array of 64 linked-list nodes holding 8-byte key and 8-byte next ptr.',
      solution: 'sizeof(Node) = 16 bytes => calloc(64, 16) allocates 1,024 aligned heap bytes.',
      diagram: 'Heap arena slab showing aligned 16-byte struct nodes and null-terminated tail.',
    },
    {
      title: 'Bitwise Register Masking & UART Peripheral Control',
      summary:
        'Systems drivers manipulate individual hardware control flags inside 32-bit memory-mapped registers via deterministic shift-and-mask expressions.',
      explanation:
        'Volatile qualifiers ensure compilers emit every explicit bus read/write rather than caching stale register values in general-purpose CPU registers.',
      equations: [
        'reg |= (1U << bit);',
        'reg = (reg & ~(0x0FU << 4)) | ((val & 0x0FU) << 4);',
      ],
      problem: 'Set bit 5 of flag byte 0x13 without clearing existing lower flags.',
      solution: '0x13 | (1U << 5) = 0x13 | 0x20 = 0x33.',
      diagram: '32-bit UART control register partitioned into baud divisor, parity, and TX enable bits.',
    },
    {
      title: 'Function Pointer Dispatch & Buffered File Streams',
      summary:
        'Typed arrays of function callbacks replace sprawling switch-case branches in parsers and kernel interrupt handlers.',
      explanation:
        'Binary file I/O streams batch user-space reads through internal stdio buffers to minimize expensive kernel syscall transitions.',
      equations: [
        'typedef int (*OpFn)(int, int);',
        'size_t readN = fread(buf, sizeof(Record), count, fp);',
      ],
      problem: 'Compute read syscall count when reading 4,096 1-byte records through a 4 KB stdio buffer.',
      solution: 'Single 4,096-byte OS read syscall fills the user-space stream buffer in one trip.',
      diagram: 'Const dispatch vector pointing directly into ELF text handler addresses.',
    },
    {
      title: 'Translation Units, Linkage & Undefined Behavior Guards',
      summary:
        'File-scope static functions hide helper symbols from external object linkers while strict restrict pointers enable vector load optimizations.',
      explanation:
        'Checking signed integer addition bounds ahead of arithmetic avoids compiler UB optimizations across 64-bit targets.',
      equations: [
        'if (b > INT_MAX - a) return OVERFLOW_ERR;',
        'void vadd(size_t n, float *restrict dst, const float *restrict src);',
      ],
      problem: 'Identify alignment padding inside struct { char tag; double val; } on LP64 ABI.',
      solution: '1 byte tag + 7 bytes alignment padding + 8 bytes double = 16 bytes total struct size.',
      diagram: 'ELF translation unit symbol table separating local static routines from global APIs.',
    },
    {
      title: 'Multidimensional Row-Major Matrices in ISO C',
      summary:
        'Passing fixed column stride int mat[][COLS] compiles nested matrix sweeps directly into single-cycle L1 prefetched contiguous pointer increments.',
      explanation:
        'Loop-interchange tiling improves spatial cache locality dramatically across 512x512 blocked matrix multiplications.',
      equations: [
        'Offset(i, j) = (i * COLS + j) * sizeof(T)',
        'C[i][j] += A[i][k] * B[k][j];',
      ],
      problem: 'Locate byte offset of element m[4][7] in int m[8][16] (4-byte ints).',
      solution: 'Offset = (4 * 16 + 7) * 4 = 71 * 4 = 284 bytes from base.',
      diagram: 'Contiguous RAM cache lines stepping smoothly along row-major horizontal slices.',
    },
    {
      title: 'Ring Buffers & Lock-Free DMA Sample Indices',
      summary:
        'Power-of-two capacity circular buffers replace expensive modulo division with bitwise AND masks between sensor producers and DSP consumers.',
      explanation:
        'Allocating producer head and consumer tail counters on separated 64-byte cache lines prevents false sharing stalls across SMP cores.',
      equations: [
        'next = (head + 1U) & (CAP - 1U);',
        'empty = (head == tail);',
      ],
      problem: 'Count maximum usable entries inside a 512-slot single-index ring buffer.',
      solution: '512 - 1 = 511 distinct items reserve one sentinel slot separating full from empty.',
      diagram: 'Circular memory queue advancing monotonically around 64-byte aligned cache boundary.',
    },
    {
      title: 'IEEE-754 Mantissa Cancellation & Kahan Summation',
      summary:
        'Accumulating tiny sensor increments into large running totals loses trailing significand bits unless compensated summation tracks lost residuals.',
      explanation:
        'Holding a separate error correction variable recovers double-like accumulation accuracy using single-precision float registers.',
      equations: [
        't = sum + y;  corr = (sum - t) + y;  sum = t;',
        'eps_float32 = 2^(-23) ≈ 1.19e-7',
      ],
      problem: 'Find decimal digits of precision available in IEEE-754 binary64 significand.',
      solution: '53 significand bits yield log10(2^53) ≈ 15.95 decimal digits.',
      diagram: 'Significand alignment shift highlighting subnormal precision cancellation floor.',
    },
  ],
  math: [
    {
      title: 'Eigenvalues, Eigenvectors & Cayley-Hamilton Theorem',
      summary:
        'Characteristic roots isolate invariant directions scaled purely longitudinally by linear operators across stress and inertia tensors.',
      explanation:
        'Symmetric real matrices guarantee real eigenvalues and mutually orthogonal unit eigenvectors yielding clean diagonal factorization.',
      equations: [
        'det(A - lambda * I) = 0',
        'tr(A) = sum lambda_i,   det(A) = prod lambda_i',
      ],
      problem: 'Find eigenvalues of upper-triangular matrix [[4, 3], [0, 7]].',
      solution: 'Characteristic polynomial (4 - L)(7 - L) = 0 gives lambda_1 = 4, lambda_2 = 7.',
      diagram: 'Principal axes ellipse rotated cleanly along orthogonal eigenvector directions.',
    },
    {
      title: 'Multivariable Gradient, Jacobians & Taylor Expansion',
      summary:
        'Total differentials linearize curved scalar surfaces locally while Jacobian determinants capture coordinate stretching inside curvilinear integrals.',
      explanation:
        'Steepest ascent tracks gradient vectors normal to constant level contours, pinning constrained optima at Lagrange multiplier tangencies.',
      equations: [
        'grad f(x, y) = <df/dx, df/dy>',
        'dx dy = r dr dtheta   [Polar Jacobian = r]',
      ],
      problem: 'Evaluate directional derivative of f(x, y) = x^2 + 3xy at (1, 2) along direction u = (3/5, 4/5).',
      solution: 'grad f(1,2) = <2+6, 3> = <8, 3>. Dot(u) = (24 + 12)/5 = 7.2.',
      diagram: 'Level curves tangent to constraint arc where grad f aligns with grad g.',
    },
    {
      title: 'Laplace Transforms & Ordinary Differential Equations',
      summary:
        'Laplace operational calculus turns time-domain differential equations and initial conditions directly into rational algebraic fractions in s-space.',
      explanation:
        'Left-half-plane poles ensure exponentially decaying transient responses in damped spring-mass and RLC electrical networks.',
      equations: [
        'L{y"(t)} = s^2 Y(s) - s y(0) - y\'(0)',
        'L{f * g} = F(s) * G(s)',
      ],
      problem: 'Solve Laplace transform of d/dt y + 3y = 0 with y(0) = 5.',
      solution: '(s + 3) Y(s) = 5 => Y(s) = 5/(s+3) => y(t) = 5 exp(-3t).',
      diagram: 'Complex s-plane stability half-plane with damped decay pole at s = -3.',
    },
    {
      title: 'Orthogonal QR Projection & Singular Value Decomposition',
      summary:
        'SVD decomposes any rectangular data matrix into orthogonal input modes, descending singular energy weights, and orthogonal output modes.',
      explanation:
        'Least-squares linear regression finds closest orthogonal projection Ax_hat inside column space C(A) with zero-error residual.',
      equations: [
        'A = U * Sigma * V^T',
        'A^T A x_hat = A^T b',
      ],
      problem: 'Given singular values (10, 4, 1), compute Frobenius energy captured by rank-2 approximation.',
      solution: 'Energy ratio = (100 + 16) / (100 + 16 + 1) = 116 / 117 = 99.15%.',
      diagram: 'Orthogonal residual error vector dropping perpendicular onto subspace span(A).',
    },
    {
      title: 'Fourier Harmonic Series & Parseval Signal Energy',
      summary:
        'Periodic engineering waveforms expand cleanly into mutually orthogonal sine and cosine harmonics whose squared weights sum to total RMS energy.',
      explanation:
        'Even function symmetry eliminates odd sine coefficients, concentrating signal energy smoothly across low-index cosine harmonics.',
      equations: [
        'c_n = (1 / T) int_0^T f(t) exp(-i n omega_0 t) dt',
        'sum |c_n|^2 = (1 / T) int_0^T |f(t)|^2 dt',
      ],
      problem: 'Compute total average power of x(t) = 3 cos(t) + 4 sin(2t).',
      solution: 'P_avg = (3^2 + 4^2)/2 = 25/2 = 12.5 Watts.',
      diagram: 'Discrete spectral stem plot showing harmonic roll-off envelope.',
    },
    {
      title: 'Stokes Circulation & Divergence Conservation',
      summary:
        'Integrating local source divergence over enclosed solid volumes matches outward net flux crossing bounding surfaces cleanly.',
      explanation:
        'Conservative irrotational fields derive directly from scalar potential gradients with zero closed-loop path work.',
      equations: [
        'iiint_V (div F) dV = iint_dV (F . n) dS',
        'curl(grad phi) == 0',
      ],
      problem: 'Evaluate outward flux of radial field F = 2r through a sphere of radius 3 m.',
      solution: 'div F = 6 => Flux = 6 * Volume = 6 * (4/3 pi * 27) = 216 pi units.',
      diagram: 'Opposing interior voxel facets canceling except across exterior shell normals.',
    },
    {
      title: 'Gaussian Row Pivoting & LU Factorization',
      summary:
        'Partial row pivoting swaps largest column entries before elimination to prevent catastrophic floating multiplier amplification.',
      explanation:
        'Storing PA = LU once reduces subsequent multi-load structural solves from O(n^3) down to O(n^2) triangular sweeps.',
      equations: [
        'P * A = L * U',
        'cond_2(A) = sigma_max / sigma_min',
      ],
      problem: 'Count floating operations in backward triangular substitution over an upper matrix of order 100.',
      solution: 'Approx n^2 = 10,000 flops once LU factorization finishes.',
      diagram: 'Lower triangular multiplier factors feeding upper echelon back-substitution.',
    },
    {
      title: 'Improper Integrals & P-Series Convergence',
      summary:
        'Direct asymptotic tail comparison classifies unbounded ray integrability rapidly without requiring closed-form antiderivatives.',
      explanation:
        'Gamma analytic continuation generalizes discrete factorials cleanly across chi-squared engineering statistics curves.',
      equations: [
        'int_1^inf x^(-p) dx = 1 / (p - 1)   for p > 1',
        'Gamma(z + 1) = z * Gamma(z)',
      ],
      problem: 'Evaluate Gamma(5/2) given Gamma(1/2) = sqrt(pi).',
      solution: 'Gamma(5/2) = (3/2)*(1/2)*sqrt(pi) = (3/4) sqrt(pi).',
      diagram: 'Monotonic dominating power tail envelope bounding decaying improper integrand.',
    },
  ],
  cs: [
    {
      title: 'Divide-and-Conquer Recurrences & Asymptotic Tight Bounds',
      summary:
        'The Master Theorem balances recursive branching cost against subproblem recombination overhead to classify exact Theta runtime growth.',
      explanation:
        'Balanced dynamic programming and amortized potential credits eliminate repeated overlapping subcalls across sequence and graph optimizations.',
      equations: [
        'T(n) = a T(n / b) + f(n)',
        'Quicksort average = 1.39 n log2(n)',
      ],
      problem: 'Evaluate asymptotic complexity of Strassen matrix multiplication T(n) = 7 T(n/2) + Theta(n^2).',
      solution: 'n^(log2 7) ≈ n^2.807 dominates n^2 => T(n) = Theta(n^2.81).',
      diagram: 'Recursion tree depths shrinking geometrically toward O(n^(log_b a)) leaves.',
    },
    {
      title: 'Dijkstra Priority Frontiers & Strongly Connected Graphs',
      summary:
        'Non-negative edge relaxations grow shortest-path settled frontiers greedily using min-heaps in O((V + E) log V) time.',
      explanation:
        'Tarjan low-link DFS sweeps compress cyclic dependencies into acyclic condensation DAGs in single linear O(V + E) passes.',
      equations: [
        'if d[u] + w(u, v) < d[v]: d[v] = d[u] + w(u, v)',
        'BFS / DFS topological sort: O(V + E)',
      ],
      problem: 'Count heap operations for Dijkstra on a sparse planar grid with 1,000 nodes and 2,000 edges.',
      solution: 'Bounded by <= 3,000 log2(1,000) ≈ 30,000 primitive key comparisons.',
      diagram: 'Expanding shortest-path wave settling vertices monotonically by distance.',
    },
    {
      title: 'Virtual Memory Multi-Level Paging & CFS Scheduling',
      summary:
        'Hardware TLBs cache 4-level radix page table walks so translated user pointers hit physical DRAM frames in sub-nanosecond latency.',
      explanation:
        'Linux CFS maintains balanced red-black runqueues ordered ascendingly by accumulated weighted virtual CPU runtime.',
      equations: [
        'EAT = h * t_tlb + (1 - h) * (4 * t_mem + t_mem)',
        'delta_vruntime = delta_exec * (weight_0 / weight_i)',
      ],
      problem: 'Compute effective access time at 99% TLB hit rate (t_tlb = 2 ns, t_mem = 80 ns).',
      solution: 'EAT = 0.99*(82) + 0.01*(400 + 2) = 85.2 ns net memory latency.',
      diagram: 'CR3 root pointer indexing PML4, PDPT, PD, and PT hardware walk frames.',
    },
    {
      title: 'Scaled Dot-Product Attention & AdamW Optimization',
      summary:
        'Dividing query-key projections by sqrt(d_k) stops softmax distributions from saturating toward zero gradients at high embedding widths.',
      explanation:
        'Decoupled weight decay separates parameter L2 shrinkage cleanly from Adam adaptive gradient moment denominators.',
      equations: [
        'Attention(Q, K, V) = softmax((Q K^T) / sqrt(d_k)) V',
        'theta_t = theta_{t-1} - lr * (m_hat / sqrt(v_hat) + lambda * theta_{t-1})',
      ],
      problem: 'Compute attention scaling factor when per-head embedding width d_k = 64.',
      solution: '1 / sqrt(64) = 1 / 8 = 0.125 multiplies inner dot scores.',
      diagram: 'Autoregressive causal mask blocking upper-triangular attention weights.',
    },
    {
      title: 'Raft Quorum Consensus & B+ Tree Range Indexing',
      summary:
        'Distributed consensus guarantees linearizable replicated logs whenever leader appends replicate to strict intersecting majorities.',
      explanation:
        'Linking sequential B+ tree leaves eliminates repeated root-to-leaf traversals during indexed relational range queries.',
      equations: [
        'Quorum = floor(N / 2) + 1',
        'Tree height <= ceil(log_Fanout(N_records))',
      ],
      problem: 'Determine minimum consensus cluster nodes required to survive 2 crash faults.',
      solution: '2f + 1 = 2(2) + 1 = 5 Raft consensus cluster nodes.',
      diagram: 'Leader AppendEntries RPC committing replicated log entries cleanly across quorum.',
    },
    {
      title: 'Amortized Potential Analysis on Resizable Tables',
      summary:
        'Banked potential functions charge cheap constant pushes slightly extra to prepay occasional O(N) doubling array copies cleanly.',
      explanation:
        'Shrinking load only at 25% occupancy eliminates pathological resize thrashing across oscillating append/pop bursts.',
      equations: [
        'c_hat = c_i + Phi(D_i) - Phi(D_{i-1})',
        'Phi(T) = 2 * size - capacity',
      ],
      problem: 'Bound worst total element moves after inserting 1,024 items starting from capacity 1.',
      solution: 'Geometric doubling copies 1+2+4+...+512 = 1,023 elements (< 2N total work).',
      diagram: 'Potential credit reservoir draining linearly at power-of-two reallocations.',
    },
    {
      title: 'TCP Cubic Window Scaling & Bandwidth-Delay Product',
      summary:
        'Inflight window sizing equals wire bitrate multiplied by round-trip latency so transcontinental fiber links stay completely saturated.',
      explanation:
        'CUBIC concavity hovers patiently near past saturation capacity before aggressively probing additional bottleneck bandwidth.',
      equations: [
        'BDP_bytes = (Bandwidth_bps / 8) * RTT_sec',
        'W_cubic(t) = C * (t - K)^3 + W_max',
      ],
      problem: 'Size optimal socket receive window for a 10 Gbps link spanning 40 ms RTT.',
      solution: 'BDP = 1.25e9 bytes/s * 0.04 s = 50 MB optimal inflight window.',
      diagram: 'Concave-convex TCP window evolution bracketing historical link loss threshold.',
    },
    {
      title: 'Red-Black Balance Invariants & AVL Rotations',
      summary:
        'Maintaining strict black-height parity along every root-to-leaf route bounds search tree depth unconditionally below 2 log2(n + 1).',
      explanation:
        'At most two local left-right tree rotations restore balance invariants bottom-up after arbitrary deletions or insertions.',
      equations: [
        'bh(root) >= height / 2',
        'height <= 2 * log2(n + 1)',
      ],
      problem: 'Calculate worst search tree depth across 1 million indexed dictionary keys.',
      solution: '2 * log2(1,000,001) ≈ 40 pointer hops guaranteed worst-case bound.',
      diagram: 'Single left-right rotation pair preserving symmetric inorder key order.',
    },
  ],
  ece: [
    {
      title: 'Thevenin Equivalent Sources & AC Phasor Impedance',
      summary:
        'Linear passive-and-active two-port networks reduce cleanly to one open-circuit voltage source in series with equivalent impedance.',
      explanation:
        'Peak load power delivery requires conjugate complex impedance matching canceling reactive inductance and capacitance.',
      equations: [
        'Z_L = j * omega * L,   Z_C = 1 / (j * omega * C)',
        'P_max = |V_th|^2 / (8 * R_th)',
      ],
      problem: 'Compute maximum deliverable load power from a 12 V Thevenin source with R_th = 6 ohm.',
      solution: 'Matched R_L = 6 ohm => P_max = 144 / (8 * 6) = 3.0 Watts.',
      diagram: 'Two-terminal linear box collapsed into V_th series impedance Z_th.',
    },
    {
      title: 'CMOS FinFET Dynamic Switching & Setup/Hold Timing',
      summary:
        'Digital SoC power scales quadratically with core supply voltage while flip-flop pipelines obey strict combinational propagation slack bounds.',
      explanation:
        'Reducing hold timing margin causes adjacent shifted bits to corrupt identically across any clock frequency.',
      equations: [
        'P_dyn = alpha * C_L * V_dd^2 * f_clk',
        'T_clk >= t_cq + t_comb_max + t_setup - t_skew',
      ],
      problem: 'Compute maximum clock rate when t_cq=0.2ns, t_comb=1.5ns, t_setup=0.3ns, skew=0.',
      solution: 'T_min = 2.0 ns => f_max = 1 / (2e-9) = 500 MHz.',
      diagram: 'Launch-to-capture flip-flop timing slack envelope ahead of rising clock edge.',
    },
    {
      title: 'Nyquist Sampling & Cooley-Tukey Radix-2 FFT Spectra',
      summary:
        'Uniform discrete sampling requires sampling faster than twice baseband bandwidth while radix-2 FFT cuts transform multiplies to O(N log N).',
      explanation:
        'Oversampling ahead of sharp anti-aliasing filters preserves spectral fidelity without analog brick-wall filter distortion.',
      equations: [
        'f_s > 2 * f_max',
        'X[k] = E[k] + W_N^k * O[k]',
      ],
      problem: 'Locate aliased baseband tone of an 18 kHz sine wave sampled at 24 kSPS.',
      solution: '|18 - 24| = 6 kHz folded alias tone.',
      diagram: 'Periodic spectral copies separated cleanly inside Nyquist [-fs/2, fs/2] band.',
    },
    {
      title: 'Bode Phase Margin & Closed-Loop Control Stability',
      summary:
        'Feedback amplifiers remain free of oscillation ringing when loop gain crosses 0 dB with at least 45 to 60 degrees of positive phase margin.',
      explanation:
        'PID derivative low-pass filters suppress encoder noise amplification while anti-windup prevents actuator saturation overshoot.',
      equations: [
        'PM = 180 + angle(G(j * omega_gc))',
        'C_pid(s) = Kp + Ki / s + Kd * s',
      ],
      problem: 'Determine phase margin if open-loop phase measures -128 deg at 0 dB gain crossover.',
      solution: 'PM = 180 + (-128) = +52 degrees stable margin.',
      diagram: 'Bode magnitude and phase waterfall showing crossover clearance above -180 deg.',
    },
    {
      title: 'Maxwell Waves & Quarter-Wave Transmission Matching',
      summary:
        'High-frequency waves sustain reflection-free transport only when transmission line loads match characteristic impedance Z0.',
      explanation:
        'Quarter-wavelength coaxial or microstrip sections smoothly transform mismatched antenna impedances onto 50-ohm feeds.',
      equations: [
        'Gamma = (Z_L - Z_0) / (Z_L + Z_0)',
        'Z_q = sqrt(Z_0 * Z_L)',
      ],
      problem: 'Design quarter-wave matching line between 50 ohm feed and 200 ohm antenna.',
      solution: 'Z_q = sqrt(50 * 200) = 100.0 ohm.',
      diagram: 'Phasor forward and reflected voltage envelope along transmission line.',
    },
    {
      title: 'BJT Hybrid-Pi Small-Signal Transconductance',
      summary:
        'Collector DC quiescent bias establishes small-signal transconductance gm = Ic / Vt while emitter degeneration linearizes gain cleanly.',
      explanation:
        'Bypassing emitter resistors selectively at AC decouples stable DC bias stabilization from full midband voltage gain.',
      equations: [
        'g_m = I_C / V_T',
        'A_v = -g_m * (R_C || r_o) / (1 + g_m * R_E)',
      ],
      problem: 'Find small-signal transconductance at I_C = 2.6 mA (thermal voltage V_T = 26 mV).',
      solution: 'g_m = 2.6 mA / 26 mV = 0.100 A/V = 100 mS.',
      diagram: 'Hybrid-pi incremental circuit connecting base input r_pi to collector sink.',
    },
    {
      title: 'FIR Linear-Phase Tap Symmetry & Windowing',
      summary:
        'Mirror-symmetric impulse coefficients yield constant group delay across all audio bands without waveform dispersion.',
      explanation:
        'Kaiser window beta tuning trades transition sharpness cleanly against -60 dB stopband sidelobe ripple suppression.',
      equations: [
        'h[n] = h[M - n]',
        'Group Delay = M / 2 samples',
      ],
      problem: 'Determine constant delay through a causal symmetric 65-tap digital FIR audio filter.',
      solution: 'M = 64 => exact group delay = 64 / 2 = 32 sample periods.',
      diagram: 'Symmetric discrete FIR impulse tap envelope eliminating phase wrap distortion.',
    },
    {
      title: 'Op-Amp Gain-Bandwidth Product & Slew Ceiling',
      summary:
        'Negative feedback swaps open-loop DC gain cleanly for wide linear bandwidth keeping product A_cl * f_3dB constant.',
      explanation:
        'Inverting and non-inverting stages reject input bias distortion via matched feedback parallel equivalents.',
      equations: [
        'f_3dB = GBW / (1 + R_f / R_in)',
        'V_out_max(f) <= SlewRate / (2 * pi * f)',
      ],
      problem: 'Compute closed-loop bandwidth for a non-inverting 20 V/V amplifier using a 10 MHz GBW op-amp.',
      solution: 'f_3dB = 10 MHz / 20 = 500 kHz usable bandwidth.',
      diagram: 'Bode asymptote intersection clamping closed-loop response beneath open-loop slope.',
    },
  ],
  mech: [
    {
      title: 'Mohr Circle Principal Stresses & Beam Bending',
      summary:
        'Transforming planar tension and shear elements isolates extreme principal stress axes and critical Tresca 45-degree slip planes.',
      explanation:
        'I-beam cross-sections place structural flanges away from neutral centroids to raise area moment I at light weight.',
      equations: [
        'sigma_1,2 = (sx + sy)/2 +/- sqrt(((sx - sy)/2)^2 + tau_xy^2)',
        'sigma_bend = (M * y) / I',
      ],
      problem: 'Compute maximum normal bending stress for M = 4 kNm, outer fiber y = 50 mm, I = 2e-5 m^4.',
      solution: 'sigma = (4000 * 0.05) / 2e-5 = 10.0 MPa.',
      diagram: 'Principal stress Mohr circle projecting two-theta failure orientation angles.',
    },
    {
      title: 'Carnot Cycle, Entropy Balance & Superheat Rankine Power',
      summary:
        'Second-law entropy generation bounds thermal engine output strictly below reversible Carnot efficiency between reservoir temperatures.',
      explanation:
        'Steam superheating elevates mean heat-addition temperatures and keeps trailing low-pressure turbine blade moisture minimal.',
      equations: [
        'eta_Carnot = 1 - T_L / T_H',
        'W_net = q_in - q_out = (h_1 - h_2) - (h_4 - h_3)',
      ],
      problem: 'Compute Carnot ceiling between T_H = 1000 K combustor and T_L = 300 K sink.',
      solution: 'eta_max = 1 - 300/1000 = 70.0%.',
      diagram: 'Closed T-s cycle diagram enclosing reversible net cycle work area.',
    },
    {
      title: 'Reynolds Pipe Flow, Convection Biot Number & Fins',
      summary:
        'Dimensionless Reynolds and Biot ratios characterize turbulent fluid wall shear and transient thermal cooling uniformity.',
      explanation:
        'Conductive Biot numbers below 0.1 guarantee uniform lumped interior temperatures during oil quenching.',
      equations: [
        'Re = (rho * V * D) / mu',
        'Bi = (h * L_c) / k',
      ],
      problem: 'Evaluate Biot number for a 10 mm aluminum plate (k=200 W/mK) cooled in air (h=50 W/m2K, L_c=0.005m).',
      solution: 'Bi = (50 * 0.005) / 200 = 0.00125 << 0.1 (valid lumped capacitance).',
      diagram: 'Parabolic laminar vs flattened log-law turbulent pipe boundary velocity profile.',
    },
    {
      title: 'Rigid-Body Robotics Kinematics & Manipulator Jacobians',
      summary:
        'Homogeneous transformation matrices cascade joint rotations smoothly from base actuators to six-DOF end-effector grippers.',
      explanation:
        'Manipulator Jacobians map joint angular velocities cleanly into spatial Cartesian twists and dual static joint torques.',
      equations: [
        'T_0^n = A_1(q1) * A_2(q2) * ... * A_n(qn)',
        'tau = J(q)^T * F_ext',
      ],
      problem: 'Find required shoulder torque for a 0.6 m horizontal link supporting 25 N vertical payload.',
      solution: 'tau = r x F = 0.6 * 25 = 15.0 N m static torque.',
      diagram: 'Denavit-Hartenberg link frame triad chain from base to wrist frame.',
    },
    {
      title: 'Euler Column Buckling & Slenderness Limits',
      summary:
        'Long thin structural compression members lose lateral stiffness sharply above critical Euler buckling loads before material compression yields.',
      explanation:
        'Pinned-fixed end restraints reduce effective buckling length cleanly, multiplying allowable axial structural capacity.',
      equations: [
        'P_cr = (pi^2 * E * I) / (K * L)^2',
        'Slenderness ratio = (K * L) / r_g',
      ],
      problem: 'Find critical load multiplier if fixed-fixed supports halve effective buckling length (K=0.5).',
      solution: 'Doubling denominator reduction raises P_cr by 4x structural capacity.',
      diagram: 'Half-sine lateral column buckle mode under centric axial compressive loading.',
    },
    {
      title: 'Conduction Fin Effectiveness & Thermal Resistance',
      summary:
        'Extended aluminum pin fins enlarge surface heat transfer area cleanly wherever convective film conductance limits dissipation.',
      explanation:
        'Cascaded series-parallel thermal RC networks isolate contact grease drop ahead of bulk heatsink base spread.',
      equations: [
        'q_fin = sqrt(h * P * k * A_c) * theta_b * tanh(m * L)',
        'R_th = delta_T / q_dot',
      ],
      problem: 'Determine thermal junction drop across a 0.8 K/W heatsink dissipating 45 W processor heat.',
      solution: 'Delta T = 45 * 0.8 = 36.0 deg C above ambient airflow.',
      diagram: 'Series conduction-convection thermal resistance ladder across microprocessor IHS.',
    },
    {
      title: 'Brayton Gas Turbine Pressure Ratio & Regeneration',
      summary:
        'Compressing intake air prior to constant-pressure combustor addition maximizes turbine specific network extraction cleanly.',
      explanation:
        'Exhaust recuperators preheat compressor discharge air directly, trimming combustor fuel input substantially.',
      equations: [
        'eta_Brayton = 1 - r_p^((1 - gamma) / gamma)',
        'T_2 / T_1 = r_p^((gamma - 1) / gamma)',
      ],
      problem: 'Compute ideal Brayton efficiency at pressure ratio r_p = 12 (cold-air k = 1.4).',
      solution: 'eta = 1 - 12^(-0.2857) = 1 - 0.491 = 50.9%.',
      diagram: 'Constant-pressure T-s gas turbine cycle loop illustrating exhaust recuperation.',
    },
    {
      title: 'Fatigue S-N Endurance & Goodman Mean Stress',
      summary:
        'Cyclic rotating machine shafts fail well beneath static ultimate tensile strengths unless oscillatory stress stays below steel endurance thresholds.',
      explanation:
        'Shot-peening surface compression and generous fillet radii push crack nucleation lifetimes smoothly past infinite-life limits.',
      equations: [
        'sigma_a / S_e + sigma_m / S_ut = 1 / n_factor',
        'S_e ≈ 0.5 * S_ut * k_a * k_b',
      ],
      problem: 'Evaluate fatigue safety factor when sigma_a=120 MPa, S_e=300 MPa, sigma_m=150 MPa, S_ut=600 MPa.',
      solution: '120/300 + 150/600 = 0.40 + 0.25 = 0.65 => n = 1/0.65 = 1.54 safety factor.',
      diagram: 'Modified Goodman endurance boundary separating infinite-life cyclic zone.',
    },
  ],
  sec: [
    {
      title: 'AES-GCM Authenticated Encryption & Nonce Uniqueness',
      summary:
        'Modern authenticated ciphers encrypt traffic with CTR counters while GHASH polynomial tags reject single-bit wire tampering.',
      explanation:
        'Never reusing a 96-bit initialization nonce under shared keys preserves complete indistinguishability against chosen-plaintext attackers.',
      equations: [
        'C_i = P_i XOR AES_K(Nonce || i)',
        'Tag = GHASH_H(AAD, C) XOR AES_K(J_0)',
      ],
      problem: 'Determine tag forging advantage after two frames accidentally reuse an identical CTR nonce.',
      solution: 'C_1 XOR C_2 reveals P_1 XOR P_2 directly and leaks GF(2^128) GHASH subkey H.',
      diagram: 'Parallel counter encryption coupled cleanly into finite-field GHASH chain.',
    },
    {
      title: 'Ephemeral Diffie-Hellman & Forward Secrecy Key Exchange',
      summary:
        'Ephemeral Curve25519 handshakes derive short-lived TLS shared secrets so past recorded captures cannot be decrypted later.',
      explanation:
        'Prime-order elliptic groups prevent small-subgroup confinement leakage without manual expensive point-order sweeps.',
      equations: [
        'S = (g^a mod p)^b mod p == g^(a * b) mod p',
        'K_traffic = HKDF-Expand(PRK, transcript_hash)',
      ],
      problem: 'Verify key agreement over cyclic group Z_23 with generator g=5, Alice a=6, Bob b=15.',
      solution: 'A = 5^6 mod 23 = 8; B = 5^15 mod 23 = 19; Shared S = 8^15 mod 23 = 2 = 19^6 mod 23.',
      diagram: 'Two peers deriving shared secret key cleanly over an untrusted network channel.',
    },
    {
      title: 'SHA-256 Collision Birthday Bounds & Merkle Inclusion Proofs',
      summary:
        'Cryptographic hash trees certify tamper-evident package logs using logarithmic sibling witness paths rather than full ledger scans.',
      explanation:
        'Collision resistance demands 2^(n/2) birthday trials while preimage inversion retains full exponential 2^n security.',
      equations: [
        'Birthday trials ~ sqrt(pi/2 * 2^n) = 2^(n/2)',
        'Merkle proof hashes = ceil(log2(Leaves))',
      ],
      problem: 'Count SHA-256 sibling digests needed to prove package inclusion inside a 1,048,576-leaf CT log.',
      solution: 'log2(1,048,576) = 20 sibling 32-byte hashes (640 bytes total proof).',
      diagram: 'Binary hash tree lifting paired sibling digests into immutable signed root.',
    },
    {
      title: 'Zero-Knowledge Schnorr Signatures & Security Protocols',
      summary:
        'Three-pass commit-challenge-response transcripts certify discrete-log key possession cleanly without leaking secret exponent bits.',
      explanation:
        'Fiat-Shamir transcript hashing converts interactive challenges cleanly into compact deterministic digital signatures.',
      equations: [
        'R = g^k mod p,   e = H(R || m),   s = k + e * x mod q',
        'Verify: g^s == R * y^e mod p',
      ],
      problem: 'Identify consequence if random blinding nonce k repeats across two distinct messages m1 and m2.',
      solution: 'Recover secret x directly via x = (s1 - s2) / (e1 - e2) mod q.',
      diagram: 'Non-interactive Fiat-Shamir commitment and verification flow.',
    },
    {
      title: 'RSA-OAEP Padding & Small-Exponent Pitfalls',
      summary:
        'Randomized Optimal Asymmetric Encryption Padding defeats textbook malleability and short-plaintext cube-root decryption attacks.',
      explanation:
        'Chinese Remainder Theorem speeds RSA private signing 4x cleanly using precomputed prime factor exponents.',
      equations: [
        'e * d == 1 mod (p - 1)(q - 1)',
        'm_p = c^(d mod (p - 1)) mod p',
      ],
      problem: 'Compute RSA modulus N and totient phi(N) for toy primes p = 11, q = 17.',
      solution: 'N = 187, phi(N) = 10 * 16 = 160.',
      diagram: 'PKCS OAEP Feistel mask generation shielding structured RSA plaintexts.',
    },
    {
      title: 'HMAC-SHA256 Keyed Authentication & Length Extensions',
      summary:
        'Double-nested inner/outer HMAC pads insulate Merkle-Damgard iterative hashes completely from naive prefix-append attacks.',
      explanation:
        'Constant-time signature byte verification closes microsecond timing side-channel verification leaks on auth gateways.',
      equations: [
        'HMAC(K, m) = H((K xor opad) || H((K xor ipad) || m))',
        'diff |= sig[i] ^ expected[i];',
      ],
      problem: 'Determine why plain H(key || message) fails under SHA-256.',
      solution: 'Attackers append extension blocks reusing internal chaining registers without knowing key.',
      diagram: 'Dual-compression outer/inner HMAC key-pad block pipeline.',
    },
    {
      title: 'TLS 1.3 Key Schedule & HKDF Transcript Binding',
      summary:
        'Deriving handshake and application secrets sequentially across early, ECDHE, and finished transcript hashes prevents downgrade attacks.',
      explanation:
        'Eliminating static RSA key transport ensures every TLS 1.3 connection enjoys full forward secrecy in one round trip.',
      equations: [
        'PRK = HKDF-Extract(salt, IKM)',
        'OKM = HKDF-Expand(PRK, info || 0x01)',
      ],
      problem: 'Measure handshake round trips required before TLS 1.3 transmits encrypted HTTP GET bytes.',
      solution: '1-RTT ClientHello -> ServerHello key share exchange ahead of application cipher packets.',
      diagram: 'HKDF extract-and-expand key ladder isolating client/server handshake keys.',
    },
    {
      title: 'Hardware Capability Sandboxes & Least Privilege Separation',
      summary:
        'Capability-based operating kernels restrict process syscalls cleanly with seccomp BPF filters rather than ambient global root permissions.',
      explanation:
        'Drop privileges before opening untrusted user parsers so remote code bugs cannot pivot onto underlying storage namespaces.',
      equations: [
        'BlastRadius <= union(caps_held)',
        'seccomp_rule(ALLOW, SYS_read, SYS_write)',
      ],
      problem: 'Contrast chroot directory jailing vs Linux user+mount namespace sandboxing.',
      solution: 'Namespaces virtualize UIDs, PID trees, and loopback networks cleanly against root escapes.',
      diagram: 'Privileged monitor broker marshaling narrow FD capabilities to sandboxed workers.',
    },
  ],
};

export function getBookChapterToc(book: EngineeringBookSpec): BookChapterTocEntry[] {
  const total = Math.max(50, Math.min(600, book.pageCount));
  const numCh = Math.max(2, book.chapters.length);
  const perCh = Math.floor(total / numCh);

  return book.chapters.map((ch, idx) => {
    const startPage = idx * perCh + 1;
    const endPage = idx === numCh - 1 ? total : (idx + 1) * perCh;
    return {
      chapterIndex: idx,
      title: ch.title,
      startPage,
      endPage,
    };
  });
}

/**
 * Deterministic, zero-shuffler subject-pure engineering handbook fallback when external PDF
 * streaming is unavailable offline. Strictly isolated per discipline (zero cross-branch terms).
 */
export function getVirtualBookPage(
  book: EngineeringBookSpec,
  requestedPage: number
): VirtualBookPage {
  const totalPages = Math.max(50, Math.min(600, book.pageCount));
  const pageNumber = Math.max(1, Math.min(totalPages, Math.floor(requestedPage)));
  const toc = getBookChapterToc(book);
  const entry =
    toc.find((c) => pageNumber >= c.startPage && pageNumber <= c.endPage) ?? toc[0];
  const ch = book.chapters[entry.chapterIndex] ?? book.chapters[0];

  const discipline = resolveBookDiscipline(book);
  const sections = DISCIPLINE_HANDBOOK_SECTIONS[discipline];
  const secIdx =
    (pageNumber + Math.floor(pageNumber / sections.length) * 3 + book.index) % sections.length;
  const sec = sections[secIdx];
  const chapterSeed = book.chapters[pageNumber % book.chapters.length] ?? ch;

  if (pageNumber === 1) {
    return {
      pageNumber: 1,
      totalPages,
      chapterIndex: entry.chapterIndex,
      chapterTitle: ch.title,
      sectionTitle: `${ch.title} — ${book.edition}`,
      bodyParagraphs: [
        `${book.title} (${book.edition}) by ${book.author} — Global Engineering ${book.department} (${book.courseCode}, Call No. ${book.callNumber}).`,
        `${ch.summary} Click "Original Open PDF" above or wait for the Range-streamed PDF canvas to inspect all ${totalPages} authentic pages directly.`,
      ],
      equations: ch.formulas.slice(0, 3),
      workedExample: {
        problem: `Applied Reference Focus (${book.courseCode}): Review ${ch.title} prerequisite definitions.`,
        solution: `Core identity: ${ch.formulas[0] ?? sec.equations[0]}.`,
      },
      schematicNote: ch.diagramNote,
      isCoverPage: true,
    };
  }

  return {
    pageNumber,
    totalPages,
    chapterIndex: entry.chapterIndex,
    chapterTitle: ch.title,
    sectionTitle: `§${entry.chapterIndex + 1}.${(pageNumber % 12) + 1} ${sec.title} [Folio ${pageNumber}]`,
    bodyParagraphs: [
      sec.summary,
      `${sec.explanation} (${chapterSeed.title} · Reference page ${pageNumber} of ${totalPages}).`,
    ],
    equations: sec.equations,
    workedExample: {
      problem: sec.problem,
      solution: sec.solution,
    },
    schematicNote: sec.diagram,
    isCoverPage: false,
  };
}

export function getVirtualBookSpread(
  book: EngineeringBookSpec,
  anchorPage: number
): { leftPage: VirtualBookPage; rightPage: VirtualBookPage | null } {
  const totalPages = Math.max(50, Math.min(600, book.pageCount));
  const clamped = Math.max(1, Math.min(totalPages, Math.floor(anchorPage)));
  const leftNum = clamped % 2 === 1 ? clamped : Math.max(1, clamped - 1);
  const leftPage = getVirtualBookPage(book, leftNum);
  const rightPage = leftNum + 1 <= totalPages ? getVirtualBookPage(book, leftNum + 1) : null;
  return { leftPage, rightPage };
}

export function computePageJaccardSimilarity(
  a: VirtualBookPage,
  b: VirtualBookPage
): number {
  const tokenize = (p: VirtualBookPage) => {
    const raw = [
      p.sectionTitle,
      ...p.bodyParagraphs,
      ...p.equations,
      p.workedExample.problem,
      p.workedExample.solution,
      p.schematicNote,
    ]
      .join(' ')
      .toLowerCase();
    return new Set(
      raw
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3)
    );
  };

  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersect = 0;
  setA.forEach((w) => {
    if (setB.has(w)) intersect++;
  });
  const union = setA.size + setB.size - intersect;
  return union > 0 ? intersect / union : 0;
}
