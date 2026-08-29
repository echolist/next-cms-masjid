import { PrismaClient, UserRole, PostStatus, FinanceType, KajianStatus, PrayerType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Admin123!", 10);

  // ===== Users =====
  const users = [
    { name: "Super Admin", email: "admin@masjid.local", role: UserRole.SUPER_ADMIN },
    { name: "Admin", email: "admin2@masjid.local", role: UserRole.ADMIN },
    { name: "Editor", email: "editor@masjid.local", role: UserRole.EDITOR },
    { name: "Bendahara", email: "bendahara@masjid.local", role: UserRole.TREASURER },
    { name: "Pengurus Kajian", email: "kajian@masjid.local", role: UserRole.EVENT_MANAGER },
  ];

  const createdUsers: Record<string, string> = {};
  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
      },
    });
    createdUsers[u.role] = user.id;
  }

  // ===== Categories =====
  const categories = [
    { name: "Berita Masjid", slug: "berita-masjid", description: "Berita dan informasi masjid" },
    { name: "Kajian", slug: "kajian", description: "Artikel kajian islam" },
    { name: "Fiqih", slug: "fiqih", description: "Pembahasan fiqih" },
    { name: "Akhlak", slug: "akhlak", description: "Pembahasan akhlak" },
    { name: "Pengumuman", slug: "pengumuman", description: "Pengumuman masjid" },
    { name: "Ramadhan", slug: "ramadhan", description: "Konten ramadhan" },
    { name: "Zakat", slug: "zakat", description: "Informasi zakat" },
  ];

  const categoryIds: Record<string, string> = {};
  for (const c of categories) {
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        name: c.name,
        slug: c.slug,
        description: c.description,
      },
    });
    categoryIds[c.slug] = cat.id;
  }

  // ===== Finance Categories =====
  const financeCategories = [
    { name: "Infak", type: FinanceType.INCOME },
    { name: "Sedekah", type: FinanceType.INCOME },
    { name: "Donasi", type: FinanceType.INCOME },
    { name: "Zakat", type: FinanceType.INCOME },
    { name: "Wakaf", type: FinanceType.INCOME },
    { name: "Listrik", type: FinanceType.EXPENSE },
    { name: "Air", type: FinanceType.EXPENSE },
    { name: "Operasional", type: FinanceType.EXPENSE },
    { name: "Kegiatan", type: FinanceType.EXPENSE },
    { name: "Pembangunan", type: FinanceType.EXPENSE },
  ];

  const financeCategoryIds: Record<string, string> = {};
  for (const fc of financeCategories) {
    const cat = await prisma.financeCategory.upsert({
      where: { id: `${fc.name}-${fc.type}` },
      update: {},
      create: {
        name: fc.name,
        type: fc.type,
        description: `${fc.name} (seed)`,
      },
    });
    financeCategoryIds[fc.name] = cat.id;
  }

  // ===== Sample Articles =====
  const articles = [
    {
      title: "Selamat Datang di Website Masjid",
      slug: "selamat-datang-di-website-masjid",
      excerpt: "Informasi terbaru dari masjid.",
      content: "<p>Selamat datang di website resmi masjid kami. Semoga bermanfaat.</p>",
      status: PostStatus.PUBLISHED,
      categorySlug: "berita-masjid",
      authorRole: UserRole.SUPER_ADMIN,
    },
    {
      title: "Keutamaan Shalat Berjamaah",
      slug: "keutamaan-shalat-berjamaah",
      excerpt: "Pahala shalat berjamaah 27 derajat lebih utama.",
      content: "<p>Shalat berjamaah memiliki keutamaan yang sangat besar.</p>",
      status: PostStatus.PUBLISHED,
      categorySlug: "kajian",
      authorRole: UserRole.EDITOR,
    },
    {
      title: "Hukum Zakat Fitrah",
      slug: "hukum-zakat-fitrah",
      excerpt: "Penjelasan tentang zakat fitrah.",
      content: "<p>Zakat fitrah wajib bagi setiap muslim yang mampu.</p>",
      status: PostStatus.PUBLISHED,
      categorySlug: "zakat",
      authorRole: UserRole.EDITOR,
    },
    {
      title: "Adab Menuntut Ilmu",
      slug: "adab-menuntut-ilmu",
      excerpt: "Pentingnya adab dalam menuntut ilmu.",
      content: "<p>Adab lebih utama daripada ilmu.</p>",
      status: PostStatus.DRAFT,
      categorySlug: "akhlak",
      authorRole: UserRole.EDITOR,
    },
  ];

  for (const a of articles) {
    const existing = await prisma.post.findUnique({ where: { slug: a.slug } });
    if (!existing) {
      await prisma.post.create({
        data: {
          title: a.title,
          slug: a.slug,
          excerpt: a.excerpt,
          content: a.content,
          status: a.status,
          publishedAt: a.status === PostStatus.PUBLISHED ? new Date() : null,
          authorId: createdUsers[a.authorRole],
          categoryId: categoryIds[a.categorySlug],
        },
      });
    }
  }

  // ===== Sample Kajian =====
  const now = new Date();
  const kajians = [
    {
      title: "Kajian Fiqih Ibadah",
      slug: "kajian-fiqih-ibadah",
      description: "Pembahasan fiqih ibadah sehari-hari.",
      speaker: "Ustadz Ahmad",
      location: "Masjid Utama",
      startAt: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
      status: KajianStatus.PUBLISHED,
    },
    {
      title: "Kajian Akhlak Keluarga",
      slug: "kajian-akhlak-keluarga",
      description: "Membangun keluarga sakinah.",
      speaker: "Ustadzah Fatimah",
      location: "Aula Masjid",
      startAt: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
      status: KajianStatus.PUBLISHED,
    },
    {
      title: "Kajian Ramadhan",
      slug: "kajian-ramadhan",
      description: "Persiapan menyambut ramadhan.",
      speaker: "Ustadz Abdullah",
      location: "Masjid Utama",
      startAt: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      status: KajianStatus.DRAFT,
    },
  ];

  for (const k of kajians) {
    const existing = await prisma.kajian.findUnique({ where: { slug: k.slug } });
    if (!existing) {
      await prisma.kajian.create({
        data: {
          title: k.title,
          slug: k.slug,
          description: k.description,
          speaker: k.speaker,
          location: k.location,
          startAt: k.startAt,
          status: k.status,
          createdById: createdUsers[UserRole.EVENT_MANAGER],
        },
      });
    }
  }

  // ===== Sample Prayer Schedule (7 days) =====
  const prayerTimes = {
    [PrayerType.FAJR]: "04:30",
    [PrayerType.SUNRISE]: "05:45",
    [PrayerType.DHUHR]: "12:00",
    [PrayerType.ASR]: "15:15",
    [PrayerType.MAGHRIB]: "17:55",
    [PrayerType.ISHA]: "19:05",
  };

  for (let i = 0; i < 7; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    date.setHours(0, 0, 0, 0);

    for (const [prayer, timeStr] of Object.entries(prayerTimes)) {
      const [h, m] = timeStr.split(":").map(Number);
      const time = new Date(date);
      time.setHours(h, m, 0, 0);

      await prisma.prayerSchedule.upsert({
        where: { date_prayer: { date, prayer: prayer as PrayerType } },
        update: {},
        create: {
          date,
          prayer: prayer as PrayerType,
          time,
          enabled: true,
        },
      });
    }
  }

  // ===== Sample Finance (5 income, 5 expense) =====
  const treasurerId = createdUsers[UserRole.TREASURER];

  const incomes = [
    { desc: "Infak Jumat", amount: 500000, cat: "Infak" },
    { desc: "Donasi Pembangunan", amount: 2000000, cat: "Donasi" },
    { desc: "Zakat Fitrah", amount: 1500000, cat: "Zakat" },
    { desc: "Sedekah Jariyah", amount: 750000, cat: "Sedekah" },
    { desc: "Wakaf Al-Quran", amount: 1000000, cat: "Wakaf" },
  ];

  const expenses = [
    { desc: "Tagihan Listrik", amount: 350000, cat: "Listrik" },
    { desc: "Tagihan Air", amount: 150000, cat: "Air" },
    { desc: "Kebersihan Masjid", amount: 200000, cat: "Operasional" },
    { desc: "Kegiatan Kajian", amount: 400000, cat: "Kegiatan" },
    { desc: "Renovasi Toilet", amount: 1200000, cat: "Pembangunan" },
  ];

  for (const t of incomes) {
    await prisma.financeTransaction.create({
      data: {
        transactionDate: new Date(),
        type: FinanceType.INCOME,
        amount: t.amount,
        description: t.desc,
        categoryId: financeCategoryIds[t.cat],
        createdById: treasurerId,
      },
    });
  }

  for (const t of expenses) {
    await prisma.financeTransaction.create({
      data: {
        transactionDate: new Date(),
        type: FinanceType.EXPENSE,
        amount: t.amount,
        description: t.desc,
        categoryId: financeCategoryIds[t.cat],
        createdById: treasurerId,
      },
    });
  }

  console.log("Seed completed successfully!");
  await seedSettings(prisma);
}

