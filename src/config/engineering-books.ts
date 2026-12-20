import { FLOOR_SPECS, type FloorIndex } from '@/lib/three/library-architecture';
import { getResourceById } from '@/config/library-catalog';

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
  pdfUrl?: string; // Openly licensed PDF from the catalogue, streamed from its publisher
  /** The book's source page (publisher or author). */
  opacUrl: string;
  /** StudySquad's own page for the book, with licence details. */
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

/**
 * The 3D library's shelves hold real, openly licensed books from the catalogue in
 * src/config/library-catalog.ts. Popular titles have several copies, as in a real library.
 * The reader streams each PDF from its publisher through /api/books/proxy.
 *
 * The "chapters" below are short study notes written for StudySquad about each book's topics.
 * They are not text from the books. The reader labels them that way.
 */

interface ShelfNotes {
  department: string;
  courseCode: string;
  callNumber: string;
  spineColor: string;
  chapters: { title: string; summary: string; formulas: string[]; diagramNote: string }[];
}

const NOTES: Record<string, ShelfNotes> = {
  'openstax-calculus-1': {
    department: 'Mathematics', courseCode: 'MATH', callNumber: 'QA303.2 .S77', spineColor: '#1F3A5F',
    chapters: [
      { title: '1. Limits and continuity', summary: 'What a limit means, one-sided limits and the limit laws.', formulas: ['lim(x→0) sin x / x = 1', 'f continuous at a ⇔ lim(x→a) f(x) = f(a)'], diagramNote: 'Graph approaching a hole at x = a from both sides.' },
      { title: '2. Derivatives', summary: 'Rates of change, the rules of differentiation and the chain rule.', formulas: ['d/dx xⁿ = n xⁿ⁻¹', '(f∘g)′ = f′(g) · g′'], diagramNote: 'Secant lines closing in on a tangent line.' },
      { title: '3. Integration', summary: 'Riemann sums, the fundamental theorem of calculus and substitution.', formulas: ['∫ₐᵇ f′(x) dx = f(b) − f(a)', '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C'], diagramNote: 'Rectangles under a curve shrinking to the exact area.' },
    ],
  },
  'openstax-calculus-3': {
    department: 'Mathematics', courseCode: 'MATH', callNumber: 'QA303.2 .S773', spineColor: '#24436B',
    chapters: [
      { title: '1. Vectors in space', summary: 'Dot and cross products, lines and planes in three dimensions.', formulas: ['a · b = |a||b| cos θ', '|a × b| = |a||b| sin θ'], diagramNote: 'Right-hand rule for the cross product.' },
      { title: '2. Partial derivatives', summary: 'Functions of several variables, gradients and finding maxima and minima.', formulas: ['∇f = (∂f/∂x, ∂f/∂y, ∂f/∂z)', 'D = f_xx f_yy − f_xy²'], diagramNote: 'Contour map with the gradient pointing uphill.' },
      { title: '3. Multiple integrals', summary: 'Double and triple integrals in Cartesian, polar and spherical coordinates.', formulas: ['dA = r dr dθ', 'dV = ρ² sin φ dρ dφ dθ'], diagramNote: 'A polar wedge element of area.' },
    ],
  },
  'ila-margalit-rabinoff': {
    department: 'Mathematics', courseCode: 'MATH', callNumber: 'QA184.2 .M37', spineColor: '#2E4A3A',
    chapters: [
      { title: '1. Systems and row reduction', summary: 'Solving linear systems with row operations and reading the answer from echelon form.', formulas: ['Ax = b', 'rank A + nullity A = n'], diagramNote: 'Two lines meeting at one point, one line, or never.' },
      { title: '2. Eigenvalues and eigenvectors', summary: 'Directions a matrix only stretches, found from the characteristic polynomial.', formulas: ['Av = λv', 'det(A − λI) = 0'], diagramNote: 'A grid sheared by a matrix with its eigen-directions marked.' },
    ],
  },
  'mcs-mit': {
    department: 'Computer Science', courseCode: 'CS', callNumber: 'QA76.9 .M35 L44', spineColor: '#5C1F26',
    chapters: [
      { title: '1. Proofs', summary: 'Direct proof, contradiction and induction, the tools used throughout computer science.', formulas: ['P(0) ∧ (P(n) ⇒ P(n+1)) ⇒ ∀n P(n)'], diagramNote: 'Dominoes falling as a picture of induction.' },
      { title: '2. Counting and probability', summary: 'Permutations, combinations, the pigeonhole principle and expected value.', formulas: ['C(n, k) = n! / (k!(n−k)!)', 'E[X] = Σ x · P(X = x)'], diagramNote: 'A tree diagram of coin flips.' },
    ],
  },
  'dmoi-levin': {
    department: 'Mathematics', courseCode: 'MATH', callNumber: 'QA39.3 .L48', spineColor: '#3B2A4F',
    chapters: [
      { title: '1. Logic and sets', summary: 'Statements, truth tables, quantifiers and set operations.', formulas: ['¬(P ∧ Q) ≡ ¬P ∨ ¬Q', '|A ∪ B| = |A| + |B| − |A ∩ B|'], diagramNote: 'Venn diagram of two overlapping sets.' },
      { title: '2. Graph theory', summary: 'Vertices, edges, trees, Euler paths and colouring.', formulas: ['Σ deg(v) = 2|E|', 'Tree on n vertices has n − 1 edges'], diagramNote: 'The Königsberg bridges drawn as a graph.' },
    ],
  },
  'openstax-chemistry-2e': {
    department: 'Chemistry', courseCode: 'CHEM', callNumber: 'QD33.2 .F56', spineColor: '#6B2E1F',
    chapters: [
      { title: '1. Atoms and bonding', summary: 'Electron configuration, periodic trends and how atoms form bonds.', formulas: ['E = hν', 'ΔE = −R_H (1/n_f² − 1/n_i²)'], diagramNote: 'Orbital filling order diagram.' },
      { title: '2. Thermochemistry and equilibrium', summary: 'Enthalpy, Hess’s law and how equilibria shift.', formulas: ['ΔG = ΔH − TΔS', 'K = [C]ᶜ[D]ᵈ / [A]ᵃ[B]ᵇ'], diagramNote: 'Energy diagram of an exothermic reaction.' },
      { title: '3. Electrochemistry', summary: 'Galvanic cells, standard potentials and the Nernst equation.', formulas: ['E = E° − (RT/nF) ln Q', 'ΔG° = −nFE°'], diagramNote: 'A zinc and copper cell with a salt bridge.' },
    ],
  },
  'openstax-concepts-biology': {
    department: 'Biology', courseCode: 'BIO', callNumber: 'QH308.2 .F69', spineColor: '#1C3D2E',
    chapters: [
      { title: '1. Cells', summary: 'Cell structure, membranes and how cells get energy.', formulas: ['C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP'], diagramNote: 'A labelled animal cell.' },
      { title: '2. DNA and genes', summary: 'How DNA stores information and how genes become proteins.', formulas: ['DNA → RNA → protein', 'A–T, G–C base pairs'], diagramNote: 'The double helix with base pairs.' },
      { title: '3. Evolution', summary: 'Variation, natural selection and how populations change over time.', formulas: ['p² + 2pq + q² = 1'], diagramNote: 'A branching tree of related species.' },
    ],
  },
  'openstax-university-physics-2': {
    department: 'Physics', courseCode: 'PHY', callNumber: 'QC21.3 .L56 v.2', spineColor: '#2E333B',
    chapters: [
      { title: '1. Electric fields', summary: 'Charge, Coulomb’s law, field lines and Gauss’s law.', formulas: ['F = kq₁q₂ / r²', '∮ E · dA = Q_enc / ε₀'], diagramNote: 'Field lines between two opposite charges.' },
      { title: '2. Circuits and magnetism', summary: 'Current, resistance, magnetic forces and induction.', formulas: ['V = IR', 'ε = −dΦ_B / dt'], diagramNote: 'A loop of wire in a changing magnetic field.' },
    ],
  },
  'openstax-university-physics-3': {
    department: 'Physics', courseCode: 'PHY', callNumber: 'QC21.3 .L56 v.3', spineColor: '#34405A',
    chapters: [
      { title: '1. Optics', summary: 'Reflection, refraction, lenses and interference.', formulas: ['n₁ sin θ₁ = n₂ sin θ₂', '1/f = 1/d_o + 1/d_i'], diagramNote: 'Light bending as it enters glass.' },
      { title: '2. Modern physics', summary: 'Relativity, photons and the basics of quantum mechanics.', formulas: ['E = mc²', 'λ = h / p'], diagramNote: 'Electrons diffracting through two slits.' },
    ],
  },
  'beej-c': {
    department: 'Programming', courseCode: 'CS', callNumber: 'QA76.73.C15 H35', spineColor: '#7C2D22',
    chapters: [
      { title: '1. Variables, pointers and arrays', summary: 'How C stores data, what addresses are and why arrays and pointers are related.', formulas: ['int *p = &x;', 'a[i] == *(a + i)'], diagramNote: 'Memory boxes with a pointer arrow.' },
      { title: '2. Memory and structs', summary: 'malloc and free, structs and building a linked list.', formulas: ['p = malloc(n * sizeof *p);', 'free(p);'], diagramNote: 'A linked list of three nodes ending in NULL.' },
    ],
  },
  'beej-network': {
    department: 'Programming', courseCode: 'CS', callNumber: 'TK5105.5 .H35', spineColor: '#4A3224',
    chapters: [
      { title: '1. Sockets', summary: 'What a socket is and the calls a TCP client and server make.', formulas: ['socket() → connect() → send()/recv()', 'socket() → bind() → listen() → accept()'], diagramNote: 'Client and server exchanging packets.' },
      { title: '2. TCP and UDP', summary: 'Reliable streams versus datagrams, and when to use each.', formulas: ['TCP: ordered, reliable', 'UDP: fast, no guarantees'], diagramNote: 'The TCP three-way handshake.' },
    ],
  },
  'think-python-2': {
    department: 'Programming', courseCode: 'CS', callNumber: 'QA76.73.P98 D69', spineColor: '#2F5D50',
    chapters: [
      { title: '1. Functions and conditionals', summary: 'Writing small functions, using return values and making decisions.', formulas: ['def area(r): return math.pi * r**2'], diagramNote: 'Stack diagram of nested function calls.' },
      { title: '2. Lists and dictionaries', summary: 'Storing collections, looping over them and counting with dictionaries.', formulas: ['counts[word] = counts.get(word, 0) + 1'], diagramNote: 'A dictionary mapping keys to values.' },
    ],
  },
  'ods-cpp': {
    department: 'Computer Science', courseCode: 'CS', callNumber: 'QA76.9.D35 M67', spineColor: '#1F3A5F',
    chapters: [
      { title: '1. Lists and hash tables', summary: 'Array-based lists, linked lists and hashing with chaining.', formulas: ['ArrayStack add: O(1) amortised', 'Hash lookup: O(1) expected'], diagramNote: 'A hash table with chained buckets.' },
      { title: '2. Trees and heaps', summary: 'Binary search trees, balancing and priority queues.', formulas: ['BST search: O(height)', 'Heap insert: O(log n)'], diagramNote: 'A binary heap drawn as a tree and as an array.' },
    ],
  },
  'algorithms-erickson': {
    department: 'Computer Science', courseCode: 'CS', callNumber: 'QA76.9.A43 E75', spineColor: '#5C1F26',
    chapters: [
      { title: '1. Recursion', summary: 'Solving problems by reducing them to smaller copies of themselves.', formulas: ['T(n) = 2T(n/2) + O(n) ⇒ O(n log n)'], diagramNote: 'The recursion tree of merge sort.' },
      { title: '2. Dynamic programming', summary: 'Remembering answers to subproblems instead of recomputing them.', formulas: ['fib(n) = fib(n−1) + fib(n−2), memoised: O(n)'], diagramNote: 'A filled-in edit-distance table.' },
      { title: '3. Graph algorithms', summary: 'Searching graphs, shortest paths and minimum spanning trees.', formulas: ['BFS/DFS: O(V + E)', 'Dijkstra: O(E log V)'], diagramNote: 'Shortest-path tree from one source.' },
    ],
  },
  'think-os': {
    department: 'Computer Science', courseCode: 'CS', callNumber: 'QA76.76.O63 D69', spineColor: '#2E333B',
    chapters: [
      { title: '1. Processes and memory', summary: 'What a process is, virtual memory and how the operating system isolates programs.', formulas: ['virtual address → page table → physical address'], diagramNote: 'A process’s address space: text, heap, stack.' },
      { title: '2. Threads and locks', summary: 'Running work in parallel safely with mutexes and condition variables.', formulas: ['lock(m); critical section; unlock(m);'], diagramNote: 'Two threads racing on one counter.' },
    ],
  },
  'think-complexity-2': {
    department: 'Computer Science', courseCode: 'CS', callNumber: 'QA76.9.C65 D69', spineColor: '#3B2A4F',
    chapters: [
      { title: '1. Graphs and networks', summary: 'Random graphs, small-world networks and how they are measured.', formulas: ['clustering coefficient C', 'average path length L'], diagramNote: 'A ring lattice rewired into a small world.' },
      { title: '2. Cellular automata', summary: 'Simple local rules that produce complex patterns.', formulas: ['Rule 110', 'Game of Life: B3/S23'], diagramNote: 'A glider moving across a grid.' },
    ],
  },
  'think-dsp': {
    department: 'Electronics', courseCode: 'ECE', callNumber: 'TK5102.9 .D69', spineColor: '#2E4A3A',
    chapters: [
      { title: '1. Signals and spectra', summary: 'Sound as a signal and the frequencies that make it up.', formulas: ['x(t) = A cos(2πft + φ)', 'X[k] = Σ x[n] e^(−2πikn/N)'], diagramNote: 'A waveform beside its spectrum.' },
      { title: '2. Filters and convolution', summary: 'Smoothing, filtering and why convolution is multiplication in frequency.', formulas: ['(x * h)[n] = Σ x[m] h[n−m]'], diagramNote: 'A low-pass filter’s frequency response.' },
    ],
  },
  'lec-dc': {
    department: 'Electronics', courseCode: 'EEE', callNumber: 'TK454 .K87 v.1', spineColor: '#6B2E1F',
    chapters: [
      { title: '1. Ohm’s law and power', summary: 'Voltage, current and resistance, and the power a component uses.', formulas: ['V = IR', 'P = VI = I²R'], diagramNote: 'A battery driving current through a resistor.' },
      { title: '2. Series, parallel and network theorems', summary: 'Combining resistors, Kirchhoff’s laws, Thévenin and Norton equivalents.', formulas: ['ΣI_in = ΣI_out', 'ΣV around a loop = 0'], diagramNote: 'A Thévenin equivalent of a two-source network.' },
    ],
  },
  'lec-ac': {
    department: 'Electronics', courseCode: 'EEE', callNumber: 'TK454 .K87 v.2', spineColor: '#8C6B4A',
    chapters: [
      { title: '1. Reactance and impedance', summary: 'How capacitors and inductors behave with alternating current.', formulas: ['X_L = 2πfL', 'X_C = 1/(2πfC)', 'Z = R + jX'], diagramNote: 'Phasor diagram of an RLC circuit.' },
      { title: '2. Resonance and transformers', summary: 'Resonant circuits and how transformers change voltage.', formulas: ['f₀ = 1/(2π√(LC))', 'V_s/V_p = N_s/N_p'], diagramNote: 'A transformer with primary and secondary windings.' },
    ],
  },
  'lec-semi': {
    department: 'Electronics', courseCode: 'ECE', callNumber: 'TK7871.85 .K87', spineColor: '#24436B',
    chapters: [
      { title: '1. Diodes and transistors', summary: 'PN junctions, rectifiers and transistors as switches and amplifiers.', formulas: ['I_C = β I_B', 'V_F ≈ 0.7 V (silicon)'], diagramNote: 'A bridge rectifier.' },
      { title: '2. Operational amplifiers', summary: 'Ideal op-amp rules and inverting and non-inverting amplifiers.', formulas: ['Inverting gain = −R_f/R_in', 'Non-inverting gain = 1 + R_f/R_1'], diagramNote: 'An inverting amplifier circuit.' },
    ],
  },
  'lec-digital': {
    department: 'Electronics', courseCode: 'ECE', callNumber: 'TK7868.D5 K87', spineColor: '#1C3D2E',
    chapters: [
      { title: '1. Number systems and logic gates', summary: 'Binary, hexadecimal and the basic gates.', formulas: ['A NAND B = ¬(A ∧ B)', '(1011)₂ = 11'], diagramNote: 'Truth tables of AND, OR and XOR.' },
      { title: '2. Boolean algebra and flip-flops', summary: 'Simplifying logic with Karnaugh maps and storing bits with flip-flops.', formulas: ['A + A·B = A', '¬(A + B) = ¬A · ¬B'], diagramNote: 'A D flip-flop timing diagram.' },
    ],
  },
  'engineering-statics': {
    department: 'Mechanical', courseCode: 'MECH', callNumber: 'TA351 .B35', spineColor: '#4A3224',
    chapters: [
      { title: '1. Forces and equilibrium', summary: 'Free-body diagrams and the conditions for a body to stay at rest.', formulas: ['ΣF = 0', 'ΣM = 0'], diagramNote: 'Free-body diagram of a beam on two supports.' },
      { title: '2. Trusses and friction', summary: 'Method of joints, method of sections and dry friction.', formulas: ['F_f ≤ μ_s N'], diagramNote: 'A simple roof truss with joint forces.' },
    ],
  },
};

