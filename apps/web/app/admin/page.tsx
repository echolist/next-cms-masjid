import { api, formatRupiah } from "@/lib/api";

export const dynamic = "force-dynamic";

const PRAYER_LABEL: Record<string, string> = {
  FAJR: "Subuh", SUNRISE: "Terbit", DHUHR: "Dzuhur", ASR: "Ashar", MAGHRIB: "Maghrib", ISHA: "Isya",
};

function Card({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-sm text-neutral-500">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
      {sub && <div className="text-xs text-neutral-400">{sub}</div>}
    </div>
  );
}

export default async function AdminDashboardPage() {
  let d: any;
  try {
    d = await api("/dashboard");
  } catch {
    return <p className="text-red-600">Gagal memuat dashboard.</p>;
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-500">CMS</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card label="Total Artikel" value={d.cms.totalPosts} />
          <Card label="Published" value={d.cms.publishedPosts} />
          <Card label="Draft" value={d.cms.draftPosts} />
          <Card label="Kategori" value={d.cms.totalCategories} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-500">Keuangan Bulan Ini</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card label="Pemasukan" value={formatRupiah(d.finance.incomeThisMonth)} />
          <Card label="Pengeluaran" value={formatRupiah(d.finance.expenseThisMonth)} />
          <Card label="Saldo (semua)" value={formatRupiah(d.finance.balanceAllTime)} />
        </div>
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-500">Kajian</h2>
          <div className="grid grid-cols-2 gap-4">
            <Card label="Upcoming" value={d.kajian.upcomingKajian} />
            <Card label="Bulan ini" value={d.kajian.kajianThisMonth} />
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-500">Azan Hari Ini</h2>
          {d.azan.todayPrayers.length === 0 ? (
            <p className="text-sm text-neutral-500">Belum ada jadwal hari ini.</p>
          ) : (
            <>
              {d.azan.nextPrayer && (
                <p className="mb-2 text-sm">
                  Berikutnya: <strong>{PRAYER_LABEL[d.azan.nextPrayer.prayer]}</strong> pukul{" "}
                  {new Date(d.azan.nextPrayer.time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                </p>
              )}
              <ul className="flex flex-wrap gap-2 text-xs">
                {d.azan.todayPrayers.map((p: any) => (
                  <li key={p.id} className={`rounded border px-2 py-1 ${p.enabled ? "" : "opacity-40"}`}>
                    {PRAYER_LABEL[p.prayer]}{" "}
                    {new Date(p.time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
