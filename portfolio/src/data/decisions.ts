export interface EngineeringDecision {
  id: string;
  project: string;
  href: string;
  title: string;
  problem: string;
  alternatives: string;
  selectedApproach: string;
  whySelected: string;
  tradeOffs: string;
  learned: string;
}

export const engineeringDecisions: EngineeringDecision[] = [
  {
    id: 'pragya-chunking',
    project: 'PRAGYA',
    href: '/projects/pragya',
    title: 'Character-count chunking prototype vs. sentence-aware chunking',
    problem:
      'Unstructured documents (including long PDFs) must be split into chunks before embedding and vector retrieval.',
    alternatives:
      'Fixed character-count chunking, sentence-aware chunking, or paragraph/structure-aware semantic chunking.',
    selectedApproach:
      'Character-count-based chunking for the current incremental prototype.',
    whySelected:
      'Kept the initial ingestion-to-LLM pipeline simple enough to test retrieval and context construction end to end before optimizing segmentation.',
    tradeOffs:
      'Simple and predictable, but can split sentences or structured sections mid-context on large government PDFs.',
    learned:
      'Next engineering iteration should move to sentence-aware and paragraph-aware chunking to preserve semantic context.',
  },
  {
    id: 'safeway-deterministic',
    project: 'SAFEWAY',
    href: '/projects/safeway',
    title: 'Deterministic risk engine alongside AI-assisted interpretation',
    problem:
      'Safety-critical navigation requires risk assessments even when connectivity drops or AI outputs are unpredictable.',
    alternatives:
      'Pure LLM-based risk scoring, pure deterministic rules, or a hybrid approach with schema validation.',
    selectedApproach:
      'Gemini + Zod validation paired with a deterministic risk engine and fallback processing.',
    whySelected:
      'Enforces structured outputs via Zod while ensuring repeatable, offline-capable fallback behavior whenever the AI path is unavailable.',
    tradeOffs:
      'More architecture to maintain than a single API call, but far safer and more predictable in low-connectivity conditions.',
    learned:
      'AI assistance works best when bounded by explicit validation and deterministic safety fallbacks.',
  },
  {
    id: 'kavach-explainability',
    project: 'KAVACH',
    href: '/projects/kavach',
    title: 'Explainable warnings in multilingual scam detection',
    problem:
      'Flagging potentially deceptive messages with an opaque label gives users little basis to trust or act on the warning.',
    alternatives:
      'Binary scam/safe label only vs. classification paired with detection reasoning and clear user-facing warnings.',
    selectedApproach:
      'Structured detection workflow incorporating language handling, classification, reasoning, and explainable warning communication.',
    whySelected:
      'Helps users understand risk cues across multilingual contexts while respecting privacy and accessibility principles.',
    tradeOffs:
      'Requires tighter evaluation across languages and careful calibration to avoid confusing explanations or false positives.',
    learned:
      'User trust in safety tools depends on transparent reasoning, not just the underlying classification step.',
  },
];
