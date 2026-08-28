"use client";

import { useEffect, useState } from "react";
import { API_URL, formatRupiah, formatDate } from "@/lib/api";

type Tx = {
  id: string; transactionDate: string; type: "INCOME" | "EXPENSE";
  description: string; amount: string; category?: { name: string };
};

export default function AdminFinancePage() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [cats, setCats] = useState<any[]>([]);
  const [form, setForm] = useState({
    transactionDate: new Date().toISOString().slice(0, 10),
    type: "INCOME",
    amount: "",
    description: "",
    categoryId: "",
  });

  function token() {
    return localStorage.getItem("accessToken") || "";
  }

  async function load() {
    try {
      const res = await fetch(`${API_URL}/finance/transactions?limit=50`, { headers: { Authorization: `Bearer ${token()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message);
      setTxs(json.data);
      if (!form.categoryId && json.data[0]?.category) {
        const cRes = await fetch(`${API_URL}/finance/categories`);
        const cJson = await cRes.json();
        setCats(cJson.data);
        setForm((f) => ({ ...f, categoryId: cJson.data.find((c: any) => c.type === f.type)?.id ?? "" }));
      }
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/finance/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message ?? "Gagal menyimpan");
      setForm((f) => ({ ...f, amount: "", description: "" }));
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Hapus transaksi ini?")) return;
    await fetch(`${API_URL}/finance/transactions/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token()}` } });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Transaksi Keuangan</h1>
        <a
          href={`${API_URL}/finance/export/csv`}
          className="rounded border px-3 py-1.5 text-sm hover:bg-neutral-50"
          download
        >
          ⬇ Export CSV
        </a>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-2 gap-2 rounded-lg border p-4 sm:grid-cols-6">
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded border px-2 py-1.5">
          <option value="INCOME">Pemasukan</option>
          <option value="EXPENSE">Pengeluaran</option>
        </select>
        <input type="date" required value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} className="rounded border px-2 py-1.5" />
        <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="rounded border px-2 py-1.5">
          <option value="">Kategori...</option>
          {cats.filter((c) => c.type === form.type).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input required placeholder="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="col-span-2 rounded border px-2 py-1.5" />
        <div className="flex gap-2">
          <input required type="number" min="1" placeholder="Rp" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full rounded border px-2 py-1.5" />
          <button disabled={saving} className="rounded bg-emerald-700 px-3 text-white hover:bg-emerald-600 disabled:opacity-50">+</button>
        </div>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-neutral-500">
            <tr><th className="py-2">Tanggal</th><th>Jenis</th><th>Keterangan</th><th>Kategori</th><th className="text-right">Jumlah</th><th /></tr>
          </thead>
          <tbody>
            {txs.map((t) => (
              <tr key={t.id} className="border-b last:border-0">
                <td className="py-2 whitespace-nowrap">{formatDate(t.transactionDate)}</td>
                <td>{t.type === "INCOME" ? "Masuk" : "Keluar"}</td>
                <td>{t.description}</td>
                <td>{t.category?.name}</td>
                <td className={`text-right font-medium whitespace-nowrap ${t.type === "INCOME" ? "text-green-700" : "text-red-600"}`}>
                  {formatRupiah(t.amount)}
                </td>
                <td className="text-right">
                  <button onClick={() => onDelete(t.id)} className="text-xs text-red-500 hover:underline">hapus</button>
                </td>
              </tr>
            ))}
            {txs.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-neutral-400">Belum ada transaksi.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