/** Which books stand on each floor, in shelf order. Popular books have more than one copy. */
const FLOOR_SHELVES: Record<FloorIndex, string[]> = {
  0: ['openstax-calculus-1', 'openstax-calculus-3', 'ila-margalit-rabinoff', 'dmoi-levin', 'openstax-chemistry-2e', 'openstax-concepts-biology', 'openstax-university-physics-2', 'openstax-university-physics-3'],
  1: ['beej-c', 'think-python-2', 'algorithms-erickson', 'ods-cpp', 'mcs-mit', 'think-os', 'beej-network', 'think-complexity-2'],
  2: ['lec-dc', 'lec-ac', 'lec-semi', 'lec-digital', 'think-dsp', 'openstax-university-physics-2', 'beej-network', 'think-os'],
  3: ['engineering-statics', 'openstax-university-physics-3', 'openstax-chemistry-2e', 'openstax-concepts-biology', 'mcs-mit', 'algorithms-erickson', 'openstax-calculus-3', 'think-complexity-2'],
  4: [],
  5: [],
  6: [],
  7: [],
};

const BOOKS_PER_FLOOR = 16;

const SLOT_PAGE_COUNTS = [
  272, 240, 560, 520, 410, 448, 360, 384, 580, 496, 320, 296, 184, 148, 184, 196,
] as const;

