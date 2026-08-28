# PRD — CMS Blog & Manajemen Masjid

**Versi:** 1.0
**Tanggal:** 25 Agustus 2026
**Status:** Draft untuk Development
**Target Platform:** Web
**Frontend:** Next.js + TypeScript
**Backend:** Node.js + TypeScript REST API
**Database:** PostgreSQL
**ORM:** Prisma ORM
**Architecture:** Frontend & Backend separated
**Repository:** Monorepo

---

# 1. Ringkasan Produk

Aplikasi ini merupakan platform digital untuk mengelola:

1. Website/blog masjid.
2. Artikel dan kategori konten.
3. Manajemen pengguna/admin.
4. Pengingat waktu azan.
5. Laporan keuangan masjid.
6. Jadwal kajian dan kegiatan masjid.

Sistem memiliki dua sisi utama:

### Public Website

Digunakan jamaah/pengunjung untuk:

* Membaca artikel.
* Melihat kategori artikel.
* Melihat jadwal kajian.
* Melihat informasi waktu azan.
* Melihat informasi keuangan yang dipublikasikan.
* Mendapatkan informasi kegiatan masjid.

### Admin CMS

Digunakan pengurus/admin untuk:

* Mengelola artikel.
* Mengelola kategori.
* Mengelola pengguna.
* Mengelola jadwal azan/reminder.
* Mengelola transaksi keuangan.
* Mengelola laporan keuangan.
* Mengelola jadwal kajian.

---

# 2. Tujuan Produk

## 2.1 Tujuan Utama

Membangun satu sistem terintegrasi untuk kebutuhan publikasi informasi dan administrasi digital masjid.

## 2.2 Business Goals

* Mengurangi pengelolaan data secara manual.
* Memudahkan pengurus membuat dan mengelola artikel.
* Meningkatkan transparansi keuangan masjid.
* Memudahkan jamaah mendapatkan jadwal kajian.
* Memberikan pengingat waktu azan.
* Menyediakan dashboard administrasi terpusat.
* Memiliki API yang dapat digunakan aplikasi lain di masa depan.

---

# 3. Target User

## 3.1 Super Admin

Memiliki akses penuh terhadap seluruh sistem.

Hak akses:

* Manage users.
* Manage roles.
* Manage categories.
* Manage articles.
* Manage azan.
* Manage finance.
* Manage kajian.
* Manage system settings.

## 3.2 Admin Konten

Fokus pada CMS.

Hak akses:

* Create article.
* Edit article.
* Delete article.
* Publish article.
* Manage category.
* Upload media.

## 3.3 Bendahara

Fokus pada keuangan.

Hak akses:

* Input pemasukan.
* Input pengeluaran.
* Edit transaksi.
* Membuat laporan.
* Export laporan.
* Publish laporan keuangan.

## 3.4 Pengurus Kajian

Fokus pada agenda/kegiatan.

Hak akses:

* Create kajian.
* Edit kajian.
* Delete kajian.
* Publish kajian.

## 3.5 Jamaah/Public

Tidak membutuhkan login.

Hak akses:

* Membaca artikel.
* Melihat jadwal kajian.
* Melihat jadwal azan.
* Melihat laporan keuangan yang dipublikasikan.

---

# 4. Arsitektur Sistem

Arsitektur yang direkomendasikan:

```text
                    INTERNET
                       |
                       |
                +-------------+
                |   CDN /     |
                |   Reverse   |
                |    Proxy    |
                +------+------+
                       |
          +------------+------------+
          |                         |
          v                         v
+-------------------+      +-------------------+
|    FRONTEND       |      |      BACKEND      |
|    Next.js        |      | Node.js/TS        |
|    TypeScript     |      | REST API          |
|    App Router     |      |                   |
+---------+---------+      +---------+---------+
          |                          |
          | HTTPS / REST             |
          +------------+-------------+
                       |
                       v
                +-------------+
                |   Prisma    |
                |    ORM      |
                +------+------+
                       |
                       v
                +-------------+
                | PostgreSQL  |
                +-------------+
```

Frontend dan backend **tidak mengakses database secara langsung**.

```text
Frontend
   |
   | HTTP/HTTPS
   v
Backend API
   |
   v
Prisma
   |
   v
PostgreSQL
```

---

# 5. Struktur Repository

Direkomendasikan menggunakan monorepo:

