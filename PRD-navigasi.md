Tolong improve UI/UX navigasi public website pada project CMS Blog & Manajemen Masjid yang menggunakan Next.js terbaru + TypeScript.

JANGAN mengubah logic backend, API, database, routing, atau fitur existing. Fokus hanya pada UI/UX dan responsive behavior navigation.

## Desktop Navigation

Buat navigation terlihat modern, clean, elegant, dan cocok untuk website masjid.

Menu navigation:
- Home
- Artikel
- Kajian
- Jadwal Azan
- Keuangan

Menu Artikel, Kajian, Jadwal Azan, dan Keuangan harus tetap mengikuti setting visibility yang sudah ada.
Jika menu di-hide dari Site Settings, jangan render menu tersebut.

Gunakan bentuk BUTTON / NAV ITEM, bukan plain text link.

Contoh:

[ Home ] [ Artikel ] [ Kajian ] [ Jadwal Azan ] [ Keuangan ]

### Navigation style

- Gunakan rounded button dengan border-radius yang modern.
- Ada hover effect yang smooth.
- Ada active state untuk halaman yang sedang dibuka.
- Gunakan transition sekitar 150–250ms.
- Hover dapat berupa:
  - perubahan background
  - perubahan warna text
  - sedikit perubahan shadow
  - atau subtle scale 1.01–1.02
- Jangan menggunakan animasi yang berlebihan.
- Gunakan cursor-pointer.
- Pastikan focus state tersedia untuk accessibility.
- Gunakan semantic `<nav>`, `<ul>`, `<li>`, dan `<Link>` jika sesuai.
- tambahkan variable color pada site settings.
  Normal : menggunakan normal_color dari site settings.
  Hover : menggunakan hover_color dari site settings.
  Active : menggunakan active_color dari site settings.
  Mobile menu : menggunakan mobile_color dari site settings.

Contoh behavior:

Normal:
[ Artikel ]

Hover:
[ Artikel ] dengan background/color yang lebih menonjol

Active:
[ Artikel ] menggunakan primary/accent color dari Site Settings.

## Theme Integration

Navigation harus menggunakan warna dari Site Settings yang di deskripsikan diatas.

Gunakan CSS variables/theme system yang sudah tersedia.

Contoh variable:

--site-header
--site-title
--site-body
--site-link

Jangan hardcode warna jika color configuration dari Settings sudah tersedia.

Jika ada accent/primary color yang sudah digunakan project, gunakan itu untuk:
- active menu
- hover
- focus
- mobile menu button

## Desktop Layout

Header:

------------------------------------------------
 Logo / Nama Masjid      [ Home ] [ Artikel ] [ Kajian ] [ Jadwal Azan ] [ Keuangan ]
------------------------------------------------

Navigation berada di sisi kanan header.

Pastikan:
- logo/nama masjid di kiri
- navigation di kanan
- vertical alignment rapi
- spacing antar menu konsisten
- tidak overflow pada ukuran desktop normal

## Mobile Responsive

Pada breakpoint mobile, jangan tampilkan menu desktop.

Ganti seluruh navigation menjadi hamburger button.

Contoh:

┌──────────────────────────────┐
│ Logo Masjid             ☰    │
└──────────────────────────────┘

Hamburger harus berupa 3 garis horizontal / 3 stripes.

Contoh:

☰

atau implementasikan dengan CSS:

<span></span>
<span></span>
<span></span>

Jangan menggunakan karakter unicode jika CSS icon dapat dibuat dengan lebih baik.

## Hamburger Interaction

Ketika hamburger diklik:

1. Mobile navigation muncul dari sisi KANAN.
2. Gunakan drawer / side panel.
3. Animasi masuk dari kanan dengan smooth transition.
4. Background overlay muncul di belakang drawer.
5. User dapat menutup drawer dengan:
   - tombol close
   - klik overlay
   - tombol Escape
6. Ketika drawer terbuka, body tidak boleh scroll.
7. Focus management harus diperhatikan jika memungkinkan.

Contoh:

┌──────────────────────┐
│ Logo Masjid      ✕   │
├──────────────────────┤
│ Home                 │
│ Artikel              │
│ Kajian               │
│ Jadwal Azan          │
│ Keuangan             │
└──────────────────────┘
                    ← drawer muncul dari kanan

