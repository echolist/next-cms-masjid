"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isLoggedIn, logout } from "@/lib/auth";

/** Link Admin di header publik: berubah jadi Logout jika sudah login. */
export default function AdminLink() {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(isLoggedIn());
  }, []);

  if (!loggedIn) {
    return (
      <Link href="/admin" className="rounded bg-emerald-600 px-2 py-1 hover:bg-emerald-500">
        Admin
      </Link>
    );
  }
  return (
    <button
      onClick={() => {
        logout();
        window.location.href = "/";
      }}
      className="rounded bg-emerald-600 px-2 py-1 hover:bg-emerald-500"
    >
      Keluar
    </button>
  );
}
