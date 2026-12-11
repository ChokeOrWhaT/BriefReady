'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Info, Sparkles } from 'lucide-react';
import { SAMPLE_CLIENT_REQUEST } from '@/lib/constants';
import { Button, Card, ErrorBanner, Input, Select, Textarea } from '@/components/ui/primitives';
import type { Workspace } from '@/lib/types';

export function NewProjectForm({ workspaces }: { workspaces: Workspace[] }) {
  const router = useRouter();
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id || '');
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [description, setDescription] = useState('');
  const [originalRequestText, setOriginalRequestText] = useState('');
  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function loadSample() {
    setName('Candle Shop E-Commerce Website (Sample)');
    setClientName('Maya Lin');
    setClientEmail('maya@candlecraft.example');
    setDescription('Online shop for a handmade candle studio with product page and checkout.');
    setOriginalRequestText(SAMPLE_CLIENT_REQUEST);
    setIsSampleLoaded(true);
  }

  async function submitProject(runAnalysis: boolean) {
    setError('');
    setLoading(true);
    try {
      const createRes = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          name,
          clientName,
          clientEmail,
          description,
          originalRequestText,
          demo: isSampleLoaded,
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) throw new Error(createData.error || 'Could not create project');

      const projectId = createData.project.project.id as string;

      if (runAnalysis) {
        const analyzeRes = await fetch(`/api/projects/${projectId}/analyze`, {
          method: 'POST',
        });
        const analyzeData = await analyzeRes.json();
        if (!analyzeRes.ok) {
          throw new Error(analyzeData.error || 'Project created, but analysis failed.');
        }
        router.push(`/dashboard/projects/${projectId}/requirements`);
      } else {
        router.push(`/dashboard/projects/${projectId}`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setLoading(false);
    }
  }

  return (
    <Card>
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitProject(true);
        }}
        className="space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="np-ws" className="block text-xs font-semibold text-[#33333A]">
              Workspace
            </label>
            <Select
              id="np-ws"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              className="mt-1.5"
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="np-name" className="block text-xs font-semibold text-[#33333A]">
              Project name *
            </label>
            <Input
              id="np-name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Studio Portfolio & Storefront"
              className="mt-1.5"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="np-client" className="block text-xs font-semibold text-[#33333A]">
              Client name *
            </label>
            <Input
              id="np-client"
              required
              maxLength={120}
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Maya Lin"
              className="mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="np-email" className="block text-xs font-semibold text-[#33333A]">
              Client email (optional — never sent to AI)
            </label>
            <Input
              id="np-email"
              type="email"
              maxLength={200}
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="client@company.com"
              className="mt-1.5"
            />
          </div>
        </div>

        <div>
          <label htmlFor="np-desc" className="block text-xs font-semibold text-[#33333A]">
            Short project summary (optional)
          </label>
          <Input
            id="np-desc"
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="One-line overview for the brief header"
            className="mt-1.5"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="np-req" className="block text-xs font-semibold text-[#33333A]">
              Original client project request * (stored read-only)
            </label>
            <span className="font-mono text-[11px] text-[#777777]">
              {originalRequestText.length}/8000
            </span>
          </div>
          <Textarea
            id="np-req"
            required
            rows={7}
            maxLength={8000}
            value={originalRequestText}
            onChange={(e) => {
              setOriginalRequestText(e.target.value);
              setIsSampleLoaded(false);
            }}
            placeholder="Paste the exact email, chat message, or discovery note sent by the client…"
            className="mt-1.5"
          />
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-3.5 text-xs text-[#666670]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7E6BC4]" aria-hidden="true" />
          <span>
            Only the request text above is sent to the configured server-side AI
            analyzer (Anthropic Claude if configured, or deterministic local
            scanner otherwise). Every quote is verified against the original text
            before confirmation.
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEFF5] pt-4">
          <Button type="button" variant="secondary" onClick={loadSample} disabled={loading}>
            Load sample request
          </Button>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              disabled={loading}
              onClick={() => submitProject(false)}
            >
              Save without analysing
            </Button>
            <Button type="submit" disabled={loading} size="lg">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Analysing request…' : 'Analyse Request'}</span>
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
