"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import { getToken } from "@/lib/auth";

const PRAYER_LABEL: Record<string, string> = {
  FAJR: "Subuh", SUNRISE: "Terbit", DHUHR: "Dzuhur", ASR: "Ashar", MAGHRIB: "Maghrib", ISHA: "Isya",
};
const REQUIRED = ["FAJR", "DHUHR", "ASR", "MAGHRIB", "ISHA"]; // SUNRISE optional (PRD §4.1)

/** Edit one day's schedule — PUT /azan/date/:date replaces all rows in a transaction. */
export default function EditAzanPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = use(params);
  const [times, setTimes] = useState<Record<string, string>>({
    FAJR: "", SUNRISE: "", DHUHR: "", ASR: "", MAGHRIB: "", ISHA: "",
  });
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/azan/${date}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.success) {
          const t: Record<string, string> = {};
          const en: Record<string, boolean> = {};
          for (const row of j.data) {
            t[row.prayer] = new Date(row.time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
            en[row.prayer] = row.enabled;
          }
          setTimes((prev) => ({ ...prev, ...t }));
          setEnabledMap(en);
        }
      })
      .finally(() => setLoading(false));
  }, [date]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setMessage("");

    // client validation mirrors backend rules
    for (const k of REQUIRED) {
      if (!/^\d{2}:\d{2}$/.test(times[k] ?? "")) {
        setError(`${PRAYER_LABEL[k]} wajib diisi (HH:mm)`); return;
      }
    }
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/azan/date/${date}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ times }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j?.error?.message ?? "Gagal menyimpan");
      setMessage("Tersimpan ✓");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(""), 3000);
    }
  }

  if (loading) return <p className="opacity-60">Memuat…</p>;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Edit Jadwal Azan</h1>
        <Link href="/admin/azan" className="text-sm text-emerald-700 hover:underline">← Kembali</Link>
      </div>

      <form onSubmit={onSave} className="space-y-3 rounded-lg border p-4">
        <p className="rounded bg-neutral-50 px-3 py-2 text-sm font-medium">
          {new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(date + "T00:00:00"))}
        </p>
        {Object.keys(PRAYER_LABEL).map((k) => (
          <div key={k} className="flex items-center gap-3">
            <label className="w-16 text-sm">{PRAYER_LABEL[k]}</label>
            <input type="time" required={REQUIRED.includes(k)} value={times[k]} onChange={(e) => setTimes({ ...times, [k]: e.target.value })} className="rounded border px-2 py-1.5" />
            {!REQUIRED.includes(k) && (
              <span className="text-xs opacity-50">opsional</span>
            )}
          </div>
        ))}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-emerald-700">{message}</p>}
        <button disabled={saving} className="rounded bg-emerald-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50">
          {saving ? "Menyimpan…" : "Simpan"}
        </button>
      </form>
    </div>
  );
}