```text
masjid-cms/
│
├── apps/
│   │
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── types/
│   │   ├── public/
│   │   └── package.json
│   │
│   └── api/
│       ├── src/
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── users/
│       │   │   ├── categories/
│       │   │   ├── posts/
│       │   │   ├── azan/
│       │   │   ├── finance/
│       │   │   └── kajian/
│       │   │
│       │   ├── middleware/
│       │   ├── config/
│       │   ├── utils/
│       │   └── app.ts
│       │
│       └── package.json
│
├── packages/
│   ├── database/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── seed.ts
│   │   │   └── migrations/
│   │   └── package.json
│   │
│   ├── types/
│   ├── validation/
│   └── config/
│
├── docker/
│   └── docker-compose.yml
│
├── .env.example
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

---

# 6. Technology Stack

## Frontend

* Next.js latest stable
* TypeScript
* React
* App Router
* Tailwind CSS
* React Hook Form
* Zod
* TanStack Query
* Rich Text Editor
* Axios/fetch
* ESLint
* Prettier

Next.js menyediakan dukungan TypeScript secara native.

## Backend

* Node.js LTS
* TypeScript
* REST API
* Zod
* JWT
* bcrypt/argon2
* Prisma ORM
* PostgreSQL

## Database

PostgreSQL.

Prisma mendukung PostgreSQL dan menyediakan workflow migration serta seeding.

## Infrastructure

Development:

```text
Docker
PostgreSQL
Node.js
pnpm
```

Production:

```text
Frontend -> Vercel / Cloudflare / VPS
Backend  -> VPS / Railway / Render / Cloud Run
Database -> PostgreSQL managed
Storage  -> S3-compatible storage
```

---

# 7. Modul Sistem

Sistem terdiri dari:

```text
1. Authentication & Authorization
2. Dashboard
3. Categories
4. Posts / Articles
5. Users
6. Azan Reminder
7. Finance
8. Kajian
9. Media
10. Settings
11. Audit Log
```

---

# 8. Authentication & Authorization

## 8.1 Login

Admin login menggunakan:

```text
email
password
```

Flow:

```text
POST /api/v1/auth/login

        |
        v
Validate credentials
        |
        v
Generate access token
        |
        v
