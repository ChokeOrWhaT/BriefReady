import { describe, expect, it } from 'vitest';
import { SAMPLE_CLIENT_REQUEST, findVagueTerms } from '@/lib/analysis/scanner';
import {
  buildBriefFromAnalysis,
  computeAnalysisDiff,
  verifyAndMergeAnalysis,
  verifyQuoteAgainstSources,
} from '@/lib/analysis/verifier';

describe('Local vague-term scanner & quote verification trust engine', () => {
  it('detects standard vague terms reliably', () => {
    const hits = findVagueTerms(
      'Make a modern, attractive, user-friendly, secure website quickly ASAP.'
    );
    expect(hits).toEqual(
      expect.arrayContaining([
        'modern',
        'attractive',
        'user-friendly',
        'secure',
        'quickly',
        'asap',
      ])
    );
  });

  it('rejects fabricated AI quotes from becoming Confirmed and records them as Unverified', () => {
    const segments = [
      {
        sourceType: 'original_request' as const,
        sourceId: 'req-1',
        text: SAMPLE_CLIENT_REQUEST,
      },
    ];

    const result = verifyAndMergeAnalysis({
      segments,
      provider: 'anthropic',
      mode: 'Claude test',
      aiResult: {
        confirmed: [
          {
            requirement: 'Online shop with product page and checkout',
            quote: 'need an online shop with a product page and checkout',
            category: 'Features',
            explanation: 'Explicitly requested.',
          },
          {
            requirement: 'Multi-currency crypto payment gateway',
            quote: 'we require Bitcoin and Ethereum checkout',
            category: 'Features',
            explanation: 'Hallucinated by AI.',
          },
        ],
        unclear: [],
        missing: [
          {
            label: 'Deadline',
            question: 'What is your target launch date?',
            priority: 'high',
          },
        ],
        developerRecommendations: ['Use Stripe Checkout'],
      },
    });

    expect(result.confirmed).toHaveLength(1);
    expect(result.confirmed[0].requirement).toBe('Online shop with product page and checkout');
    expect(result.confirmed[0].verified).toBe(true);

    expect(result.unverified).toHaveLength(1);
    expect(result.unverified[0].verified).toBe(false);
    expect(result.unverified[0].requirement).toBe('Multi-currency crypto payment gateway');
  });

  it('demotes hedged statements from Confirmed to Unclear', () => {
    const segments = [
      {
        sourceType: 'original_request' as const,
        sourceId: 'req-2',
        text: 'Maybe we might add a blog later if possible.',
      },
    ];

    const result = verifyAndMergeAnalysis({
      segments,
      provider: 'anthropic',
      mode: 'Claude test',
      aiResult: {
        confirmed: [
          {
            requirement: 'Include a blog',
            quote: 'Maybe we might add a blog later if possible.',
            category: 'Features',
            explanation: 'Test',
          },
        ],
        unclear: [],
        missing: [],
        developerRecommendations: [],
      },
    });

    expect(result.confirmed).toHaveLength(0);
    expect(result.unclear.length).toBeGreaterThan(0);
  });

  it('verifies quotes against client clarification responses with accurate sourceType', () => {
    const segments = [
      {
        sourceType: 'original_request' as const,
        sourceId: 'req-1',
        text: 'Build a candle shop.',
      },
      {
        sourceType: 'client_response' as const,
        sourceId: 'q-42',
        text: 'Launch goal is May 15 with 5 core pages.',
      },
    ];

    const match = verifyQuoteAgainstSources('Launch goal is May 15 with 5 core pages', segments);
    expect(match).toEqual({ sourceType: 'client_response', sourceId: 'q-42' });
  });

  it('caps suggested questions to 8 prioritized high -> medium -> low and computes diffs', () => {
    const v1 = verifyAndMergeAnalysis({
      segments: [{ sourceType: 'original_request', sourceId: 'r1', text: SAMPLE_CLIENT_REQUEST }],
      provider: 'local_scanner',
      mode: 'Local',
      aiResult: null,
    });
    expect(v1.suggestedQuestions.length).toBeLessThanOrEqual(8);
    expect(v1.suggestedQuestions[0].priority).toBe('high');

    const v2 = verifyAndMergeAnalysis({
      segments: [
        { sourceType: 'original_request', sourceId: 'r1', text: SAMPLE_CLIENT_REQUEST },
        {
          sourceType: 'client_response',
          sourceId: 'q1',
          text: 'We need 5 pages and target launch date is May 15 with a $3000 budget.',
        },
      ],
      provider: 'local_scanner',
      mode: 'Local',
      aiResult: null,
    });

    const diff = computeAnalysisDiff(v1, v2);
    expect(diff.some((d) => d.startsWith('New confirmed:') || d.startsWith('Resolved'))).toBe(
      true
    );

    const brief = buildBriefFromAnalysis('Candle store', v1);
    expect(brief.constraints).toBe('To be confirmed');
  });
});
