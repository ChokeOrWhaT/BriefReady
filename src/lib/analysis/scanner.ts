import { SAMPLE_CLIENT_REQUEST } from '@/lib/constants';
import type {
  ConfirmedRequirement,
  MissingDecision,
  PriorityLevel,
  UnclearRequirement,
} from '@/lib/types';

export { SAMPLE_CLIENT_REQUEST };

export const VAGUE_TERMS = [
  'modern',
  'simple',
  'quickly',
  'quick',
  'asap',
  'professional',
  'attractive',
  'user-friendly',
  'secure',
  'clean',
  'nice',
  'fast',
  'soon',
  'scalable',
  'intuitive',
  'seamless',
  'cutting-edge',
  'something like',
] as const;

export const HEDGED_PHRASES = [
  'maybe',
  'probably',
  'possibly',
  'might',
  'sort of',
  'kind of',
  'not sure',
  'or something',
  'could be',
  'if possible',
] as const;

export interface DecisionRule {
  label: string;
  pattern: RegExp;
  question: string;
  priority: PriorityLevel;
}

export const MISSING_DECISION_RULES: DecisionRule[] = [
  {
    label: 'Number of pages',
    pattern: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|several|multiple)\s+pages?\b|\bpages?\s*(needed|required|list|include)\b/i,
    question: 'How many pages are required at launch, and what belongs on each page?',
    priority: 'high',
  },
  {
    label: 'Required features',
    pattern: /\b(checkout|cart|payment|stripe|login|account|search|filter|booking|blog|dashboard|admin|inventory|shipping)\b/i,
    question: 'Which core features must work on day one versus later phases?',
    priority: 'high',
  },
  {
    label: 'Target audience',
    pattern: /\b(target\s*audience|customers?|buyers?|students?|businesses|b2b|b2c|shoppers?|clients?|visitors?)\b/i,
    question: 'Who is the primary target audience for this product?',
    priority: 'medium',
  },
  {
    label: 'Content responsibility',
    pattern: /\b(send\s*photos?|provide\s*(photos?|images?|copy|text|content|logos?)|client\s*will\s*send|we\s*will\s*provide|copywriting|photographer)\b/i,
    question: 'Who will provide text copy, brand logos, and photography, and by when?',
    priority: 'medium',
  },
  {
    label: 'Deadline',
    pattern: /\b(\d{4}-\d{2}-\d{2}|jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|jun(e)?|jul(y)?|aug(ust)?|sep(tember)?|oct(ober)?|nov(ember)?|dec(ember)?|\d+\s*(weeks?|months?|days?)|target\s*date|launch\s*date|deadline)\b/i,
    question: 'What is the exact target launch date or milestone deadline?',
    priority: 'high',
  },
  {
    label: 'Budget',
    pattern: /\b(budget|price|cost|pricing|\$\s*\d|£\s*\d|€\s*\d|₹\s*\d|\binr\b|\busd\b)\b/i,
    question: 'What approved budget range has been allocated for this scope?',
    priority: 'medium',
  },
  {
    label: 'Design preferences',
    pattern: /\b(colou?r\s*palette|brand\s*guidelines?|hex|typography|minimalist|dark\s*mode|light\s*mode|reference\s*site|figma|wireframe)\b/i,
    question: 'Do you have brand colors, typography, or reference sites we should match?',
    priority: 'medium',
  },
  {
    label: 'Definition of done',
    pattern: /\b(definition\s*of\s*done|acceptance\s*criteria|sign[\s-]?off|final\s*approval|ready\s*for\s*launch)\b/i,
    question: 'What specific criteria must be verified for the project to count as complete?',
    priority: 'high',
  },
];

export interface SourceSegment {
  sourceType: 'original_request' | 'client_response';
  sourceId: string;
  text: string;
}

export function normalizeText(value: string): string {
  return String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function buildVagueRegex(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[-\s]+/g, '[-\\s]+');
  return new RegExp(`\\b${escaped}\\b`, 'i');
}

