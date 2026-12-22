"use client";

import { useState } from "react";
import { DatePicker, Modal, Select, message } from "antd";
import dayjs from "dayjs";
import { FieldLabel, PillButton, inputCls } from "@/components/app-ui";
import { useCashAccounts, useCreateSupplierPayment } from "@/lib/hooks";
import { rp } from "@/lib/format";

const METHODS = [
  { value: "transfer", label: "Transfer Bank" },
  { value: "cash", label: "Tunai" },
  { value: "giro", label: "Cek/Giro" },
  { value: "other", label: "QRIS" },
];

export function PayBillModal({
  billId,
  supplierId,
  outstanding,
  open,
  onClose,
}: {
  billId: string;
  supplierId: string;
  outstanding: number;
  open: boolean;
  onClose: () => void;
}) {
  const { data: accounts } = useCashAccounts();
  const pay = useCreateSupplierPayment();
  const [amount, setAmount] = useState(String(outstanding));
  const [date, setDate] = useState(dayjs());
  const [method, setMethod] = useState("transfer");
  const [accountId, setAccountId] = useState<string>();
  const [reference, setReference] = useState("");

  const amt = Number(amount.replace(/[^\d]/g, "")) || 0;
  const valid = amt > 0 && amt <= outstanding;

  const submit = () => {
    if (!valid) return;
    pay.mutate(
      {
        supplier_id: supplierId,
        payment_date: date.format("YYYY-MM-DD"),
        amount: amt,
        method,
        cash_account_id: accountId,
        reference: reference || undefined,
        allocations: [{ invoice_id: billId, amount: amt }],
      },
      {
        onSuccess: () => {
          message.success("Pembayaran ke pemasok tercatat");
          onClose();
        },
        onError: (e) => message.error(e instanceof Error ? e.message : "Gagal menyimpan pembayaran"),
      },
    );
  };

  return (
    <Modal open={open} onCancel={onClose} title="Buat Pembayaran" footer={null} width={420}>
      <div className="flex flex-col gap-3">
        <div>
          <FieldLabel required>Jumlah</FieldLabel>
          <input
            className={inputCls}
            inputMode="numeric"
            value={amount ? Number(amount.replace(/[^\d]/g, "")).toLocaleString("id-ID") : ""}
            onChange={(e) => setAmount(e.target.value)}
          />
          {amt > outstanding && (
            <p className="mt-1 text-[11px] text-bo-danger">Melebihi sisa tagihan {rp(outstanding)}</p>
          )}
        </div>
        <div>
          <FieldLabel required>Tanggal Bayar</FieldLabel>
          <DatePicker className="w-full" value={date} onChange={(d) => d && setDate(d)} format="DD/MM/YYYY" />
        </div>
        <div>
          <FieldLabel>Metode</FieldLabel>
          <Select className="w-full" value={method} onChange={setMethod} options={METHODS} />
        </div>
        <div>
          <FieldLabel>Dari Rekening</FieldLabel>
          <Select
            className="w-full"
            placeholder="Rekening kas/bank"
            value={accountId}
            onChange={setAccountId}
            options={accounts?.map((a) => ({
              value: a.id,
              label: `${a.bank_name ?? a.type} ${a.account_no ?? ""}`.trim(),
            }))}
          />
        </div>
        <div>
          <FieldLabel>Referensi</FieldLabel>
          <input
            className={inputCls}
            placeholder="No. transfer / bukti"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>
        <div className="mt-1 flex justify-end gap-2">
          <PillButton onClick={onClose}>Batal</PillButton>
          <PillButton variant="accent" disabled={!valid || pay.isPending} onClick={submit}>
            {pay.isPending ? "Menyimpan…" : `Bayar ${rp(amt)}`}
          </PillButton>
        </div>
      </div>
    </Modal>
  );
}
