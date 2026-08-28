import Link from "next/link";
import { api, formatRupiah, formatDate } from "@/lib/api";
import { getSiteSettings, luminance } from "@/lib/settings";

export const revalidate = 30;

const PRAYER_LABEL: Record<string, string> = {
  FAJR: "Subuh", SUNRISE: "Terbit", DHUHR: "Dzuhur", ASR: "Ashar", MAGHRIB: "Maghrib", ISHA: "Isya",
};
// Hero prayer schedule shows azan prayers only — no sunrise (PRD-02 §34)
const HERO_PRAYERS = ["FAJR", "DHUHR", "ASR", "MAGHRIB", "ISHA"];

function timeOnly(dt: string) {
  return new Date(dt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export default async function HomePage() {
  const settings = await getSiteSettings();
  const { navigation, homepage, appearance } = settings;
  const nav = navigation;

  const needs = {
    posts: nav.articles,
    kajian: nav.kajian,
    prayers: true, // hero + widget
    finance: nav.finance,
  };

  const [posts, kajians, prayers, summary] = await Promise.all([
    needs.posts ? api<any[]>("/posts?limit=4").catch(() => []) : Promise.resolve([]),
    needs.kajian ? api<any[]>("/kajian/upcoming?limit=3").catch(() => []) : Promise.resolve([]),
    api<any[]>("/azan/today").catch(() => []),
    needs.finance ? api<any>("/finance/summary").catch(() => null) : Promise.resolve(null),
  ]);

  const todayPrayers = prayers.filter((p) => p.enabled);
  const nextPrayer = todayPrayers.find((p) => new Date(p.time) > new Date());
  const heroPrayerRows = HERO_PRAYERS.map((k) => ({ label: PRAYER_LABEL[k], row: todayPrayers.find((p) => p.prayer === k) })).filter((r) => r.row);

  const alignClass =
    homepage.alignment === "LEFT" ? "items-start text-left" : homepage.alignment === "RIGHT" ? "items-end text-right" : "items-center text-center";

  // Hero overlay tint — pakai warna dari Site Settings (PRD §70 no hardcoded color).
  // Image (homepage.image) ditaruh sebagai layer BACKGROUND, lalu ditimpa overlay warna => gambar samar di balik warna.
  const bg = appearance.background ?? { type: "SOLID", color: "#10B981", gradient: null, image: null };
  let heroOverlay = `rgba(16,185,129,0.92)`;
  if (bg.type === "GRADIENT" && bg.gradient) {
    heroOverlay = `linear-gradient(${[["TO_RIGHT","90deg"],["TO_LEFT","270deg"],["TO_BOTTOM","180deg"],["TO_TOP","0deg"],["DIAGONAL","135deg"]].find(([d]) => d === bg.gradient!.direction)?.[1] ?? "180deg"}, ${bg.gradient.from}E8, ${bg.gradient.to}E8)`;
  } else if (bg.color) {
    heroOverlay = `${bg.color}E6`; // ~90% alpha hex
  }
  // text color kontras ke overlay base color
  const tintBase = bg.type === "GRADIENT" && bg.gradient ? bg.gradient.from : bg.color || "#10B981";
  const heroText = luminance(tintBase) > 0.55 ? "#1F2937" : "#F9FAFB";
  const heroSub = luminance(tintBase) > 0.55 ? "#374151" : "#D1FAE5";

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* ===== Hero (PRD-02 §28-36) — image sebagai bg, warna overlay di atasnya ===== */}
      {homepage.enabled && (
        <section className={`relative flex flex-col gap-3 overflow-hidden rounded-2xl p-6 text-white sm:p-10 ${alignClass}`}>
          {/* Layer 0 — background image (siluet) */}
          {homepage.image ? (
            <>
              <div
                aria-hidden
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${homepage.image})` }}
              />
              {/* Layer 1 — tint warna di ATAS image */}
              <div aria-hidden className="absolute inset-0" style={{ background: heroOverlay }} />
            </>
          ) : (
            <div aria-hidden className="absolute inset-0" style={{ background: heroOverlay }} />
          )}
          {/* Layer 2 — konten di atas */}
          <div className={`relative flex flex-col gap-3 ${alignClass.includes("center") ? "mx-auto" : ""}`} style={{ color: heroText }}>
            <h1 className="text-2xl font-bold sm:text-4xl">{homepage.title}</h1>
            {homepage.description && (
              <p className="max-w-xl text-sm sm:text-base" style={{ color: heroSub }}>{homepage.description}</p>
            )}
            {homepage.showPrayerSchedule && heroPrayerRows.length > 0 && (
              <div className={`mt-3 grid grid-cols-3 gap-2 rounded-xl p-3 sm:grid-cols-5 sm:p-4`} style={{ background: "rgba(255,255,255,0.12)" }}>
                {heroPrayerRows.map(({ label, row }) => (
                  <div key={label} className="text-center">
                    <div className="text-[11px] uppercase tracking-wide opacity-80 sm:text-xs">{label}</div>
                    <div className="text-base font-semibold sm:text-lg">{timeOnly(row!.time)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Next-prayer strip (azan module visible even if hero off) */}
      {nav.azan && nextPrayer && (
        <p className="inline-block rounded-lg border px-3 py-1.5 text-xs sm:px-4 sm:text-sm">
          Shalat berikutnya: <strong>{PRAYER_LABEL[nextPrayer.prayer]}</strong> pukul {timeOnly(nextPrayer.time)}
        </p>
      )}

      {/* Prayer grid */}
      {nav.azan && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Jadwal Shalat Hari Ini</h2>
          {todayPrayers.length === 0 ? (
            <p className="opacity-60">Belum ada jadwal.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {todayPrayers.map((p) => (
                <div key={p.id} className="rounded-lg border p-2 text-center sm:p-3">
                  <div className="text-[11px] uppercase opacity-60 sm:text-xs">{PRAYER_LABEL[p.prayer]}</div>
                  <div className="text-base font-semibold sm:text-lg">{timeOnly(p.time)}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid gap-10 md:grid-cols-3">
        {/* Latest articles */}
        {nav.articles && (
          <section className="md:col-span-2">
            <h2 className="mb-3 text-xl font-bold">Artikel Terbaru</h2>
            {posts.length === 0 ? (
              <p className="opacity-60">Belum ada artikel.</p>
            ) : (
              <ul className="space-y-3">
                {posts.map((post) => (
                  <li key={post.id} className="rounded-lg border p-4 hover:bg-neutral-50 dark:hover:bg-white/5">
                    <Link href={`/blog/${post.slug}`}>
                      <span className="text-xs font-medium text-[color:var(--site-link)]">{post.category?.name}</span>
                      <h3 className="font-semibold">{post.title}</h3>
                      <p className="line-clamp-2 text-sm opacity-70">{post.excerpt}</p>
                      <span className="text-xs opacity-50">{formatDate(post.publishedAt ?? post.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/blog" className="mt-3 inline-block text-sm hover:underline">
              Lihat semua artikel →
            </Link>
          </section>
        )}

        {/* Sidebar */}
        <aside className={`space-y-8 ${!nav.articles ? "md:col-span-3" : ""}`}>
          {nav.kajian && (
            <section>
              <h2 className="mb-3 text-xl font-bold">Kajian Terdekat</h2>
              {kajians.length === 0 ? (
                <p className="opacity-60">Belum ada kajian.</p>
              ) : (
                <ul className="space-y-3">
                  {kajians.map((k) => (
                    <li key={k.id} className="rounded-lg border p-3">
                      <Link href={`/kajian/${k.slug}`}>
                        <h3 className="text-sm font-semibold">{k.title}</h3>
                        <p className="text-xs opacity-60">
                          🗓 {formatDate(k.startAt, true)} · 📍 {k.location}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {nav.finance && summary && (
            <section>
              <h2 className="mb-3 text-xl font-bold">Keuangan</h2>
              <dl className="space-y-1 rounded-lg border p-4 text-sm">
                <div className="flex justify-between"><dt>Pemasukan</dt><dd className="font-medium text-green-700">{formatRupiah(summary.totalIncome)}</dd></div>
                <div className="flex justify-between"><dt>Pengeluaran</dt><dd className="font-medium text-red-600">{formatRupiah(summary.totalExpense)}</dd></div>
                <div className="flex justify-between border-t pt-1"><dt>Saldo</dt><dd className="font-bold">{formatRupiah(summary.balance)}</dd></div>
                <Link href="/keuangan" className="mt-2 inline-block text-xs hover:underline">Detail laporan →</Link>
              </dl>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
