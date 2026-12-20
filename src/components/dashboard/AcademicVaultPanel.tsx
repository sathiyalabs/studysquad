'use client';

import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  FileText,
  FolderArchive,
  Trash2,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import {
  deleteVaultFile,
  loadVaultFiles,
  saveVaultFile,
  type UploadedVaultFile,
} from '@/lib/vault-data';
import { useStudyProfile } from '@/lib/study-profile';
import {
  KIND_SINGULAR,
  LIBRARY_RESOURCES,
  SUBJECT_LABELS,
  type SubjectKey,
} from '@/config/library-catalog';

interface AcademicVaultPanelProps {
  compact?: boolean;
  /** Kept for callers; the panel no longer lists third-party videos. */
  onPlayVideoUrl?: (url: string) => void;
}

export function AcademicVaultPanel({
  compact = false,
}: AcademicVaultPanelProps) {
  const [files, setFiles] = useState<UploadedVaultFile[]>(() => loadVaultFiles());
  const { profile } = useStudyProfile();
  const subjectKeys: SubjectKey[] = profile.subjects.length > 0 ? profile.subjects : ['general'];
  const [pickedCode, setSelectedCode] = useState<string | null>(null);
  const selectedCode = pickedCode ?? SUBJECT_LABELS[subjectKeys[0]];
  // Reading picks come from StudySquad's own catalogue, matched to the student's subjects.
  const picks = LIBRARY_RESOURCES.filter((r) =>
    profile.subjects.length === 0 ? r.kind === 'textbook' : r.subjects.some((s) => profile.subjects.includes(s))
  ).slice(0, 4);
  const [selectedUnit, setSelectedUnit] = useState(1);
  const [previewFile, setPreviewFile] = useState<UploadedVaultFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const entry: UploadedVaultFile = {
        id: `vf-${crypto.randomUUID()}`,
        courseCode: selectedCode,
        unitNumber: selectedUnit,
        fileName: file.name,
        fileType: file.type || 'application/pdf',
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result,
        uploadedAt: new Date().toISOString(),
      };
      setFiles(saveVaultFile(entry));
    };
    reader.readAsDataURL(file);
  }

  return (
    <section className={compact ? 'space-y-4' : 'glass-panel rounded-3xl p-6 space-y-5'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <FolderArchive className="h-4.5 w-4.5 text-white/55" strokeWidth={1.6} />
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Your notes and files</h3>
            <p className="text-[11px] text-zinc-400">
              Keep PDFs and slides on this device, with reading picks for your subjects
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">From the library</p>
        {picks.map((res) => (
          <Link
            key={res.id}
            href={`/library/${res.id}`}
            className="group flex items-center justify-between gap-2 rounded-2xl border border-white/8 bg-white/[0.025] px-3.5 py-2.5 transition-colors hover:border-amber-500/40"
          >
            <div className="min-w-0 flex-1">
              <span className="text-[10px] text-zinc-500">
                {KIND_SINGULAR[res.kind]} · {res.license.name}
              </span>
              <p className="truncate text-xs font-medium text-zinc-100">{res.title}</p>
            </div>
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-amber-400"
              strokeWidth={1.6}
            />
          </Link>
        ))}
      </div>

      {/* Local PDF / PPTX Upload */}
      <div className="rounded-2xl border border-white/8 bg-black/30 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCode}
            onChange={(e) => setSelectedCode(e.target.value)}
            aria-label="Subject for this file"
            className="flex-1 min-w-[140px] rounded-xl border border-white/10 bg-[var(--panel-deep)] px-2.5 py-1.5 text-xs text-zinc-200"
          >
            {subjectKeys.map((key) => (
              <option key={key} value={SUBJECT_LABELS[key]}>
                {SUBJECT_LABELS[key]}
              </option>
            ))}
          </select>
          <select
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(Number(e.target.value))}
            aria-label="Vault unit number"
            className="rounded-xl border border-white/10 bg-[var(--panel-deep)] px-2.5 py-1.5 text-xs text-zinc-200"
          >
            {[1, 2, 3, 4, 5].map((u) => (
              <option key={u} value={u}>
                Unit {u}
              </option>
            ))}
          </select>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.ppt,.pptx,.txt,.md"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-theme-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
            Upload PDF/PPTX
          </button>
        </div>

        {files.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {files.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setPreviewFile(f)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-zinc-200 hover:text-white"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-amber-400" strokeWidth={1.5} />
                  <span className="font-mono text-[10px] text-amber-300">
                    {f.courseCode}·U{f.unitNumber}
                  </span>
                  <span className="truncate">{f.fileName}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFiles(deleteVaultFile(f.id))}
                  aria-label={`Delete ${f.fileName}`}
                  className="text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        )}

        {previewFile && previewFile.fileType.includes('pdf') && (
          <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
            <iframe
              title={previewFile.fileName}
              src={previewFile.dataUrl}
              className="h-56 w-full bg-white"
            />
          </div>
        )}
      </div>
    </section>
  );
}
