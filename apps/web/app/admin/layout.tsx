import Link from "next/link";
import AuthGuard from "./AuthGuard";

const MENU = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/posts", label: "Posts" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/menus", label: "Menus" },
  { href: "/admin/kajian", label: "Kajian" },
  { href: "/admin/azan", label: "Jadwal Azan" },
  { href: "/admin/finance", label: "Keuangan" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[60vh] flex-col gap-6 md:flex-row">
      <aside className="md:w-48 md:shrink-0 md:border-r md:pr-4">
        <nav className="flex gap-1 overflow-x-auto pb-2 text-sm md:flex-col md:overflow-visible md:pb-0">
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} className="block whitespace-nowrap rounded px-3 py-2 hover:bg-emerald-50 hover:text-emerald-800">
              {m.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <AuthGuard>{children}</AuthGuard>
      </div>
    </div>
  );
}