export function findVagueTerms(sentence: string): string[] {
  return VAGUE_TERMS.filter((term) => buildVagueRegex(term).test(sentence));
}

export function isHedgedText(sentence: string): boolean {
  return HEDGED_PHRASES.some((phrase) => buildVagueRegex(phrase).test(sentence));
}

export function localScanSources(segments: SourceSegment[]): {
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingDecision[];
} {
  const confirmed: ConfirmedRequirement[] = [];
  const unclear: UnclearRequirement[] = [];

  for (const seg of segments) {
    for (const sentence of splitSentences(seg.text)) {
      const vagueHits = findVagueTerms(sentence);
      const hedged = isHedgedText(sentence);

      if (vagueHits.length > 0) {
        for (const phrase of vagueHits) {
          unclear.push({
            id: crypto.randomUUID(),
            phrase,
            quote: sentence,
            sourceType: seg.sourceType,
            sourceId: seg.sourceId,
            reason: `"${phrase}" is subjective and needs concrete criteria or examples.`,
            detectedBy: 'local_scanner',
          });
        }
      }

      if (hedged && vagueHits.length === 0) {
        unclear.push({
          id: crypto.randomUUID(),
          phrase: sentence.slice(0, 80),
          quote: sentence,
          sourceType: seg.sourceType,
          sourceId: seg.sourceId,
          reason: 'Statement contains tentative or hedged wording and requires confirmation.',
          detectedBy: 'local_scanner',
        });
      }

      if (
        !hedged &&
        vagueHits.length === 0 &&
        /\b(build|need|needs|want|wants|include|add|create|make|must|should|will|sell|have|has|launch|pages?|checkout|product|photos?|budget|deadline)\b/i.test(
          sentence
        )
      ) {
        confirmed.push({
          id: crypto.randomUUID(),
          requirement: sentence.replace(/[.!?]+$/, ''),
          quote: sentence,
          sourceType: seg.sourceType,
          sourceId: seg.sourceId,
          category: categorizeSentence(sentence),
          explanation:
            seg.sourceType === 'client_response'
              ? 'Confirmed directly from client clarification answer.'
              : 'Explicitly stated in the original client request.',
          verified: true,
        });
      } else if (!hedged && vagueHits.length > 0 && /\b(sell|shop|checkout|product|photos?|pages?|deadline|budget)\b/i.test(sentence)) {
        // Sentence mixes a concrete action and a vague adjective: extract concrete scope if actionable
        // while keeping the vague phrase flagged in Unclear.
        if (seg.sourceType === 'client_response') {
          confirmed.push({
            id: crypto.randomUUID(),
            requirement: sentence.replace(/[.!?]+$/, ''),
            quote: sentence,
            sourceType: seg.sourceType,
            sourceId: seg.sourceId,
            category: categorizeSentence(sentence),
            explanation: 'Stated in client answer (subject to vague-term clarification).',
            verified: true,
          });
        }
      }
    }
  }

  const combinedText = segments.map((s) => s.text).join('\n');
  const missing: MissingDecision[] = MISSING_DECISION_RULES.filter(
    (rule) => !rule.pattern.test(combinedText)
  ).map((rule) => ({
    id: crypto.randomUUID(),
    label: rule.label,
    question: rule.question,
    priority: rule.priority,
  }));

  return { confirmed, unclear, missing };
}

function categorizeSentence(sentence: string): string {
  if (/photo|image|copy|logo|content|text|send/i.test(sentence)) return 'Content';
  if (/design|theme|colou?r|style|minimal/i.test(sentence)) return 'Design';
  if (/deadline|launch|may|week|month|date/i.test(sentence)) return 'Timeline';
  if (/budget|price|\$|£|€|₹/i.test(sentence)) return 'Budget';
  if (/checkout|cart|payment|login|page|shop|product/i.test(sentence)) return 'Features';
  return 'Scope';
}
