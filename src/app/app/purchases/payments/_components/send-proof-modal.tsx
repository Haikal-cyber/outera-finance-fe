"use client";

import { useEffect, useState } from "react";
import { Modal } from "antd";
import { Check, FileText, Mail, MessageCircle, Send, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { rp, dateFmt } from "@/lib/format";
import type { SupplierPaymentDetail } from "@/lib/api";
import { methodLabel } from "@/app/app/sales/payments/_components/shared";

/** Modal "Kirim Bukti Pembayaran" ke pemasok — Kirim via mailto / wa.me (belum ada endpoint email). */
export function SendProofModal({
  payment,
  open,
  onClose,
  companyName,
  senderEmail,
}: {
  payment: SupplierPaymentDetail;
  open: boolean;
  onClose: () => void;
  companyName?: string;
  senderEmail?: string;
}) {
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [copySelf, setCopySelf] = useState(true);

  useEffect(() => {
    if (!open) return;
    const method = methodLabel(payment.method, payment.cash_account?.bank_name);
    const invList = payment.allocations.map((a) => a.invoice.doc_no).join(" dan ");
    setTo(payment.supplier.email ?? "");
    setSubject(`Bukti Pembayaran ${payment.doc_no} dari ${companyName ?? "perusahaan"}`);
    setBody(
      `Halo ${payment.supplier.name},\n` +
        `Terlampir bukti pembayaran ${payment.doc_no} sebesar ${rp(payment.amount)} yang telah kami kirim pada ${dateFmt(payment.payment_date)} via ${method}.` +
        (invList ? ` Pembayaran dialokasikan ke ${invList}.` : "") +
        `\nTerima kasih, ${companyName ?? ""}`,
    );
  }, [open, payment, companyName]);

  const send = () => {
    if (channel === "email") {
      const cc = copySelf && senderEmail ? `&cc=${encodeURIComponent(senderEmail)}` : "";
      window.open(
        `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}${cc}`,
        "_self",
      );
    } else {
      const phone = (to || payment.supplier.phone || "").replace(/[^\d]/g, "");
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(body)}`, "_blank");
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={560}
      centered
      closable={false}
      styles={{ container: { padding: 0, borderRadius: 16 }, mask: { background: "rgba(23,25,31,0.45)" } }}
    >
      <div className="flex items-start justify-between px-5 pt-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-semibold text-bo-ink">Kirim Bukti Pembayaran</span>
          <span className="text-xs text-bo-muted">
            {payment.doc_no} · {payment.supplier.name}
          </span>
        </div>
        <button
          onClick={onClose}
          className="grid size-7 place-items-center rounded-full bg-bo-sand text-bo-muted hover:text-bo-ink"
          aria-label="Tutup"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <div className="flex flex-col gap-4 px-5 py-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-bo-ink">Kirim melalui</span>
          <div className="grid grid-cols-2 gap-2">
            <ChannelCard
              active={channel === "email"}
              onClick={() => { setChannel("email"); setTo(payment.supplier.email ?? ""); }}
              icon={<Mail className="size-4" />}
              label="Email"
              hint={payment.supplier.email ?? "Tidak ada email"}
            />
            <ChannelCard
              active={channel === "whatsapp"}
              onClick={() => { setChannel("whatsapp"); setTo(payment.supplier.phone ?? ""); }}
              icon={<MessageCircle className="size-4" />}
              label="WhatsApp"
              hint={payment.supplier.phone ?? "Tidak ada nomor"}
            />
          </div>
        </div>

        <Field label="Kepada">
          <input
            className="h-9 w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-[13px] text-bo-ink outline-none placeholder:text-bo-receding focus:border-bo-accent"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder={channel === "email" ? "email@pemasok.com" : "62xxx"}
          />
        </Field>
        {channel === "email" && (
          <Field label="Subjek">
            <input
              className="h-9 w-full rounded-lg border border-bo-border bg-bo-surface px-3 text-[13px] text-bo-ink outline-none focus:border-bo-accent"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </Field>
        )}
        <Field label="Pesan">
          <textarea
            className="w-full rounded-lg border border-bo-border bg-bo-surface px-3 py-2.5 text-[13px] leading-relaxed text-bo-ink outline-none focus:border-bo-accent"
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </Field>

        <div className="flex items-center gap-2.5 rounded-lg bg-bo-sand px-3 py-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-bo-surface text-bo-ink">
            <FileText className="size-4" />
          </span>
          <div className="flex flex-col">
            <span className="text-xs font-medium text-bo-ink">{payment.doc_no}.pdf</span>
            <span className="text-[11px] text-bo-muted">PDF · Bukti pembayaran</span>
          </div>
          <Check className="ml-auto size-3.5 text-bo-ink" />
        </div>

        {channel === "email" && senderEmail && (
          <button
            type="button"
            onClick={() => setCopySelf((v) => !v)}
            className="flex items-center gap-2.5 text-left"
          >
            <span
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-sm",
                copySelf ? "bg-bo-accent" : "border border-bo-border bg-bo-surface",
              )}
            >
              {copySelf && <Check className="size-3 text-white" strokeWidth={3} />}
            </span>
            <span className="text-xs text-bo-muted">Kirim salinan ke saya ({senderEmail})</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-bo-border px-5 py-4">
        <button
          onClick={onClose}
          className="flex h-9 items-center rounded-full border border-bo-border-strong bg-bo-surface px-3.5 text-[13px] text-bo-ink hover:bg-bo-canvas"
        >
          Batal
        </button>
        <button
          onClick={send}
          className="flex h-9 items-center gap-1.5 rounded-full bg-bo-accent px-3.5 text-[13px] font-medium text-white hover:opacity-90"
        >
          <Send className="size-[13px]" />
          Kirim Bukti
        </button>
      </div>
    </Modal>
  );
}

function ChannelCard({
  active,
  onClick,
  icon,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-lg border px-3 text-left",
        active ? "border-bo-accent bg-bo-cream" : "border-bo-border bg-bo-surface hover:bg-bo-canvas",
      )}
    >
      <span className={cn("shrink-0", active ? "text-bo-accent" : "text-bo-muted")}>{icon}</span>
      <span className="flex min-w-0 flex-col">
        <span className={cn("text-xs font-medium", active ? "text-bo-accent" : "text-bo-ink")}>
          {label}
        </span>
        <span className="truncate text-[11px] text-bo-muted">{hint}</span>
      </span>
      {active && <Check className="ml-auto size-3.5 shrink-0 text-bo-accent" />}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-bo-ink">{label}</span>
      {children}
    </div>
  );
}
