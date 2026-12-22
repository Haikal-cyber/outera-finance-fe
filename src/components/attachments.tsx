"use client";

import { useRef } from "react";
import { message } from "antd";
import { FileText, Trash2, Upload, X } from "lucide-react";
import {
  useAttachments,
  useDeleteAttachment,
  useUploadAttachment,
} from "@/lib/hooks";
import { apiUpload } from "@/lib/fetcher";
import { ApiRequestError } from "@/lib/fetcher";

const fmtSize = (n?: number | null) =>
  !n ? "" : n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;

/** Lampiran di halaman detail — upload langsung ke entity yang sudah ada. */
export function AttachmentSection({
  entityType,
  entityId,
}: {
  entityType: string;
  entityId?: string;
}) {
  const { data: atts } = useAttachments(entityType, entityId);
  const upload = useUploadAttachment(entityType, entityId);
  const del = useDeleteAttachment(entityType, entityId);
  const inputRef = useRef<HTMLInputElement>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length || !entityId) return;
    for (const f of Array.from(files)) {
      try {
        await upload.mutateAsync(f);
        message.success(`${f.name} terupload`);
      } catch (e) {
        message.error(e instanceof ApiRequestError ? e.message : "Upload gagal");
      }
    }
  };

  return (
    <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
      <h2 className="text-sm font-semibold text-bo-ink">Lampiran</h2>
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onFiles(e.dataTransfer.files);
        }}
        className="mt-2 flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-bo-border px-4 py-5 text-center text-xs text-bo-muted hover:border-bo-accent hover:text-bo-ink"
      >
        <Upload className="size-4" />
        {upload.isPending ? "Mengupload…" : "Seret file atau klik untuk upload (PDF, gambar)"}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,image/*"
          className="hidden"
          disabled={!entityId}
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {atts && atts.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {atts.map((a) => (
            <li
              key={a.id}
              className="flex items-center gap-2 rounded-lg border border-bo-border px-3 py-2"
            >
              <FileText className="size-3.5 shrink-0 text-bo-muted" />
              <a
                href={`/api/backend/attachments/${a.id}/file`}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 truncate text-xs font-medium text-bo-accent hover:underline"
              >
                {a.file_name}
              </a>
              <span className="text-[11px] text-bo-receding">{fmtSize(a.size)}</span>
              <button
                onClick={() => del.mutate(a.id)}
                className="text-bo-receding hover:text-bo-danger"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Picker untuk form (dokumen belum tersimpan) — file diupload setelah doc dibuat. */
export function PendingAttachmentPicker({
  files,
  onChange,
  bare = false,
}: {
  files: File[];
  onChange: (f: File[]) => void;
  /** Tanpa kartu & judul — untuk konteks yang sudah di dalam kartu/modal. */
  bare?: boolean;
}) {
  const inner = (
    <>
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onChange([...files, ...Array.from(e.dataTransfer.files)]);
        }}
        className="mt-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-bo-border px-4 py-3 text-center text-xs text-bo-muted hover:border-bo-accent hover:text-bo-ink"
      >
        <Upload className="size-4" />
        Seret file atau klik untuk upload (PDF, gambar)
        <input
          type="file"
          multiple
          accept=".pdf,image/*"
          className="hidden"
          onChange={(e) => {
            onChange([...files, ...Array.from(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>
      {files.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex items-center gap-2 rounded-lg border border-bo-border px-3 py-2"
            >
              <FileText className="size-3.5 shrink-0 text-bo-muted" />
              <span className="min-w-0 flex-1 truncate text-xs text-bo-ink">{f.name}</span>
              <span className="text-[11px] text-bo-receding">{fmtSize(f.size)}</span>
              <button
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="text-bo-receding hover:text-bo-danger"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (bare) return inner;

  return (
    <section className="rounded-xl border border-bo-border bg-bo-surface p-[18px]">
      <h2 className="text-sm font-semibold text-bo-ink">Lampiran</h2>
      {inner}
    </section>
  );
}

/** Dipanggil form setelah doc tersimpan — upload semua file pending. */
export async function uploadPendingAttachments(
  entityType: string,
  entityId: string,
  files: File[],
) {
  for (const f of files) {
    const form = new FormData();
    form.append("file", f);
    await apiUpload(
      `attachments?entity_type=${encodeURIComponent(entityType)}&entity_id=${encodeURIComponent(entityId)}`,
      form,
    );
  }
}