function spineTitle(title: string): string {
  const t = title.toUpperCase().replace(/[’']/g, '');
  return t.length <= 22 ? t : `${t.slice(0, 20).trimEnd()}…`;
}

function buildFloorCatalog(floor: FloorIndex): EngineeringBookSpec[] {
  const ids = FLOOR_SHELVES[floor];
  if (ids.length === 0) return [];
  const shelves = BOOK_SHELF_IDS[floor];
  const copies = new Map<string, number>();
  const books: EngineeringBookSpec[] = [];
  for (let idx = 0; idx < BOOKS_PER_FLOOR; idx++) {
    const resourceId = ids[idx % ids.length];
    const resource = getResourceById(resourceId);
    const notes = NOTES[resourceId];
    if (!resource?.readerPdfUrl || resource.license.kind !== 'open' || !notes) {
      throw new Error(`Shelf book ${resourceId} must be an openly licensed catalogue entry with notes.`);
    }
    const copy = (copies.get(resourceId) ?? 0) + 1;
    copies.set(resourceId, copy);
    const shelfId = shelves[Math.floor(idx / 4) % shelves.length];
    const basePages = SLOT_PAGE_COUNTS[idx % SLOT_PAGE_COUNTS.length];
    books.push({
      id: `book-f${floor}-${idx}`,
      index: floor * BOOKS_PER_FLOOR + idx,
      title: resource.title,
      shortSpineTitle: spineTitle(resource.title),
      author: resource.authors.join(', '),
      edition: `${resource.license.name} · copy ${copy}`,
      courseCode: notes.courseCode,
      department: notes.department,
      floor,
      shelfId,
      slotIndex: idx,
      callNumber: `${notes.callNumber} c.${copy}`,
      // Estimate used only for the notes view; the PDF view uses the real page count.
      pageCount: Math.min(596, Math.max(56, basePages + floor * 4 - (idx % 3) * 6)),
      pdfUrl: resource.readerPdfUrl,
      opacUrl: resource.source.url,
      nptelUrl: `/library/${resource.id}`,
      spineColor: notes.spineColor,
      accentColor: '#C8A464',
      heightScale: 0.9 + ((idx * 7 + floor * 3) % 5) * 0.045,
      thicknessScale: 0.85 + ((idx * 5 + floor) % 4) * 0.08,
      chapters: notes.chapters,
    });
  }
  return books;
}

export const ENGINEERING_BOOKS: EngineeringBookSpec[] = [
  ...buildFloorCatalog(0),
  ...buildFloorCatalog(1),
  ...buildFloorCatalog(2),
  ...buildFloorCatalog(3),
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

