'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Eye, EyeOff, FileText, Trash2, Upload } from 'lucide-react';
import { Button, Card, ErrorBanner, Select, StatusBadge } from '@/components/ui/primitives';
import type { DeveloperProjectView, DocumentCategory } from '@/lib/types';
import { formatBytes, formatDateTime } from '@/lib/utils';

const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'Brief / Specs',
  'Design',
  'Assets',
  'Contract / Quote',
  'Reference',
  'Deliverables',
];

export function FilesWorkspace({ initialView }: { initialView: DeveloperProjectView }) {
  const router = useRouter();
  const [view, setView] = useState(initialView);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [category, setCategory] = useState<DocumentCategory>('Brief / Specs');
  const [sharedWithClient, setSharedWithClient] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function refresh(silent = false) {
    try {
      const res = await fetch(`/api/projects/${view.project.id}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.access === 'developer') {
        setView(data.data as DeveloperProjectView);
      }
      if (!silent) router.refresh();
    } catch {
      // ignore transient network errors
    }
  }

  // Silent live sync so client-uploaded logos & files appear automatically on developer dashboard
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !busy) {
        void refresh(true);
      }
    }, 3000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.project.id, busy]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('sharedWithClient', String(sharedWithClient));
      fd.append('category', category);
      const res = await fetch(`/api/projects/${view.project.id}/files`, {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setSelectedFile(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  async function toggleShare(fileId: string, nextVal: boolean) {
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/files/${fileId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sharedWithClient: nextVal }),
      });
      if (!res.ok) throw new Error('Could not update sharing');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sharing update failed');
    }
  }

  async function removeFile(fileId: string) {
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/files/${fileId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-4 h-fit space-y-4">
        <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
          <Upload className="h-4 w-4 text-[#A99AF7]" />
          Upload Project Document
        </h2>
        <p className="text-xs text-[#666670]">
          Allowed: PDF, DOCX, XLSX, PPTX, PNG, JPG, WEBP up to 10 MB. Stored privately and served via permission-checked downloads.
        </p>

        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleUpload} className="space-y-4">
          <input
            type="file"
            accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.webp"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-[#55555E] file:mr-3 file:rounded-lg file:border file:border-[#DFDFE8] file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#111111]"
          />

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#33333A]">
              Category
            </label>
            <Select
              aria-label="Document category"
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
            >
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#33333A] cursor-pointer">
            <input
              type="checkbox"
              checked={sharedWithClient}
              onChange={(e) => setSharedWithClient(e.target.checked)}
              className="h-4 w-4 rounded border-[#CFCFD9]"
            />
            <span>Share with Client Portal</span>
          </label>

          <Button type="submit" disabled={!selectedFile || busy} className="w-full">
            {busy ? 'Uploading…' : 'Upload file'}
          </Button>
        </form>
      </Card>

      <Card className="lg:col-span-8 space-y-3">
        <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
          <FileText className="h-4 w-4 text-[#A99AF7]" />
          Stored Files ({view.files.length})
        </h2>

        {view.files.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#777777]">
            No project files uploaded yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {view.files.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[#111111]">
                      {f.fileName}
                    </span>
                    <StatusBadge
                      tone="lavender"
                      label={f.category || 'Brief / Specs'}
                    />
                    <StatusBadge
                      tone={f.sharedWithClient ? 'confirmed' : 'neutral'}
                      label={f.sharedWithClient ? 'Shared with Client' : 'Internal Only'}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#777777]">
                    {formatBytes(f.sizeBytes)} · Uploaded by {f.uploadedByName} ·{' '}
                    {formatDateTime(f.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => toggleShare(f.id, !f.sharedWithClient)}
                  >
                    {f.sharedWithClient ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Make Internal</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Share with Client</span>
                      </>
                    )}
                  </Button>

                  <a
                    href={`/api/projects/${view.project.id}/files/${f.id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DFDFE8] bg-white px-3 text-xs font-medium text-[#111111] hover:border-[#C9A8FF]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => removeFile(f.id)}
                    aria-label={`Delete ${f.fileName}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