Return authenticated user
```

## 8.2 Endpoint

```text
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh
GET    /api/v1/auth/me
```

## 8.3 Role

```text
SUPER_ADMIN
ADMIN
EDITOR
TREASURER
EVENT_MANAGER
```

Role-based access control harus diterapkan pada backend.

Frontend hanya menyembunyikan UI.

**Security authorization tetap wajib dilakukan backend.**

---

# 9. Modul Category

## Tujuan

Mengelompokkan artikel.

Contoh:

```text
Kajian
Fiqih
Akhlak
Berita Masjid
Ramadhan
Zakat
Wakaf
Pengumuman
```

## Fields

```text
id
name
slug
description
status
createdAt
updatedAt
```

## Features

* Create category.
* Edit category.
* Delete category.
* Search.
* Filter.
* Slug generation.
* Prevent duplicate slug.

## API

```text
GET    /api/v1/categories
GET    /api/v1/categories/:id
POST   /api/v1/categories
PATCH  /api/v1/categories/:id
DELETE /api/v1/categories/:id
```

---

# 10. Modul Article / Blog

## Tujuan

Mengelola seluruh konten artikel.

## Article Fields

```text
id
title
slug
excerpt
content
coverImage
status
publishedAt
authorId
categoryId
createdAt
updatedAt
```

## Status

```text
DRAFT
PUBLISHED
ARCHIVED
```

## Features

* Create article.
* Edit article.
* Delete article.
* Save draft.
* Publish article.
* Archive article.
* Preview article.
* Search article.
* Filter category.
* Filter status.
* Pagination.
* SEO metadata.
* Featured article.

## SEO

Tambahkan:

```text
metaTitle
metaDescription
ogImage
canonicalUrl
```

## API

```text
GET    /api/v1/posts
GET    /api/v1/posts/:id
GET    /api/v1/posts/slug/:slug
POST   /api/v1/posts
PATCH  /api/v1/posts/:id
DELETE /api/v1/posts/:id
POST   /api/v1/posts/:id/publish
POST   /api/v1/posts/:id/archive
```

---

# 11. Modul Users

## Fields

```text
id
name
email
passwordHash
avatar
role
status
lastLoginAt
createdAt
updatedAt
```

## Status

```text
ACTIVE
INACTIVE
SUSPENDED
```

## Features

* Create user.
* Edit user.
* Reset password.
* Change role.
* Activate/deactivate user.
* Search.
* Filter role.

## API

```text
GET    /api/v1/users
GET    /api/v1/users/:id
POST   /api/v1/users
PATCH  /api/v1/users/:id
DELETE /api/v1/users/:id
POST   /api/v1/users/:id/reset-password
```

---

# 12. Modul Azan Reminder

Modul ini digunakan untuk menampilkan jadwal azan dan reminder kepada jamaah.

## Data

```text
date
fajr
sunrise
dhuhr
asr
maghrib
isha
```

Namun desain database sebaiknya dibuat lebih fleksibel dengan tabel `prayer_schedules`.

## Prayer

```text
FAJR
SUNRISE
DHUHR
ASR
MAGHRIB
ISHA
```

## Fields

```text
id
date
prayer
time
enabled
createdAt
updatedAt
```

## Reminder

```text
id
prayerScheduleId
minutesBefore
enabled
```

Contoh:

```text
Maghrib
18:02
Reminder: 10 menit sebelum
```

## Features

* Input jadwal.
* Import jadwal.
* Edit jadwal.
* Enable/disable reminder.
* Configure reminder minutes.
* Calendar view.
* Daily view.
* Monthly view.

## API

```text
GET    /api/v1/azan
GET    /api/v1/azan/:date
POST   /api/v1/azan
PATCH  /api/v1/azan/:id
DELETE /api/v1/azan/:id
GET    /api/v1/azan/today
GET    /api/v1/azan/month
```

---

# 13. Modul Laporan Keuangan

Modul ini merupakan salah satu modul utama.

## Konsep

Semua transaksi disimpan sebagai ledger.

Jenis:

```text
INCOME
EXPENSE
```

## Fields Transaction

```text
id
transactionDate
type
category
description
amount
referenceNumber
attachment
createdBy
createdAt
updatedAt
```

## Finance Categories

Contoh pemasukan:

```text
Infak
Sedekah
Donasi
Zakat
Wakaf
Kotak Amal
```

Contoh pengeluaran:

```text
Listrik
Air
Kebersihan
Operasional
Honor
Pembangunan
Kegiatan
```

## Features

* Create transaction.
* Edit transaction.
* Delete transaction.
* Upload receipt.
* Filter tanggal.
* Filter jenis.
* Filter kategori.
* Search.
* Monthly report.
* Yearly report.
* Export CSV.
* Export PDF.
* Publish financial report.

## Dashboard Finance

Menampilkan:

```text
Total Pemasukan
Total Pengeluaran
Saldo
Jumlah Transaksi
```

Formula:

```text
Saldo =
Total Pemasukan - Total Pengeluaran
```

## API

```text
GET    /api/v1/finance/transactions
GET    /api/v1/finance/transactions/:id
POST   /api/v1/finance/transactions
PATCH  /api/v1/finance/transactions/:id
DELETE /api/v1/finance/transactions/:id

GET    /api/v1/finance/summary
GET    /api/v1/finance/report/monthly
GET    /api/v1/finance/report/yearly
GET    /api/v1/finance/export/csv
GET    /api/v1/finance/export/pdf
```

---

# 14. Modul Jadwal Kajian

## Tujuan

Mengelola kajian dan kegiatan masjid.

## Fields

```text
id
title
slug
description
speaker
location
startAt
endAt
coverImage
status
createdBy
createdAt
updatedAt
```

## Status

```text
DRAFT
PUBLISHED
CANCELLED
COMPLETED
```

## Features

* Create kajian.
* Edit kajian.
* Delete kajian.
* Publish.
* Cancel.
* Calendar.
* Upcoming kajian.
* Search.
* Filter date.
* Filter status.

## API

```text
GET    /api/v1/kajian
GET    /api/v1/kajian/:id
GET    /api/v1/kajian/slug/:slug
POST   /api/v1/kajian
PATCH  /api/v1/kajian/:id
DELETE /api/v1/kajian/:id
POST   /api/v1/kajian/:id/publish
POST   /api/v1/kajian/:id/cancel
```

---

# 15. Dashboard Admin

Dashboard harus menampilkan informasi ringkas.

## CMS

```text
Total Articles
Published Articles
Draft Articles
Total Categories
```

## Finance

```text
Income This Month
Expense This Month
Current Balance
```

## Kajian

```text
Upcoming Kajian
Kajian This Month
```

## Azan

```text
Today's Prayer Schedule
Next Prayer
```

---

# 16. Public Website

## Homepage

Komponen:

```text
Header
Hero
Prayer Time
Latest Articles
Featured Articles
Upcoming Kajian
Financial Summary
Footer
```

## Article

Route:

```text
/blog
/blog/[slug]
```

## Category

```text
/category/[slug]
```

## Kajian

```text
/kajian
/kajian/[slug]
```

## Keuangan

```text
/keuangan
```

## Jadwal Azan

```text
/jadwal-azan
```

---

# 17. Database Design

Database utama:

```text
PostgreSQL
```

Relasi utama:

```text
User
 |
 +---- Post
 |
 +---- FinanceTransaction
 |
 +---- Kajian
 |
 +---- AuditLog


