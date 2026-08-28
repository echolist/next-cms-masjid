"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "@/lib/api";

export default function AdminKajianPage() {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", speaker: "", location: "", startAt: "", description: "" });

  function token() {
    return localStorage.getItem("accessToken") || "";
  }

  async function load() {
    try {
      const res = await fetch(`${API_URL}/kajian?limit=50`, { headers: { Authorization: `Bearer ${token()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message);
      setItems(json.data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_URL}/kajian`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ ...form, startAt: form.startAt }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message ?? "Gagal menyimpan");
      setForm({ title: "", speaker: "", location: "", startAt: "", description: "" });
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function action(id: string, act: "publish" | "cancel") {
    await fetch(`${API_URL}/kajian/${id}/${act}`, { method: "POST", headers: { Authorization: `Bearer ${token()}` } });
    await load();
  }

  async function onDelete(id: string) {
    if (!confirm("Hapus kajian ini?")) return;
    await fetch(`${API_URL}/kajian/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token()}` } });
    await load();
  }

  const STATUS_STYLE: Record<string, string> = {
    DRAFT: "bg-yellow-100 text-yellow-800",
    PUBLISHED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-700",
    COMPLETED: "bg-neutral-100 text-neutral-600",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Jadwal Kajian</h1>

      <form onSubmit={onSubmit} className="grid grid-cols-1 gap-2 rounded-lg border p-4 sm:grid-cols-2">
        <input required placeholder="Judul kajian" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded border px-3 py-1.5" />
        <input required type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} className="rounded border px-3 py-1.5" />
        <input placeholder="Pemateri" value={form.speaker} onChange={(e) => setForm({ ...form, speaker: e.target.value })} className="rounded border px-3 py-1.5" />
        <input placeholder="Lokasi" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="rounded border px-3 py-1.5" />
        <textarea placeholder="Deskripsi (opsional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded border px-3 py-1.5 sm:col-span-2" />
        <button className="justify-self-start rounded bg-emerald-700 px-4 py-1.5 text-white hover:bg-emerald-600">Simpan sebagai Draft</button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="space-y-2">
        {items.map((k) => (
          <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
            <div>
              <Link href={`/kajian/${k.slug}`} className="font-medium hover:text-emerald-700">{k.title}</Link>
              <p className="text-xs text-neutral-500">
                {new Date(k.startAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })} · {k.location ?? "-"} · {k.speaker ?? "-"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[k.status]}`}>{k.status}</span>
              {k.status === "DRAFT" && (
                <button onClick={() => action(k.id, "publish")} className="text-xs text-green-700 hover:underline">publish</button>
              )}
              {k.status === "PUBLISHED" && (
                <button onClick={() => action(k.id, "cancel")} className="text-xs text-orange-600 hover:underline">batalkan</button>
              )}
              <button onClick={() => onDelete(k.id)} className="text-xs text-red-500 hover:underline">hapus</button>
            </div>
          </li>
        ))}
        {items.length === 0 && <li className="py-6 text-center text-neutral-400">Belum ada kajian.</li>}
      </ul>
    </div>
  );
}
