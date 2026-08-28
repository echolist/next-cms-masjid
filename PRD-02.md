# PRD Lanjutan — Enhancement CMS Blog & Manajemen Masjid

**Versi:** 1.1
**Status:** Enhancement / Change Request
**Tanggal:** 25 Agustus 2026
**Basis:** PRD v1.0 yang sudah diimplementasikan

---

# 1. Tujuan Enhancement

Enhancement ini bertujuan meningkatkan:

1. Kemudahan pengelolaan jadwal azan.
2. UX halaman admin melalui pagination.
3. Tampilan jadwal azan pada public website.
4. Pengalaman menulis artikel dengan WYSIWYG editor.
5. Fleksibilitas branding dan tampilan website.
6. Hero section pada homepage.
7. Kontrol visibilitas menu public website.
8. Kontrol akses public berdasarkan menu yang diaktifkan/nonaktifkan.

---

# 2. Scope Perubahan

Feature baru/perubahan:

| Modul          | Enhancement                         |
| -------------- | ----------------------------------- |
| Jadwal Azan    | Edit schedule                       |
| Jadwal Azan    | Pagination admin                    |
| Jadwal Azan    | Upcoming schedule public            |
| Posts          | WYSIWYG editor                      |
| Posts          | Paste/copy image sebagai Base64     |
| Settings       | Theme                               |
| Settings       | Background color / gradient / image |
| Settings       | Typography colors                   |
| Settings       | Header/Footer colors                |
| Settings       | Link color                          |
| Homepage       | Hero section                        |
| Homepage       | Hero settings                       |
| Homepage       | Siluet gambar                       |
| Homepage       | Deskripsi masjid                    |
| Homepage       | Toggle jadwal azan                  |
| Navigation     | Show/hide menu                      |
| Public Routing | Disable access jika menu hidden     |

---

# 3. Prinsip Backward Compatibility

Feature existing tidak boleh rusak.

Existing:

```text
Authentication
Users
Categories
Posts
Azan
Finance
Kajian
Dashboard
Public Website
```

tetap berjalan.

Enhancement harus menambahkan kemampuan baru tanpa mengubah kontrak API existing secara breaking change.

Jika perlu perubahan API, gunakan versioning atau backward-compatible response.

---

# 4. Modul Jadwal Azan

## 4.1 Edit Schedule Azan

Admin dapat mengubah jadwal azan yang sudah dibuat.

### Admin Route

```text
/admin/azan
/admin/azan/[id]/edit
```

### Action

```text
View
Edit
Delete
```

### Form

Field:

```text
Tanggal
Subuh
Terbit
Dzuhur
Ashar
Maghrib
Isya
```

Jika implementasi database saat ini menggunakan `PrayerSchedule` per prayer, UI admin tetap dapat menggunakan satu form per tanggal agar lebih mudah digunakan.

Contoh:

```text
┌─────────────────────────────────────────────┐
│ Edit Jadwal Azan                            │
├─────────────────────────────────────────────┤
│ Tanggal                                     │
│ [25 Agustus 2026]                           │
│                                             │
│ Subuh      [04:35]                          │
│ Terbit     [05:50]                          │
│ Dzuhur     [12:00]                          │
│ Ashar      [15:20]                          │
│ Maghrib    [17:55]                          │
│ Isya       [19:05]                          │
│                                             │
│              [Batal] [Simpan]               │
└─────────────────────────────────────────────┘
```

### Validation

* Tanggal wajib.
* Semua waktu wajib kecuali `SUNRISE` jika konfigurasi mengizinkan optional.
* Format waktu `HH:mm`.
* Tidak boleh terdapat duplicate prayer schedule pada tanggal yang sama.
* Update harus menggunakan transaction database.

---

# 5. Pagination Admin Jadwal Azan

Halaman admin jadwal azan harus menggunakan server-side pagination.

### Existing

```text
GET /api/v1/azan
```

### Enhancement

```text
GET /api/v1/azan?page=1&limit=20
```

