import { NextResponse } from 'next/server';
import {
  getAnthropicModel,
  isAnthropicConfigured,
  isEmailConfigured,
  isSupabaseConfigured,
} from '@/lib/env';

export async function GET() {
  return NextResponse.json({
    ok: true,
    backendMode: isSupabaseConfigured() ? 'supabase' : 'local_sandbox',
    aiMode: isAnthropicConfigured() ? `anthropic:${getAnthropicModel()}` : 'local_scanner',
    emailConfigured: isEmailConfigured(),
  });
}
