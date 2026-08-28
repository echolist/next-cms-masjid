"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL, formatDate } from "@/lib/api";

const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR", "TREASURER", "EVENT_MANAGER"];
const STATUS_STYLE: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800",
  INACTIVE: "bg-neutral-100 text-neutral-600",
  SUSPENDED: "bg-red-100 text-red-700",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState("");

  function token() {
    return localStorage.getItem("accessToken") || "";
  }

  async function load() {
    try {
      const res = await fetch(`${API_URL}/users?limit=50`, { headers: { Authorization: `Bearer ${token()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json?.error?.message);
      setUsers(json.data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function patch(id: string, data: any) {
    await fetch(`${API_URL}/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify(data),
    });
    await load();
  }

  async function onDelete(u: any) {
    if (!confirm(`Hapus user ${u.name}?`)) return;
    // ponytail: DELETE endpoint belum ada di API (PRD punya); pakai status SUSPENDED sebagai soft-delete
    await patch(u.id, { status: "SUSPENDED" });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Manajemen User</h1>
      {error && <p className="text-sm text-red-600">{error} — hanya SUPER_ADMIN dapat melihat halaman ini.</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-neutral-500">
            <tr><th className="py-2">Nama</th><th>Email</th><th>Role</th><th>Status</th><th>Login Terakhir</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="py-2 font-medium">{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) => patch(u.id, { role: e.target.value })}
                    className="rounded border px-1 py-0.5 text-xs"
                  >
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </td>
                <td>
                  <button
                    onClick={() => patch(u.id, { status: u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })}
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[u.status]}`}
                    title="Klik untuk toggle aktif/nonaktif"
                  >
                    {u.status}
                  </button>
                </td>
                <td className="whitespace-nowrap">{u.lastLoginAt ? formatDate(u.lastLoginAt) : "-"}</td>
                <td className="text-right">
                  <button onClick={() => onDelete(u)} className="text-xs text-red-500 hover:underline">suspend</button>
                </td>
              </tr>
            ))}
            {users.length === 0 && !error && (
              <tr><td colSpan={6} className="py-6 text-center text-neutral-400">Belum ada user.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Link href="/admin" className="text-sm text-emerald-700 hover:underline">← Dashboard</Link>
    </div>
  );
}
