"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import RichTextEditor from "@/components/RichTextEditor";

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-yellow-100 text-yellow-800",
  PUBLISHED: "bg-green-100 text-green-800",
  ARCHIVED: "bg-neutral-100 text-neutral-600",
};

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", content: "", categoryId: "", excerpt: "" });
  const [cats, setCats] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  function token() {
    return localStorage.getItem("accessToken") || "";
  }

  async function load() {
    try {
      const headers = { Authorization: `Bearer ${token()}` };
      const [pRes, cRes] = await Promise.all([
        fetch(`${API_URL}/posts?limit=50`, { headers }),
        fetch(`${API_URL}/categories?limit=100`, { headers }),
      ]);
      const pJson = await pRes.json();
      const cJson = await cRes.json();
      if (!pJson.success) throw new Error(pJson?.error?.message);
      setPosts(pJson.data);
      setCats(cJson.data);
      if (cJson.data[0]) setForm((f: any) => ({ ...f, categoryId: f.categoryId || cJson.data[0].id }));
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ ...form, status: "DRAFT" }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message ?? "Gagal menyimpan");
      setForm({ title: "", content: "", categoryId: form.categoryId, excerpt: "" });
      await load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function action(id: string, act: "publish" | "archive") {
    await fetch(`${API_URL}/posts/${id}/${act}`, { method: "POST", headers: { Authorization: `Bearer ${token()}` } });
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Artikel</h1>

      <form onSubmit={onSubmit} className="space-y-2 rounded-lg border p-4">
        <input required minLength={5} placeholder="Judul artikel" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded border px-3 py-1.5" />
        <RichTextEditor value={form.content} onChange={(html) => setForm({ ...form, content: html })} />
        <div className="grid gap-2 sm:grid-cols-3">
          <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="rounded border px-2 py-1.5">
            <option value="">Kategori...</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input placeholder="Ringkasan (opsional)" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="rounded border px-3 py-1.5 sm:col-span-2" />
        </div>
        <button disabled={saving} className="rounded bg-emerald-700 px-4 py-1.5 text-sm text-white hover:bg-emerald-600 disabled:opacity-50">
          {saving ? "Menyimpan..." : "Simpan Draft"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="space-y-2">
        {posts.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
            <div>
              <span className="text-xs font-medium text-emerald-700">{p.category?.name}</span>
              <p className="font-medium">{p.title}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[p.status]}`}>{p.status}</span>
              {p.status === "DRAFT" && (
                <button onClick={() => action(p.id, "publish")} className="text-xs text-green-700 hover:underline">publish</button>
              )}
              {p.status === "PUBLISHED" && (
                <>
                  <Link href={`/blog/${p.slug}`} className="text-xs text-blue-600 hover:underline">lihat</Link>
                  <button onClick={() => action(p.id, "archive")} className="text-xs text-orange-600 hover:underline">arsipkan</button>
                </>
              )}
            </div>
          </li>
        ))}
        {posts.length === 0 && !error && <li className="py-6 text-center text-neutral-400">Belum ada artikel.</li>}
      </ul>
    </div>
  );
}