Category
 |
 +---- Post


PrayerSchedule
 |
 +---- PrayerReminder
```

---

# 18. Prisma Schema — Initial Design

Contoh schema awal:

```prisma
enum UserRole {
  SUPER_ADMIN
  ADMIN
  EDITOR
  TREASURER
  EVENT_MANAGER
}

enum UserStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
}

enum PostStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

enum FinanceType {
  INCOME
  EXPENSE
}

enum KajianStatus {
  DRAFT
  PUBLISHED
  CANCELLED
  COMPLETED
}

enum PrayerType {
  FAJR
  SUNRISE
  DHUHR
  ASR
  MAGHRIB
  ISHA
}

model User {
  id            String   @id @default(uuid())
  name          String
  email         String   @unique
  passwordHash  String
  avatar        String?
  role          UserRole @default(ADMIN)
  status        UserStatus @default(ACTIVE)
  lastLoginAt   DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  posts         Post[]
  transactions  FinanceTransaction[]
  kajians       Kajian[]
  auditLogs     AuditLog[]

  @@index([email])
  @@index([role])
}

model Category {
  id          String   @id @default(uuid())
  name        String
  slug        String   @unique
  description String?
  status      Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  posts       Post[]

  @@index([slug])
}

model Post {
  id              String     @id @default(uuid())
  title           String
  slug            String     @unique
  excerpt         String?
  content         String
  coverImage      String?
  metaTitle       String?
  metaDescription String?
  ogImage         String?
  canonicalUrl    String?
  status          PostStatus @default(DRAFT)
  publishedAt     DateTime?

  authorId        String
  categoryId      String

  author          User       @relation(fields: [authorId], references: [id])
  category        Category   @relation(fields: [categoryId], references: [id])

  createdAt       DateTime   @default(now())
  updatedAt       DateTime   @updatedAt

  @@index([authorId])
  @@index([categoryId])
  @@index([status])
  @@index([publishedAt])
}

