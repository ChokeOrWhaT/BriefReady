import type { z } from 'zod';
import {
  detectRequirementModules,
  findVagueTerms,
  isHedgedText,
  localScanSources,
  normalizeText,
  type SourceSegment,
} from '@/lib/analysis/scanner';
import type {
  AnalysisVersion,
  ConfirmedRequirement,
  MissingDecision,
  PriorityLevel,
  ProjectBriefContent,
  RequirementModule,
  UnclearRequirement,
  UnverifiedRequirement,
} from '@/lib/types';
import type { AIAnalysisResponseSchema } from '@/lib/validation';

export type RawAIAnalysis = z.infer<typeof AIAnalysisResponseSchema>;

export interface VerifiedAnalysisPayload {
  mode: string;
  provider: 'anthropic' | 'local_scanner';
  confirmed: ConfirmedRequirement[];
  unverified: UnverifiedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingDecision[];
  modules: RequirementModule[];
  developerRecommendations: string[];
  suggestedQuestions: Array<{
    text: string;
    priority: PriorityLevel;
    category: string;
    requirementRef: string | null;
  }>;
}

/**
 * Verifies a quote against one of the authorized source segments (original request
 * or attributed client responses). Returns the matching source metadata or null.
 */
export function verifyQuoteAgainstSources(
  quote: string,
  segments: SourceSegment[]
): { sourceType: 'original_request' | 'client_response'; sourceId: string } | null {
  const qNorm = normalizeText(quote);
  if (!qNorm || qNorm.length < 3) return null;

  for (const seg of segments) {
    if (normalizeText(seg.text).includes(qNorm)) {
      return { sourceType: seg.sourceType, sourceId: seg.sourceId };
    }
  }
  return null;
}

/**
 * Merges untrusted AI structured JSON with deterministic server-side quote verification
 * and the local vague-term scanner.
 */
export function verifyAndMergeAnalysis({
  segments,
  aiResult,
  mode,
  provider,
}: {
  segments: SourceSegment[];
  aiResult: RawAIAnalysis | null;
  mode: string;
  provider: 'anthropic' | 'local_scanner';
}): VerifiedAnalysisPayload {
  const local = localScanSources(segments);
  const confirmed: ConfirmedRequirement[] = [];
  const unverified: UnverifiedRequirement[] = [];
  const unclear: UnclearRequirement[] = [];
  const missing: MissingDecision[] = [];
  let developerRecommendations: string[] = [];

  if (aiResult) {
    for (const item of aiResult.confirmed) {
      const matchedSource = verifyQuoteAgainstSources(item.quote, segments);
      if (!matchedSource) {
        unverified.push({
          id: crypto.randomUUID(),
          requirement: item.requirement,
          quote: item.quote,
          category: item.category || 'General',
          explanation: item.explanation || '',
          verified: false,
          note: 'Quote could not be verified verbatim against source text. Blocked from Confirmed.',
        });
        continue;
      }

      // Enforce Trust Rule #5: Hedged or purely vague quotes cannot become Confirmed
      const vagueHits = findVagueTerms(item.quote);
      const hedged = isHedgedText(item.quote) || isHedgedText(item.requirement);
      if (hedged) {
        unclear.push({
          id: crypto.randomUUID(),
          phrase: item.requirement,
          quote: item.quote,
          sourceType: matchedSource.sourceType,
          sourceId: matchedSource.sourceId,
          reason: 'Contains hedged wording; kept in Unclear until confirmed explicitly.',
          detectedBy: 'both',
        });
        continue;
      }

      if (vagueHits.length > 0 && item.quote.split(/\s+/).length <= 5) {
        unclear.push({
          id: crypto.randomUUID(),
          phrase: vagueHits[0],
          quote: item.quote,
          sourceType: matchedSource.sourceType,
          sourceId: matchedSource.sourceId,
          reason: `Relies on subjective term "${vagueHits[0]}". Needs concrete definition.`,
          detectedBy: 'both',
        });
        continue;
      }

      confirmed.push({
        id: crypto.randomUUID(),
        requirement: item.requirement,
        quote: item.quote,
        sourceType: matchedSource.sourceType,
        sourceId: matchedSource.sourceId,
        category: item.category || 'General',
        explanation: item.explanation || 'Explicitly stated and quote-verified.',
        verified: true,
      });
    }

    for (const item of aiResult.unclear) {
      const matchedSource = verifyQuoteAgainstSources(item.quote, segments);
      if (!matchedSource) continue;
      unclear.push({
        id: crypto.randomUUID(),
        phrase: item.phrase,
        quote: item.quote,
        sourceType: matchedSource.sourceType,
        sourceId: matchedSource.sourceId,
        reason: item.reason,
        detectedBy: 'ai',
      });
    }

    for (const item of aiResult.missing) {
      missing.push({
        id: crypto.randomUUID(),
        label: item.label,
        question: item.question,
        priority: item.priority,
      });
    }

    developerRecommendations = aiResult.developerRecommendations;
  } else {
    confirmed.push(...local.confirmed);
    developerRecommendations = [
      'Confirm hosting, authentication, and payment provider integrations only after client signs off on scope.',
      'Request high-resolution brand assets and copy prior to UI build sprint.',
    ];
  }

  // Always merge local vague-term scanner findings so AI omissions are still caught
  for (const localUnclear of local.unclear) {
    const existing = unclear.find(
      (u) =>
        normalizeText(u.phrase) === normalizeText(localUnclear.phrase) &&
        normalizeText(u.quote) === normalizeText(localUnclear.quote)
    );
    if (existing) {
      if (existing.detectedBy === 'ai') existing.detectedBy = 'both';
    } else {
      unclear.push(localUnclear);
    }
  }

  // Merge missing decision categories
  const seenMissing = new Set(missing.map((m) => normalizeText(m.label)));
  for (const localMiss of local.missing) {
    if (!seenMissing.has(normalizeText(localMiss.label))) {
      missing.push(localMiss);
      seenMissing.add(normalizeText(localMiss.label));
    }
  }

  const suggestedQuestions = buildPrioritizedQuestions(missing, unclear);
  const modules = detectRequirementModules(segments);

  return {
    mode,
    provider,
    confirmed,
    unverified,
    unclear,
    missing,
    modules,
    developerRecommendations,
    suggestedQuestions,
  };
}

