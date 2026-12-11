import { LocalSandboxRepository } from './local-sandbox-repository';
import type { BriefReadyRepository } from './types';

let cachedRepo: BriefReadyRepository | null = null;

export function getRepository(): BriefReadyRepository {
  if (!cachedRepo) {
    cachedRepo = new LocalSandboxRepository();
  }
  return cachedRepo;
}

export type { BriefReadyRepository } from './types';
export { LocalSandboxRepository } from './local-sandbox-repository';