### Response

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 120,
    "totalPages": 6
  }
}
```

### Default

```text
page = 1
limit = 20
```

Pilihan limit:

```text
10
20
50
100
```

### UI

```text
┌───────────────────────────────────────────────┐
│ Jadwal Azan                   [+ Tambah]       │
├───────────────────────────────────────────────┤
│ Tanggal     Subuh   Dzuhur  Ashar  Maghrib    │
│ 25/08/2026  04:35   12:00   15:20  17:55      │
│ 26/08/2026  04:35   12:00   15:20  17:55      │
│ ...                                           │
├───────────────────────────────────────────────┤
│ Showing 1-20 of 120                           │
│                                               │
│ [Previous] 1 2 3 4 5 6 [Next]                │
└───────────────────────────────────────────────┘
```

### Acceptance Criteria

* [ ] Data tidak di-load seluruhnya sekaligus.
* [ ] Pagination dilakukan melalui API.
* [ ] URL dapat menyimpan `page` dan `limit`.
* [ ] Refresh halaman mempertahankan pagination.
* [ ] Edit dapat dilakukan dari setiap row.
* [ ] Delete tetap tersedia.
* [ ] Loading state tersedia.
* [ ] Empty state tersedia.

---

# 6. Public Jadwal Azan — Upcoming Schedule

## 6.1 Requirement

Public tidak hanya menampilkan jadwal hari ini.

Public harus menampilkan jadwal azan **1 bulan ke depan dihitung dari tanggal hari ini**.

Contoh:

Tanggal sekarang:

```text
25 Agustus 2026
```

Maka data:

```text
25 Agustus 2026
s/d
24 September 2026
```

ditampilkan.

> Perhitungan menggunakan timezone masjid yang dikonfigurasi pada system settings, bukan timezone browser secara langsung.

---

# 7. Upcoming Prayer API

Tambahkan endpoint:

```text
GET /api/v1/azan/upcoming
```

Optional:

```text
GET /api/v1/azan/upcoming?days=30
```

Default:

```text
days=30
```

Response:

```json
{
  "success": true,
  "data": {
    "from": "2026-08-25",
    "to": "2026-09-24",
    "items": [
      {
        "date": "2026-08-25",
        "prayers": {
          "fajr": "04:35",
          "sunrise": "05:50",
          "dhuhr": "12:00",
          "asr": "15:20",
          "maghrib": "17:55",
          "isha": "19:05"
        }
      }
    ]
  }
}
```

---

# 8. Public UI Jadwal Azan

Route:

```text
/jadwal-azan
```

Layout:

```text
Jadwal Azan

25 Agustus 2026
-------------------------
Subuh       04:35
Terbit      05:50
Dzuhur      12:00
Ashar       15:20
Maghrib     17:55
Isya        19:05


26 Agustus 2026
-------------------------
Subuh       04:35
...
```

Recommended UI menggunakan:

```text
Date Card
Accordion
Table
Calendar
```

Untuk mobile, gunakan card/accordion.

Untuk desktop, dapat menggunakan table.

---

# 9. Optimasi Query Azan

Jangan melakukan query database satu per satu untuk setiap tanggal.

Gunakan satu query:

```text
WHERE date >= startDate
AND date < endDate
```

Kemudian grouping dilakukan di service layer.

Contoh:

```text
Database
   |
   | 1 query
   v
25 Aug - 24 Sep
   |
   v
Service
   |
   v
Group by date
   |
   v
API response
```

Tambahkan index:

```text
PrayerSchedule.date
```

---

# 10. Post Editor — WYSIWYG

## 10.1 Requirement

Editor artikel admin harus diganti dari editor existing menjadi **WYSIWYG editor**.

Editor harus mendukung:

```text
Bold
Italic
Underline
Strike
Heading
Paragraph
Bullet List
Numbered List
Quote
Link
Align
Undo
Redo
Code
```

Recommended editor:

```text
TipTap
```

Alternatif:

```text
Lexical
CKEditor
TinyMCE
Quill
```

Untuk project TypeScript + React, TipTap menjadi pilihan utama karena extensible dan mudah dikontrol.

---

# 11. Image Copy/Paste

Tidak perlu menyediakan fitur upload image khusus pada editor.

User dapat:

```text
Copy image
     ↓
