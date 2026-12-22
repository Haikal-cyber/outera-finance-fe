"use client";

import { useState } from "react";
import { Modal, message } from "antd";
import { FileText, Mail, MessageCircle } from "lucide-react";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { api, ApiRequestError } from "@/lib/fetcher";
import { cn } from "@/lib/cn";
import type { InvoiceDetail } from "@/lib/api";

export function SendInvoiceModal({
  invoice,
  open,
  onClose,
  onSent,
}: {
  invoice: InvoiceDetail;
  open: boolean;
  onClose: () => void;
  onSent: () => void;
}) {
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [to, setTo] = useState(invoice.customer.email ?? "");
  const [subject, setSubject] = useState(`Invoice ${invoice.doc_no}`);
  const [body, setBody] = useState(
    `Yth. ${invoice.customer.name},\n\nTerlampir invoice ${invoice.doc_no}.\nTerima kasih.`,
  );
  const [cc, setCc] = useState(true);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      // Backend mencatat sent_at; pengiriman email/WA belum diimplementasi server-side.
      await api(`sales-invoices/${invoice.id}/send`, { method: "POST" });
      message.success("Invoice ditandai terkirim");
      onSent();
      onClose();
    } catch (e) {
      message.error(e instanceof ApiRequestError ? e.message : "Gagal mengirim invoice");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={520} title="Kirim Invoice">
      <div className="mt-3">
        <FieldLabel>Kanal</FieldLabel>
        <div className="flex gap-2">
          {(
            [
              { value: "email", label: "Email", icon: Mail, hint: "Kirim sebagai lampiran PDF" },
              { value: "whatsapp", label: "WhatsApp", icon: MessageCircle, hint: "Kirim tautan invoice" },
            ] as const
          ).map((c) => (
            <button
              key={c.value}
              onClick={() => setChannel(c.value)}
              className={cn(
                "flex flex-1 items-start gap-2 rounded-lg border p-3 text-left",
                channel === c.value
                  ? "border-bo-accent bg-bo-cream"
                  : "border-bo-border bg-bo-surface hover:bg-bo-canvas",
              )}
            >
              <c.icon className="mt-0.5 size-4 text-bo-accent" />
              <span>
                <span className="block text-[13px] font-medium text-bo-ink">{c.label}</span>
                <span className="block text-[11px] text-bo-muted">{c.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <FieldLabel required>Kepada</FieldLabel>
        <input
          className={inputCls}
          placeholder={channel === "email" ? "email@pelanggan.id" : "08xx-xxxx-xxxx"}
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>
      <div className="mt-4">
        <FieldLabel>Subjek</FieldLabel>
        <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div className="mt-4">
        <FieldLabel>Pesan</FieldLabel>
        <textarea
          className="w-full rounded-lg border border-bo-border bg-bo-surface p-3 text-[13px] text-bo-ink outline-none focus:border-bo-accent"
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg bg-bo-sand p-3">
        <FileText className="size-4 text-bo-muted" />
        <span className="text-[13px] font-medium text-bo-ink">{invoice.doc_no}.pdf</span>
        <span className="text-[11px] text-bo-muted">· Terlampir otomatis</span>
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2 text-[13px] text-bo-ink">
        <input type="checkbox" checked={cc} onChange={(e) => setCc(e.target.checked)} />
        Kirim salinan ke saya
      </label>

      <div className="mt-5 flex justify-end gap-2">
        <PillButton onClick={onClose}>Batal</PillButton>
        <PillButton variant="accent" disabled={!to || busy} onClick={send}>
          Kirim Invoice
        </PillButton>
      </div>
    </Modal>
  );
}
