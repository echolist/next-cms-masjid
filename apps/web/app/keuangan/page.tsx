import { notFound } from "next/navigation";
import { api, formatRupiah, formatDate } from "@/lib/api";
import { getSiteSettings } from "@/lib/settings";
import FinanceActions from "./FinanceActions";

export const revalidate = 60;
export const metadata = { title: "Laporan Keuangan" };

export default async function KeuanganPage() {
  // PRD-02 §39/40 — hidden menu => 404
  const { navigation } = await getSiteSettings();
  if (!navigation.finance) notFound();

  let summary: any, transactions: any[] = [];
  try {
    [summary, transactions] = await Promise.all([
      api("/finance/summary"),
      api("/finance/transactions?limit=20"),
    ]);
  } catch {
    return <p className="text-red-600">Gagal memuat data keuangan.</p>;
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Transparansi Keuangan</h1>
        <FinanceActions summary={summary} transactions={transactions} />
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border p-4">
          <div className="text-sm text-neutral-500">Total Pemasukan</div>
          <div className="text-xl font-bold text-green-700 sm:text-2xl">{formatRupiah(summary.totalIncome)}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-neutral-500">Total Pengeluaran</div>
          <div className="text-xl font-bold text-red-600 sm:text-2xl">{formatRupiah(summary.totalExpense)}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-neutral-500">Saldo</div>
          <div className="text-xl font-bold sm:text-2xl">{formatRupiah(summary.balance)}</div>
        </div>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Transaksi Terbaru</h2>
      {transactions.length === 0 ? (
        <p className="text-neutral-500">Belum ada transaksi.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b text-neutral-500">
              <tr>
                <th className="py-2">Tanggal</th>
                <th>Keterangan</th>
                <th>Kategori</th>
                <th className="text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="py-2 whitespace-nowrap">{formatDate(t.transactionDate)}</td>
                  <td>{t.description}</td>
                  <td className="whitespace-nowrap">{t.category?.name}</td>
                  <td className={`text-right font-medium whitespace-nowrap ${t.type === "INCOME" ? "text-green-700" : "text-red-600"}`}>
                    {t.type === "INCOME" ? "+" : "−"}{formatRupiah(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
