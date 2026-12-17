import { PlanTopic, ProjectFact } from '../types/coach';

// A small, local retrieval step: the user's facts and the topic briefings are
// split into short passages, and the passages that share the most meaningful
// words with the question are sent to the coach as grounding.

const STOP_WORDS = new Set(
  'a an and are as at be but by can do does for from how i if in into is it its me my of on or so than that the then this to was what when where which who why will with you your'.split(
    ' '
  )
);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function buildPassages(facts: ProjectFact[], topics: PlanTopic[]): string[] {
  const passages: string[] = [];
  for (const f of facts) {
    if (f.enabled === false) continue;
    passages.push(`${f.title}: ${f.summary}${f.constraints ? ` (${f.constraints})` : ''}`);
  }
  for (const t of topics) {
    if (!t.briefing) continue;
    // Each line of a briefing, or each "- question? answer" item, is one passage.
    for (const line of t.briefing.split('\n')) {
      const clean = line.replace(/^\s*-\s*/, '').trim();
      if (clean.length > 30) passages.push(`[${t.title}] ${clean}`);
    }
  }
  return passages;
}

export function retrieveKnowledge(
  query: string,
  facts: ProjectFact[],
  topics: PlanTopic[],
  limit = 5
): string[] {
  const queryTerms = new Set(tokenize(query));
  if (queryTerms.size === 0) return [];

  const passages = buildPassages(facts, topics);
  const docTerms = passages.map((p) => new Set(tokenize(p)));

  // Inverse document frequency, so rare words like "deque" count more than "data".
  const df = new Map<string, number>();
  for (const terms of docTerms) {
    for (const term of terms) df.set(term, (df.get(term) || 0) + 1);
  }
  const n = passages.length;

  const scored = passages.map((text, i) => {
    let score = 0;
    for (const term of queryTerms) {
      if (docTerms[i].has(term)) score += Math.log(1 + n / (df.get(term) || 1));
    }
    // Prefer focused passages over very long ones.
    score /= Math.sqrt(Math.max(8, docTerms[i].size) / 8);
    return { text, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => (s.text.length > 600 ? `${s.text.slice(0, 600)}...` : s.text));
}