/** PRD-02 §50 — default settings; upsert so admin customizations are never overwritten. */
async function seedSettings(prisma: PrismaClient) {
  const defaults: Record<string, object> = {
    general: {
      siteName: "Masjid Al-Ikhlas",
      tagline: "Pusat informasi masjid",
      logoUrl: "",
      iconUrl: "",
    },
    appearance: {
      theme: "LIGHT",
      background: { type: "SOLID", color: "#FFFFFF", gradient: null, image: null },
      colors: {
        title: "#111827",
        body: "#374151",
        header: "#FFFFFF",
        footer: "#111827",
        link: "#2563EB",
        nav: { normal: "#1E293B", hover: "#10B981", active: "#10B981", mobile: "#10B981" },
      },
    },
    homepage: {
      enabled: true,
      title: "Selamat Datang di Masjid",
      description: "Pusat ibadah dan kegiatan umat.",
      image: null,
      showPrayerSchedule: true,
      alignment: "CENTER",
    },
    navigation: {
      articles: true,
      kajian: true,
      azan: true,
      finance: true,
    },
  };

  for (const [key, value] of Object.entries(defaults)) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: {}, // existing customization wins
      create: { key, value },
    });
  }
  console.log("Settings seeded (upsert, no overwrite).");
}

// ---------- Menu (PRD-navigasi-dinamis) ----------
// Seed default "Main Navigation" that mirrors the legacy SiteSetting.navigation toggles.
// Upsert so admin customizations are never overwritten (PRD §16 persistence).
async function seedMenu() {
  const nav = await getNavToggles(); // from settings row if present
  const main = await prisma.menu.upsert({
    where: { slug: "main-navigation" },
    update: { name: "Main Navigation" },
    create: { name: "Main Navigation", slug: "main-navigation" },
  });

  const items = [
    { title: "Home", url: "/", sortOrder: 0 },
    { title: "Artikel", url: "/blog", sortOrder: 1, enabled: nav.articles },
    { title: "Kajian", url: "/kajian", sortOrder: 2, enabled: nav.kajian },
    { title: "Jadwal Azan", url: "/jadwal-azan", sortOrder: 3, enabled: nav.azan },
    { title: "Keuangan", url: "/keuangan", sortOrder: 4, enabled: nav.finance },
  ];

  for (const it of items) {
    const enabled = it.enabled ?? true;
    await prisma.menuItem.upsert({
      where: { id: `${main.id}-${it.title}` },
      update: {},
      create: {
        id: `${main.id}-${it.title}`,
        menuId: main.id,
        parentId: null,
        type: "CUSTOM_LINK",
        title: it.title,
        url: it.url,
        sortOrder: it.sortOrder,
        status: enabled ? "ACTIVE" : "INACTIVE",
      },
    });
  }
  console.log("Menu seeded (main-navigation).");
}

async function getNavToggles(): Promise<{ articles?: boolean; kajian?: boolean; azan?: boolean; finance?: boolean }> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: "navigation" } });
    return (row?.value as any)?.navigation ?? (row?.value as any) ?? {};
  } catch {
    return {};
  }
}

main()
  .then(seedMenu)
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });