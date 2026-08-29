"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "@/lib/api";
import { getToken } from "@/lib/auth";

type MenuItem = {
  id: string;
  menuId: string;
  parentId: string | null;
  type: "CATEGORY" | "POST" | "CUSTOM_LINK";
  objectId?: string | null;
  title: string;
  url?: string | null;
  target: "SELF" | "BLANK";
  cssClass?: string | null;
  sortOrder: number;
  status: "ACTIVE" | "INACTIVE";
  children?: MenuItem[];
};

function token() {
  return localStorage.getItem("accessToken") || "";
}

function fetchJSON(method: string, path: string, body?: unknown) {
  return fetch(`${API_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => r.json());
}

export default function AdminMenusPage() {
  const [menus, setMenus] = useState<Array<{ id: string; name: string; slug: string; _count: { items: number } }>>([]);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [posts, setPosts] = useState<Array<{ id: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [editItem, setEditItem] = useState<Partial<MenuItem> | null>(null);

  const loadMenus = useCallback(async () => {
    const j = await fetchJSON("GET", "/menus");
    if (j.success) setMenus(j.data);
  }, []);

  const loadItems = useCallback(async (menuId: string) => {
    const j = await fetchJSON("GET", `/menus/${menuId}/items/tree?status=ALL`);
    if (j.success) {
      const flat = flattenTree(j.data);
      setItems(flat);
    }
  }, []);

  const loadRef = useCallback(async () => {
    const [c, p] = await Promise.all([
      fetchJSON("GET", "/categories?limit=100"),
      fetchJSON("GET", `/posts?limit=50`),
    ]);
    if (c.success) setCategories(c.data || []);
    if (p.success) setPosts(p.data || []);
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadMenus(), loadRef()]);
      setLoading(false);
    })();
  }, [loadMenus, loadRef]);

  useEffect(() => {
    if (activeMenuId) loadItems(activeMenuId);
  }, [activeMenuId, loadItems]);

  // ---------- tree helpers ----------
  function flattenTree(tree: any[]): MenuItem[] {
    const out: MenuItem[] = [];
    const walk = (nodes: any[], parentId: string | null) => {
      for (const n of nodes) {
        out.push({
          ...n,
          parentId: parentId ?? null,
        });
        if (n.children?.length) walk(n.children, n.id);
      }
    };
    walk(tree, null);
    return out;
  }

  function childrenOf(id: string | null): MenuItem[] {
    return items.filter((i) => i.parentId === id);
  }

  function descendants(id: string, ids: Set<string> = new Set()): Set<string> {
    for (const c of childrenOf(id)) {
      if (!ids.has(c.id)) {
        ids.add(c.id);
        descendants(c.id, ids);
      }
    }
    return ids;
  }

  function buildRoots(): MenuItem[] {
    return childrenOf(null).map((n) => ({ ...n }));
  }

  // ---------- drag & drop: drop ONTO item = become child (PRD §3) ----------
  const dragItem = useRef<string | null>(null);

  const handleDragStart = (id: string, e: React.DragEvent) => {
    dragItem.current = id;
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = (targetId: string | null) => {
    if (!dragItem.current) return;
    const id = dragItem.current;
    dragItem.current = null;
    if (targetId && id === targetId) return; // no self-parent
    if (targetId && descendants(targetId).has(id)) return; // circular
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, parentId: targetId } : i))
    );
  };

  async function saveReorder() {
    if (!activeMenuId) return;
    const order: { id: string; parentId: string | null; sortOrder: number }[] = [];
    const walk = (nodes: MenuItem[], parentId: string | null) => {
      nodes.forEach((n, i) => {
        order.push({ id: n.id, parentId: parentId, sortOrder: i });
        const kids = childrenOf(n.id);
        if (kids.length) walk(kids, n.id);
      });
    };
    walk(buildRoots(), null);
    const j = await fetchJSON("PUT", `/menus/${activeMenuId}/items/reorder`, order);
    if (j.success) {
      setMessage("Urutan menu tersimpan.");
      await loadItems(activeMenuId);
    } else {
      setMessage(j.error?.message || "Gagal menyimpan urutan.");
    }
  }

  async function saveItem() {
    if (!editItem || !activeMenuId) return;
    if (!editItem.title || editItem.title.length < 1) return;
    const path = `/menus/${activeMenuId}/items${editItem.id ? `/${editItem.id}` : ""}`;
    const method = editItem.id ? "PUT" : "POST";
    const j = await fetchJSON(method, path, editItem);
    if (j.success) {
      setEditItem(null);
      setMessage("Item tersimpan.");
      await loadItems(activeMenuId);
    } else {
      setMessage(j.error?.message || "Gagal menyimpan item.");
    }
  }

  async function addItem(
    type: "CATEGORY" | "POST" | "CUSTOM_LINK",
    obj?: { id: string; title: string } | { id: string; name: string }
  ) {
    if (!activeMenuId) return;
    let title = "",
      url: string | null = null;
    if (obj) {
      title = (obj as any).title || (obj as any).name;
      url =
        type === "CATEGORY"
          ? `/blog?category=${(obj as any).id}`
          : `/blog/${(obj as any).id}`;
    }
    setEditItem({ type, title, url, target: "SELF", status: "ACTIVE" });
  }

  async function deleteItem(id: string) {
    if (!activeMenuId) return;
    const j = await fetchJSON("DELETE", `/menus/${activeMenuId}/items/${id}`);
    if (j.success) await loadItems(activeMenuId);
    else setMessage(j.error?.message || "Gagal hapus.");
  }

  // ---------- render tree (drag onto item = become child) ----------
  function TreeNode({ nodes, level }: { nodes: MenuItem[]; level: number }) {
    return (
      <ul className={level === 0 ? "space-y-1" : "space-y-1 ml-3 border-l border-neutral-200 pl-3"}>
        {nodes.map((n) => {
          const kids = childrenOf(n.id);
          return (
            <li key={n.id}>
              <div
                draggable
                onDragStart={(e) => handleDragStart(n.id, e)}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).classList.add("ring-2", "ring-emerald-400");
                }}
                onDragLeave={(e) => {
                  (e.currentTarget as HTMLElement).classList.remove("ring-2", "ring-emerald-400");
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).classList.remove("ring-2", "ring-emerald-400");
                  handleDrop(n.id); // ← drop ONTO this item = become its child
                }}
                className="group flex items-center justify-between rounded border bg-white px-2 py-1.5 text-sm shadow-sm cursor-grab active:cursor-grabbing"
                title="Drag dan drop ke item lain untuk membuat sub-menu"
              >
                <span className="flex items-center gap-1">
                  <span aria-hidden className="text-neutral-400">≡</span>
                  <strong>{n.title}</strong>
                  <span className="text-[10px] text-neutral-400">({n.type})</span>
               </span>
                <span className="flex items-center gap-1">
                  {kids.length > 0 && (
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-600">
                      {kids.length}
                   </span>
                  )}
                  <button onClick={() => setEditItem(n)} className="text-neutral-500 hover:text-blue-600" title="Edit">✎</button>
                  <button onClick={() => deleteItem(n.id)} className="text-neutral-500 hover:text-red-600" title="Delete">×</button>
               </span>
             </div>
              {kids.length > 0 && <TreeNode nodes={kids} level={level + 1} />}
           </li>
          );
        })}
     </ul>
    );
  }

  // ---------- render ----------
  const active = menus.find((m) => m.id === activeMenuId);
  const roots = activeMenuId ? buildRoots() : [];

  if (loading) return <p className="text-neutral-500">Memuat menu…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Manajemen Menu</h1>

      {/* Menu selector + create */}
      <div className="flex items-end gap-2">
        <select
          value={activeMenuId ?? ""}
          onChange={(e) => {
            setActiveMenuId(e.target.value);
            setItems([]);
            setEditItem(null);
          }}
          className="rounded border px-2 py-1"
        >
          {menus.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m._count.items})
           </option>
          ))}
       </select>
        <button
          onClick={async () => {
            const name = window.prompt("Nama menu baru:");
            if (!name) return;
            const j = await fetchJSON("POST", "/menus", { name });
            if (j.success) {
              await loadMenus();
              setActiveMenuId(j.data.id);
            } else {
              setMessage(j.error?.message || "Gagal buat menu.");
            }
          }}
          className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          Buat Menu
       </button>
     </div>

      {message && <p className="text-sm text-neutral-600">{message}</p>}

      {!activeMenuId && !active && (
        <p className="text-sm text-neutral-500">Pilih atau buat menu dulu untuk mengelola item</p>
      )}

      {/* Two-column layout — PRD §1/§2 */}
      {active && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Left — add items (WP-style collapsible accordion) */}
          <div className="space-y-2">
            <h2 className="font-semibold">Tambah Item</h2>
            <p className="text-xs text-neutral-500">Klik header untuk buka/tutup</p>

            <details className="rounded border" open>
              <summary className="flex cursor-pointer select-none items-center justify-between p-3 text-xs uppercase opacity-70">
                <span>Categories</span>
                <span aria-hidden>▾</span>
             </summary>
              <div className="space-y-1 border-t p-3">
                {categories.length === 0 && <p className="text-xs text-neutral-400">Belum ada kategori</p>}
                {categories.slice(0, 20).map((c) => (
                  <div key={c.id} className="flex items-center gap-2">
                    <input type="checkbox" id={`cat-${c.id}`} readOnly />
                    <label className="flex-1 cursor-pointer text-sm" onDoubleClick={() => addItem("CATEGORY", { id: c.id, name: c.name })}>{c.name}</label>
                    <button onClick={() => addItem("CATEGORY", { id: c.id, name: c.name })} className="rounded border px-2 py-0.5 text-xs">Add</button>
                 </div>
                ))}
             </div>
           </details>

            <details className="rounded border" open>
              <summary className="flex cursor-pointer select-none items-center justify-between p-3 text-xs uppercase opacity-70">
                <span>Posts</span>
                <span aria-hidden>▾</span>
             </summary>
              <div className="space-y-1 border-t p-3">
                {posts.length === 0 && <p className="text-xs text-neutral-400">Belum ada artikel</p>}
                {posts.slice(0, 20).map((p) => (
                  <div key={p.id} className="flex items-center gap-2">
                    <input type="checkbox" id={`post-${p.id}`} readOnly />
                    <label className="flex-1 cursor-pointer truncate text-sm" onDoubleClick={() => addItem("POST", { id: p.id, title: p.title })}>{p.title}</label>
                    <button onClick={() => addItem("POST", { id: p.id, title: p.title })} className="rounded border px-2 py-0.5 text-xs">Add</button>
                 </div>
                ))}
             </div>
           </details>

            <details className="rounded border" open>
              <summary className="flex cursor-pointer select-none items-center justify-between p-3 text-xs uppercase opacity-70">
                <span>Custom Links</span>
                <span aria-hidden>▾</span>
             </summary>
              <div className="border-t p-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const url = (e.currentTarget.elements.namedItem("url") as HTMLInputElement).value;
                    const label = (e.currentTarget.elements.namedItem("label") as HTMLInputElement).value;
                    if (url && label) setEditItem({ type: "CUSTOM_LINK", title: label, url, target: "SELF", status: "ACTIVE" });
                  }}
                  className="flex flex-col gap-2 text-sm"
                >
                  <input name="url" placeholder="https://…" required className="rounded border px-2 py-1" />
                  <input name="label" placeholder="Link Text" required className="rounded border px-2 py-1" />
                  <button type="submit" className="self-start rounded bg-emerald-600 px-3 py-1 text-xs text-white hover:bg-emerald-500">
                    Add
                 </button>
               </form>
             </div>
           </details>
         </div>

          {/* Right — menu structure tree */}
          <div className="space-y-2">
            <h2 className="font-semibold">Struktur Menu: {active.name}</h2>
            <p className="text-xs text-neutral-500">Drag item ke atas item lain → menjadi sub-menu</p>
            <div className="min-h-32 overflow-y-auto rounded border bg-neutral-50 p-2">
              {roots.length === 0 ? (
                <p className="py-4 text-center text-xs text-neutral-400">Menu kosong. Tambah item dari kolom kiri</p>
              ) : (
                <TreeNode nodes={roots} level={0} />
              )}
           </div>
            <button
              onClick={saveReorder}
              className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              Simpan Urutan
           </button>
         </div>
       </div>
      )}

      {/* Edit modal */}
      {editItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveItem();
            }}
            className="w-80 rounded-lg border bg-white p-4 text-sm"
          >
            <h3 className="mb-2 font-semibold">{editItem.id ? "Edit" : "Tambah"} Item</h3>
            <label className="block text-xs">Navigation Label
              <input required value={editItem.title ?? ""} onChange={(e) => setEditItem({ ...editItem, title: e.target.value })} className="mt-0.5 w-full rounded border px-2 py-1" />
           </label>
            <label className="block text-xs">URL
              <input value={editItem.url ?? ""} onChange={(e) => setEditItem({ ...editItem, url: e.target.value })} className="mt-0.5 w-full rounded border px-2 py-1" />
           </label>
            <label className="block text-xs">Target
              <select value={editItem.target} onChange={(e) => setEditItem({ ...editItem, target: e.target.value as "SELF" | "BLANK" })} className="mt-0.5 w-full rounded border px-2 py-1">
                <option value="SELF">Same window</option>
                <option value="BLANK">New window</option>
             </select>
           </label>
            <label className="block text-xs">Status
              <select value={editItem.status} onChange={(e) => setEditItem({ ...editItem, status: e.target.value as "ACTIVE" | "INACTIVE" })} className="mt-0.5 w-full rounded border px-2 py-1">
                <option value="ACTIVE">Aktif</option>
                <option value="INACTIVE">Non-aktif</option>
             </select>
           </label>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setEditItem(null)} className="px-2 py-1 text-xs">Batal</button>
              <button type="submit" className="rounded bg-emerald-600 px-3 py-1 text-xs text-white">Simpan</button>
           </div>
         </form>
       </div>
      )}
   </div>
  );
}
