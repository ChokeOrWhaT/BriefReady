import { redirect } from 'next/navigation';
import { getRepository } from '@/lib/data';
import {
  getAnthropicModel,
  isAnthropicConfigured,
} from '@/lib/env';
import type { Profile } from '@/lib/types';

export async function requireServerSession(
  expectedArea: 'developer' | 'client' | 'any' = 'any'
): Promise<{
  user: Profile;
  backendMode: 'supabase' | 'local_sandbox';
  aiMode: string;
}> {
  const repo = getRepository();
  const user = await repo.getSessionUser();
  if (!user) {
    redirect('/login');
  }

  if (expectedArea === 'developer' && user.persona === 'client') {
    redirect('/portal');
  }

  return {
    user,
    backendMode: repo.backendMode,
    aiMode: isAnthropicConfigured() ? getAnthropicModel() : 'local_scanner',
  };
}
