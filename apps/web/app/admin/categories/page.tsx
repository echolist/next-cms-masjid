"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

export default function AdminCategoriesPage() {
  const [cats, setCats] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  function token() {
    return localStorage.getItem("accessToken") || "";
  }

  async function load() {
    try {
      const res = await fetch(`${API_URL}/categories?limit=100`);
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message);
      setCats(json.data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ name, description: description || undefined }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message ?? "Gagal menyimpan");
      setName(""); setDescription("");
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Hapus kategori ini?")) return;
    await fetch(`${API_URL}/categories/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token()}` } });
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Kategori</h1>

      <form onSubmit={onSubmit} className="flex flex-wrap gap-2 rounded-lg border p-4">
        <input required placeholder="Nama kategori" value={name} onChange={(e) => setName(e.target.value)} className="rounded border px-3 py-1.5" />
        <input placeholder="Deskripsi (opsional)" value={description} onChange={(e) => setDescription(e.target.value)} className="flex-1 rounded border px-3 py-1.5" />
        <button className="rounded bg-emerald-700 px-4 py-1.5 text-sm text-white hover:bg-emerald-600">Tambah</button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="space-y-2">
        {cats.map((c) => (
          <li key={c.id} className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="font-medium">{c.name}</p>
              <p className="text-xs text-neutral-500">{c.description ?? "-"} · slug: {c.slug} · {c._count?.posts ?? 0} artikel</p>
            </div>
            <button onClick={() => onDelete(c.id)} className="text-xs text-red-500 hover:underline">hapus</button>
          </li>
        ))}
        {cats.length === 0 && !error && <li className="py-6 text-center text-neutral-400">Belum ada kategori.</li>}
      </ul>
    </div>
  );
}