export function buildPrioritizedQuestions(
  missing: MissingDecision[],
  unclear: UnclearRequirement[]
): Array<{
  text: string;
  priority: PriorityLevel;
  category: string;
  requirementRef: string | null;
}> {
  const candidates: Array<{
    text: string;
    priority: PriorityLevel;
    category: string;
    requirementRef: string | null;
  }> = [];

  for (const m of missing) {
    if (m.question) {
      candidates.push({
        text: m.question,
        priority: m.priority,
        category: m.label,
        requirementRef: m.label,
      });
    }
  }

  for (const u of unclear) {
    candidates.push({
      text: `What specific outcome or style do you mean by "${u.phrase}"?`,
      priority: 'medium',
      category: 'Clarification',
      requirementRef: u.phrase,
    });
  }

  const rank: Record<PriorityLevel, number> = { high: 0, medium: 1, low: 2 };
  const seen = new Set<string>();

  return candidates
    .filter((q) => {
      const k = normalizeText(q.text);
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => rank[a.priority] - rank[b.priority])
    .slice(0, 8);
}

export function computeAnalysisDiff(
  previous: Pick<AnalysisVersion, 'confirmed' | 'unclear' | 'missing'>,
  next: Pick<AnalysisVersion, 'confirmed' | 'unclear' | 'missing'>
): string[] {
  const changes: string[] = [];

  const prevConfirmed = new Set(previous.confirmed.map((c) => normalizeText(c.requirement)));
  const nextConfirmed = new Set(next.confirmed.map((c) => normalizeText(c.requirement)));

  for (const item of next.confirmed) {
    if (!prevConfirmed.has(normalizeText(item.requirement))) {
      changes.push(`New confirmed: ${item.requirement}`);
    }
  }
  for (const item of previous.confirmed) {
    if (!nextConfirmed.has(normalizeText(item.requirement))) {
      changes.push(`Removed from confirmed: ${item.requirement}`);
    }
  }

  const prevMissing = new Set(previous.missing.map((m) => normalizeText(m.label)));
  const nextMissing = new Set(next.missing.map((m) => normalizeText(m.label)));

  for (const item of previous.missing) {
    if (!nextMissing.has(normalizeText(item.label))) {
      changes.push(`Resolved open decision: ${item.label}`);
    }
  }
  for (const item of next.missing) {
    if (!prevMissing.has(normalizeText(item.label))) {
      changes.push(`New missing decision: ${item.label}`);
    }
  }

  if (previous.unclear.length !== next.unclear.length) {
    changes.push(`Unclear phrases: ${previous.unclear.length} → ${next.unclear.length}`);
  }

  return changes.length > 0 ? changes : ['No structural changes detected between versions'];
}

export function buildBriefFromAnalysis(
  description: string,
  analysis: Pick<VerifiedAnalysisPayload, 'confirmed' | 'missing'>
): ProjectBriefContent {
  const TBC = 'To be confirmed';

  const pickByPattern = (re: RegExp) => {
    const matches = analysis.confirmed
      .filter((c) => re.test(`${c.category} ${c.requirement} ${c.quote}`))
      .map((c) => `- ${c.requirement}`);
    return matches.length > 0 ? matches.join('\n') : TBC;
  };

  return {
    overview: description.trim() || TBC,
    deliverables:
      analysis.confirmed.length > 0
        ? analysis.confirmed.map((c) => `- ${c.requirement}`).join('\n')
        : TBC,
    features: pickByPattern(/feature|shop|checkout|cart|product|page|login|search|payment|booking/i),
    designRequirements: pickByPattern(/design|theme|colou?r|style|minimal|brand|typography|look/i),
    constraints: pickByPattern(/budget|constraint|limit|compliance|browser|device|host/i),
    timeline: pickByPattern(/timeline|deadline|week|month|day|launch|may|date/i),
    contentResponsibility: pickByPattern(/photo|image|copy|text|logo|content|provide|send/i),
    definitionOfDone: pickByPattern(/done|finish|complete|approve|sign|acceptance/i),
    openDecisions:
      analysis.missing.length > 0
        ? analysis.missing.map((m) => `- ${m.label} (${m.priority} priority)`).join('\n')
        : 'None',
  };
}