Drawer:
- width sekitar 280px–360px pada mobile
- max-width: 85vw
- height: 100vh
- position fixed
- right: 0
- top: 0
- z-index tinggi
- background mengikuti theme
- box-shadow yang subtle

## Mobile Menu Item

Menu mobile tetap berbentuk button/list item yang modern.

Contoh:

┌─────────────────────────┐
│ Home                    │
├─────────────────────────┤
│ Artikel                 │
├─────────────────────────┤
│ Kajian                  │
├─────────────────────────┤
│ Jadwal Azan             │
├─────────────────────────┤
│ Keuangan                │
└─────────────────────────┘

Setiap item:
- full width
- padding nyaman untuk touch
- minimum touch target sekitar 44px
- hover state
- active state
- focus state

Ketika user memilih menu:
- navigate ke halaman terkait
- mobile drawer otomatis tertutup

## Responsive Breakpoint

Gunakan breakpoint yang sesuai dengan Tailwind/CSS project.

Recommended:
- Desktop navigation >= 768px
- Mobile navigation < 768px

Tetapi sesuaikan dengan design system existing jika sudah tersedia.

## Animation

Gunakan animasi yang subtle.

Drawer:

transform:
translateX(100%) -> translateX(0)

Overlay:

opacity:
0 -> 1

Gunakan transition sekitar 200–300ms.

Respect:
`prefers-reduced-motion`

Jika user mengaktifkan reduced motion, kurangi atau hilangkan animation.

## Accessibility

Navigation wajib accessible.

Implementasikan:
- aria-label pada hamburger button
- aria-expanded
- aria-controls
- keyboard navigation
- Escape untuk close
- visible focus state
- semantic nav
- button untuk toggle drawer
- Link untuk navigation

Contoh:

<button
  aria-label="Open navigation menu"
  aria-expanded={isOpen}
  aria-controls="mobile-navigation"
>

## Important

Jangan membuat navigation sebagai static component yang mengabaikan Site Settings.

Navigation harus tetap mengambil configuration:

navigation.articles
navigation.kajian
navigation.azan
navigation.finance

Jika:

navigation.articles === false

maka:
- Artikel tidak muncul di desktop
- Artikel tidak muncul di mobile
- Artikel tidak muncul di drawer

Jangan hanya hide menggunakan CSS. Jangan render menu tersebut sama sekali.

## Header Sticky

Jika tidak bertentangan dengan existing design, buat header sticky:

position: sticky;
top: 0;

Tambahkan backdrop/blur yang subtle ketika scroll jika cocok dengan existing theme.

Jangan membuat header terlalu tinggi.

## Quality Requirement

Pastikan:
- tidak ada layout shift
- tidak ada horizontal overflow
- tidak ada hydration mismatch
- mobile menu bekerja dengan Next.js App Router
- gunakan Client Component hanya pada bagian yang membutuhkan state/interaksi
- jangan membuat seluruh layout menjadi Client Component jika tidak diperlukan
- TypeScript harus strict dan tidak menggunakan `any`
- gunakan reusable components

Recommended component structure:

components/
  navigation/
    Header.tsx
    DesktopNavigation.tsx
    MobileNavigation.tsx
    MobileMenuButton.tsx
    NavigationItem.tsx

Jika struktur project existing berbeda, ikuti struktur existing daripada membuat struktur baru yang tidak diperlukan.

## Final Goal

Hasil akhir harus terasa seperti website masjid modern:

Desktop:

[ Logo Masjid ]        [Home] [Artikel] [Kajian] [Jadwal Azan] [Keuangan]

Mobile:

[ Logo Masjid ]                                    [ ☰ ]

Klik ☰:

                         ┌─────────────────────┐
                         │ Navigation       ✕  │
                         ├─────────────────────┤
                         │ Home                │
                         │ Artikel             │
                         │ Kajian              │
                         │ Jadwal Azan         │
                         │ Keuangan             │
                         └─────────────────────┘

Drawer masuk dari kanan dengan animasi smooth.

Pastikan hasil akhirnya responsive, modern, accessible, dan konsisten dengan theme/appearance settings yang sudah dibuat pada PRD.

## Obsidian
catat dalam obsidian, untuk pengembangan web lebih lanjut agar pembuatan navigasi selalu berdasarkan ini