model PrayerSchedule {
  id        String     @id @default(uuid())
  date      DateTime
  prayer    PrayerType
  time      DateTime
  enabled   Boolean    @default(true)

  reminders PrayerReminder[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([date, prayer])
  @@index([date])
}

model PrayerReminder {
  id               String          @id @default(uuid())
  prayerScheduleId String
  minutesBefore    Int             @default(10)
  enabled          Boolean         @default(true)

  prayerSchedule   PrayerSchedule  @relation(
    fields: [prayerScheduleId],
    references: [id],
    onDelete: Cascade
  )

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([prayerScheduleId])
}

model FinanceCategory {
  id          String              @id @default(uuid())
  name        String
  type        FinanceType
  description String?
  active      Boolean             @default(true)

  transactions FinanceTransaction[]

  createdAt   DateTime            @default(now())
  updatedAt   DateTime            @updatedAt

  @@index([type])
}

model FinanceTransaction {
  id              String          @id @default(uuid())
  transactionDate DateTime
  type            FinanceType
  amount          Decimal         @db.Decimal(18, 2)
  description     String
  referenceNumber String?
  attachment      String?

  categoryId      String
  createdById     String

  category        FinanceCategory @relation(
    fields: [categoryId],
    references: [id]
  )

  createdBy       User            @relation(
    fields: [createdById],
    references: [id]
  )

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([transactionDate])
  @@index([type])
  @@index([categoryId])
  @@index([createdById])
}

model Kajian {
  id          String        @id @default(uuid())
  title       String
  slug        String        @unique
  description String?
  speaker     String?
  location    String?
  startAt     DateTime
  endAt       DateTime?
  coverImage  String?
  status      KajianStatus  @default(DRAFT)

  createdById String
  createdBy   User          @relation(
    fields: [createdById],
    references: [id]
  )

  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  @@index([startAt])
  @@index([status])
}

model AuditLog {
  id         String   @id @default(uuid())
  userId     String?
  action     String
  entity     String
  entityId   String?
  metadata   Json?
  ipAddress  String?
  userAgent  String?
  createdAt  DateTime @default(now())

  user       User?    @relation(
    fields: [userId],
    references: [id]
  )

  @@index([userId])
  @@index([entity])
  @@index([entityId])
  @@index([createdAt])
}
```

---

# 19. Seed Database

Seed harus membuat:

### Users

```text
Super Admin
Admin
Editor
Treasurer
Event Manager
```

### Categories

```text
Berita Masjid
Kajian
Fiqih
Akhlak
Pengumuman
Ramadhan
Zakat
```

### Finance Categories

```text
Infak
Sedekah
Donasi
Zakat
Wakaf
Listrik
Air
Operasional
Kegiatan
Pembangunan
```

### Sample Articles

Minimal:

```text
3-5 articles
```

### Sample Kajian

Minimal:

```text
3 kajian
```

### Sample Prayer Schedule

Minimal:

```text
7 hari
```

### Sample Finance

Minimal:

```text
5 pemasukan
5 pengeluaran
```

---

# 20. Seed Command

Konfigurasi Prisma:

```text
prisma/
├── schema.prisma
├── seed.ts
└── migrations/
```

`prisma.config.ts` diarahkan ke:

```text
tsx prisma/seed.ts
```

Kemudian:

```bash
npx prisma migrate dev
npx prisma db seed
```

Prisma memang menyediakan `prisma db seed` sebagai command resmi untuk menjalankan initial/test data seed.

Untuk environment baru:

```bash
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

---

# 21. Contoh Seed Data

Konsep seed:

```typescript
async function main() {
  const admin = await prisma.user.upsert({
    where: {
      email: "admin@masjid.local",
    },
    update: {},
    create: {
      name: "Super Admin",
      email: "admin@masjid.local",
      passwordHash: await hash("Admin123!"),
      role: "SUPER_ADMIN",
    },
  });

  const category = await prisma.category.upsert({
    where: {
      slug: "berita-masjid",
    },
    update: {},
    create: {
      name: "Berita Masjid",
      slug: "berita-masjid",
      description: "Berita dan informasi masjid",
    },
  });

  await prisma.post.create({
    data: {
      title: "Selamat Datang di Website Masjid",
      slug: "selamat-datang-di-website-masjid",
      excerpt: "Informasi terbaru dari masjid.",
      content: "<p>Selamat datang...</p>",
      status: "PUBLISHED",
      publishedAt: new Date(),
      authorId: admin.id,
      categoryId: category.id,
    },
  });
}
```

Seed harus menggunakan `upsert` untuk data master agar dapat dijalankan berulang kali tanpa membuat duplicate data.

---

# 22. API Convention

Base URL:

```text
/api/v1
```

Response sukses:

```json
{
  "success": true,
  "data": {},
  "message": "Success"
}
```

Response error:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": {}
  }
}
```

Pagination:

```text
GET /api/v1/posts?page=1&limit=20
```

Response:

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

---

# 23. API Security

Backend wajib memiliki:

```text
JWT Authentication
Role Based Access Control
Input Validation
Rate Limiting
CORS
HTTP Security Headers
Password Hashing
Request Logging
Audit Logging
```

Password tidak boleh disimpan dalam plaintext.

```text
password
   ↓
argon2/bcrypt
   ↓
passwordHash
   ↓
PostgreSQL
```

---

# 24. Validation

Gunakan Zod untuk request validation.

Contoh:

```typescript
const createPostSchema = z.object({
  title: z.string().min(5).max(200),
  content: z.string().min(1),
  categoryId: z.string().uuid(),
  status: z.enum([
    "DRAFT",
    "PUBLISHED",
    "ARCHIVED",
  ]),
});
```

Validation dilakukan di backend meskipun frontend juga melakukan validation.

---

# 25. Media Management

CMS membutuhkan media upload.

Jenis:

```text
Article Cover
Article Content
Kajian Cover
User Avatar
Finance Attachment
```

Jangan menyimpan file binary langsung di PostgreSQL.

Gunakan object storage:

```text
S3
Cloudflare R2
MinIO
```

Database hanya menyimpan:

```text
file URL
file key
mime type
file size
```

---

# 26. SEO

Public website harus SEO-friendly.

Implementasi:

```text
Metadata API
Open Graph
Twitter Card
Canonical URL
Sitemap
Robots.txt
JSON-LD
Semantic HTML
```

Artikel harus menghasilkan:

```text
/blog/[slug]
```

dengan metadata dinamis.

---

# 27. Audit Log

Semua aktivitas penting dicatat.

Contoh:

```text
USER_LOGIN
USER_CREATED
USER_UPDATED

