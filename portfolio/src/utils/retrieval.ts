import { knowledgeCorpus, type KnowledgeDoc } from '../data/knowledge';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'about',
  'as', 'into', 'like', 'through', 'after', 'over', 'between', 'out',
  'me', 'my', 'your', 'you', 'i', 'we', 'it', 'this', 'that', 'these',
  'those', 'what', 'which', 'who', 'tell', 'give', 'show', 'can', 'do',
  'did', 'does', 'have', 'has', 'had', 'and', 'or', 'but', 'if', 'so',
  'she', 'her', 'he', 'him', 'their', 'they',
]);

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export interface RetrievedChunk {
  id: string;
  source: string;
  title: string;
  text: string;
  href?: string;
  nodeIds: string[];
  score: number;
}

export interface RetrievalResult {
  matched: boolean;
  answer: string;
  chunks: RetrievedChunk[];
  nodeIds: string[];
  source?: string;
  href?: string;
  score: number;
}

const SCORE_THRESHOLD = 2.0;

/**
 * Lightweight client-side TF-IDF + keyword retriever returning up to top 3 chunks
 * and their matching graph node IDs. Strictly grounded in knowledgeCorpus.
 */
export function retrieveAnswer(query: string, corpus: KnowledgeDoc[] = knowledgeCorpus): RetrievalResult {
  const trimmed = query.trim();
  const queryLower = trimmed.toLowerCase();
  const queryTokens = tokenize(trimmed);

  if (!trimmed || queryTokens.length === 0) {
    return {
      matched: false,
      answer: "I don't have that in my portfolio yet.",
      chunks: [],
      nodeIds: [],
      score: 0,
    };
  }

  const docCount = corpus.length;
  const df = new Map<string, number>();
  const docTokens = corpus.map((doc) => {
    const tokens = tokenize(`${doc.title} ${doc.source} ${doc.text} ${doc.keywords.join(' ')}`);
    const unique = new Set(tokens);
    unique.forEach((t) => df.set(t, (df.get(t) ?? 0) + 1));
    return tokens;
  });

  const scored: RetrievedChunk[] = corpus
    .map((doc, idx) => {
      const tokens = docTokens[idx];
      const tf = new Map<string, number>();
      tokens.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1));

      let score = 0;

      if (queryLower.includes(doc.source.toLowerCase()) || queryLower.includes(doc.title.toLowerCase())) {
        score += 4.5;
      }

      doc.keywords.forEach((kw) => {
        if (kw.length > 2 && queryLower.includes(kw)) {
          score += 2.2;
        }
      });

      queryTokens.forEach((qt) => {
        const freq = tf.get(qt) ?? 0;
        if (freq > 0) {
          const idf = Math.log((docCount + 1) / ((df.get(qt) ?? 0) + 1)) + 1;
          score += (1 + Math.log(freq)) * idf;
        }
      });

      return {
        id: doc.id,
        source: doc.source,
        title: doc.title,
        text: doc.text,
        href: doc.href,
        nodeIds: doc.nodeIds,
        score,
      };
    })
    .filter((chunk) => chunk.score >= SCORE_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scored.length === 0) {
    return {
      matched: false,
      answer: "I don't have that in my portfolio yet.",
      chunks: [],
      nodeIds: [],
      score: 0,
    };
  }

  const uniqueNodeIds = Array.from(new Set(scored.flatMap((c) => c.nodeIds)));
  const composedAnswer =
    scored.length === 1
      ? scored[0].text
      : `${scored[0].text} ${scored[1].text}`;

  return {
    matched: true,
    answer: composedAnswer,
    chunks: scored,
    nodeIds: uniqueNodeIds,
    source: scored[0].source,
    href: scored[0].href,
    score: scored[0].score,
  };
}
