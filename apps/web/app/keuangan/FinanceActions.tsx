"use client";

import { formatRupiah } from "@/lib/api";
import { useState } from "react";

type Tx = {
  id: string; transactionDate: string; type: "INCOME" | "EXPENSE";
  description: string; amount: string; category?: { name: string };
};

/** Tombol Export PDF (print dialog) + Share WhatsApp. Dipisah client component karena butuh window. */
export default function FinanceActions({ summary, transactions }: { summary: any; transactions: Tx[] }) {
  const [copied, setCopied] = useState(false);
  const [showWA, setShowWA] = useState(false);

  function buildReport(): string {
    const lines: string[] = [];
    lines.push("📊 LAPORAN KEUANGAN MASJID");
    lines.push(new Date().toLocaleDateString("id-ID", { dateStyle: "long" }));
    lines.push("");
    lines.push(`Total Pemasukan: ${formatRupiah(summary.totalIncome)}`);
    lines.push(`Total Pengeluaran: ${formatRupiah(summary.totalExpense)}`);
    lines.push(`Saldo: ${formatRupiah(summary.balance)}`);
    lines.push("");
    lines.push("Transaksi terbaru:");
    for (const t of transactions.slice(0, 10)) {
      const tgl = new Date(t.transactionDate).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
      const sign = t.type === "INCOME" ? "+" : "-";
      lines.push(`${tgl} | ${t.description} (${t.category?.name ?? "-"}) | ${sign}${formatRupiah(t.amount)}`);
    }
    return lines.join("\n");
  }

  function exportPDF() {
    // ponytail: print-to-PDF via dialog browser — tanpa dependency; pakai jsPDF jika perlu PDF langsung
    window.print();
  }

  async function shareWhatsApp() {
    const text = buildReport();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  }

  async function copyText() {
    await navigator.clipboard.writeText(buildReport());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="no-print mb-4 flex flex-wrap gap-2">
      <button onClick={exportPDF} className="rounded border border-emerald-700 px-3 py-1.5 text-sm text-emerald-800 hover:bg-emerald-50">
        📄 Export PDF
      </button>
      <button onClick={shareWhatsApp} className="rounded bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-500">
        💬 Share WhatsApp
      </button>
      <button onClick={copyText} className="rounded border px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50">
        {copied ? "✓ Tersalin" : "📋 Salin Laporan"}
      </button>
      <details className="w-full text-xs text-neutral-400">
        <summary className="cursor-pointer">Apa ini?</summary>
        <p>Export PDF membuka dialog cetak browser — pilih "Save as PDF". Share WhatsApp membuka WA Web dengan laporan terisi otomatis.</p>
      </details>
    </div>
  );
}