POST_CREATED
POST_UPDATED
POST_PUBLISHED
POST_DELETED

FINANCE_CREATED
FINANCE_UPDATED
FINANCE_DELETED

KAJIAN_CREATED
KAJIAN_PUBLISHED
KAJIAN_CANCELLED
```

Audit log minimal:

```text
user
action
entity
entityId
metadata
ipAddress
userAgent
timestamp
```

---

# 28. Non-Functional Requirements

## Performance

Target:

```text
API response p95 < 500ms
Public page < 2 seconds
```

Untuk list besar:

```text
Pagination
Database indexing
Caching
```

## Availability

Target:

```text
99.5%+
```

## Security

* HTTPS.
* Secure cookies/token.
* Password hashing.
* RBAC.
* SQL injection protection melalui ORM.
* XSS sanitization untuk rich text.
* Rate limiting.

## Scalability

Architecture harus memungkinkan:

```text
1 masjid
       ↓
multiple masjid
       ↓
multi-tenant SaaS
```

Jika nantinya ingin dikembangkan menjadi SaaS, tambahkan:

```text
Organization
Mosque
Membership
```

dan setiap entity memiliki:

```text
organizationId
```

---

# 29. Frontend Admin Routes

```text
/admin
/admin/login

/admin/dashboard

/admin/posts
/admin/posts/create
/admin/posts/[id]/edit

/admin/categories

/admin/users

/admin/azan
/admin/azan/calendar

/admin/finance
/admin/finance/transactions
/admin/finance/reports

/admin/kajian
/admin/kajian/create
/admin/kajian/[id]/edit

/admin/settings
/admin/audit-logs
```

---

# 30. Public Routes

```text
/
/blog
/blog/[slug]
/category/[slug]

/kajian
/kajian/[slug]

/jadwal-azan

/keuangan
```

---

# 31. UI Admin

Sidebar:

```text
Dashboard

CMS
 ├── Posts
 └── Categories

Masjid
 ├── Jadwal Azan
 ├── Jadwal Kajian
 └── Keuangan

Users
 └── Users

System
 ├── Audit Logs
 └── Settings
```

Dashboard menggunakan:

```text
Cards
Tables
Charts
Calendar
Forms
Modal
Toast
Pagination
Search
Filter
```

---

# 32. Finance Dashboard

Visualisasi:

```text
             KEUANGAN

┌──────────────┐ ┌──────────────┐
│ PEMASUKAN    │ │ PENGELUARAN  │
│ Rp xx.xxx    │ │ Rp xx.xxx    │
└──────────────┘ └──────────────┘

┌───────────────────────────────┐
│ SALDO                         │
│ Rp xx.xxx                     │
└───────────────────────────────┘

        Income vs Expense
              Chart
```

Filter:

```text
Hari
Minggu
Bulan
Tahun
Custom Range
```

---

# 33. Kajian Calendar

Calendar menampilkan:

```text
Senin
  19:30 Kajian Fiqih

Rabu
  19:30 Kajian Akhlak

Jumat
  18:30 Kajian Keluarga
```

Public page menampilkan:

```text
Kajian Terdekat
```

---

# 34. Azan UI

Widget utama:

```text
Jadwal Shalat Hari Ini

Subuh       04:35
Dzuhur      12:00
Ashar       15:20
Maghrib     17:55
Isya        19:05

Next:
Maghrib dalam 01:24:35
```

Reminder dapat dikonfigurasi:

```text
10 menit sebelum
5 menit sebelum
1 menit sebelum
```

---

# 35. Workflow Artikel

```text
EDITOR
  |
  v
Create Draft
  |
  v
Edit
  |
  v
Preview
  |
  v
Publish
  |
  v
PUBLIC WEBSITE
```

---

# 36. Workflow Keuangan

```text
BENDAHARA
    |
    v
Input Transaction
    |
    v
Validation
    |
    v
Database
    |
    v
Monthly Report
    |
    v
Publish
    |
    v
PUBLIC WEBSITE
```

---

# 37. Workflow Kajian

```text
EVENT_MANAGER
      |
      v
Create Kajian
      |
      v
Draft
      |
      v
Publish
      |
      v
Public
```

Jika dibatalkan:

```text
PUBLISHED
    |
    v
