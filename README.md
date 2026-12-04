# AFA Motors - Website Dealer Mobil

Aplikasi web dealer mobil lengkap berbasis **Laravel 13**, **Inertia + React 19 + TypeScript**, dan **MySQL/MariaDB** (XAMPP/phpMyAdmin) untuk Tugas Akhir Pemrograman Web.

## Fitur Utama

- **Situs Publik (Dark Cinematic)**: beranda dengan animasi scroll halus (Lenis + GSAP + Motion), katalog mobil dengan filter/sort/paginasi, detail mobil dengan hotspot fitur dan simulasi kredit, perbandingan hingga 3 mobil, peta showroom Leaflet + OpenStreetMap, dan formulir kontak.
- **Configurator 2D & Checkout**: kustomisasi warna, velg, interior, dan paket dengan perhitungan harga live di server (`PricingService`). Guest bebas menjelajah dan mengonfigurasi mobil (disimpan di session); login baru diminta saat checkout, test drive, atau wishlist.
- **Pembayaran Manual & Tracking Order**: instruksi transfer booking fee, unggah bukti transfer ke disk `private` ber-policy, verifikasi approve/reject oleh staf, serta timeline status order (`pending_payment` → `waiting_verification` → `booking_paid` → `processing` → `ready` → `completed` / `cancelled`) dengan notifikasi email.
- **Dashboard Staf & Admin (Light Neutral)**: KPI overview dan grafik penjualan, antrean verifikasi pembayaran, pemrosesan order, pengelolaan test drive dan inquiry, laporan penjualan, serta CRUD master data (Cars + warna/opsi/foto/hotspot, Brands, Categories, Showrooms, Users).
- **AI Car Advisor**: chatbot rekomendasi mobil dari katalog database (`gpt-4o-mini`) dengan proteksi berlapis (rate limit, `AdvisorInputFilter`, OpenAI Moderation, canary token, `AdvisorOutputSanitizer`, lockout abuse, kill switch, budget token harian, dan Turnstile opsional).

## Tech Stack

- **Backend**: Laravel 13, PHP 8.5, Laravel Fortify (session auth), MySQL / MariaDB
- **Frontend**: Inertia v3, React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lenis, GSAP, Motion, Leaflet
- **Pengujian & Kualitas**: Pest, Vitest (`vp test`), TypeScript (`tsc`), Laravel Pint, Larastan (PHPStan)

## Menjalankan Secara Lokal

1. Pastikan **PHP 8.5**, **Composer**, **Node.js**, dan **MySQL/MariaDB** (XAMPP) aktif serta database `car_dealer` sudah dibuat.
2. Salin `.env.example` ke `.env` lalu atur koneksi database (dan `OPENAI_API_KEY` jika ingin menguji AI Car Advisor secara langsung):
    ```powershell
    copy .env.example .env
    php artisan key:generate
    ```
3. Pasang dependensi, jalankan migrasi + seeder, dan buat symlink storage:
    ```powershell
    composer install
    npm install
    php artisan migrate --seed
    php artisan storage:link
    ```
4. Jalankan server pengembangan (Laravel + Vite):
    ```powershell
    composer run dev
    ```
    Buka `http://localhost:8000` (phpMyAdmin tetap di `http://localhost/phpmyadmin`).

## Akun Demo (Seeder Lokal)

| Role     | Email                   | Password   | Redirect setelah login |
| -------- | ----------------------- | ---------- | ---------------------- |
| Admin    | `admin@afamotors.test`    | `password` | `/dashboard`           |
| Sales    | `sales@afamotors.test`    | `password` | `/dashboard`           |
| Customer | `customer@afamotors.test` | `password` | `/account`             |

`php artisan migrate --seed` juga mengisi data contoh (8 customer `*@demo.afamotors.test`, test drive, pesanan, dan pesan masuk) lewat `DemoDataSeeder`. Detail di [docs/DOKUMENTASI.md](docs/DOKUMENTASI.md).

## Dokumentasi Lengkap

- [Dokumentasi Teknis (`docs/DOKUMENTASI.md`)](docs/DOKUMENTASI.md) - pemetaan syarat tugas, arsitektur, ERD, matriks role, workflow bisnis, daftar route, sistem animasi, keamanan, testing, dan troubleshooting.
- [Diagram Alur & ERD (`docs/FLOWCHART.md`)](docs/FLOWCHART.md) - diagram Mermaid (alur customer, sales, admin, test drive, state machine order & pembayaran, sequence auth, pipeline AI Advisor, ERD, dan arsitektur).
- Ekspor PNG siap laporan ada di folder `docs/flowchart/`.
