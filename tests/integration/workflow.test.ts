import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_CLIENT_REQUEST } from '@/lib/analysis/scanner';
import { ForbiddenError } from '@/lib/auth/permissions';

// Mock next/headers cookies() so repository auth methods run cleanly in Node test env
const cookieJar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
    getAll: () =>
      [...cookieJar.entries()].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

import { LocalSandboxRepository } from '@/lib/data/local-sandbox-repository';

describe('Full end-to-end repository lifecycle & RBAC security', () => {
  let tmpDir = '';

  beforeEach(() => {
    cookieJar.clear();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'briefready-int-'));
    process.env.SANDBOX_DATA_FILE = path.join(tmpDir, 'store.json');
  });

  afterEach(() => {
    delete process.env.SANDBOX_DATA_FILE;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('runs complete developer -> client -> re-analysis -> approval -> tasks -> file privacy flow', async () => {
    const repo = new LocalSandboxRepository();

    // 1. Developer registers
    const devReg = await repo.register({
      fullName: 'Dev Owner',
      email: 'owner@studio.test',
      password: 'Password123!',
      persona: 'individual_developer',
      workspaceName: 'Studio One',
    });
    const devId = devReg.user.id;

    // Also register an unassigned second developer to verify strict project isolation
    const otherDevReg = await repo.register({
      fullName: 'Other Dev',
      email: 'other@studio.test',
      password: 'Password123!',
      persona: 'individual_developer',
      workspaceName: 'Other Studio',
    });
    const otherDevId = otherDevReg.user.id;

    // 2. Developer creates project with original request
    const workspaces = await repo.listWorkspaces(devId);
    const created = await repo.createProject(devId, {
      workspaceId: workspaces[0].id,
      name: 'Artisan Candles Shop',
      clientName: 'Maya Lin',
      clientEmail: 'maya@candles.test',
      description: 'Online store for handmade candles',
      originalRequestText: SAMPLE_CLIENT_REQUEST,
    });
    const projectId = created.project.id;

    // Unassigned developer MUST NOT access the project
    await expect(repo.getProjectForUser(otherDevId, projectId)).rejects.toThrow(
      ForbiddenError
    );

    // 3. Developer analyses request (v1)
    const v1 = await repo.analyzeProject(devId, projectId);
    expect(v1.version).toBe(1);
    expect(v1.unclear.some((u) => u.phrase === 'modern')).toBe(true);
    expect(v1.developerRecommendations.length).toBeGreaterThan(0);

    // 4. Developer publishes draft questions & posts an internal developer note
    const pub = await repo.publishQuestions(devId, projectId);
    expect(pub.publishedCount).toBeGreaterThan(0);

    await repo.postMessage(devId, projectId, {
      body: 'Internal architecture note: consider Stripe webhooks.',
      isInternalNote: true,
    });

    // Upload 1 shared file & 1 internal-only file
    const sharedFile = await repo.uploadFile(devId, projectId, {
      fileName: 'wireframe.png',
      mimeType: 'image/png',
      sizeBytes: 12,
      buffer: Buffer.from('fake-png-data'),
      sharedWithClient: true,
    });
    const internalFile = await repo.uploadFile(devId, projectId, {
      fileName: 'cost-estimate.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 12,
      buffer: Buffer.from('%PDF-1.4-test'),
      sharedWithClient: false,
    });

    // 5. Invite client bound to maya@candles.test
    const inviteRes = await repo.createProjectInvitation(devId, projectId, {
      email: 'maya@candles.test',
      role: 'client',
      expiresInDays: 7,
    });

    // 6. Client registers via invite token
    const clientReg = await repo.register({
      fullName: 'Maya Lin',
      email: 'maya@candles.test',
      password: 'Password123!',
      persona: 'client',
      inviteToken: inviteRes.invitation.token,
    });
    const clientId = clientReg.user.id;

    // 7. Client views project: strict redaction check!
    const clientViewRes = await repo.getProjectForUser(clientId, projectId);
    expect(clientViewRes.access).toBe('client');
    if (clientViewRes.access === 'client') {
      expect(clientViewRes.data.messages.some((m) => m.isInternalNote)).toBe(false);
      expect(clientViewRes.data.files.map((f) => f.id)).toEqual([sharedFile.id]);
      expect(
        'developerRecommendations' in (clientViewRes.data.latestAnalysis || {})
      ).toBe(false);
    }

    // Client MUST NOT be allowed to download internal-only file
    await expect(
      repo.getFileDownload(clientId, projectId, internalFile.id)
    ).rejects.toThrow(ForbiddenError);

    // 8. Client answers published questions
    const openQs =
      clientViewRes.access === 'client'
        ? clientViewRes.data.questions.filter((q) => q.status === 'published')
        : [];
    expect(openQs.length).toBeGreaterThan(0);

    await repo.submitClientAnswer(clientId, projectId, {
      questionId: openQs[0].id,
      answer: 'We need 5 pages and target launch date is May 15 with a $3000 budget.',
    });

    // 9. Developer re-analyses -> v2 preserves v1 and records diff
    const v2 = await repo.analyzeProject(devId, projectId);
    expect(v2.version).toBe(2);
    expect(v2.answersUsedCount).toBe(1);
    expect(v2.changes.length).toBeGreaterThan(0);

    // 10. Developer edits & publishes Brief v1, then both approve
    const viewAfter = await repo.getProjectForUser(devId, projectId);
    if (viewAfter.access === 'developer' && viewAfter.data.brief) {
      await repo.updateBrief(devId, projectId, {
        content: {
          ...viewAfter.data.brief.content,
          timeline: 'Launch by May 15',
        },
        publishForApproval: true,
      });
    }

    const devApp = await repo.approveBrief(devId, projectId, { decision: 'approved' });
    expect(devApp.brief.status).toBe('pending_approval');

    const clientApp = await repo.approveBrief(clientId, projectId, {
      decision: 'approved',
      comment: 'Looks great!',
    });
    expect(clientApp.brief.status).toBe('approved');
    expect(clientApp.brief.lockedAt).toBeTruthy();

    // Approved brief cannot be re-approved directly
    await expect(
      repo.approveBrief(devId, projectId, { decision: 'approved' })
    ).rejects.toThrow();

    // Editing an approved brief creates v2 and resets approval status
    const v2Brief = await repo.updateBrief(devId, projectId, {
      content: {
        ...clientApp.brief.content,
        features: 'Added gift wrapping option',
      },
      publishForApproval: true,
    });
    expect(v2Brief.version).toBe(2);
    expect(v2Brief.status).toBe('pending_approval');

    // 11. Tasks & live progress calculation
    const t1 = await repo.createTask(devId, projectId, {
      title: 'Setup storefront',
      priority: 'High',
      milestone: true,
    });
    await repo.createTask(devId, projectId, {
      title: 'Connect Stripe checkout',
      priority: 'High',
      milestone: false,
    });
    await repo.updateTask(devId, projectId, t1.id, { status: 'Completed' });

    const clientProgressCheck = await repo.getProjectForUser(clientId, projectId);
    expect(clientProgressCheck.data.progress).toBe(50);
    expect(clientProgressCheck.data.completedTasks).toBe(1);
    expect(clientProgressCheck.data.totalTasks).toBe(2);
  });
});
