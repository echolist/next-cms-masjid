"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { API_URL } from "@/lib/api";
import { getToken } from "@/lib/auth";

const PRAYER_LABEL: Record<string, string> = {
  FAJR: "Subuh", SUNRISE: "Terbit", DHUHR: "Dzuhur", ASR: "Ashar", MAGHRIB: "Maghrib", ISHA: "Isya",
};
const LIMITS = [10, 20, 50, 100];

function timeOnly(dt: string) {
  return new Date(dt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

/** Group paginated rows by date so the table shows one row per day (PRD-02 §5 UI). */
export default function AdminAzanPage() {
  const params = useSearchParams();
  const [items, setItems] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const page = Math.max(parseInt(params.get("page") ?? "1") || 1, 1);
  const limit = LIMITS.includes(Number(params.get("limit"))) ? Number(params.get("limit")) : 20;

  // quick-add form state
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [times, setTimes] = useState<Record<string, string>>({ FAJR: "", SUNRISE: "", DHUHR: "", ASR: "", MAGHRIB: "", ISHA: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/azan?page=${page}&limit=${limit}`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message);
      setItems(json.data);
      setMeta(json.meta ?? meta);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  useEffect(() => { load(); }, [load]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const filled = Object.fromEntries(Object.entries(times).filter(([, v]) => v));
      if (Object.keys(filled).length === 0) throw new Error("Isi minimal satu waktu shalat");
      const res = await fetch(`${API_URL}/azan`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ date, times: filled }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message ?? "Gagal menyimpan");
      setTimes({ FAJR: "", SUNRISE: "", DHUHR: "", ASR: "", MAGHRIB: "", ISHA: "" });
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteDay(dateStr: string) {
    if (!confirm(`Hapus seluruh jadwal tanggal ${dateStr}?`)) return;
    const res = await fetch(`${API_URL}/azan/date/${dateStr}`, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
    const json = await res.json();
    if (!json.success) { setError(json?.error?.message ?? "Gagal menghapus"); return; }
    await load();
  }

  const pages = useMemoPages()(meta.totalPages, page);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Jadwal Azan</h1>
        <Link href="/admin/settings" className="rounded border px-3 py-1.5 text-sm hover:bg-neutral-50">
          Impor via AlAdhan →
        </Link>
      </div>

      {/* Quick add */}
      <form onSubmit={onSubmit} className="rounded-lg border p-4">
        <div className="mb-3 flex items-center gap-2">
          <label className="text-sm font-medium">Tambah / ubah satu hari:</label>
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="rounded border px-2 py-1" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          {Object.keys(PRAYER_LABEL).map((p) => (
            <div key={p}>
              <label className="text-xs text-neutral-500">{PRAYER_LABEL[p]}</label>
              <input type="time" value={times[p]} onChange={(e) => setTimes({ ...times, [p]: e.target.value })} className="w-full rounded border px-1.5 py-1" />
            </div>
          ))}
        </div>
        <button disabled={saving} className="mt-3 rounded bg-emerald-700 px-4 py-1.5 text-sm text-white hover:bg-emerald-600 disabled:opacity-50">
          {saving ? "Menyimpan..." : "Simpan Jadwal"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Paginated table — one row per date (PRD §5) */}
      <div className="overflow-x-auto">
        {loading ? (
          <p className="py-8 text-center opacity-50">Memuat…</p>
        ) : (
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b text-neutral-500">
              <tr>
                <th className="py-2">Tanggal</th>
                {["FAJR", "SUNRISE", "DHUHR", "ASR", "MAGHRIB", "ISHA"].map((k) => (
                  <th key={k}>{PRAYER_LABEL[k]}</th>
                ))}
                <th />
              </tr>
            </thead>
            <tbody>
              {[...byDate(items).entries()].map(([d, row]) => (
                <tr key={d} className="border-b last:border-0">
                  <td className="whitespace-nowrap py-1.5">{d}</td>
                  {["FAJR", "SUNRISE", "DHUHR", "ASR", "MAGHRIB", "ISHA"].map((k) => (
                    <td key={k} className={row[k]?.enabled === false ? "opacity-40" : ""}>{row[k] ? timeOnly(row[k].time) : "—"}</td>
                  ))}
                  <td className="whitespace-nowrap py-1.5 text-right">
                    <Link href={`/admin/azan/${d}`} className="mr-3 text-emerald-700 hover:underline">Edit</Link>
                    <button onClick={() => deleteDay(d)} className="text-red-600 hover:underline">Hapus</button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={8} className="py-6 text-center text-neutral-400">Belum ada jadwal.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination controls (PRD §5) */}
      <nav className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pagination">
        <span className="opacity-60">
          Showing {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
        </span>
        <span className="flex items-center gap-2">
          <select
            value={limit}
            onChange={(e) => goto(1, Number(e.target.value))}
            aria-label="Rows per page"
            className="rounded border px-2 py-1"
          >
            {LIMITS.map((l) => <option key={l} value={l}>{l}/hlm</option>)}
          </select>
          <button disabled={page <= 1} onClick={() => goto(page - 1)} className="rounded border px-2 py-1 disabled:opacity-40">‹ Prev</button>
          {pages.map((p) =>
            typeof p === "number" ? (
              <button key={p} onClick={() => goto(p)} className={`min-w-8 rounded px-2 py-1 ${p === page ? "bg-emerald-700 text-white" : "border hover:bg-neutral-50"}`}>{p}</button>
            ) : (
              <span key={p}>…</span>
            )
          )}
          <button disabled={page >= meta.totalPages} onClick={() => goto(page + 1)} className="rounded border px-2 py-1 disabled:opacity-40">Next ›</button>
        </span>
      </nav>
    </div>
  );

  function goto(p: number, l?: number) {
    const q = new URLSearchParams({ page: String(p), limit: String(l ?? limit) });
    window.location.search = q.toString(); // keeps page/limit in URL for refresh (PRD AC)
  }
}

function byDate(rows: any[]): Map<string, Record<string, any>> {
  const map = new Map<string, Record<string, any>>();
  for (const r of rows) {
    const d = `${r.date.slice(0, 10)}`;
    if (!map.has(d)) map.set(d, {});
    map.get(d)![r.prayer] = r;
  }
  return map;
}

/** Simple pager window: 1 … around current … last */
function useMemoPages(): (totalPages: number, page: number) => (number | string)[] {
  return (totalPages: number, page: number): (number | string)[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const set = new Set([1, totalPages, page - 1, page, page + 1]);
    const list = [...set].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
    const out: (number | string)[] = [];
    let prev = 0;
    for (const n of list) {
      if (n - prev > 1) out.push("…");
      out.push(n);
      prev = n;
    }
    return out;
  };
}
