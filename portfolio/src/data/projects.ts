export interface ArchNode {
  id: string;
  label: string;
  detail: string;
  status: 'implemented' | 'planned' | 'prototype';
  tech?: string;
  explanation?: string;
}

export interface ProjectItem {
  slug: string;
  title: string;
  tagline: string;
  shortDescription: string;
  featured?: boolean;
  motif: 'architecture' | 'shield' | 'route' | 'queue';
  chips: string[];
  technologies: string[];
  /** One or two sentences for the project list: what it does about the problem */
  solution: string;
  /** Who built it. Shown wherever the project is shown. */
  credit?: string;
  /** One short line each for the project list */
  now?: string;
  next?: string;
  githubUrl?: string;
  liveUrl?: string;
  /** Optional verified key metric row (never invent values; rendered only when non-empty). */
  highlights?: { value: string; label: string }[];
  statusLabel?: string;
  problem: string;
  whyMatters?: string;
  targetUsers?: string;
  whyStarted: string;
  contribution?: string;
  developmentJourney: string;
  engineeringDecisions?: string[];
  challenges: string;
  limitations?: string[];
  whatLearned: string;
  architecture?: ArchNode[];
  architectureNote?: string;
  built?: string[];
  developing?: string[];
  planned?: string[];
  screenshots: { src: string; caption: string; width: number; height: number }[];
}

