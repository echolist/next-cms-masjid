"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isLoggedIn } from "@/lib/auth";

/**
 * Client-side session guard untuk halaman admin.
 * Redirect ke /admin/login jika tidak ada token valid (atau token expired).
 */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  // mulai dari "checking" agar halaman admin tidak flash sebelum cek token
  const [state, setState] = useState<"checking" | "ok" | "guest">("checking");

  useEffect(() => {
    if (pathname === "/admin/login") return;
    setState(isLoggedIn() ? "ok" : "guest");
  }, [pathname]);

  useEffect(() => {
    if (state === "guest" && pathname !== "/admin/login") {
      router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [state, pathname, router]);

  if (pathname === "/admin/login") return <>{children}</>;
  if (state !== "ok") {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent" aria-label="Memeriksa sesi..." />
      </div>
    );
  }
  return <>{children}</>;
}
