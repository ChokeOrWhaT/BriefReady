import type { RawAIAnalysis } from '@/lib/analysis/verifier';

export interface AIAnalysisInput {
  originalRequestText: string;
  clientAnswers: Array<{ question: string; answer: string }>;
}

export interface AIProvider {
  readonly name: 'anthropic' | 'local_scanner';
  analyze(input: AIAnalysisInput): Promise<{
    result: RawAIAnalysis | null;
    mode: string;
    provider: 'anthropic' | 'local_scanner';
  }>;
}
