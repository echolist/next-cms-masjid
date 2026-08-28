import { api } from "@/lib/api";
import { getSiteSettings } from "@/lib/settings";
import { notFound } from "next/navigation";
import AzanAccordion, { type UpcomingDay } from "./AzanAccordion";

export const revalidate = 60;
export const metadata = { title: "Jadwal Azan" };

/** Public 30-day schedule (PRD-02 §6-8) — one range query via /azan/upcoming. */
export default async function JadwalAzanPage() {
  // PRD-02 §39/40 — hidden menu => 404
  const { navigation } = await getSiteSettings();
  if (!navigation.azan) notFound();

  let data: { from: string; to: string; items: UpcomingDay[] };
  try {
    data = await api("/azan/upcoming?days=30", { next: { revalidate: 60 } });
  } catch {
    return <p className="text-red-600">Gagal memuat jadwal azan.</p>;
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Jadwal Azan</h1>
      <p className="text-sm opacity-60">
        Periode: {data.from} s/d {data.to}
      </p>
      <AzanAccordion days={data.items} />
    </div>
  );
}
