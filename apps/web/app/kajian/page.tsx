import Link from "next/link";
import { notFound } from "next/navigation";
import { api, formatDate } from "@/lib/api";
import { getSiteSettings } from "@/lib/settings";

export const revalidate = 30;
export const metadata = { title: "Jadwal Kajian" };

const STATUS_BADGE: Record<string, string> = {
  PUBLISHED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-700",
  COMPLETED: "bg-neutral-100 text-neutral-600",
};

export default async function KajianPage() {
  // PRD-02 §39/40 — hidden menu => 404
  const { navigation } = await getSiteSettings();
  if (!navigation.kajian) notFound();

  let kajians: any[] = [];
  try {
    kajians = await api("/kajian?limit=50");
  } catch {
    return <p className="text-red-600">Gagal memuat kajian.</p>;
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Jadwal Kajian</h1>
      {kajians.length === 0 ? (
        <p className="text-neutral-500">Belum ada kajian yang dipublikasikan.</p>
      ) : (
        <ul className="space-y-3">
          {kajians.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-4">
              <div>
                <Link href={`/kajian/${k.slug}`} className="font-semibold hover:text-emerald-700">
                  {k.title}
                </Link>
                <p className="text-sm text-neutral-500">
                  🗓 {formatDate(k.startAt, true)} · 📍 {k.location ?? "-"} · 🎙 {k.speaker ?? "-"}
                </p>
              </div>
              <span className={`rounded-full px-2 py-1 text-xs font-medium ${STATUS_BADGE[k.status] ?? ""}`}>
                {k.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