CANCELLED
```

---

# 38. Acceptance Criteria

## Category

* [ ] Admin dapat membuat kategori.
* [ ] Admin dapat mengubah kategori.
* [ ] Admin dapat menghapus kategori.
* [ ] Slug harus unik.
* [ ] Kategori dapat digunakan artikel.

## Article

* [ ] Admin dapat membuat artikel.
* [ ] Artikel dapat disimpan sebagai draft.
* [ ] Artikel dapat dipublish.
* [ ] Artikel memiliki slug unik.
* [ ] Artikel memiliki category.
* [ ] Public dapat membaca artikel published.
* [ ] Draft tidak tampil di public.

## User

* [ ] Admin dapat membuat user.
* [ ] Admin dapat mengubah role.
* [ ] User inactive tidak dapat login.
* [ ] Password tersimpan dalam bentuk hash.
* [ ] RBAC berjalan di backend.

## Azan

* [ ] Admin dapat memasukkan jadwal.
* [ ] Public dapat melihat jadwal.
* [ ] Sistem dapat menentukan waktu shalat berikutnya.
* [ ] Reminder dapat diaktifkan/nonaktifkan.

## Finance

* [ ] Bendahara dapat input pemasukan.
* [ ] Bendahara dapat input pengeluaran.
* [ ] Sistem menghitung saldo.
* [ ] Data dapat difilter berdasarkan tanggal.
* [ ] Laporan bulanan tersedia.
* [ ] Laporan dapat diekspor.
* [ ] Hanya laporan published yang tampil public.

## Kajian

* [ ] Admin dapat membuat kajian.
* [ ] Kajian memiliki tanggal dan waktu.
* [ ] Kajian dapat dipublish.
* [ ] Kajian dapat dibatalkan.
* [ ] Public dapat melihat kajian mendatang.

---

# 39. Database Migration Workflow

Development:

```bash
npx prisma migrate dev --name init
```

Production:

```bash
npx prisma migrate deploy
```

Generate client:

```bash
npx prisma generate
```

Seed:

```bash
npx prisma db seed
```

Prisma mendokumentasikan `db seed` sebagai command eksplisit untuk menjalankan seed script.

---

# 40. Environment Variables

Frontend:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Backend:

```env
NODE_ENV=development
PORT=4000

DATABASE_URL=postgresql://postgres:postgres@localhost:5432/masjid

JWT_SECRET=change-me
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=change-me
JWT_REFRESH_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:3000

STORAGE_ENDPOINT=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
STORAGE_BUCKET=
```

---

# 41. Docker Development

Development environment:

```text
docker-compose.yml

services:
  postgres:
    image: postgres
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: masjid
```

Run:

```bash
docker compose up -d
```

---

# 42. Development Phase

## Phase 1 — Foundation

```text
- Monorepo
- Frontend
- Backend
- PostgreSQL
- Prisma
- Docker
- Environment configuration
- Authentication
- RBAC
```

## Phase 2 — CMS

```text
- Categories
- Posts
- Media
- SEO
```

## Phase 3 — Masjid

```text
- Azan
- Reminder
- Kajian
```

## Phase 4 — Finance

```text
- Finance category
- Transactions
- Reports
- Dashboard
- Export
```

## Phase 5 — Public Website

```text
- Homepage
- Blog
- Kajian
- Azan
- Finance
```

## Phase 6 — Hardening

```text
- Security
- Audit log
- Rate limiting
- Performance
- Testing
- CI/CD
```

---

# 43. Testing Strategy

## Unit Test

Test:

```text
Finance calculation
Slug generation
Permission checking
Validation
Date calculation
Prayer calculation
```

## Integration Test

Test:

```text
API
Database
Authentication
RBAC
CRUD
```

## E2E Test

Scenario:

```text
Login
  ↓
Create Category
  ↓
Create Article
  ↓
Publish Article
  ↓
Open Public Website
  ↓
Article visible
```

Finance:

```text
Login as Treasurer
  ↓
Create Income
  ↓
Create Expense
  ↓
Open Report
  ↓