Paste ke editor
     ↓
Editor membaca clipboard
     ↓
Convert image -> Base64
     ↓
Insert <img>
     ↓
Save HTML/content
```

Contoh:

```html
<p>Artikel masjid...</p>

<img
  src="data:image/png;base64,iVBORw0KGgo..."
  alt="Foto kegiatan"
/>
```

---

# 12. Image Handling

Ketika user melakukan paste:

```text
Clipboard
   |
   v
Check MIME
   |
   +-- image/* ?
   |      |
   |      v
   |   Convert Base64
   |
   +-- text ?
          |
          v
       Normal Paste
```

MIME yang diperbolehkan:

```text
image/png
image/jpeg
image/webp
image/gif
```

---

# 13. Base64 Validation

Backend wajib melakukan validation.

Jangan mempercayai Base64 dari frontend.

Backend harus:

1. Parse HTML/content.
2. Detect `<img src="data:image/...">`.
3. Validate MIME.
4. Validate ukuran.
5. Reject unsupported image.
6. Sanitize HTML.
7. Simpan content.

### Maximum image size

Default:

```text
2 MB / image
```

### Maximum article content

Default:

```text
10 MB
```

Nilai tersebut dapat dibuat configurable di settings jika diperlukan.

---

# 14. Security WYSIWYG

WYSIWYG content harus disanitasi.

Jangan langsung render:

```tsx
dangerouslySetInnerHTML
```

tanpa sanitization.

Backend harus melakukan HTML sanitization.

Whitelist:

```text
p
br
strong
em
u
s
h1
h2
h3
ul
ol
li
blockquote
a
img
pre
code
```

Attribute yang diperbolehkan:

```text
href
target
rel
src
alt
title
```

Jangan izinkan:

```text
script
iframe
object
embed
javascript:
onerror
onclick
onload
```

---

# 15. Post Database

Tidak diperlukan perubahan besar pada database jika field existing sudah:

```text
content String
```

Content menyimpan HTML.

Contoh:

```html
<h2>Keutamaan Shalat</h2>

<p>
Shalat merupakan ibadah utama...
</p>

<img
src="data:image/jpeg;base64,..."
alt="Kegiatan masjid"
/>
```

---

# 16. Settings System

Tambahkan modul:

```text
/admin/settings
```

Settings dibagi menjadi:

```text
General
Appearance
Homepage
Navigation
Prayer
```

---

# 17. Appearance Settings

Admin dapat mengatur:

```text
Theme
Background
Title Color
Body Color
Header Color
Footer Color
Link Color
```

---

# 18. Theme

Minimal:

```text
LIGHT
DARK
CUSTOM
```

Default:

```text
LIGHT
```

Namun theme tidak boleh menghilangkan kemampuan custom color.

Contoh:

```text
Theme: Custom
Background: Gradient
Title: #111827
Body: #374151
Header: #FFFFFF
Footer: #111827
Link: #2563EB
```

---

# 19. Background Setting

Admin memiliki pilihan:

```text
SOLID
GRADIENT
IMAGE
```

Default:

```text
SOLID
Color: #FFFFFF
```

---

# 20. Solid Background

Field:

```text
backgroundType = SOLID
backgroundColor = "#FFFFFF"
```

UI:

```text
Background

○ Solid
○ Gradient
○ Image

Color
[ #FFFFFF ]
```

Color picker + text input harus tersedia.

---

# 21. Gradient Background

Field:

```text
backgroundType = GRADIENT
gradientFrom
gradientTo
gradientDirection
```

Direction:

```text
TO_RIGHT
TO_LEFT
TO_BOTTOM
TO_TOP
DIAGONAL
```

Contoh:

```text
linear-gradient(
  135deg,
  #ffffff,
  #f3f4f6
)
```

Preview harus ditampilkan realtime.

---

# 22. Image Background

Field:

```text
backgroundType = IMAGE
backgroundImage
backgroundOverlay
backgroundPosition
backgroundSize
```

Recommended:

```text
backgroundSize = cover
backgroundPosition = center
```

Image background sebaiknya menggunakan object storage.

Catatan:

**Base64 image khusus requirement editor artikel.**

Untuk background/hero, jangan menggunakan Base64 sebagai storage utama karena dapat menyebabkan ukuran database membesar.

---

# 23. Typography Colors

Settings:

```text
Title Color
Body Color
Link Color
```

Contoh:

```text
titleColor = #111827
bodyColor = #374151
linkColor = #2563EB
```

CSS variables:

```css
:root {
  --color-title: #111827;
  --color-body: #374151;
  --color-link: #2563EB;
}
```

Frontend menggunakan CSS variables sehingga perubahan settings dapat diterapkan secara global.

---

# 24. Header Settings

Field:

```text
headerBackground
headerTextColor
headerLinkColor
```

Default:

```text
headerBackground = #FFFFFF
headerTextColor = #111827
headerLinkColor = #111827
```

---

# 25. Footer Settings

Field:

```text
footerBackground
footerTextColor
footerLinkColor
```

Default:

```text
footerBackground = #111827
footerTextColor = #FFFFFF
footerLinkColor = #FFFFFF
```

---

# 26. Settings Database

Tambahkan model generic settings:

```prisma
model SiteSetting {
  id        String   @id @default(uuid())
  key       String   @unique
  value     Json
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([key])
}
```

Keuntungan menggunakan `Json`:

```text
appearance
homepage
navigation
general
```

dapat disimpan tanpa menambah banyak kolom.

---

# 27. Recommended Settings Structure

```json
{
  "appearance": {
    "theme": "LIGHT",
    "background": {
      "type": "SOLID",
      "color": "#FFFFFF",
      "gradient": {
        "from": "#FFFFFF",
        "to": "#F3F4F6",
        "direction": "TO_BOTTOM"
      },
      "image": null
    },
    "colors": {
      "title": "#111827",
      "body": "#374151",
      "header": "#FFFFFF",
      "footer": "#111827",
      "link": "#2563EB"
    }
  }
}
```

---

# 28. Homepage Hero

Tambahkan hero section pada:

```text
/
```

Hero berada di bagian paling atas homepage.

Struktur:

```text
┌─────────────────────────────────────────────┐
│                                             │
│       [ SILUET / IMAGE ]                    │
│                                             │
│       Selamat Datang di                     │
│       Masjid Al-Ikhlas                      │
│                                             │
│       Pusat ibadah dan kegiatan             │
│       umat di lingkungan kita.              │
│                                             │
│       Jadwal Azan Hari Ini                  │
│       Subuh     04:35                       │
│       Dzuhur    12:00                       │
│       Ashar     15:20                       │
│       Maghrib   17:55                       │
│       Isya      19:05                       │
│                                             │
└─────────────────────────────────────────────┘
```

---

# 29. Hero Content

Admin dapat mengatur:

```text
Hero Title
Hero Description
Hero Image/Silhouette
Hero Background
Show Prayer Schedule
```

---

# 30. Hero Settings

Settings:

```text
hero.enabled
hero.title
hero.description
hero.image
hero.showPrayerSchedule
hero.overlay
hero.alignment
```

Alignment:

```text
LEFT
CENTER
RIGHT
```

Default:

```text
enabled = true
showPrayerSchedule = true
alignment = CENTER
```

---

# 31. Hero Silhouette

Hero dapat menampilkan gambar siluet masjid.

Contoh:

```text
       /\       /\
      /  \     /  \
     /    \___/    \
    |               |
    |    MASJID     |
    |_______________|
```

Image dapat berupa:

```text
PNG
WEBP
SVG
```

Recommended:

```text
transparent PNG
```

agar menyatu dengan background hero.

---

# 32. Hero Image Setting

Field:

```text
heroImage
heroImageAlt
```

Image tidak wajib.

Jika kosong:

```text
Hero tetap ditampilkan
tanpa image.
```

---

# 33. Hero Prayer Toggle

Setting:

```text
showPrayerSchedule
```

Jika:

```text
true
```

maka tampil:

```text
Jadwal Azan Hari Ini
```

Jika:

```text
false
```

maka komponen tersebut tidak dirender.

Contoh:

```text
Hero
 |
 +-- Title
 |
 +-- Description
 |
 +-- Image
 |
 +-- Prayer Schedule
        |
        +-- enabled ?
```

---

# 34. Hero Prayer Data

Hero hanya menampilkan **jadwal hari ini**, bukan 30 hari.

Contoh:

```text
Jadwal Azan Hari Ini

Subuh     04:35
Dzuhur    12:00
Ashar     15:20
Maghrib   17:55
Isya      19:05
```

Untuk sunrise:

Default tidak ditampilkan pada hero karena fokus pada waktu azan.

Halaman `/jadwal-azan` tetap dapat menampilkan sunrise.

---

# 35. Hero Background

Hero dapat memiliki:

```text
SOLID
GRADIENT
IMAGE
```

Konfigurasi hero dapat berbeda dengan global page background.

Contoh:

```json
{
  "type": "GRADIENT",
  "from": "#0F172A",
  "to": "#1E293B",
  "direction": "TO_BOTTOM_RIGHT"
}
```

---

# 36. Hero Preview

Admin settings harus menyediakan preview:

```text
┌──────────────────────────────────────────────┐
│              HERO PREVIEW                    │
│                                              │
│       Selamat Datang di Masjid               │
│                                              │
│       Deskripsi masjid...                    │
│                                              │
│       [ Siluet Masjid ]                      │
│                                              │
│       Subuh 04:35  Dzuhur 12:00              │
└──────────────────────────────────────────────┘
```

Preview berubah realtime ketika:

```text
title
description
image
background
colors
toggle
```

berubah.

---

# 37. Navigation Settings

Admin dapat mengatur visibility menu public.

Menu:

```text
Artikel
Kajian
Jadwal Azan
Keuangan
```

Settings:

```text
showArticles
showKajian
showAzan
showFinance
```

Default:

```text
true
true
true
true
```

---

# 38. Navigation UI

Admin:

```text
Menu Public

Artikel
[ ON ]

Kajian
[ ON ]

Jadwal Azan
[ ON ]

Keuangan
[ ON ]
```

Gunakan switch/toggle.

---

# 39. Behavior Menu Hidden

Jika:

```text
showArticles = false
```

maka:

### Header

Artikel tidak tampil.

### Footer

Artikel tidak tampil.

### Homepage

Komponen artikel yang terkait menu harus mengikuti setting.

### Direct URL

```text
/blog
```

tidak boleh dapat diakses public.

Response:

```text
404
```

atau redirect ke homepage.

**Recommended: 404.**

---

# 40. Public Access Control

Penting:

Hiding menu **bukan hanya masalah UI**.

Frontend route juga harus memeriksa settings.

Contoh:

```text
GET /api/v1/site-settings/public
```

response:

```json
{
  "navigation": {
    "articles": false,
    "kajian": true,
    "azan": true,
    "finance": false
  }
}
```

Route:

```text
/blog
```

melakukan:

```text
navigation.articles === false
        |
        v
       404
```

---

# 41. Public API Settings

Tambahkan:

```text
GET /api/v1/settings/public
```

Endpoint ini hanya mengembalikan settings yang aman untuk public.

Jangan mengembalikan:

```text
database credentials
JWT secret
admin configuration
private settings
```

Response:

```json
{
  "success": true,
  "data": {
    "appearance": {},
    "homepage": {},
    "navigation": {}
  }
}
```

---

# 42. Admin Settings API

```text
GET   /api/v1/settings
PATCH /api/v1/settings
```

Atau lebih terstruktur:

```text
GET   /api/v1/settings/appearance
PATCH /api/v1/settings/appearance

GET   /api/v1/settings/homepage
PATCH /api/v1/settings/homepage

GET   /api/v1/settings/navigation
PATCH /api/v1/settings/navigation
```

Recommended menggunakan endpoint terpisah untuk maintainability.

---

# 43. Settings Authorization

Hanya:

```text
SUPER_ADMIN
ADMIN
```

yang dapat mengubah appearance, homepage, dan navigation.

Role lain:

```text
EDITOR       DENY
TREASURER    DENY
EVENT_MANAGER DENY
```

Backend wajib melakukan authorization.

---

# 44. Settings Caching

Public settings relatif jarang berubah.

Gunakan caching.

Flow:

```text
Public Request
      |
      v
Settings Cache
      |
      +---- HIT ---> Return
      |
      +---- MISS
             |
             v
         PostgreSQL
             |
             v
            Cache
```

Setelah admin mengubah settings:

```text
Update DB
   |
   v
Invalidate Cache
```

---

# 45. Theme Implementation

Gunakan CSS variables.

Contoh:

```css
:root {
  --site-bg: #ffffff;
  --site-title: #111827;
  --site-body: #374151;
  --site-header: #ffffff;
  --site-footer: #111827;
  --site-link: #2563eb;
}
```

Untuk gradient:

```css
body {
  background: linear-gradient(
    135deg,
    var(--gradient-from),
    var(--gradient-to)
  );
}
```

Untuk image:

```css
body {
  background-image: var(--site-background-image);
  background-size: cover;
  background-position: center;
}
```

---

# 46. Public Layout

Public layout harus menggunakan settings:

```text
PublicLayout
   |
   +-- Header
   |
   +-- Navigation
   |
   +-- Main
   |
   +-- Footer
```

Settings dipanggil satu kali pada root layout jika memungkinkan.

Jangan melakukan request settings berulang pada setiap component.

---

# 47. Navigation Dynamic Rendering

Contoh:

```text
navigation.articles === true
    |
    +-- Artikel

navigation.kajian === true
    |
    +-- Kajian

navigation.azan === true
    |
    +-- Jadwal Azan

navigation.finance === true
    |
    +-- Keuangan
```

---

# 48. Homepage Dynamic Sections

Homepage harus mengikuti settings.

```text
Hero
 |
 +-- enabled

Prayer Schedule
 |
 +-- showPrayerSchedule

Latest Articles
 |
 +-- navigation.articles

Upcoming Kajian
 |
 +-- navigation.kajian

Prayer Widget
 |
 +-- navigation.azan

Financial Summary
 |
 +-- navigation.finance
```

Jika module disembunyikan, komponen terkait tidak perlu dirender.

---

# 49. Data Model Enhancement

Tambahkan:

```prisma
model SiteSetting {
  id        String   @id @default(uuid())
  key       String   @unique
  value     Json
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Tidak perlu mengubah model:

```text
Post
Category
User
PrayerSchedule
PrayerReminder
FinanceTransaction
Kajian
```

kecuali implementasi existing memiliki struktur yang berbeda.

---

# 50. Seed Settings

Seed harus diperbarui.

Default settings:

```json
{
  "theme": "LIGHT",
  "background": {
    "type": "SOLID",
    "color": "#FFFFFF"
  },
  "colors": {
    "title": "#111827",
    "body": "#374151",
    "header": "#FFFFFF",
    "footer": "#111827",
    "link": "#2563EB"
  }
}
```

Homepage:

```json
{
  "enabled": true,
  "title": "Selamat Datang di Masjid",
  "description": "Pusat ibadah dan kegiatan umat.",
  "image": null,
  "showPrayerSchedule": true,
  "alignment": "CENTER"
}
```

Navigation:

```json
{
  "articles": true,
  "kajian": true,
  "azan": true,
  "finance": true
}
```

Seed harus menggunakan:

```text
upsert
```

sehingga tidak duplicate ketika dijalankan kembali.

---

# 51. Admin Settings Layout

Recommended:

```text
Settings

┌─────────────────────────────────────────┐
│ General                                 │
├─────────────────────────────────────────┤
│ Appearance                              │
├─────────────────────────────────────────┤
│ Homepage / Hero                         │
├─────────────────────────────────────────┤
│ Navigation                              │
├─────────────────────────────────────────┤
│ Prayer                                  │
└─────────────────────────────────────────┘
```

Setiap section memiliki:

```text
Save
Reset
Preview
```

---

# 52. Settings Save Behavior

Saat admin klik:

```text
Simpan
```

Flow:

```text
Form
 |
 v
Frontend Validation
 |
 v
PATCH API
 |
 v
Backend Validation
 |
 v
Database Transaction
 |
 v
Invalidate Cache
 |
 v
Success
```

Jika gagal:

```text
Form
 |
 v
Error
 |
 v
Display validation message
```

---

# 53. Acceptance Criteria — Settings

### Appearance

* [ ] Admin dapat memilih Light/Dark/Custom.
* [ ] Default background putih.
* [ ] Admin dapat memilih solid background.
* [ ] Admin dapat membuat gradient.
* [ ] Admin dapat menggunakan background image.
* [ ] Admin dapat mengatur warna judul.
* [ ] Admin dapat mengatur warna body.
* [ ] Admin dapat mengatur warna header.
* [ ] Admin dapat mengatur warna footer.
* [ ] Admin dapat mengatur warna link.
* [ ] Preview realtime tersedia.

### Hero

* [ ] Hero tampil di homepage.
* [ ] Admin dapat mengubah title.
* [ ] Admin dapat mengubah description.
* [ ] Admin dapat menambahkan gambar siluet.
* [ ] Admin dapat mengubah background hero.
* [ ] Admin dapat memilih alignment.
* [ ] Admin dapat show/hide jadwal azan.
* [ ] Jadwal yang tampil adalah jadwal hari ini.

### Navigation

* [ ] Admin dapat hide Artikel.
* [ ] Admin dapat hide Kajian.
* [ ] Admin dapat hide Jadwal Azan.
* [ ] Admin dapat hide Keuangan.
* [ ] Menu hidden tidak tampil pada header.
* [ ] Menu hidden tidak tampil pada footer.
* [ ] Route hidden tidak dapat diakses langsung.
* [ ] Homepage section mengikuti setting.

---

# 54. Acceptance Criteria — WYSIWYG

* [ ] Editor WYSIWYG tersedia.
* [ ] Bold bekerja.
* [ ] Italic bekerja.
* [ ] Heading bekerja.
* [ ] List bekerja.
* [ ] Link bekerja.
* [ ] User dapat paste image.
* [ ] Image menjadi Base64.
* [ ] Image dapat disimpan bersama article content.
* [ ] Image dapat ditampilkan kembali ketika artikel dibuka.
* [ ] HTML disanitasi backend.
* [ ] Script tidak dapat dieksekusi melalui artikel.
* [ ] Ukuran image dibatasi.
* [ ] Existing article content tetap dapat dibuka.

---

# 55. Acceptance Criteria — Azan

* [ ] Admin dapat edit jadwal.
* [ ] Admin dapat delete jadwal.
* [ ] Admin page menggunakan pagination.
* [ ] Pagination menggunakan server-side query.
* [ ] Public dapat melihat jadwal hari ini.
* [ ] Public dapat melihat jadwal satu bulan ke depan.
* [ ] Range default 30 hari.
* [ ] Timezone masjid digunakan.
* [ ] Tidak ada N+1 query untuk jadwal bulanan.
* [ ] Fitur Impor Jadwal tetap berfungsi, Impor Jadwal dari API akan menimpa tanggal yang sudah ada.

---

# 56. API Summary

### Azan

```text
GET    /api/v1/azan
GET    /api/v1/azan/:id
POST   /api/v1/azan
PATCH  /api/v1/azan/:id
DELETE /api/v1/azan/:id
GET    /api/v1/azan/upcoming
```

### Settings

```text
GET    /api/v1/settings
GET    /api/v1/settings/public

GET    /api/v1/settings/appearance
PATCH  /api/v1/settings/appearance

GET    /api/v1/settings/homepage
PATCH  /api/v1/settings/homepage

GET    /api/v1/settings/navigation
PATCH  /api/v1/settings/navigation
```

### Posts

Existing API tetap dipertahankan:

```text
GET    /api/v1/posts
GET    /api/v1/posts/:id
POST   /api/v1/posts
PATCH  /api/v1/posts/:id
DELETE /api/v1/posts/:id
POST   /api/v1/posts/:id/publish
POST   /api/v1/posts/:id/archive
```

---

# 57. Implementation Priority

## P0

```text
1. Site Settings database
2. Settings API
3. Admin Settings UI
4. Navigation show/hide
5. Hero
6. Appearance/theme
```

## P1

```text
7. Azan edit
8. Azan pagination
9. Upcoming azan public
```

## P2

```text
10. WYSIWYG
11. Base64 image paste
12. HTML sanitization
13. Editor compatibility
```

Urutan dapat dibalik apabila editor existing sudah menjadi blocker.

---

# 58. Migration & Seed

Setelah menambahkan `SiteSetting`:

```bash
npx prisma migrate dev --name add_site_settings
```

Kemudian:

```bash
npx prisma db seed
```

Untuk production:

```bash
npx prisma migrate deploy
```

Seed tidak boleh menghapus settings existing.

Gunakan:

```text
upsert(key)
```

bukan:

```text
deleteMany()
create()
```

karena administrator mungkin sudah melakukan customization.

---

# 59. Definition of Done

Enhancement v1.1 dianggap selesai apabila:

* [ ] Azan dapat diedit.
* [ ] Admin Azan memiliki pagination.
* [ ] Public Azan menampilkan 30 hari ke depan.
* [ ] WYSIWYG editor terpasang.
* [ ] Paste image bekerja.
* [ ] Image tersimpan sebagai Base64.
* [ ] HTML disanitasi.
* [ ] Site settings tersedia.
* [ ] Theme dapat diatur.
* [ ] Background solid tersedia.
* [ ] Background gradient tersedia.
* [ ] Background image tersedia.
* [ ] Warna title dapat diatur.
* [ ] Warna body dapat diatur.
* [ ] Warna header dapat diatur.
* [ ] Warna footer dapat diatur.
* [ ] Warna link dapat diatur.
* [ ] Hero homepage tersedia.
* [ ] Hero dapat dikonfigurasi.
* [ ] Siluet image dapat digunakan.
* [ ] Deskripsi masjid dapat dikonfigurasi.
* [ ] Jadwal azan hero dapat show/hide.
* [ ] Menu public dapat show/hide.
* [ ] Hidden menu tidak dapat diakses melalui URL.
* [ ] Seed telah diperbarui.
* [ ] Migration tersedia.
* [ ] Existing functionality tidak rusak.
* [ ] Responsive mobile dan desktop.
* [ ] API validation tersedia.
* [ ] Authorization tersedia.

---

# 60. Final Expected Architecture

Setelah enhancement:

```text
                         PUBLIC WEBSITE
                               |
             +-----------------+----------------+
             |                 |                |
             v                 v                v
           HERO             ARTICLES          KAJIAN
             |                 |                |
             |                 |                |
             +-----------------+----------------+
                               |
                         SITE SETTINGS
                               |
        +----------------------+----------------------+
        |                      |                      |
        v                      v                      v
   APPEARANCE              HOMEPAGE              NAVIGATION
        |                      |                      |
   Colors                  Hero                  Show/Hide
   Theme                   Image                 Menu
   Gradient                Description
   Background              Prayer Toggle
        |
        +-----------------------+
                                |
                                v
                         BACKEND API
                                |
       +----------------+-------+-------+----------------+
       |                |               |                |
       v                v               v                v
     POSTS             AZAN          FINANCE           KAJIAN
       |                |               |                |
       v                v               v                v
   PostgreSQL       PostgreSQL     PostgreSQL       PostgreSQL
```

Dengan enhancement ini, CMS sudah mulai berubah dari sekadar **blog CMS** menjadi **website builder ringan untuk masjid**, karena administrator tidak hanya mengelola konten tetapi juga dapat mengontrol branding, homepage, navigasi, dan modul public yang aktif.