export const projects: ProjectItem[] = [
  {
    slug: 'pragya',
    title: 'Pragya',
    tagline: 'Answers from government reports, with the evidence attached',
    shortDescription:
      'A document question-answering app that checks each claim against the exact sentence it cites, and holds back what it cannot support.',
    featured: true,
    motif: 'architecture',
    statusLabel: 'Working prototype',
    chips: ['RAG', 'LLMs', 'Claim checking'],
    technologies: ['Python', 'FastAPI', 'FAISS', 'PyMuPDF', 'Ollama (Qwen3)', 'React', 'Vite', 'pytest', 'GitHub Actions'],
    solution:
      'Pragya finds the relevant passages, asks a language model for short claims, then checks each claim against its cited sentence on the server. Claims without support are held back.',
    credit: 'A team project. Shri Hari Varshaa led the team of four.',
    now: 'Cited answers, claim checking and a source page viewer, in four interface languages.',
    next: 'Stronger Tamil and Telugu retrieval, and an independent evaluation.',
    githubUrl: 'https://github.com/shrisha1608-cloud/PRAGYA',
    liveUrl: 'https://pragya-ochre.vercel.app/',
    highlights: [
      { value: '848', label: 'passages indexed from 3 documents' },
      { value: '103', label: 'automated tests passing' },
      { value: '29 of 31', label: 'answerable development questions found their source in the top 5' },
    ],
    problem:
      'Government reports run to hundreds of pages. Searching them by hand is slow, and a general chatbot can invent a page number or answer without evidence.',
    whyMatters:
      'When an answer points to the exact sentence behind it, a reader can check it instead of trusting it.',
    targetUsers: 'Students, researchers and readers working through long public documents.',
    whyStarted:
      'To understand the whole path from a raw PDF to a trustworthy answer, one stage at a time.',
    contribution:
      'A team of four, led by Shri Hari Varshaa. The work covers reading PDFs, chunking, retrieval, claim generation, server-side checking and the React interface.',
    developmentJourney:
      'The first version split text by character count to get the pipeline running. Long reports showed how that cut sentences in half, so chunking became paragraph-aware. One report also turned out to have scrambled fonts: 234 of its 377 chunks were unreadable until a decoder recovered them.',
    engineeringDecisions: [
      'The model never writes the final citation. It refers to numbered sentences, and the server looks up the real text.',
      'Unsupported or contradicted claims are withheld instead of shown with a warning.',
      'Translation happens after checking, so a claim is verified in English before it is shown in Hindi, Tamil or Telugu.',
      'Each index is saved as a new generation, so a bad one can be rolled back.',
    ],
    challenges:
      'PDFs that look fine on screen can be unreadable underneath, and a citation that is off by one sentence is as misleading as none.',
    limitations: [
      'A small corpus: three documents, one of them a synthetic demo brief.',
      'Hindi, Tamil and Telugu questions found the right passage in 17 of 30 development tests. Tamil and Telugu are the weakest.',
      'All figures come from development data. An independent held-out evaluation has not been run yet.',
      'Answers run on a local model without a GPU, so they are slow: about 29 seconds in a small local test.',
    ],
    whatLearned:
      'Chunking decides what the model can know. Retrieval quality, context and clear limits on evidence matter as much as the model.',
    architectureNote: 'Select a stage to see what it does.',
    architecture: [
      { id: 'docs', label: 'Read the PDF', detail: 'Extraction and font recovery', status: 'implemented', tech: 'PyMuPDF', explanation: 'Extracts text page by page. Pages with scrambled fonts go through a decoder, accepted only when the result reads as real English.' },
      { id: 'chunking', label: 'Split into chunks', detail: 'Paragraph-aware', status: 'implemented', explanation: 'Splits at sentence and paragraph boundaries, removes repeated headers and keeps figures intact. This replaced the first character-count version.' },
      { id: 'embeddings', label: 'Index', detail: 'Embeddings in FAISS', status: 'implemented', tech: 'FAISS, Qwen3 embeddings', explanation: 'Turns each chunk into a vector and saves the index as a versioned generation.' },
      { id: 'retrieval', label: 'Retrieve', detail: 'Meaning plus keywords', status: 'implemented', explanation: 'Combines vector similarity with keyword overlap. If nothing scores high enough, it says so instead of answering.' },
      { id: 'claims', label: 'Draft claims', detail: 'Short, cited statements', status: 'implemented', tech: 'Qwen3 through Ollama', explanation: 'The model writes up to three claims, each pointing to numbered sentences from the retrieved text.' },
      { id: 'verify', label: 'Check each claim', detail: 'On the server', status: 'implemented', explanation: 'Compares every claim with its cited sentence: numbers, negation and scope. Each one is supported, partly supported, contradicted or unsupported.' },
      { id: 'response', label: 'Answer', detail: 'Only what holds up', status: 'implemented', explanation: 'Builds the answer from supported claims and lets the reader open the source page.' },
      { id: 'evaluation', label: 'Independent evaluation', detail: 'Held-out questions', status: 'planned', explanation: 'A blind test set, written separately from the system, is still to be run.' },
    ],
    built: [
      'Cited answers, with unsupported claims held back',
      'Separate claim validation page',
      'Paragraph-aware chunking and hybrid retrieval',
      'Font recovery for scrambled PDFs',
      'Source page viewer and document library',
      'Interface in English, Hindi, Tamil and Telugu',
    ],
    developing: ['Retrieval for Hindi, Tamil and Telugu questions', 'A larger set of official documents'],
    planned: ['Independent held-out evaluation', 'Checking multilingual answers with native-language documents'],
    screenshots: [
      { src: '/shots/pragya-answer.webp', width: 1006, height: 587, caption: 'An answer with one supported claim, one withheld claim and the source text' },
      { src: '/shots/pragya-source.webp', width: 1006, height: 587, caption: 'The cited excerpt opened from the answer' },
      { src: '/shots/pragya-claim.webp', width: 858, height: 760, caption: 'Checking a single statement against the documents' },
    ],
  },
  {
    slug: 'kavach',
    title: 'Kavach',
    tagline: 'Check a message before you pay',
    shortDescription:
      'A multilingual checker for suspicious payment messages. It gives a clear verdict, the reasons behind it and the next step.',
    motif: 'shield',
    statusLabel: 'Working prototype',
    chips: ['Multilingual', 'Explainable', 'Consent-first'],
    technologies: ['Python', 'FastAPI', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Ollama', 'pytest', 'Vitest'],
    solution:
      'Paste a message, link or screenshot and Kavach returns Stop, Pause or a named check, with the reasons. Fixed rules make the decision. A language model may only help explain it.',
    credit: 'Developed with Subiksha S, who also led testing and auditing.',
    now: 'Message, link and screenshot checks in English, Tamil, Hindi, Telugu and Malayalam.',
    next: 'A real WhatsApp number, native-speaker review and a pilot with families.',
    githubUrl: 'https://github.com/shrisha1608-cloud/KAVACH',
    liveUrl: 'https://kavach-three-khaki.vercel.app/en',
    highlights: [
      { value: '5', label: 'languages' },
      { value: '212', label: 'synthetic test cases, not real-world data' },
      { value: '92.5%', label: 'correct verdicts on the 40 held-out synthetic cases' },
    ],
    problem:
      'Fake investment groups, KYC links and "digital arrest" calls push people to pay quickly. Older adults and first-time digital payers have little help, and rarely in their own language.',
    whyMatters:
      'A minute of doubt before a payment is worth more than a recovery form after it.',
    targetUsers: 'Older adults, first-time digital payers and the family members who help them.',
    whyStarted:
      'To see how AI could support a money decision without being the one that makes it.',
    contribution:
      'A two-person project. Shri Hari Varshaa and Subiksha S developed it together. Subiksha S also handled testing and auditing.',
    developmentJourney:
      'It began as a detection workflow and grew into a full app: a rule engine, five languages, screenshot reading, family alerts that need consent, and a recovery guide for people who have already paid.',
    engineeringDecisions: [
      'Rules decide and the model never does, so the same message always gets the same verdict.',
      'The app never says a message is "safe". It says what was checked and what could not be.',
      'Family members are alerted only with consent, and do not see the message unless it is shared.',
      'Every request leaves a trace of which step decided what.',
    ],
    challenges:
      'Catching reworded scams without frightening people about ordinary messages, in five languages at once.',
    limitations: [
      'Test data is synthetic or adapted from public advisories. It is not real-world validation.',
      'Three subtle, reworded scams in the held-out set received Pause instead of Stop.',
      'The public demo runs the rule engine. The language model runs locally.',
      'Translations still need review by native speakers.',
    ],
    whatLearned:
      'In a safety tool, fixed rules and honest wording earn more trust than a clever model.',
    architectureNote: 'Select a stage to see what it does.',
    architecture: [
      { id: 'input', label: 'Receive the message', detail: 'Text, link or screenshot', status: 'implemented', explanation: 'Takes pasted text, a link or an image. If a screenshot cannot be read reliably, it pauses instead of guessing.' },
      { id: 'lang', label: 'Detect the language', detail: 'Five languages', status: 'implemented', explanation: 'Handles English, Tamil, Hindi, Telugu and Malayalam, including mixed messages.' },
      { id: 'extract', label: 'Find the details', detail: 'Payment IDs, links, amounts', status: 'implemented', explanation: 'Pulls out payment handles, links, app names, amounts and the names of authorities being claimed.' },
      { id: 'checks', label: 'Run the checks', detail: 'Known scam patterns', status: 'implemented', explanation: 'Compares the details with scam rules and official payment-handle rules. Anything it cannot verify is listed as not checked.' },
      { id: 'verdict', label: 'Decide', detail: 'Rules only', status: 'implemented', explanation: 'A fixed rule engine sets the verdict. The language model has no say in it.' },
      { id: 'explain', label: 'Explain', detail: 'Template or local model', status: 'prototype', tech: 'Ollama', explanation: 'Writes the reasons in plain words. The public demo uses templates; the language model runs only in the local setup.' },
      { id: 'safety', label: 'Check the wording', detail: 'No false comfort', status: 'implemented', explanation: 'Blocks words such as "safe" or "genuine" in all five languages before anything is shown.' },
      { id: 'whatsapp', label: 'WhatsApp', detail: 'Business number needed', status: 'planned', explanation: 'The message flow works in a simulator. A verified WhatsApp Business number is the next step.' },
    ],
    built: [
      'Rule engine with Stop, Pause and named-check verdicts',
      'Five interface languages',
      'Screenshot reading and multi-message conversation checks',
      'Family alerts that need consent',
      'Recovery guide with the 1930 helpline',
      'Request tracing and security checks',
    ],
    developing: ['Catching reworded scams with a language model, under the rules', 'Native-speaker review of translations'],
    planned: ['Verified WhatsApp Business number', 'Permanent database storage', 'Pilot with families'],
    screenshots: [
      { src: '/shots/kavach-verdict.webp', width: 824, height: 380, caption: 'A sample investment scam: the warning signs marked, and the verdict' },
      { src: '/shots/kavach-steps.webp', width: 1236, height: 318, caption: 'Each step that led to the verdict, with rules in charge' },
      { src: '/shots/kavach-home.webp', width: 1375, height: 868, caption: 'The home page in English, with four more languages' },
    ],
  },
  {
    slug: 'safeway',
    title: 'Safeway',
    tagline: 'Emergency navigation that keeps working offline',
    shortDescription:
      'Provides crisis information and risk-aware A* navigation built to remain useful in low-connectivity environments.',
    motif: 'route',
    statusLabel: 'Prototype',
    chips: ['Offline-first', 'A* Routing', 'Risk-aware', 'PWA'],
    technologies: ['React', 'TypeScript', 'PWA', 'Service Worker', 'IndexedDB', 'A* Pathfinding', 'Gemini', 'Zod'],
    solution:
      'Safeway plans walking routes on a graph, weighing flood and terrain risk along with distance. Gemini helps read conditions, and a fixed risk engine takes over when it cannot.',
    now: 'Risk-aware A* routing, offline storage, translation and a demo mode.',
    next: 'Live road closures, validated map data and offline testing.',
    githubUrl: '',
    liveUrl: '',
    highlights: [
      { value: '44', label: 'nodes in the prototype map' },
      { value: '106', label: 'paths between them' },
    ],
    problem:
      'During emergencies and floods, connectivity becomes unreliable while standard navigation apps optimize only for shortest distance instead of route safety.',
    whyMatters:
      'Accessible crisis guidance and risk-aware routing can help people make safer movement decisions when networks degrade.',
    targetUsers: 'People navigating emergency or flood-affected areas with intermittent connectivity.',
    whyStarted:
      'To explore how Progressive Web App offline architecture and deterministic risk scoring can work alongside AI-assisted interpretation.',
    contribution:
      'Built the React + TypeScript PWA prototype incorporating graph-based A* routing, cost modeling, Gemini + Zod risk interpretation with deterministic fallback, and Service Worker + IndexedDB offline storage.',
    developmentJourney:
      'Modeled a previously audited prototype navigation graph (44 nodes, 106 edges — observed prototype figures, not production benchmarks) combining walking, flood, terrain, and uncertainty costs, paired with an offline layer and demo mode.',
    engineeringDecisions: [
      'Paired Gemini + Zod-validated risk interpretation with a deterministic risk engine and fallback so navigation remains dependable even when AI or connectivity fails.',
      'Elevated offline support to a core architectural layer using Service Worker and IndexedDB rather than treating it as an afterthought.',
    ],
    challenges:
      'Ensuring consistent offline data handling, validating AI-generated risk assessments safely, and modeling real-world road closures dynamically.',
    limitations: [
      'This is a prototype. It is not a certified emergency navigation service and does not guarantee a safe route.',
      '44 nodes / 106 edges reflect a previously observed prototype graph, not independently verified production metrics.',
      'Dynamic hazard geometry intersection and real-time road closure recalculation are planned improvements.',
    ],
    whatLearned:
      'Deterministic guardrails (Zod validation + fallback risk engine) are essential whenever AI interpretation touches safety-critical user flows.',
    architectureNote: 'Select a stage to see what it does.',
    architecture: [
      {
        id: 'user-input',
        label: 'User Input',
        detail: 'Origin, destination & mode',
        status: 'implemented',
        tech: 'React + TypeScript',
        explanation: 'Captures routing intent, emergency guidance requests, and translation preferences.',
      },
      {
        id: 'map-data',
        label: 'Location & Map Data',
        detail: 'Offline-capable store',
        status: 'implemented',
        tech: 'IndexedDB, Service Worker',
        explanation: 'Caches crisis information and map context locally for low-connectivity resilience.',
      },
      {
        id: 'nav-graph',
        label: 'Navigation Graph',
        detail: '44 nodes, 106 edges (prototype)',
        status: 'prototype',
        explanation: 'Graph modeling walking, flood-related, terrain, and uncertainty edge costs.',
      },
      {
        id: 'astar',
        label: 'A* Route Calculation',
        detail: 'Cost-weighted search',
        status: 'implemented',
        tech: 'TypeScript A*',
        explanation: 'Computes paths factoring safety and terrain costs alongside walking distance.',
      },
      {
        id: 'ai-risk',
        label: 'AI Risk Interpretation',
        detail: 'Gemini + Zod validation',
        status: 'implemented',
        tech: 'Gemini, Zod',
        explanation: 'Schema-validated AI-assisted interpretation of risk conditions with strict Zod checks.',
      },
      {
        id: 'det-risk',
        label: 'Deterministic Risk Engine',
        detail: 'Fallback & safety checks',
        status: 'implemented',
        explanation: 'Provides repeatable deterministic scoring and reliable fallback when offline or if AI output fails validation.',
      },
      {
        id: 'route-eval',
        label: 'Route Evaluation',
        detail: 'Safety trade-off scoring',
        status: 'prototype',
        explanation: 'Combines routing cost with risk interpretation. Planned: automated route validation and hazard intersection.',
      },
      {
        id: 'presentation',
        label: 'Safer Route Presentation',
        detail: 'Interactive map & instructions',
        status: 'implemented',
        tech: 'PWA, translation, demo mode',
        explanation: 'Displays recommended paths, emergency instructions, and localized UI.',
      },
    ],
    built: [
      'React + TypeScript Progressive Web App with manifest & demo mode',
      'A* graph-based pathfinding with walking, flood, terrain, and uncertainty costs',
      'Gemini + Zod validation paired with deterministic risk engine fallback',
      'Service Worker + IndexedDB offline crisis information storage',
      'Interactive maps and translation support',
    ],
    developing: ['More reliable offline data handling', 'Risk evaluation'],
    planned: [
      'Genuine route recalculation when roads become unavailable',
      'Accurate hazard geometry intersection',
      'More consistent offline data handling and offline acceptance testing',
      'Chennai-specific map context & expanded Tamil language coverage',
      'Automated route validation and emergency-focused mobile navigation',
    ],
    screenshots: [
      { src: '/shots/safeway-map.jpg', width: 1440, height: 900, caption: 'Desktop offline map comparing the lower-risk route against the shortest route around a closed flooded road' },
      { src: '/shots/safeway-risk.jpg', width: 390, height: 844, caption: 'Mobile risk check showing HIGH RISK warning, timestamped pack data, and plain next steps' },
      { src: '/shots/safeway-dark.jpg', width: 390, height: 844, caption: 'Dark-theme offline street map with hazard zones, hospitals, and lower-risk routing' },
      { src: '/shots/safeway-tamil.jpg', width: 390, height: 844, caption: 'Risk check translated into Tamil for local readability' },
    ],
  },
  {
    slug: 'namma-queue',
    title: 'Namma Queue',
    tagline: 'A token instead of a line',
    shortDescription: 'A web prototype for booking a ration shop token by scanning a QR code.',
    motif: 'queue',
    statusLabel: 'Web prototype',
    chips: ['QR tokens', 'Queue status', 'Service design'],
    technologies: [],
    solution:
      'Scan the code at the shop, book a token and follow your place in the queue. Shop administrators get a separate login.',
    now: 'QR booking flow with one token per phone number, and an administrator login.',
    next: 'Clearer queue status and the remaining service workflow.',
    githubUrl: '',
    liveUrl: 'https://ration-queue-qr.lovable.app',
    problem:
      'Ration shop queues are long and uncertain. People wait without knowing when their turn will come.',
    whyStarted: 'To improve everyday waiting and make a public service feel fairer.',
    developmentJourney: '',
    challenges: '',
    whatLearned:
      'Design starts with the person waiting: what they know, what they carry and how long they can stand there.',
    built: ['QR-based token booking flow', 'One token per phone number', 'Administrator login'],
    limitations: ['Queue tracking has not been tested in a real shop.'],
    planned: ['Clearer queue status', 'Remaining queue-management functions', 'Service workflow improvements'],
    screenshots: [
      { src: '/shots/namma-queue-home.png', width: 1024, height: 640, caption: 'Namma Queue landing screen for Coimbatore District ration shop QR token booking' },
      { src: '/shots/namma-queue-features.png', width: 1024, height: 640, caption: 'How It Works flow covering Scan & Book, Fair Queue, Real-time Updates, No Duplicates, and district coverage' },
    ],
  },
  {
    slug: 'sovereign-ai-workbench',
    title: 'Sovereign AI Workbench',
    tagline: 'On-premise AI for industrial manuals and machine records',
    shortDescription:
      'Smart India Hackathon project: an on-premise workbench that answers questions from industrial documents with local models, checks citations against real passages, and keeps people in charge of maintenance decisions.',
    motif: 'architecture',
    statusLabel: 'Smart India Hackathon',
    chips: ['SIH', 'On-premise AI', 'Local RAG', 'Tamper-evident'],
    technologies: ['Python', 'FastAPI', 'SQLAlchemy', 'PostgreSQL', 'Qdrant', 'ONNX Runtime', 'Ollama', 'Next.js', 'TypeScript', 'Docker'],
    solution:
      'Uploads and indexes PDF, Word, Excel, CSV, text, and scanned documents locally using a bundled 23 MB Apache-2.0 embedding model. Streamed answers cite exact passages, withhold unsupported claims, and require manager approval before any suggestion becomes a work order.',
    now: 'Full-stack workbench with local embedding search, background indexing, citation checking, anomaly detection, and signed audit logs.',
    next: 'Live evaluation with local Ollama/LLaVA models and TLS reverse-proxy deployment.',
    githubUrl: 'https://github.com/shrisha1608-cloud/sovereign-ai-workbench',
    liveUrl: 'https://sovereign-ai-workbench-ten.vercel.app',
    highlights: [
      { value: '175', label: 'backend tests passing on SQLite & PostgreSQL 16' },
      { value: '112 / 112', label: 'browser checks passing (desktop & mobile)' },
      { value: '30 / 32', label: 'right passage ranked first in embedding search' },
    ],
    problem:
      'Industrial teams hold sensitive manuals, sensor logs, and maintenance histories they cannot send to public cloud AI services — while manual lookup across scattered records slows down fault investigation.',
    whyMatters:
      'An air-gapped workbench lets teams use semantic search and grounded AI without exposing operational data or letting a model execute unapproved maintenance actions.',
    targetUsers: 'Maintenance engineers, plant managers, and industrial teams working under strict data sovereignty.',
    whyStarted:
      'Built for Smart India Hackathon to prove practical, privacy-first industrial AI with verifiable citations and human-in-the-loop control.',
    developmentJourney:
      'Replaced a 6.3 GB PyTorch dependency with a bundled 23 MB Apache-2.0 ONNX embedding model (shrinking the Python environment to 0.5 GB), implemented resilient background indexing tested across crashes, added department/classification access control, and built a signed tamper-evident audit log.',
    engineeringDecisions: [
      'Bundled the 23 MB embedding model directly inside the repo so semantic search works offline without downloads.',
      'No confidence percentages: answers are explicitly marked "has sources", "no source given", or "not enough information".',
      'Managers and administrators explicitly approve maintenance suggestions before a work order is created (concurrency-safe: four simultaneous approvals create exactly one order).',
      'Tamper-evident hash-chained audit trail detects edited, removed, and re-hashed log entries.',
    ],
    challenges:
      'Preventing prompt injection from hostile uploaded documents, ensuring crash-safe background indexing, and enforcing deterministic citations without relying on cloud APIs.',
    limitations: [
      'Answers were verified against a stand-in model server; live Ollama / LLaVA evaluation requires a local GPU/model host.',
      'No HTTPS included out of the box — intended behind a TLS reverse proxy in production.',
      'Single backend process for the built-in indexing queue.',
    ],
    whatLearned:
      'Data sovereignty is as much about architecture and honest failure modes — audit logs, access control, offline models, and human approval gates — as it is about the LLM itself.',
    built: [
      'Document ingestion & OCR (PDF, Word, Excel, CSV, text, scanned pages) with crash-resilient background indexing',
      'Local semantic search with bundled 23 MB ONNX embedding model & Qdrant vector store',
      'Streaming AI workbench with server-side citation verification and prompt-injection isolation',
      'Machine timeline uniting sensor data, baseline-based anomaly detection, inspections, and work orders',
      'Role/department access control and tamper-evident signed audit log',
      'Docker Compose setup for self-hosted deployment',
    ],
    planned: [
      'Live model evaluation using Ollama (Qwen2.5 & LLaVA)',
      'Production TLS reverse-proxy configuration',
      'Broader multilingual document search support',
    ],
    screenshots: [
      {
        src: '/shots/sovereign-ai-workbench.png',
        width: 1024,
        height: 576,
        caption: 'Sovereign AI Workbench interface for asking grounded questions across industrial manuals using local models',
      },
    ],
  },
];

export interface ExperimentItem {
  id: string;
  title: string;
  subtitle: string;
  tags: string[];
  description: string;
  githubUrl?: string;
  liveUrl?: string;
  href?: string;
  preview?: string;
}

export const experiments: ExperimentItem[] = [
  {
    id: 'forno-3d',
    title: 'FORNO — Crafted in Motion',
    subtitle: 'Scroll-driven 3D pizza atelier',
    tags: ['Three.js', 'React', 'WebGL', 'Procedural 3D'],
    description:
      'A scroll-driven 3D kitchen where a dough ball stretches, gets sauced, topped, and baked inside a brick oven — with six interactive ingredients and three 3D pizzas.',
    liveUrl: 'https://forno-3d.vercel.app',
    githubUrl: 'https://github.com/shrisha1608-cloud/3d-websites/tree/main/forno-3d',
    preview: '/shots/forno-3d-hero.jpg',
  },
  {
    id: 'anatomy-of-time',
    title: 'The Anatomy of Time',
    subtitle: 'Interactive 3D mechanical watch',
    tags: ['Three.js', 'WebGL', 'GLSL Shaders', 'Procedural Geometry'],
    description:
      'A real-time 3D horology exhibition deconstructing a working mechanical watch — animated going train, escapement, balance wheel, hairspring, hotspots, and live material finishes.',
    liveUrl: 'https://anatomy-of-time.vercel.app',
    githubUrl: 'https://github.com/shrisha1608-cloud/3d-websites/tree/main/anatomy-of-time',
    preview: '/shots/anatomy-of-time-hero.png',
  },
];