Verify Balance
```

---

# 44. Definition of Done

Sebuah modul dianggap selesai apabila:

* [ ] Database schema tersedia.
* [ ] Migration tersedia.
* [ ] Seed tersedia.
* [ ] API CRUD tersedia.
* [ ] Validation tersedia.
* [ ] Authentication/authorization tersedia.
* [ ] Admin UI tersedia.
* [ ] Public UI tersedia jika diperlukan.
* [ ] Unit test tersedia.
* [ ] Integration test tersedia.
* [ ] Error handling tersedia.
* [ ] Loading state tersedia.
* [ ] Empty state tersedia.
* [ ] Responsive.
* [ ] Documentation tersedia.

---

# 45. Prioritas MVP

Prioritas implementasi:

### P0 — Wajib

```text
Authentication
Users
Roles
Categories
Posts
Kajian
Finance
Prayer Schedule
Dashboard
PostgreSQL
Prisma
Migration
Seed
```

### P1 — Sangat penting

```text
Media upload
SEO
Audit Log
Finance export
Prayer reminder
Calendar
```

### P2 — Pengembangan berikutnya

```text
Notification
WhatsApp integration
Email notification
Push notification
Donation online
Zakat calculator
Multi-mosque
Multi-tenant
Mobile app
```

---

# 46. Future Architecture

Aplikasi sebaiknya dari awal dibuat dengan kemungkinan berkembang menjadi:

```text
                    MASJID PLATFORM
                           |
        +------------------+------------------+
        |                  |                  |
        v                  v                  v
      CMS              FINANCE            EVENTS
        |                  |                  |
      Blog              Reports            Kajian
      News              Donation            Calendar
      Media             Zakat               Events
        |
        +------------------+
                 |
                 v
              USERS
                 |
                 v
          NOTIFICATIONS
                 |
       +---------+---------+
       |                   |
     Email              WhatsApp
       |                   |
       +---------+---------+
                 |
                 v
             Mobile App
```

---

# 47. Rekomendasi Final Architecture

Stack final:

```text
Frontend
---------
Next.js Latest Stable
TypeScript
App Router
Tailwind CSS
TanStack Query
Zod


Backend
-------
Node.js LTS
TypeScript
REST API
Zod
JWT
Argon2/Bcrypt


Database
--------
PostgreSQL
Prisma ORM


Infrastructure
--------------
Docker
Object Storage
CI/CD
HTTPS


Repository
----------
pnpm workspace / monorepo
```

Struktur dependency:

```text
apps/web
    |
    +---- packages/types
    +---- packages/validation

apps/api
    |
    +---- packages/database
    +---- packages/types
    +---- packages/validation

packages/database
    |
    +---- Prisma
          |
          +---- PostgreSQL
```

Prinsip utama:

```text
Frontend
   X
   |
   |  NO DIRECT DATABASE ACCESS
   |
   v
Backend API
   |
   v
Service Layer
   |
   v
Repository / Prisma
   |
   v
PostgreSQL
```

Dengan struktur tersebut, aplikasi tetap terpisah antara frontend dan backend, tetapi shared TypeScript types/validation dapat digunakan bersama sehingga mengurangi ketidaksesuaian kontrak API.

---

# 48. Deliverables Development

Developer yang mengerjakan project ini harus menghasilkan:

```text
[ ] Git repository
[ ] Monorepo setup
[ ] Next.js frontend
[ ] Backend API
[ ] PostgreSQL setup
[ ] Prisma schema
[ ] Prisma migrations
[ ] Prisma seed
[ ] Authentication
[ ] RBAC
[ ] Category module
[ ] Article module
[ ] User module
[ ] Azan module
[ ] Finance module
[ ] Kajian module
[ ] Dashboard
[ ] Public website
[ ] Admin dashboard
[ ] API documentation
[ ] Environment example
[ ] Docker configuration
[ ] Unit tests
[ ] Integration tests
[ ] E2E tests
[ ] README
```

# 49. Kesimpulan

Produk ini sebaiknya dibangun sebagai **CMS + Masjid Management Platform**, bukan hanya blog CMS.

Core domain:

```text
                    MASJID CMS
                       |
       +---------------+---------------+
       |               |               |
       v               v               v
      CMS           OPERASIONAL      PUBLIC
       |               |               |
   Articles          Finance         Blog
   Categories        Azan            Kajian
   Users             Kajian          Azan
                     Reports         Finance
```

Fondasi database harus dibuat dengan migration dan seed sejak awal sehingga developer baru dapat menjalankan:

```bash
git clone <repository>
cd masjid-cms

pnpm install

docker compose up -d

pnpm prisma migrate dev
pnpm prisma db seed

pnpm dev
```

dan langsung mendapatkan environment development lengkap dengan:

```text
Users
Categories
Articles
Prayer Schedule
Finance Categories
Finance Transactions
Kajian
```

Prisma sendiri mendukung pola seeding TypeScript melalui `prisma.config.ts` + `tsx prisma/seed.ts`, sehingga pendekatan tersebut sesuai dengan requirement TypeScript project ini.

# simpan catatan belajar di obsidian
simpan catatan belajar di obsidian dalam project `nextBlogMasjid`