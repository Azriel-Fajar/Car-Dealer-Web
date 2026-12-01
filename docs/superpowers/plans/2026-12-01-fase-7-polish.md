# Fase 7 — Polish, Hardening & Finalisasi Dokumentasi

**Goal:** Melengkapi aset foto studio mobil yang tersisa di seeder, menambahkan hardening keamanan (`Content-Security-Policy` dan `trustProxies`), melakukan pass responsif / reduced-motion / aksesibilitas / performa, serta memfinalisasi dokumentasi (`DOKUMENTASI.md`, `FLOWCHART.md` + ekspor PNG di `docs/flowchart/`, dan `README.md`).

**Spec:** `docs/superpowers/specs/2026-11-20-car-dealer-design.md` — Fase 7 row dan bagian "Dokumentasi & flowchart" serta "Verifikasi".

## Rulings

- **Aset gambar studio lengkap:** Seluruh 10 mobil di `CatalogSeeder` (32 varian warna) memiliki foto studio WebP `1600×1000` di `database/seeders/assets/cars/{slug}/`. Foto `wuling-binguo-ev-2024` (3 warna: `hijau-mint`, `putih-mutiara`, `kuning-pastel`) dan `mazda-cx-5-2021` (2 warna: `merah-marun`, `abu-abu-titanium`) disamakan gaya studio gelap dan sudut 3/4 depan dengan 8 mobil lainnya. `CatalogSeederTest` memverifikasi semua 10 mobil dan 32 varian warna.
- **Content-Security-Policy** (`App\Http\Middleware\SecurityHeaders`): diterapkan pada lingkungan non-`local` (`production` dan `testing`) agar Vite HMR (`localhost:5173`) di pengembangan lokal tidak terblokir. Mengizinkan `'self'`, `https://challenges.cloudflare.com` (Turnstile `script-src`, `connect-src`, `frame-src`), dan `https://*.tile.openstreetmap.org` (tile peta Leaflet), serta memblokir `object-src 'none'` dan membatasi `frame-ancestors 'self'`.
- **Proxy tepercaya** (`bootstrap/app.php`): membaca `TRUSTED_PROXIES` dari environment. Dibiarkan kosong secara default di lokal agar header `X-Forwarded-For` tidak bisa dipalsukan; diisi `*` atau daftar IP/CIDR saat deploy di belakang reverse proxy (Vercel/Railway/Cloudflare).
- **Responsif & aksesibilitas:** `overflow-x-clip` di `PublicLayout` dan `AccountLayout` mencegah scroll horizontal di 375/768/1280/1920 tanpa merusak `position: sticky`; seluruh gambar sekunder memakai `loading="lazy"` dan `decoding="async"`; `prefers-reduced-motion` mematikan Lenis, preloader, marquee, dan animasi berat.
- **Dokumentasi & ekspor flowchart:** `README.md` dibuat di root repo mengarah ke `docs/DOKUMENTASI.md`, `docs/FLOWCHART.md`, dan `docs/flowchart/`. Seluruh diagram Mermaid di `docs/FLOWCHART.md` diekspor ke PNG di `docs/flowchart/`.

## Tasks

1. Lengkapi 5 foto studio WebP `1600×1000` yang kurang (`wuling-binguo-ev-2024` × 3 warna, `mazda-cx-5-2021` × 2 warna) dan perbarui `tests/Feature/Catalog/CatalogSeederTest.php` (`27` → `32` + cek semua 10 mobil).
2. Tambahkan `Content-Security-Policy` di `app/Http/Middleware/SecurityHeaders.php`, konfigurasi `trustProxies` di `bootstrap/app.php` + `.env.example`, dan perluas `tests/Feature/SecurityHeadersTest.php`.
3. Audit dan rapikan responsif (`overflow-x-clip`), `prefers-reduced-motion`, aksesibilitas, dan `decoding="async"` pada layout & komponen publik.
4. Finalisasi `docs/DOKUMENTASI.md`, buat `README.md`, dan ekspor diagram Mermaid dari `docs/FLOWCHART.md` ke PNG di `docs/flowchart/`.
5. Jalankan seluruh green list verifikasi (`php artisan test`, `npx vp test run`, `npm run types:check`, `npm run check`, `npm run build`, `vendor/bin/pint --test`, `vendor/bin/phpstan analyse --memory-limit=1G`).

## Progress (2026-12-01)

**Status: implementasi Fase 7 selesai; seluruh verifikasi otomatis lulus.**
