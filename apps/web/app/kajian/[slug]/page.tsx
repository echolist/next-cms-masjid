import { notFound } from "next/navigation";
import { api, formatDate } from "@/lib/api";

export const revalidate = 30;

export default async function KajianDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let kajian: any = null;
  try {
    kajian = await api(`/kajian/slug/${slug}`);
  } catch {
    kajian = null;
  }
  if (!kajian) notFound();

  const cancelled = kajian.status === "CANCELLED";

  return (
    <article>
      <h1 className="text-3xl font-bold">{kajian.title}</h1>
      <div className="mt-2 space-y-1 text-sm text-neutral-600">
        <p>🗓 {formatDate(kajian.startAt, true)}{kajian.endAt ? ` — ${formatDate(kajian.endAt, true)}` : ""}</p>
        <p>📍 {kajian.location ?? "-"}</p>
        <p>🎙 {kajian.speaker ?? "-"}</p>
      </div>
      {cancelled && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Kajian ini telah dibatalkan.</p>
      )}
      <div className="mt-6 leading-relaxed whitespace-pre-line">{kajian.description}</div>
    </article>
  );
}
