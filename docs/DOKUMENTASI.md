# Dokumentasi Teknis - AFA Motors

> Finalisasi Fase 7 (Polish & Hardening). Dokumen ini merangkum seluruh implementasi Fase 1–7 sesuai spesifikasi (`docs/superpowers/specs/2026-11-20-car-dealer-design.md`). Diagram Mermaid ada di [FLOWCHART.md](FLOWCHART.md) beserta ekspor PNG siap-laporan di `docs/flowchart/`. Bagian opsional (deploy) ditandai `_(Direncanakan - Fase 8, bonus)_`.

## Ringkasan Proyek & Pemetaan Syarat Tugas

AFA Motors adalah website dealer mobil lengkap (tugas akhir pemrograman web, tema kelompok Dealer Mobil). Guest bebas melihat katalog, filter, compare, dan configurator tanpa login; login baru diminta saat checkout, test drive, dan wishlist. Tampilan publik berupa dark cinematic dengan animasi scroll halus; dashboard staf berupa light neutral. Seluruh teks antarmuka berbahasa Indonesia, kode dan identifier berbahasa Inggris.

Pemetaan ke syarat tugas asisten dosen:

| No    | Syarat                                                      | Bukti / fitur                                                                                                                                                                                                                                                                                                                                                                                                                                         | Lokasi kode                                                                                                              |
| ----- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1     | Laravel (framework PHP)                                     | Laravel 13.43 di PHP 8.5.13                                                                                                                                                                                                                                                                                                                                                                                                                           | `composer.json`, `bootstrap/app.php`, `app/`                                                                             |
| 2     | MySQL via phpMyAdmin                                        | MariaDB 10.4 (XAMPP), database `car_dealer`, bisa dilihat di phpMyAdmin                                                                                                                                                                                                                                                                                                                                                                               | `.env` (`DB_CONNECTION=mysql`, `DB_DATABASE=car_dealer`), `database/migrations/`                                         |
| 3     | Minimal 2 role berbeda                                      | 3 role: `admin`, `sales`, `customer`                                                                                                                                                                                                                                                                                                                                                                                                                  | `app/Enums/Role.php`, kolom `users.role`                                                                                 |
| 4     | Autentikasi session; user lain tidak boleh punya akses sama | Fortify + `SESSION_DRIVER=database` + tabel `sessions` + middleware `EnsureRole` (`role:customer`, `role:admin,sales`)                                                                                                                                                                                                                                                                                                                                | `app/Providers/FortifyServiceProvider.php`, `config/session.php`, `app/Http/Middleware/EnsureRole.php`, `routes/web.php` |
| 5     | Semua fitur CRUD                                            | Sudah berjalan (Fase 2), semuanya oleh admin di `/dashboard`: CRUD Brands, Categories, Showrooms, Users, dan Cars (+warna, opsi, foto, hotspot; hapus bersifat soft delete + pulihkan). Fase 3 menambah Inquiries (dibuat guest lewat `/contact`). Fase 4–5 menambah Orders (checkout customer, proses staf), Payments (upload customer, verifikasi staf), Wishlist, Test drives (booking customer, kelola staf), dan pengelolaan Inquiries oleh staf | Lihat bagian "Fitur per Halaman & Daftar CRUD"; `app/Http/Controllers/Dashboard/`, `tests/Feature/Dashboard/`            |
| 6     | Sesuai tema                                                 | Dealer mobil: katalog, configurator, checkout booking fee, test drive, AI advisor                                                                                                                                                                                                                                                                                                                                                                     | Spesifikasi, bagian "Halaman & desain"                                                                                   |
| 7     | Tampilan + fungsionalitas sesuai alur bisnis                | Tiga layout (public, account, dashboard), dashboard master data dan operasional staf sudah berjalan; alur order end-to-end dengan state machine + email notifikasi (Fase 4–5), AI Car Advisor dengan kontrol admin (Fase 6)                                                                                                                                                                                                                           | `resources/js/layouts/`, [FLOWCHART.md](FLOWCHART.md)                                                                    |
| 8     | Kode di GitHub                                              | `github.com/Azriel-Fajar/Car-Dealer-Web` (repo ini)                                                                                                                                                                                                                                                                                                                                                                                                       | `.git` (commit dilakukan manual oleh user)                                                                               |

## Tech Stack & Alasan Pemilihan

Versi diambil dari `composer.json`, `package.json`, dan `php artisan --version`.

| Lapisan         | Teknologi                                                       | Versi                                                                                   | Alasan                                                      |
| --------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Runtime         | PHP                                                             | 8.5.13 (syarat `^8.3`), tanpa ekstensi `intl`                                           | Laravel 13 membutuhkan PHP 8.3 atau lebih baru              |
| Backend         | Laravel                                                         | 13.43.0 (`laravel/framework ^13.17`)                                                    | Framework wajib dari tugas                                  |
| Auth            | Laravel Fortify                                                 | v1.43.0 (`^1.37.2`), fitur: registrasi, reset password, verifikasi email, 2FA, passkeys | Auth berbasis session, bawaan starter kit                   |
| Bridge          | Inertia (`inertiajs/inertia-laravel`)                           | v3.7.0                                                                                  | Halaman React tanpa REST API terpisah                       |
| Route helper    | Laravel Wayfinder                                               | `^0.1.14`                                                                               | Fungsi route bertipe untuk TypeScript                       |
| Frontend        | React + TypeScript                                              | React `^19.2.0`, TypeScript `^5.7.2`, `@inertiajs/react ^3.0.0`                         | Starter kit resmi Laravel 13                                |
| Styling         | Tailwind CSS + shadcn/ui                                        | Tailwind `^4.0.0`                                                                       | Token desain mudah dikunci per permukaan                    |
| Animasi         | gsap, lenis, motion                                             | `^3.15.1`, `^1.3.27`, `^14.14.0`                                                        | Smooth scroll, ScrollTrigger/SplitText, micro-interaction   |
| Font            | `@fontsource-variable` Big Shoulders Display, Geist, Geist Mono | `^5.3.0` masing-masing                                                                  | Display condensed, body bersih, label spek mono             |
| Toolchain       | Vite+ (`vp`)                                                    | `vite-plus 1.4.0`                                                                       | `npm run build`, `check`, test JS                           |
| Database        | MariaDB (XAMPP) untuk dev                                       | 10.4                                                                                    | Didukung Laravel 13 (MariaDB 10.3+), terlihat di phpMyAdmin |
| Test            | Pest                                                            | `^5.3`                                                                                  | Menjalankan test PHPUnit bergaya kelas                      |
| Analisis statis | Larastan (PHPStan)                                              | `^3.9`, level 7 (`phpstan.neon`)                                                        | Bagian dari `composer ci:check`                             |

## Setup Lokal

Asumsi: Windows, XAMPP terpasang. Perintah di bawah memakai Git Bash.

### 1. PHP 8.5 dan Composer

1. Buka PowerShell sebagai Administrator, lalu jalankan installer resmi (php.new):
    ```powershell
    Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://php.new/install/windows/8.5'))
    ```
2. Hapus `C:\xampp\php` dari **System PATH** (Settings, System, About, Advanced system settings, Environment Variables, System variables, Path). Apache dan phpMyAdmin XAMPP tetap jalan karena memakai modul PHP-nya sendiri.
3. Pada setiap sesi Git Bash yang menjalankan `php`, `composer`, `artisan`, atau `npm run build`/`dev`, awali dengan:
    ```bash
    export PATH="$HOME/.config/herd-lite/bin:$PATH"
    ```
    Alasannya: composer dari ComposerSetup di PATH crash di PHP 8.5, dan plugin Wayfinder untuk Vite memanggil `php artisan wayfinder:generate`. Di PowerShell: `$env:Path = "$env:USERPROFILE\.config\herd-lite\bin;$env:Path"`.
4. Cek: `php -v` (8.5.x), `composer -V`.

### 2. XAMPP MySQL, database, dan `.env`

1. Di XAMPP Control Panel start **MySQL** (dan Apache bila ingin memakai phpMyAdmin).
2. Di phpMyAdmin buat database `car_dealer` dengan collation `utf8mb4_unicode_ci`.
3. Salin `.env.example` menjadi `.env` (atau jalankan `composer setup`) lalu pastikan nilai berikut:
    ```ini
    DB_CONNECTION=mysql
    DB_HOST=127.0.0.1
    DB_PORT=3306
    DB_DATABASE=car_dealer
    DB_USERNAME=root
    DB_PASSWORD=
    SESSION_DRIVER=database
    QUEUE_CONNECTION=sync
    CACHE_STORE=database
    MAIL_MAILER=log
    ```
    `.env` tidak boleh di-commit (sudah di `.gitignore`).
4. _(Opsional, AI Car Advisor, Fase 6)_ Isi kunci OpenAI dan Turnstile langsung di `.env` lokal Anda (nilai asli tidak boleh masuk Git, `.env.example` hanya berisi placeholder kosong):
    ```ini
    OPENAI_API_KEY=
    OPENAI_MODEL=gpt-4o-mini
    TURNSTILE_SITE_KEY=
    TURNSTILE_SECRET_KEY=
    ```
    Tanpa `OPENAI_API_KEY`, widget tetap tampil tetapi setiap pertanyaan dijawab "Advisor sedang sibuk". Buat key di dashboard OpenAI dan atur batas biaya bulanan di sana. Turnstile opsional: isi **kedua** kunci (dari dashboard Cloudflare) untuk mengaktifkannya; bila salah satu kosong, chatbot memakai honeypot dan rate limit saja. Opsional `OPENAI_BASE_URL` (bawaan `https://api.openai.com/v1`) di `config/services.php` bila perlu proxy.

### 3. Migrasi, seed, dan menjalankan aplikasi

```bash
export PATH="$HOME/.config/herd-lite/bin:$PATH"
composer install
npm install
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan storage:link
composer run dev
```

`php artisan db:seed` membuat akun demo (`DemoUserSeeder`), katalog (`CatalogSeeder`: 6 kategori, 7 brand, 3 showroom, 9 mobil `published` dengan warna dan opsi, serta 1 mobil `draft`), dan data contoh customer, test drive, pesanan, dan pesan masuk (`DemoDataSeeder`, lihat bagian 4). Seeder idempoten dan **tidak membuat file gambar**: mobil seed tampil dengan placeholder siluet sampai foto diunggah lewat dashboard. `php artisan storage:link` wajib agar upload di disk `public` bisa diakses lewat `/storage`. Untuk mengosongkan lalu mengisi ulang database dev: `php artisan migrate:fresh --seed`.

**Batas unggahan PHP.** Validasi aplikasi menerima foto sampai 4 MB per file dan 10 file per unggahan, tetapi bawaan `php.ini` (herd-lite: `upload_max_filesize=2M`, `post_max_size=8M`; XAMPP serupa) lebih kecil, sehingga foto 3 MB gagal dengan pesan menyesatkan dan beberapa foto sekaligus ditolak 413. Ubah di `php.ini` herd-lite (`~/.config/herd-lite/bin/php.ini`) dan XAMPP (`C:\xampp\php\php.ini`), lalu restart server:

```ini
upload_max_filesize = 5M
post_max_size = 48M
```

`upload_max_filesize` harus di atas 4 MB; `post_max_size` harus minimal 10 x 4 MB ditambah ruang untuk field form lain.

Aplikasi berjalan di `http://localhost:8000` (tidak bentrok dengan Apache XAMPP di port 80).

### 4. Akun demo

Dibuat oleh `Database\Seeders\DemoUserSeeder` (idempoten, dipanggil dari `DatabaseSeeder`). Semua akun aktif dan email-nya sudah terverifikasi.

| Role     | Nama          | Email                   | Password   | Mendarat di  |
| -------- | ------------- | ----------------------- | ---------- | ------------ |
| admin    | Admin AFA | `admin@afamotors.test`    | `password` | `/dashboard` |
| sales    | Sales AFA | `sales@afamotors.test`    | `password` | `/dashboard` |
| customer | Customer Demo | `customer@afamotors.test` | `password` | `/account`   |

Akun ini hanya untuk pengembangan lokal dan harus dihapus atau diganti sebelum deploy.

#### Data contoh (`DemoDataSeeder`)

`Database\Seeders\DemoDataSeeder` (dipanggil dari `DatabaseSeeder` setelah `CatalogSeeder`) mengisi dashboard dengan data contoh agar daftar, filter, dan laporan tidak kosong:

| Data            | Jumlah | Isi                                                                                                         |
| --------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| Customer        | 8      | `*@demo.afamotors.test` (mis. `budi.santoso@demo.afamotors.test`), password `password`                      |
| Test drive      | 8      | Semua status (`requested`, `confirmed`, `completed`, `cancelled`), jadwal lampau dan mendatang               |
| Pesanan         | 7      | Semua status `OrderStatus`, tunai dan kredit, lengkap dengan riwayat status                                  |
| Pembayaran      | 5      | Booking fee `submitted` atau `approved`; `proof_path` hanya placeholder `payments/test.jpg` (file tidak ada) |
| Pesan masuk     | 8      | Semua `InquiryService`, status `new` dan `replied`, tanggal bervariasi                                       |

Seeder ini hanya berjalan sekali: dilewati bila user `budi.santoso@demo.afamotors.test` sudah ada. Jalankan terpisah dengan `php artisan db:seed --class=DemoDataSeeder` (butuh katalog dan akun demo sudah ada). Untuk mengulang, hapus user `*@demo.afamotors.test` lalu seed ulang, atau `php artisan migrate:fresh --seed`.

## Struktur Folder & Arsitektur

```text
app/
  Enums/                                 Role + enum katalog (FuelType, Transmission, CarCondition, CarStatus, CarBadge, OptionGroup)
  Http/Controllers/RoleHomeController.php  dispatcher GET /home
  Http/Controllers/Dashboard/            CRUD master data (Brand, Category, Showroom, User, Car, CarColor, CarOption, CarImage, CarHotspot)
  Http/Requests/Dashboard/               validasi form dashboard (aturan upload di CatalogImage)
  Http/Middleware/                       EnsureRole, EnsureUserIsActive, SecurityHeaders, HandleInertiaRequests, HandleAppearance
  Http/Responses/RoleRedirectResponse.php  redirect pasca login/registrasi/2FA/passkey
  Models/                                User, Brand, Category, Showroom, Car, CarImage, CarColor, CarOption
  Providers/FortifyServiceProvider.php   auth, view Inertia, rate limiter
  Support/Rupiah.php                     format Rupiah tanpa intl
config/dealer.php                        konfigurasi bisnis dealer
database/{migrations,factories,seeders}/
resources/
  css/app.css                            token desain
  views/app.blade.php                    root template Inertia
  js/
    app.tsx                              pemetaan prefix halaman ke layout
    layouts/                             public, account, dashboard, role, auth, settings
    pages/{public,account,dashboard,auth,settings}/
    components/dashboard/                komponen CRUD dashboard (tabel, toolbar, dialog hapus, form mobil)
    components/public/                   header, footer, wordmark, menu mobile
    lib/{format,roles,dashboard-nav}.ts  helper
    lib/motion/                          modul animasi
    hooks/use-public-surface.ts
routes/{web,settings,dashboard}.php
tests/{Feature,Unit}/
```

### Laravel, Inertia, React

Laravel menangani routing, middleware, Eloquent, dan session. Route halaman memakai `Route::inertia(path, component)` (atau controller yang mengembalikan `Inertia::render`). Inertia mengirim nama komponen (mis. `public/home`) beserta props, lalu React me-render file di `resources/js/pages/`. Props yang dibagikan ke semua halaman (`HandleInertiaRequests::share`): `name` (dari `config('dealer.brand_name')`), `auth.user`, `sidebarOpen`, dan (Fase 6) `aiAdvisor` = `{enabled, turnstile_site_key}`. `turnstile_site_key` hanya berisi nilai bila pengunjung guest dan kunci Turnstile terisi (site key memang untuk browser); secret key dan API key OpenAI tidak pernah dibagikan. Navigasi antar halaman memakai Inertia tanpa reload penuh.

### Peta layout (`resources/js/app.tsx`)

| Prefix komponen | Layout                         | Lenis           | Permukaan                     |
| --------------- | ------------------------------ | --------------- | ----------------------------- |
| `public/`       | `PublicLayout`                 | Ya (`useLenis`) | `.surface-public` (gelap)     |
| `auth/`         | `AuthLayout`                   | Tidak           | `.surface-public` (gelap)     |
| `account/`      | `AccountLayout`                | Tidak           | `.surface-public` (gelap)     |
| `dashboard/`    | `DashboardLayout`              | Tidak           | `:root` (terang netral)       |
| `settings/`     | `[RoleLayout, SettingsLayout]` | Tidak           | tergantung role (lihat bawah) |
| lainnya         | tanpa layout                   | Tidak           | `:root`                       |

`RoleLayout` memilih `DashboardLayout` untuk staf dan `AccountLayout` untuk customer, sehingga halaman pengaturan (profil, keamanan, tampilan) tetap berfungsi untuk semua role. Menu "Tampilan" disembunyikan untuk customer.

### Dua permukaan token (`resources/css/app.css`)

- **`:root`** adalah token terang netral untuk dashboard staf. Mode gelap lewat kelas `.dark` tetap tersedia (toggle appearance). Default appearance adalah `light` (`HandleAppearance`).
- **`.surface-public`** adalah token gelap sinematik dengan aksen oranye-merah (`--primary: oklch(0.668 0.222 35)`). Dipakai oleh halaman `public/`, `auth/`, `account/`, dan `settings/` untuk customer, apa pun pengaturan appearance-nya. Kelas ini diterapkan dua kali: di server oleh `resources/views/app.blade.php` (variabel `$publicSurface`) agar tidak berkedip saat load pertama, dan di klien oleh hook `usePublicSurface` saat navigasi Inertia.
- Font: `--font-display` (Big Shoulders Display), `--font-sans` (Geist), `--font-mono` (Geist Mono) untuk label spek.

## Autentikasi & Session

- **Fortify** menyediakan login, registrasi, reset password, verifikasi email, 2FA, dan passkeys (`config/fortify.php`). View-nya adalah halaman Inertia `auth/*` (didaftarkan di `FortifyServiceProvider::configureViews`). Login memakai email (`username => email`) dan `lowercase_usernames => true`.
- **Session** disimpan di database: `SESSION_DRIVER=database`, tabel `sessions` (dibuat oleh migrasi `0001_01_01_000000_create_users_table.php`), `SESSION_LIFETIME=120` menit. Tabel ini terlihat di phpMyAdmin sebagai bukti penggunaan session.
- **Regenerasi session saat login**: Fortify memanggil `$request->session()->regenerate()` di `PrepareAuthenticatedSession` untuk mencegah session fixation.
- **Autentikasi kustom**: `Fortify::authenticateUsing` mengecek password lalu `is_active`. Bila akun nonaktif, dilempar `ValidationException` dengan pesan `EnsureUserIsActive::MESSAGE` ("Akun Anda telah dinonaktifkan. Silakan hubungi admin dealer."). Password salah tetap menghasilkan error generik, sehingga status akun tidak bocor ke penyerang.

### Redirect berdasarkan role

`App\Http\Responses\RoleRedirectResponse` didaftarkan sebagai singleton untuk empat kontrak Fortify/Passkeys: `LoginResponse`, `RegisterResponse`, `TwoFactorLoginResponse`, dan `PasskeyLoginResponse`. Aturannya:

| Pengguna            | Tujuan setelah login/registrasi                                                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Staf (admin, sales) | Selalu `/dashboard`. `url.intended` dihapus dari session (`session()->forget('url.intended')`) sehingga staf tidak pernah dilempar ke 403 karena URL tujuan milik customer |
| Customer            | `redirect()->intended(route('account'))`: kembali ke URL yang dituju sebelum login (mis. checkout) bila ada, selain itu `/account`                                         |

Untuk permintaan JSON, respons berisi `{"two_factor": false, "redirect": "<url>"}`.

`GET /home` (`role-home`, `RoleHomeController`) mengarahkan ke `User::homePath()`: `/dashboard` untuk staf, `/account` untuk customer. Route ini dipakai sebagai `fortify.home` (`config/fortify.php`, `'home' => '/home'`) dan `redirectUsersTo('/home')` di `bootstrap/app.php`. Dengan begitu pengguna yang sudah login lalu membuka `/login`, `/register`, atau `/email/verify` (middleware `guest`) dikirim ke halaman role-nya sendiri, bukan ke `/dashboard` yang akan menolak customer dengan 403.

### Pemblokiran akun nonaktif

`EnsureUserIsActive` ditambahkan ke grup middleware `web` (`bootstrap/app.php`). Pada setiap request, bila pengguna login tetapi `is_active = false`, ia di-logout, session di-invalidate dan token CSRF diregenerasi, lalu diarahkan ke `/login` dengan pesan di field `email` (untuk request JSON: 403 dengan pesan yang sama). Ini menutup kasus akun dinonaktifkan saat session, cookie remember-me, atau login passkey masih aktif.

### Konfigurasi mobil guest di session _(Fase 4, sudah berjalan)_

`POST /cars/{slug}/configure` (publik, limiter `configurations` 20 per menit per IP) memvalidasi pilihan, menyimpan baris `configurations` (`user_id` null untuk guest) beserta `configuration_option` (harga di-snapshot), lalu menaruh id-nya di session `checkout.configuration_id` dan mengarahkan ke `/checkout`. `/checkout` berada di balik `auth` + `role:customer`, jadi Laravel mencatat `url.intended = /checkout`, guest login atau registrasi, lalu kembali ke checkout dengan konfigurasi yang sama. Pada `GET /checkout` konfigurasi tanpa pemilik di-claim oleh customer yang login; milik orang lain menghasilkan 404; akun staf tidak pernah mendarat di checkout (403 di `/checkout`, `/dashboard` setelah login).

## Role & Hak Akses

Tiga role, disimpan di kolom `users.role` (enum PHP `App\Enums\Role`: `Admin`, `Sales`, `Customer`). Registrasi publik selalu menghasilkan `customer`; akun admin/sales dibuat lewat seeder atau menu Pengguna (`/dashboard/users`) oleh admin.

Matriks hak akses (dari spesifikasi):

| Fitur                                                                   |      Guest       | Customer | Sales | Admin |
| ----------------------------------------------------------------------- | :--------------: | :------: | :---: | :---: |
| Lihat katalog, detail, compare, configurator, kirim inquiry             |        ✅        |    ✅    |  ✅   |  ✅   |
| Checkout, upload bukti transfer, wishlist, booking test drive           |     → login      |    ✅    |  ❌   |  ❌   |
| Verifikasi bukti transfer (approve/reject)                              |        ❌        |    ❌    |  ✅   |  ✅   |
| `/account` (order & test drive milik sendiri)                           |        ❌        |    ✅    |  ❌   |  ❌   |
| `/dashboard` overview, Orders, Test drives, Inquiries, Customers (read) |        ❌        |    ❌    |  ✅   |  ✅   |
| Master data (Cars, Brands, Categories, Showrooms), Users, Reports       |        ❌        |    ❌    |  ❌   |  ✅   |
| Pakai AI Car Advisor                                                    | ✅ (limit ketat) |    ✅    |  ✅   |  ✅   |
| Log & statistik AI Advisor, kill switch, budget token                   |        ❌        |    ❌    |  ❌   |  ✅   |

Matriks ini ditegakkan oleh middleware, Policies, dan feature test untuk tiap baris. Sampai Fase 2 baris `/account`, `/dashboard`, serta master data dan Users (semua `role:admin`, sales mendapat 403) yang ada kodenya.

### Middleware `role:`

`App\Http\Middleware\EnsureRole` didaftarkan sebagai alias `role` di `bootstrap/app.php`. Parameter berupa daftar nilai role yang diizinkan, dipisah koma; bila pengguna tidak ada atau role-nya tidak termasuk daftar, hasilnya `abort(403)`. Contoh di `routes/web.php`:

```php
Route::inertia('/account', 'account/index')->middleware(['auth', 'role:customer'])->name('account');
Route::inertia('/dashboard', 'dashboard/index')->middleware(['auth', 'role:admin,sales'])->name('dashboard');
```

Keputusan desain: `/account` dan `/dashboard` memakai `auth` + `role:` tanpa `verified`, agar alur registrasi lalu kembali ke checkout tidak terhambat verifikasi email selama `MAIL_MAILER=log`. Verifikasi email Fortify tetap aktif dan route pengaturan tetap memakai `verified`.

### Penunjang

- `EnsureUserIsActive`: lihat bagian Autentikasi & Session.
- `User::isStaff()` dan `Role::isStaff()` menentukan staf (admin atau sales). Sisi klien memakai `isStaff()` di `resources/js/lib/roles.ts` dan `navItemsFor()` di `resources/js/lib/dashboard-nav.ts` untuk memfilter menu sidebar per role.
- Policies untuk kepemilikan data (customer hanya melihat order miliknya, termasuk file bukti transfer) _(Direncanakan - Fase 4)_. Master data Fase 2 cukup dijaga middleware `role:admin` karena seluruh grup hanya untuk admin.

## Database

### Tabel `users` (Fase 1, sesuai implementasi)

| Kolom                                                                       | Tipe                             | Keterangan                                                                       |
| --------------------------------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------- |
| `id`                                                                        | bigint                           | PK                                                                               |
| `name`                                                                      | string                           |                                                                                  |
| `email`                                                                     | string                           | unik                                                                             |
| `phone`                                                                     | string(20), nullable             | ditambah migrasi `2026_11_21_000000_add_role_phone_is_active_to_users_table.php` |
| `role`                                                                      | enum(`admin`,`sales`,`customer`) | default `customer`                                                               |
| `is_active`                                                                 | boolean                          | default `true`                                                                   |
| `email_verified_at`                                                         | timestamp, nullable              |                                                                                  |
| `password`                                                                  | string                           | di-hash (cast `hashed`)                                                          |
| `two_factor_secret`, `two_factor_recovery_codes`, `two_factor_confirmed_at` | kolom 2FA Fortify                |                                                                                  |
| `remember_token`, `created_at`, `updated_at`                                |                                  |                                                                                  |

`$fillable` model `User` hanya `name`, `email`, `password`, `phone` (atribut `#[Fillable]`). `role` dan `is_active` tidak pernah mass-assignable; nilai default diatur lewat `$attributes` (`role = customer`, `is_active = true`) dan seeder memakai `forceFill`. Tabel bawaan lain: `sessions`, `cache`, `jobs`, `password_reset_tokens`, dan `passkeys`.

### Tabel katalog (Fase 2, sesuai implementasi)

Tujuh tabel katalog dibuat oleh migrasi `2026_11_22_000001` s.d. `000007` (`create_brands_table` … `create_car_options_table`) dan `2026_11_24_000001_widen_car_options_description`. Harga disimpan sebagai `unsignedBigInteger` rupiah tanpa desimal. Kolom enum disimpan sebagai `string` dan dipetakan ke enum PHP lewat cast. Setiap enum punya `label()` berbahasa Indonesia dan trait `App\Enums\Concerns\HasOptions` (`options()`). ERD ada di [FLOWCHART.md](FLOWCHART.md#erd).

| Tabel         | Kolom                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Catatan                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `brands`      | `name`, `slug` (unik), `logo_path` (nullable)                                                                                                                                                                                                                                                                                                                                                                                                                            | Logo PNG/WebP maks 1 MB. Relasi `restrictOnDelete` dari `cars.brand_id`                                                                                      |
| `categories`  | `name`, `slug` (unik)                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `restrictOnDelete` dari `cars.category_id`                                                                                                                   |
| `showrooms`   | `name`, `city`, `address`, `phone`, `lat`, `lng`                                                                                                                                                                                                                                                                                                                                                                                                                         | Hapus showroom mengosongkan `cars.showroom_id` (`nullOnDelete`)                                                                                              |
| `cars`        | `brand_id`, `category_id`, `showroom_id` (nullable), `name`, `slug` (unik), `year`, `base_price`, `fuel_type`, `transmission`, `engine`, `power_hp`, `torque_nm`, `accel_0_100` (decimal 4,1, nullable), `top_speed`, `range_km` (nullable), `seats`, `mileage_km` (default 0), `condition`, `stock` (default 0), `badge` (nullable), `status` (default `draft`, indeks), `description` (nullable), `hotspots` (JSON, nullable), `is_featured`, `deleted_at`, timestamps | `showroom_id` adalah showroom tempat unit berada. `engine` disimpan `''` bila dikosongkan. Indeks pada `brand_id`, `category_id`, dan `status`. Soft delete. |
| `car_images`  | `car_id` (cascade), `path`, `sort_order` (default 0), `is_cover`                                                                                                                                                                                                                                                                                                                                                                                                         | Satu `is_cover` per mobil                                                                                                                                    |
| `car_colors`  | `car_id` (cascade), `name`, `hex` (char 7), `price_delta` (bigint bertanda, default 0), `image_path` (nullable)                                                                                                                                                                                                                                                                                                                                                          | `price_delta` boleh negatif                                                                                                                                  |
| `car_options` | `car_id` (cascade), `group`, `name`, `description` (string 300, nullable), `price` (default 0), `image_path` (nullable)                                                                                                                                                                                                                                                                                                                                                  | Lebar `description` 300 diatur migrasi `widen_car_options_description`                                                                                       |

Nilai enum (semua di `app/Enums/`):

| Enum           | Nilai                                           |
| -------------- | ----------------------------------------------- |
| `FuelType`     | `petrol`, `diesel`, `hybrid`, `electric`        |
| `Transmission` | `manual`, `automatic`, `cvt`, `dct`             |
| `CarCondition` | `new`, `used`                                   |
| `CarStatus`    | `draft`, `published`, `sold_out`                |
| `CarBadge`     | `new`, `verified`, `electric`, `classic`, `hot` |
| `OptionGroup`  | `wheels`, `interior`, `package`                 |

Aturan data mobil: slug = `Str::slug("{brand} {nama} {tahun}")` dengan akhiran `-2`, `-3`, … bila bentrok (termasuk baris soft-deleted), dibuat saat create dan dibuat ulang hanya bila brand, nama, atau tahun berubah. Hotspot disimpan di `cars.hotspots` sebagai daftar `{x, y, title, description}` dengan `x`, `y` persen 0–100 terhadap foto sampul, maksimal 8, dan penanda bernomor di editor. Foto: unggahan pertama menjadi sampul, mengganti sampul menghapus sampul lama, dan menghapus sampul menaikkan foto dengan `sort_order` terkecil. Menghapus record ikut menghapus file-nya.

### Tabel `inquiries` (Fase 3, sesuai implementasi)

Migrasi `2026_11_25_000001_create_inquiries_table` (jalan di SQLite untuk test dan MariaDB 10.4 untuk dev). Menyimpan pesan dari form `/contact`, dikirim guest maupun user login.

| Kolom                      | Tipe                                 | Keterangan                                                          |
| -------------------------- | ------------------------------------ | ------------------------------------------------------------------- |
| `id`                       | bigint                               | PK                                                                  |
| `name`                     | string(100)                          |                                                                     |
| `email`                    | string(150)                          |                                                                     |
| `phone`                    | string(20), nullable                 | Format sama dengan telepon showroom                                 |
| `service`                  | string(20)                           | Cast ke enum `InquiryService`                                       |
| `message`                  | text                                 | Maksimal 2000 karakter, disimpan dan ditampilkan sebagai teks biasa |
| `status`                   | string(20)                           | Cast ke enum `InquiryStatus`, default `new`                         |
| `handled_by`               | FK `users`, nullable, `nullOnDelete` | Diisi staf yang membalas (Fase 5)                                   |
| `created_at`, `updated_at` | timestamp                            |                                                                     |

Enum baru (keduanya memakai `HasOptions`): `InquiryService` = `buy` (Pembelian), `credit` (Kredit), `trade_in` (Servis & Trade-in), `test_drive` (Test Drive), `other` (Lainnya); `InquiryStatus` = `new` (Baru), `replied` (Dibalas). Hanya `name`, `email`, `phone`, `service`, `message` yang `$fillable`; `status` dan `handled_by` tidak mass-assignable. Staf membalas dari `/dashboard/inquiries`: balasan dikirim lewat email (notifikasi on-demand `InquiryReplied`), lalu `status` = `replied` dan `handled_by` = staf.

### Tabel order & wishlist (Fase 4, sesuai implementasi)

Semua kolom uang bertipe `unsignedBigInteger` (rupiah). Migrasi berjalan di SQLite (test) dan MariaDB 10.4.

| Tabel                    | Kolom penting                                                                                                                                                                                                                                                                                                                 | Catatan                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `configurations`         | user_id? (nullOnDelete), car_id (cascade), car_color_id? (nullOnDelete), total_price                                                                                                                                                                                                                                          | Guest memakai `user_id` null sampai di-claim di checkout                                                                                               |
| `configuration_option`   | configuration_id, car_option_id (cascade), price (snapshot)                                                                                                                                                                                                                                                                   | Pasangan unik                                                                                                                                          |
| `wishlists`              | user_id, car_id (cascade)                                                                                                                                                                                                                                                                                                     | Pasangan unik                                                                                                                                          |
| `orders`                 | code unik (`PM-{yymm}-{seq4}`), user_id, configuration_id (unik, restrict), car_name, color_name, subtotal, booking_fee, payment_scheme (cash/credit), dp_amount?, tenor_months?, monthly_installment?, delivery_method (pickup/delivery), showroom_id?, delivery_address?, status (index), payment_due_at, sales_id?, notes? | `code` jadi route key; urutan bulanan dibuat di dalam transaksi dengan `lockForUpdate`                                                                 |
| `order_status_histories` | order_id (cascade), status, note (maks 255), changed_by? (nullOnDelete)                                                                                                                                                                                                                                                       | Satu baris per perubahan status, termasuk pembuatan ("Pesanan dibuat")                                                                                 |
| `payments`               | order_id (cascade), type, amount, bank_destination, sender_name, sender_bank, transfer_date, proof_path?, status, verified_by?, verified_at?, rejection_note?                                                                                                                                                                 | `amount`, `type`, `status` selalu di-set server; `proof_path` menunjuk disk `local` (private), null untuk pelunasan yang dicatat staf (migrasi Fase 5) |

Enum (semua `HasOptions`): `OrderStatus` (`pending_payment` Menunggu Pembayaran, `waiting_verification` Menunggu Verifikasi, `booking_paid` Booking Lunas, `processing` Diproses, `ready` Unit Siap, `completed` Selesai, `cancelled` Dibatalkan; `tone()` untuk warna pill), `PaymentStatus`, `PaymentType`, `PaymentScheme`, `DeliveryMethod`.

Rumus harga (hanya dihitung server oleh `App\Services\PricingService`; `quoteConfiguration` di `resources/js/lib/pricing.ts` hanya untuk pratinjau): `total = base_price + color.price_delta + sum(option.price)`. Contoh: 485.000.000 + 7.500.000 + 12.000.000 + 3.500.000 = 508.000.000. Total dari klien diabaikan.

### Tabel `test_drives` (Fase 5, sesuai implementasi)

| Kolom          | Tipe                                     | Keterangan                                                                     |
| -------------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| `user_id`      | FK `users`, `cascadeOnDelete`            | Customer pemesan                                                               |
| `car_id`       | FK `cars`, `cascadeOnDelete`             | Relasi `car()` ikut memuat mobil yang di-soft-delete                           |
| `showroom_id`  | FK `showrooms`, nullable, `nullOnDelete` |                                                                                |
| `scheduled_at` | datetime                                 | Jam lokal (`Asia/Jakarta`), index gabungan `car_id, showroom_id, scheduled_at` |
| `status`       | string(20), index                        | Enum `TestDriveStatus`: `requested`, `confirmed`, `completed`, `cancelled`     |
| `sales_id`     | FK `users`, nullable, `nullOnDelete`     | Staf yang pertama kali menangani                                               |
| `notes`        | string(500), nullable                    | Catatan customer (satu-satunya kolom `$fillable`)                              |

Slot dari `config('dealer.test_drive')`: `slots` = 09:00, 11:00, 13:00, 15:00; tanggal besok sampai `max_days_ahead` (30) hari. Timezone aplikasi diset `Asia/Jakarta` (`APP_TIMEZONE`, default di `config/app.php`) supaya jadwal, filter "hari ini", dan kode order bulanan mengikuti jam Indonesia.

### Tabel AI Advisor (Fase 6, sesuai implementasi)

Dibuat oleh migrasi `2026_12_02_000001_create_ai_chat_logs_table` dan `2026_12_02_000002_create_settings_table`. ERD ada di [FLOWCHART.md](FLOWCHART.md#erd).

| Tabel          | Kolom                                                                                                                                                                                                                                                                                                                                                                               | Catatan                                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ai_chat_logs` | `user_id` (nullable, FK `users`, `nullOnDelete`), `ip_hash` char(64) index, `session_id_hash` char(64) index, `question` string(500), `reply_excerpt` string(500) nullable, `recommended_car_ids` JSON nullable, `prompt_tokens` dan `completion_tokens` unsigned int (default 0), `status` string(20) index, `block_reason` string(30) nullable, `created_at` (tanpa `updated_at`) | Satu baris per pesan yang diproses. IP dan session id disimpan sebagai HMAC-SHA256 dengan `APP_KEY` (`AdvisorIdentity`), bukan nilai mentah            |
| `settings`     | `key` string unik, `value` text nullable                                                                                                                                                                                                                                                                                                                                            | Penyimpanan key-value umum lewat `Setting::get()` dan `Setting::put()`. Kunci yang dipakai: `ai_advisor_enabled` (`1`/`0`) dan `ai_daily_token_budget` |

Enum `App\Enums\AiChatStatus` (memakai `HasOptions`, plus `tone()` untuk warna pill): `ok` (Berhasil), `flagged` (Ditandai, kena Moderation), `blocked` (Diblokir, ditolak filter, honeypot, atau kebocoran prompt), `rate_limited` (Kena Limit), `error` (Error, OpenAI tidak tersedia atau keluaran tidak valid). Kolom `block_reason` berisi alasan singkat: `html`, `sql`, `code`, `url`, `prompt_injection`, `invalid_chars`, `empty`, `too_long`, `bot`, `moderation`, `prompt_leak`, `off_topic`, `invalid_output`, `unavailable`, atau `cache`.

Nilai bawaan ada di `config('dealer.ai_advisor')` (`enabled` true, `daily_token_budget` 200.000, `max_input_chars` 500, `max_output_tokens` 400, `max_reply_chars` 1.200, `history_messages` 6, `max_turns` 20, `max_cards` 3, `answer_cache_minutes` 10, `limits.*`, `lockout.*`). Kill switch dan budget harian yang disimpan di tabel `settings` (diubah admin) mengalahkan nilai bawaan config.

## Workflow Bisnis & State Machine

Ringkasan per role (detail visual di [FLOWCHART.md](FLOWCHART.md)). Alur penjualan end-to-end (guest → checkout → upload bukti → verifikasi sales → proses → pelunasan → selesai) dan test drive sudah berjalan (Fase 4–5).

- **Guest ke customer** ([diagram](FLOWCHART.md#alur-guest--customer)): menjelajah katalog, filter, compare; configure mobil (disimpan di session); checkout memaksa login/registrasi lalu kembali ke checkout; isi kontak, skema bayar (cash atau kredit dengan DP dan tenor), pickup atau delivery; order dibuat dengan status `pending_payment`; transfer booking fee lalu upload bukti, status menjadi `waiting_verification`; setelah sales approve menjadi `booking_paid`, bila ditolak customer upload ulang; customer memantau timeline di `/account`.
- **Sales** ([diagram](FLOWCHART.md#verifikasi-pembayaran--proses-order-sales)) (Fase 5): antrean Verifikasi Pembayaran `/dashboard/payments` (lihat bukti di dialog, approve atau reject dengan alasan 5–200 karakter) → order `booking_paid`; "Tugaskan ke saya" mengisi `sales_id`; tombol "Tandai: Diproses" lalu "Tandai: Unit Siap"; "Catat pelunasan" (nominal default `subtotal − booking_fee`, diterima via rekening dealer/Tunai/Leasing) membuat payment `remaining` berstatus `approved` dan menyelesaikan order (`completed`); "Batalkan" wajib alasan. Kelola test drive dan balas inquiry. Semua aksi lewat `App\Services\PaymentVerificationService` dan `App\Services\OrderFulfillmentService` (row lock `lockForUpdate`, transisi lewat `OrderStatusService`).
- **Stok**: approve booking fee mengambil satu unit (`CarStockService::reserve`, stok 0 → mobil `sold_out`); membatalkan order yang sudah `booking_paid`/`processing`/`ready` mengembalikan unit (`release`, `sold_out` → `published`).
- **Admin** ([diagram](FLOWCHART.md#alur-admin)): master data (Brand, Kategori, Showroom, Pengguna, Mobil) sejak Fase 2; semua tugas sales dan **Laporan** `/dashboard/reports` (Fase 5). **AI Advisor** `/dashboard/ai-advisor` (Fase 6): statistik pemakaian, log percakapan, kill switch, budget token harian, hapus semua log.
- **Test drive** ([diagram](FLOWCHART.md#booking-test-drive)) (Fase 5): customer klik "Jadwalkan Test Drive" di detail mobil (`published`) → dialog pilih showroom, tanggal, jam → `requested`. Guest diarahkan ke `GET /cars/{slug}/test-drive` (butuh login) yang setelah login kembali ke detail dengan `?jadwal=1` sehingga dialog langsung terbuka. Satu booking aktif per customer per mobil; slot (mobil + showroom + waktu) yang sudah aktif ditolak. Customer bisa membatalkan selama jadwal belum lewat. Staf: konfirmasi (`requested → confirmed`), ubah jadwal (otomatis `confirmed`), tandai selesai (`confirmed → completed`), batalkan.
- **Status order** ([diagram](FLOWCHART.md#state-diagram-status-order)): `pending_payment` → `waiting_verification` | `cancelled`; `waiting_verification` → `booking_paid` | `pending_payment` (reject) | `cancelled`; `booking_paid` → `processing` | `cancelled`; `processing` → `ready` | `cancelled`; `ready` → `completed` | `cancelled`; `completed` dan `cancelled` final. Transisi hanya lewat `OrderStatusService::transition` (transaksi, validasi `ALLOWED`, melempar `InvalidOrderTransition`) yang menulis `order_status_histories` (dengan `changed_by`). Staf hanya boleh memindah manual ke `processing`, `ready`, `cancelled`; `booking_paid`/`pending_payment` hanya lewat verifikasi pembayaran, `completed` hanya lewat catat pelunasan.
- **Status pembayaran** ([diagram](FLOWCHART.md#state-diagram-status-pembayaran)): `submitted` (upload customer) → `approved` atau `rejected` (staf, mengisi `verified_by`, `verified_at`, `rejection_note`). Pembayaran yang sudah diverifikasi tidak bisa diverifikasi ulang.
- **Email notifikasi** (Fase 5, `app/Notifications`, channel `mail`, dikirim setelah transaksi commit): `OrderPlaced` (order dibuat + rekening + batas bayar), `PaymentApproved`, `PaymentRejected` (dengan alasan), `OrderStatusChanged` (diproses, unit siap, selesai, dibatalkan), `TestDriveUpdated` (dikonfirmasi, jadwal diubah, dibatalkan staf), `InquiryReplied` (on-demand ke email pengirim). Lokal `MAIL_MAILER=log`: email tercatat di `storage/logs/laravel.log` (cari baris `Subject:`); untuk inbox sungguhan isi kredensial Mailtrap sandbox di `.env`.
- **Autentikasi** ([diagram](FLOWCHART.md#sequence-autentikasi--session)): sudah berjalan di Fase 1.

## Daftar Route

Sumber: `php artisan route:list --except-vendor` (route aplikasi) dan route Fortify/Passkeys. Kolom Middleware tidak menyebut grup `web` yang berlaku untuk semua.

### Route aplikasi

| Method   | URL                                       | Name                                    | Middleware                                         | Role                                                |
| -------- | ----------------------------------------- | --------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| GET      | `/`                                       | `home`                                  | -                                                  | Publik                                              |
| GET      | `/cars`                                   | `cars.index`                            | -                                                  | Publik                                              |
| GET      | `/cars/{car:slug}`                        | `cars.show`                             | -                                                  | Publik                                              |
| GET      | `/compare`                                | `compare`                               | -                                                  | Publik                                              |
| GET      | `/contact`                                | `contact`                               | -                                                  | Publik                                              |
| POST     | `/contact`                                | `contact.store`                         | `throttle:inquiries`                               | Publik                                              |
| POST     | `/ai-advisor/messages`                    | `ai-advisor.store`                      | `throttle:ai-advisor`                              | Publik (guest dan semua role; limit berbeda)        |
| DELETE   | `/ai-advisor/messages`                    | `ai-advisor.destroy`                    | -                                                  | Publik (mengosongkan riwayat percakapan di session) |
| GET      | `/home`                                   | `role-home`                             | `auth`                                             | Semua role login (redirect sesuai role)             |
| GET      | `/account`                                | `account`                               | `auth`, `role:customer`                            | customer                                            |
| GET      | `/cars/{car:slug}/configure`              | `cars.configure`                        | -                                                  | Publik (hanya mobil `published`)                    |
| POST     | `/cars/{car:slug}/configure`              | `cars.configure.store`                  | `throttle:configurations`                          | Publik                                              |
| GET      | `/checkout`                               | `checkout.show`                         | `auth`, `role:customer`                            | customer                                            |
| POST     | `/checkout`                               | `checkout.store`                        | `auth`, `role:customer`                            | customer                                            |
| GET      | `/account/orders`                         | `account.orders.index`                  | `auth`, `role:customer`                            | customer (pesanan sendiri)                          |
| GET      | `/account/orders/{order:code}`            | `account.orders.show`                   | `auth`, `role:customer`                            | customer pemilik (policy `view`)                    |
| POST     | `/account/orders/{order:code}/payments`   | `account.orders.payments.store`         | `auth`, `role:customer`, `throttle:payment-proofs` | customer pemilik, status `pending_payment`          |
| GET      | `/account/wishlist`                       | `account.wishlist`                      | `auth`, `role:customer`                            | customer                                            |
| POST     | `/wishlist/{car:slug}`                    | `wishlist.toggle`                       | `auth`, `role:customer`                            | customer (mobil `published` atau `sold_out`)        |
| GET      | `/payments/{payment}/proof`               | `payments.proof`                        | `auth`                                             | pemilik order atau staf (policy `viewProof`)        |
| GET      | `/account/test-drives`                    | `account.test-drives`                   | `auth`, `role:customer`                            | customer (jadwal sendiri)                           |
| POST     | `/account/test-drives/{testDrive}/cancel` | `account.test-drives.cancel`            | `auth`, `role:customer`                            | customer pemilik, jadwal aktif & belum lewat        |
| GET      | `/cars/{car:slug}/test-drive`             | `cars.test-drive`                       | `auth`, `role:customer`                            | customer (redirect ke detail `?jadwal=1`)           |
| POST     | `/cars/{car:slug}/test-drive`             | `cars.test-drive.store`                 | `auth`, `role:customer`, `throttle:test-drives`    | customer, mobil `published`                         |
| GET      | `/dashboard`                              | `dashboard`                             | `auth`, `role:admin,sales`                         | admin, sales (`DashboardController`, KPI + chart)   |
| ANY      | `/settings`                               | -                                       | `auth`                                             | Semua role login (redirect ke `/settings/profile`)  |
| GET      | `/settings/profile`                       | `profile.edit`                          | `auth`                                             | Semua role login                                    |
| PATCH    | `/settings/profile`                       | `profile.update`                        | `auth`                                             | Semua role login                                    |
| DELETE   | `/settings/profile`                       | `profile.destroy`                       | `auth`, `verified`                                 | Semua role login                                    |
| GET      | `/settings/security`                      | `security.edit`                         | `auth`, `verified`, `RequirePassword`              | Semua role login                                    |
| PUT      | `/settings/password`                      | `user-password.update`                  | `auth`, `verified`, `throttle:6,1`                 | Semua role login                                    |
| GET      | `/settings/appearance`                    | `appearance.edit`                       | `auth`, `verified`                                 | Semua role login                                    |
| GET      | `/.well-known/passkey-endpoints`          | `well-known.passkeys`                   | -                                                  | Publik                                              |
| GET      | `/up`                                     | -                                       | -                                                  | Publik (health check)                               |
| GET, PUT | `/storage/{path}`                         | `storage.local`, `storage.local.upload` | -                                                  | Dilindungi signed URL (disk `local` bawaan Laravel) |

Di lingkungan dev juga terdaftar `GET /_inertia/devtools/entries` dan `/_inertia/devtools/entries/{id}` dari paket Inertia DevTools.

### Route dashboard master data (Fase 2)

Didefinisikan di `routes/dashboard.php`, seluruhnya di grup `auth` + `role:admin` (sales mendapat 403). Child mobil (warna, opsi, foto, hotspot) memakai `scopeBindings()` sehingga id anak milik mobil lain menghasilkan 404. Sumber: `php artisan route:list --path=dashboard`.

| Method     | URL                                          | Name                             | Controller                              |
| ---------- | -------------------------------------------- | -------------------------------- | --------------------------------------- |
| GET        | `/dashboard/brands`                          | `dashboard.brands.index`         | `Dashboard\BrandController@index`       |
| POST       | `/dashboard/brands`                          | `dashboard.brands.store`         | `Dashboard\BrandController@store`       |
| PUT, PATCH | `/dashboard/brands/{brand}`                  | `dashboard.brands.update`        | `Dashboard\BrandController@update`      |
| DELETE     | `/dashboard/brands/{brand}`                  | `dashboard.brands.destroy`       | `Dashboard\BrandController@destroy`     |
| GET        | `/dashboard/categories`                      | `dashboard.categories.index`     | `Dashboard\CategoryController@index`    |
| POST       | `/dashboard/categories`                      | `dashboard.categories.store`     | `Dashboard\CategoryController@store`    |
| PUT, PATCH | `/dashboard/categories/{category}`           | `dashboard.categories.update`    | `Dashboard\CategoryController@update`   |
| DELETE     | `/dashboard/categories/{category}`           | `dashboard.categories.destroy`   | `Dashboard\CategoryController@destroy`  |
| GET        | `/dashboard/showrooms`                       | `dashboard.showrooms.index`      | `Dashboard\ShowroomController@index`    |
| POST       | `/dashboard/showrooms`                       | `dashboard.showrooms.store`      | `Dashboard\ShowroomController@store`    |
| PUT, PATCH | `/dashboard/showrooms/{showroom}`            | `dashboard.showrooms.update`     | `Dashboard\ShowroomController@update`   |
| DELETE     | `/dashboard/showrooms/{showroom}`            | `dashboard.showrooms.destroy`    | `Dashboard\ShowroomController@destroy`  |
| GET        | `/dashboard/cars`                            | `dashboard.cars.index`           | `Dashboard\CarController@index`         |
| GET        | `/dashboard/cars/create`                     | `dashboard.cars.create`          | `Dashboard\CarController@create`        |
| POST       | `/dashboard/cars`                            | `dashboard.cars.store`           | `Dashboard\CarController@store`         |
| GET        | `/dashboard/cars/{car}/edit`                 | `dashboard.cars.edit`            | `Dashboard\CarController@edit`          |
| PUT, PATCH | `/dashboard/cars/{car}`                      | `dashboard.cars.update`          | `Dashboard\CarController@update`        |
| DELETE     | `/dashboard/cars/{car}`                      | `dashboard.cars.destroy`         | `Dashboard\CarController@destroy`       |
| PATCH      | `/dashboard/cars/{car}/restore`              | `dashboard.cars.restore`         | `Dashboard\CarController@restore`       |
| POST       | `/dashboard/cars/{car}/colors`               | `dashboard.cars.colors.store`    | `Dashboard\CarColorController@store`    |
| PUT        | `/dashboard/cars/{car}/colors/{color}`       | `dashboard.cars.colors.update`   | `Dashboard\CarColorController@update`   |
| DELETE     | `/dashboard/cars/{car}/colors/{color}`       | `dashboard.cars.colors.destroy`  | `Dashboard\CarColorController@destroy`  |
| POST       | `/dashboard/cars/{car}/options`              | `dashboard.cars.options.store`   | `Dashboard\CarOptionController@store`   |
| PUT        | `/dashboard/cars/{car}/options/{option}`     | `dashboard.cars.options.update`  | `Dashboard\CarOptionController@update`  |
| DELETE     | `/dashboard/cars/{car}/options/{option}`     | `dashboard.cars.options.destroy` | `Dashboard\CarOptionController@destroy` |
| POST       | `/dashboard/cars/{car}/images`               | `dashboard.cars.images.store`    | `Dashboard\CarImageController@store`    |
| PATCH      | `/dashboard/cars/{car}/images/order`         | `dashboard.cars.images.order`    | `Dashboard\CarImageController@order`    |
| PATCH      | `/dashboard/cars/{car}/images/{image}/cover` | `dashboard.cars.images.cover`    | `Dashboard\CarImageController@cover`    |
| DELETE     | `/dashboard/cars/{car}/images/{image}`       | `dashboard.cars.images.destroy`  | `Dashboard\CarImageController@destroy`  |
| PUT        | `/dashboard/cars/{car}/hotspots`             | `dashboard.cars.hotspots.update` | `Dashboard\CarHotspotController@update` |
| GET        | `/dashboard/users`                           | `dashboard.users.index`          | `Dashboard\UserController@index`        |
| POST       | `/dashboard/users`                           | `dashboard.users.store`          | `Dashboard\UserController@store`        |
| PUT, PATCH | `/dashboard/users/{user}`                    | `dashboard.users.update`         | `Dashboard\UserController@update`       |
| DELETE     | `/dashboard/users/{user}`                    | `dashboard.users.destroy`        | `Dashboard\UserController@destroy`      |

Parameter query indeks: `q` (cari), `page`; mobil juga `brand`, `category`, `status`, `trashed=1`, `view=cards|list`; pengguna juga `role`, `active`. Paginasi 10 per halaman dengan `withQueryString()`.

### Route dashboard operasional (Fase 5)

Semua memakai `auth` + `role:admin,sales`, kecuali Laporan dan AI Advisor (`role:admin`).

| Method | URL                                           | Name                                | Controller                                        |
| ------ | --------------------------------------------- | ----------------------------------- | ------------------------------------------------- |
| GET    | `/dashboard/payments`                         | `dashboard.payments.index`          | `Dashboard\PaymentVerificationController@index`   |
| POST   | `/dashboard/payments/{payment}/approve`       | `dashboard.payments.approve`        | `Dashboard\PaymentVerificationController@approve` |
| POST   | `/dashboard/payments/{payment}/reject`        | `dashboard.payments.reject`         | `Dashboard\PaymentVerificationController@reject`  |
| GET    | `/dashboard/orders`                           | `dashboard.orders.index`            | `Dashboard\OrderController@index`                 |
| GET    | `/dashboard/orders/{order:code}`              | `dashboard.orders.show`             | `Dashboard\OrderController@show`                  |
| POST   | `/dashboard/orders/{order:code}/assign`       | `dashboard.orders.assign`           | `Dashboard\OrderController@assign`                |
| POST   | `/dashboard/orders/{order:code}/status`       | `dashboard.orders.status`           | `Dashboard\OrderController@status`                |
| POST   | `/dashboard/orders/{order:code}/settlement`   | `dashboard.orders.settle`           | `Dashboard\OrderController@settle`                |
| GET    | `/dashboard/test-drives`                      | `dashboard.test-drives.index`       | `Dashboard\TestDriveController@index`             |
| POST   | `/dashboard/test-drives/{testDrive}/confirm`  | `dashboard.test-drives.confirm`     | `Dashboard\TestDriveController@confirm`           |
| POST   | `/dashboard/test-drives/{testDrive}/complete` | `dashboard.test-drives.complete`    | `Dashboard\TestDriveController@complete`          |
| POST   | `/dashboard/test-drives/{testDrive}/cancel`   | `dashboard.test-drives.cancel`      | `Dashboard\TestDriveController@cancel`            |
| PUT    | `/dashboard/test-drives/{testDrive}/schedule` | `dashboard.test-drives.reschedule`  | `Dashboard\TestDriveController@reschedule`        |
| GET    | `/dashboard/inquiries`                        | `dashboard.inquiries.index`         | `Dashboard\InquiryController@index`               |
| POST   | `/dashboard/inquiries/{inquiry}/reply`        | `dashboard.inquiries.reply`         | `Dashboard\InquiryController@reply`               |
| DELETE | `/dashboard/inquiries/{inquiry}`              | `dashboard.inquiries.destroy`       | `Dashboard\InquiryController@destroy`             |
| GET    | `/dashboard/customers`                        | `dashboard.customers.index`         | `Dashboard\CustomerController@index`              |
| GET    | `/dashboard/reports`                          | `dashboard.reports.index`           | `Dashboard\ReportController` (admin saja)         |
| GET    | `/dashboard/ai-advisor`                       | `dashboard.ai-advisor.index`        | `Dashboard\AiAdvisorController` (admin saja)      |
| PUT    | `/dashboard/ai-advisor/settings`              | `dashboard.ai-advisor.settings`     | `Dashboard\AiAdvisorController` (admin saja)      |
| DELETE | `/dashboard/ai-advisor/logs`                  | `dashboard.ai-advisor.logs.destroy` | `Dashboard\AiAdvisorController` (admin saja)      |

Query: pembayaran `status` (`submitted` default, `approved`, `rejected`) dan `q`; pesanan `status`, `q`; test drive `status`, `when` (`today`, `upcoming`, `past`), `q`; inquiry `status`, `q`; laporan `year`. Shared prop `dashboard` (staf saja, lazy) berisi `pending_payments`, `new_inquiries`, `requested_test_drives` untuk badge sidebar.

### Route autentikasi (Fortify dan Passkeys)

| Method | URL                                         | Name                                   | Middleware                                          | Role             |
| ------ | ------------------------------------------- | -------------------------------------- | --------------------------------------------------- | ---------------- |
| GET    | `/login`                                    | `login`                                | `guest:web`                                         | Guest            |
| POST   | `/login`                                    | `login.store`                          | `guest:web`, `throttle:login`                       | Guest            |
| POST   | `/logout`                                   | `logout`                               | `auth:web`                                          | Semua role login |
| GET    | `/register`                                 | `register`                             | `guest:web`                                         | Guest            |
| POST   | `/register`                                 | `register.store`                       | `guest:web`                                         | Guest            |
| GET    | `/forgot-password`                          | `password.request`                     | `guest:web`                                         | Guest            |
| POST   | `/forgot-password`                          | `password.email`                       | `guest:web`                                         | Guest            |
| GET    | `/reset-password/{token}`                   | `password.reset`                       | `guest:web`                                         | Guest            |
| POST   | `/reset-password`                           | `password.update`                      | `guest:web`                                         | Guest            |
| GET    | `/email/verify`                             | `verification.notice`                  | `auth:web`                                          | Semua role login |
| GET    | `/email/verify/{id}/{hash}`                 | `verification.verify`                  | `auth:web`, `signed`, `throttle:6,1`                | Semua role login |
| POST   | `/email/verification-notification`          | `verification.send`                    | `auth:web`, `throttle:6,1`                          | Semua role login |
| GET    | `/user/confirm-password`                    | `password.confirm`                     | `auth:web`                                          | Semua role login |
| POST   | `/user/confirm-password`                    | `password.confirm.store`               | `auth:web`                                          | Semua role login |
| GET    | `/user/confirmed-password-status`           | `password.confirmation`                | `auth:web`                                          | Semua role login |
| GET    | `/two-factor-challenge`                     | `two-factor.login`                     | `guest:web`                                         | Guest            |
| POST   | `/two-factor-challenge`                     | `two-factor.login.store`               | `guest:web`, `throttle:two-factor`                  | Guest            |
| POST   | `/user/two-factor-authentication`           | `two-factor.enable`                    | `auth:web`, `password.confirm`                      | Semua role login |
| DELETE | `/user/two-factor-authentication`           | `two-factor.disable`                   | `auth:web`, `password.confirm`                      | Semua role login |
| POST   | `/user/confirmed-two-factor-authentication` | `two-factor.confirm`                   | `auth:web`, `password.confirm`                      | Semua role login |
| GET    | `/user/two-factor-qr-code`                  | `two-factor.qr-code`                   | `auth:web`, `password.confirm`                      | Semua role login |
| GET    | `/user/two-factor-secret-key`               | `two-factor.secret-key`                | `auth:web`, `password.confirm`                      | Semua role login |
| GET    | `/user/two-factor-recovery-codes`           | `two-factor.recovery-codes`            | `auth:web`, `password.confirm`                      | Semua role login |
| POST   | `/user/two-factor-recovery-codes`           | `two-factor.regenerate-recovery-codes` | `auth:web`, `password.confirm`                      | Semua role login |
| GET    | `/passkeys/login/options`                   | `passkey.login-options`                | `guest:web`, `throttle:passkeys`                    | Guest            |
| POST   | `/passkeys/login`                           | `passkey.login`                        | `guest:web`, `throttle:passkeys`                    | Guest            |
| GET    | `/passkeys/confirm/options`                 | `passkey.confirm-options`              | `auth:web`, `throttle:passkeys`                     | Semua role login |
| POST   | `/passkeys/confirm`                         | `passkey.confirm`                      | `auth:web`, `throttle:passkeys`                     | Semua role login |
| GET    | `/user/passkeys/options`                    | `passkey.registration-options`         | `auth:web`, `password.confirm`, `throttle:passkeys` | Semua role login |
| POST   | `/user/passkeys`                            | `passkey.store`                        | `auth:web`, `password.confirm`, `throttle:passkeys` | Semua role login |
| DELETE | `/user/passkeys/{passkey}`                  | `passkey.destroy`                      | `auth:web`, `password.confirm`                      | Semua role login |

Catatan route publik Fase 3: `/cars/{car:slug}` memakai route-model binding lewat `slug` dan mengembalikan 404 untuk mobil `draft`, soft-deleted, atau slug yang tidak dikenal; `POST /contact` dibatasi limiter `inquiries` (lihat bagian Keamanan). Tabel di atas dibuat ulang dari `php artisan route:list --except-vendor`.

Semua route fase 1–6 sudah ada; route AI Advisor publik (`POST` dan `DELETE /ai-advisor/messages`) ditambahkan di Fase 6, dan `/dashboard/ai-advisor*` ada di tabel dashboard di bawah. Setelah mengubah route, jalankan `php artisan wayfinder:generate --with-form` agar fungsi route TypeScript ikut diperbarui.

## Fitur per Halaman & Daftar CRUD

### Halaman Fase 1 (sudah ada)

| Halaman                                                                                                                                  | Komponen          | Layout                          | Isi                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                                                                                                      | `public/home`     | `PublicLayout`                  | Beranda publik, lihat bagian "Halaman publik (Fase 3)" di bawah                                                                  |
| `/login`, `/register`, `/forgot-password`, `/reset-password/{token}`, `/email/verify`, `/two-factor-challenge`, `/user/confirm-password` | `auth/*`          | `AuthLayout`                    | Halaman auth starter kit, berbahasa Indonesia, tampil gelap                                                                      |
| `/account`                                                                                                                               | `account/index`   | `AccountLayout`                 | Placeholder area customer dengan header dan footer situs, tanpa Lenis                                                            |
| `/dashboard`                                                                                                                             | `dashboard/index` | `DashboardLayout`               | Placeholder area staf, sidebar difilter per role, tanpa Lenis                                                                    |
| `/settings/profile`, `/settings/security`, `/settings/appearance`                                                                        | `settings/*`      | `RoleLayout` + `SettingsLayout` | Pengaturan starter kit untuk semua role. Label navigasi sudah berbahasa Indonesia, isi dalam halaman masih Inggris sampai Fase 7 |

Pembantu format uang: `App\Support\Rupiah` (PHP) dan `resources/js/lib/format.ts` (TypeScript) menghasilkan format yang identik: `Rp 485.000.000` dan bentuk singkat `Rp 9,8 jt` (juta, `jt`) atau `M` (miliar) dengan satu desimal pembulatan half-up memakai aritmetika bilangan bulat. Nilai di bawah 1 juta memakai format penuh; angka negatif diawali `-`. Nilai bisnis (booking fee `5_000_000`, batas bayar 24 jam, rekening bank dummy BCA/Mandiri/BNI, bunga flat 5%/tahun, opsi DP `[20, 25, 30, 40, 50]`, tenor `[12, 24, 36, 48, 60]`, dan `brand_name` "AFA Motors") ada di `config/dealer.php`.

### Halaman publik (Fase 3, sudah ada)

Semua memakai `PublicLayout` (dark cinematic, Lenis, header dan footer situs, tray compare) dan terbuka untuk guest maupun semua role (`PublicAccessTest`). Teks antarmuka berbahasa Indonesia.

**Aturan visibilitas.** Katalog, Beranda, dan "Serupa" hanya menampilkan mobil `published` (`Car::scopePublished`). Detail dan Compare juga menerima `sold_out` (`Car::scopeVisible`), ditandai label "Terjual" dan tanpa tombol Test Drive. Mobil `draft` atau soft-deleted menghasilkan 404 di detail dan dibuang diam-diam dari katalog, Beranda, dan Compare. Foto seed tidak diunduh: tiap slot gambar memakai `CarPhoto` yang jatuh ke placeholder (wordmark brand, nomor, cahaya ember) bila mobil belum punya foto; foto asli diunggah lewat dashboard.

| Halaman               | Komponen                                                      | Isi                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                   | `public/home` + `components/public/home/*` (`HomeController`) | Urutan: preloader, hero (CTA ke `/cars`), marquee brand (link `/cars?brand={slug}`), pernyataan (kata menyala saat scroll), Unit Unggulan (maks 6, scroll horizontal pinned hanya desktop, carousel swipe di bawah 1024 px, jatuh ke 6 mobil terbaru bila belum ada yang `is_featured`), layanan, statistik (count-up; angka final sudah ada di DOM), Penawaran Terbaik (maks 4: badge `hot`, lalu "Great deal", lalu harga termurah), testimoni statis, CTA ganda (Test Drive ke `/contact?service=test_drive`, Kontak ke `/contact`) |
| `/cars`               | `public/cars/index` (`CarCatalogController`)                  | Katalog dengan filter, urut, dan tampilan grid atau daftar. Parameter query di bawah. 12 per halaman, `withQueryString()`. Keadaan kosong bila tidak ada hasil atau halaman melewati batas                                                                                                                                                                                                                                                                                                                                             |
| `/cars/{slug}`        | `public/cars/show` (`CarDetailController`)                    | Hero dengan pemilih warna, galeri, fitur (hotspot), spesifikasi, simulator kredit, mobil serupa, tombol "Bandingkan", dan "Jadwalkan Test Drive" ke `/contact?car={slug}&service=test_drive`                                                                                                                                                                                                                                                                                                                                           |
| `/compare?cars=a,b,c` | `public/compare` (`CompareController`)                        | Tabel berdampingan maks 3 mobil; nilai terbaik per baris ditandai ember dan teks "(terbaik)"                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `/contact`            | `public/contact` (`ContactController`)                        | Peta Leaflet semua showroom, daftar showroom, form inquiry                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Parameter katalog** (dinormalisasi di `App\Support\CatalogFilters`; nilai tidak valid dibuang dan kembali ke default, tidak pernah redirect validasi atau 500): `q` (nama mobil atau brand, `like`), `brand` dan `category` (slug dipisah koma), `fuel`, `transmission` (satu nilai enum), `price_min`, `price_max` (bilangan bulat rupiah tidak negatif), `sort` = `latest` (default, `created_at` terbaru), `price_asc`, `price_desc`, atau `year_desc`, `view` = `grid` (default) atau `list`, dan `page`.

**Price meter** (`App\Support\PriceMeter`). Per kategori dihitung median `base_price` mobil `published`. Harga `<= 0,9 x median` berlabel `great` ("Great deal"), `<= 1,1 x median` berlabel `fair` ("Fair price"), selain itu tidak ada meter. Kategori dengan kurang dari 3 mobil `published` tidak punya meter. Label tetap berbahasa Inggris sesuai spesifikasi. Median dihitung sekali per request dan dipakai bersama oleh kartu dan urutan "Penawaran Terbaik" di Beranda, sehingga keduanya selalu sepakat.

**Simulator kredit** (`resources/js/lib/pricing.ts`, dikunci oleh `CreditSimulatorTest` di sisi PHP dan `pricing.test.ts` di sisi TypeScript; bunga flat). Parameter dari `config('dealer.credit')`: bunga 0,05, DP 20/25/30/40/50 persen, tenor 12/24/36/48/60 bulan.

```
dp      = round(harga x dp% / 100)
pokok   = harga - dp
bunga   = round(pokok x rate x tenor / 12)
cicilan = ceil((pokok + bunga) / tenor)
total   = dp + pokok + bunga
```

Fixture yang direproduksi kedua sisi: harga 485.000.000, DP 30%, tenor 36, bunga 0,05 menghasilkan DP 145.500.000, pokok 339.500.000, bunga 50.925.000, cicilan 10.845.139 per bulan, total 535.925.000. Teks "mulai" di kartu memakai DP pertama (20%) dan tenor terakhir (60 bulan), ditampilkan sebagai `Rp 9,8 jt / bln`.

**Compare dan tray.** Isi perbandingan hidup di URL (`/compare?cars=slug-a,slug-b,slug-c`) sehingga bisa dibagikan. Tray sisi klien (`localStorage` kunci `pm-compare`, daftar `{slug, name}`) memuat maksimal 3 mobil unik: menambah yang keempat ditolak dengan toast, menambah mobil yang sama dua kali tidak menggandakan. Server membuang slug yang tidak dikenal, `draft`, atau soft-deleted sebelum memotong ke 3, sehingga data tray basi (mobil yang kemudian di-unpublish) hilang dari halaman, dan halaman menyelaraskan tray dengan hasilnya. `cars` yang bukan string menghasilkan halaman kosong dengan tautan ke `/cars`.

**Inquiry** (`POST /contact`, `InquiryRequest`). Form memakai `<Form>` Inertia dan toast sukses lewat `Inertia::flash('toast', ...)`. Perlindungan: (1) honeypot, input `website` tersembunyi (di luar layar, `aria-hidden`, `tabindex=-1`, `autocomplete=off`); bila terisi respons dibuat persis seperti sukses tetapi tidak ada baris yang disimpan; (2) limiter `inquiries` di `AppServiceProvider`, 3 per menit dan 20 per hari per IP, bila terlampaui redirect kembali dengan toast galat "Terlalu banyak pesan terkirim. Coba lagi nanti." (bukan halaman 429); (3) `message` maksimal 2000 karakter dan teks seperti `<script>` disimpan dan dirender sebagai teks biasa. Turnstile hanya dipasang di chatbot AI Advisor (Fase 6), bukan di form inquiry; form inquiry tetap memakai honeypot dan limiter. `?car={slug}` dan `?service=` mengisi form di muka; nilai tidak valid atau mobil `draft` diabaikan.

**Peta.** Leaflet vanilla (paket npm `leaflet`, tanpa `react-leaflet`) dengan tile OpenStreetMap `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` (atribusi wajib tampil), penanda `L.divIcon` titik ember (menghindari path ikon bawaan yang rusak di Vite), `scrollWheelZoom: false`, popup berisi nama, alamat, dan telepon, dan `map.remove()` saat unmount. CSS Leaflet hanya di-import di `showroom-map.tsx`. Tanpa baris showroom peta jatuh ke tampilan seluruh Indonesia. Aplikasi belum punya CSP, jadi tidak ada perubahan header.

**Stabilitas slug mobil.** Slug mobil adalah URL publik, sehingga tidak berubah saat sebuah brand diganti namanya (hanya `brands.slug` yang ikut). Slug mobil dibuat ulang hanya ketika `brand_id`, `name`, atau `year` mobil itu sendiri diubah lewat form mobil.

**Preloader dan transisi.** Preloader tampil sekali per sesi browser (`sessionStorage` `pm-preloaded`) dan dilewati pada `prefers-reduced-motion`. Karena aplikasi di-SSR, overlay selalu dirender (server dan klien sama); skrip inline di `<head>` `app.blade.php` menambah kelas `html.pm-preloaded` pada kunjungan ulang dan CSS menyembunyikan `[data-preloader]` sebelum cat pertama. Failsafe CSS murni menyembunyikan overlay setelah 4 detik bila JS tidak jalan. Tirai transisi halaman (`page-transition.tsx`) hanya muncul pada kunjungan GET Inertia ke path berbeda di origin yang sama, tanpa `only`/`except`, dengan `preserveState === false`, dan bukan prefetch; jadi filter katalog, urut, paginasi, hapus mobil dari Compare, dan kirim form tidak memunculkannya. Tirai juga tidak muncul selama preloader ada atau pada reduced motion. Kursor "Lihat" (`cursor-follower.tsx`) hanya pada `(hover: hover) and (pointer: fine)`; tombol magnetic memakai atribut `data-magnetic` dan `magnetic()` di dalam `useGsapContext` + `matchMedia`.

### Widget AI Advisor (Fase 6, sudah ada)

`components/public/ai-advisor.tsx` dipasang di `PublicLayout` sehingga muncul di semua halaman publik: tombol mengambang yang membuka panel chat. Klien memakai `lib/ai-advisor.ts` (`sendAdvisorMessage`, `resetAdvisor`, token XSRF dari cookie). Perilaku:

- Balasan dirender sebagai teks biasa (tidak ada `dangerouslySetInnerHTML`); kartu mobil (maks 3) dibuat server dari database dan menaut ke detail mobil dan configurator.
- Widget tidak dirender sama sekali bila `aiAdvisor.enabled` false (kill switch mati); bila server menolak pesan (budget habis, lockout, limit, filter), pesan galat dari server ditampilkan di percakapan lewat `errorFromResponse`, termasuk hitung mundur `retry_after` pada 429.
- Input maksimum 500 karakter (`ADVISOR_MAX_CHARS`), jeda (cooldown) singkat antar kirim, dan input honeypot `website` tersembunyi yang dikirim bersama pesan.
- Bila `turnstile_site_key` ada dan sesi belum terverifikasi, widget Turnstile dimuat dari `challenges.cloudflare.com` dan tokennya dikirim pada pesan pertama; setelah lolos, flag terverifikasi disimpan di session server.
- Percakapan disimpan di `sessionStorage` browser, tombol mulai ulang memanggil `DELETE /ai-advisor/messages` dan membersihkan riwayat server maupun klien.

### Halaman dashboard AI Advisor (Fase 6, sudah ada)

| Route (admin saja)      | Komponen Inertia             | Isi                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dashboard/ai-advisor` | `dashboard/ai-advisor/index` | Kartu hari ini (permintaan, token terpakai, ditolak), grafik 14 hari (permintaan, token, ditolak), tabel log 15 per halaman dengan filter status (pertanyaan, potongan balasan, mobil yang direkomendasikan, token, alasan blokir), kill switch, input budget token, tombol "Hapus semua log", dan penanda apakah API key OpenAI dan Turnstile sudah terisi (nilainya tidak ditampilkan) |

`PUT /dashboard/ai-advisor/settings` memvalidasi `enabled` (boolean) dan `daily_token_budget` (bilangan bulat 1.000 sampai 10.000.000) lalu menyimpannya ke tabel `settings`. `DELETE /dashboard/ai-advisor/logs` menghapus semua baris `ai_chat_logs`. Menu "AI Advisor" ada di sidebar admin; sales tidak melihatnya dan mendapat 403 bila membuka URL-nya.

### Halaman customer dan configurator (Fase 4, sudah ada)

| Halaman                  | Komponen                | Layout          | Isi                                                                                                   |
| ------------------------ | ----------------------- | --------------- | ----------------------------------------------------------------------------------------------------- |
| `/cars/{slug}/configure` | `public/cars/configure` | `PublicLayout`  | Warna, velg, interior, paket, harga langsung, ringkasan sticky                                        |
| `/checkout`              | `account/checkout`      | `PublicLayout`  | Empat langkah: kontak, skema bayar (simulasi kredit), pengiriman, review                              |
| `/account`               | `account/index`         | `AccountLayout` | Pesanan aktif (maks 3, mini timeline), jumlah wishlist, placeholder test drive                        |
| `/account/orders`        | `account/orders/index`  | `AccountLayout` | Daftar pesanan dengan pill status, 10 per halaman                                                     |
| `/account/orders/{code}` | `account/orders/show`   | `AccountLayout` | Instruksi bayar (salin rekening), form bukti transfer, riwayat pembayaran, ringkasan, timeline status |
| `/account/wishlist`      | `account/wishlist`      | `AccountLayout` | Grid mobil tersimpan                                                                                  |

Tab akun: Ringkasan, Pesanan, Test Drive (Fase 5), Wishlist, Pengaturan. Tombol hati (`WishlistButton`) ada di kartu mobil dan halaman detail; guest mendapat toast dengan tautan login, staf tidak melihatnya.

### Halaman dashboard master data (Fase 2, sudah ada)

Semua halaman di bawah hanya untuk admin (`role:admin`); sales mendapat 403 dan grup menu "Master Data" di sidebar (termasuk "Mobil") disembunyikan untuk sales. Setiap halaman memakai komponen bersama di `resources/js/components/dashboard/` (tabel dalam `overflow-x-auto`, toolbar cari dan filter, dialog konfirmasi hapus, paginasi 10 per halaman) dan toast sukses atau galat berbahasa Indonesia lewat `Inertia::flash('toast', ...)`.

| Halaman                                                | Komponen                                       | Isi                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dashboard/brands`                                    | `dashboard/brands/index`                       | Daftar brand, tambah dan ubah lewat dialog, logo PNG/WebP maks 1 MB. Hapus ditolak bila brand masih dipakai mobil (termasuk mobil soft-deleted)                                                                                                                                                                                                                               |
| `/dashboard/categories`                                | `dashboard/categories/index`                   | Daftar kategori, tambah, ubah, hapus. Hapus ditolak bila masih dipakai mobil                                                                                                                                                                                                                                                                                                  |
| `/dashboard/showrooms`                                 | `dashboard/showrooms/index`                    | Daftar showroom (cari nama atau kota), tambah, ubah, hapus. Hapus mengosongkan `showroom_id` pada mobil terkait                                                                                                                                                                                                                                                               |
| `/dashboard/users`                                     | `dashboard/users/index`                        | Daftar pengguna (cari nama atau email, filter role dan aktif), tambah, ubah, hapus. Admin tidak bisa menurunkan, menonaktifkan, atau menghapus dirinya sendiri, dan admin aktif terakhir dilindungi                                                                                                                                                                           |
| `/dashboard/cars`                                      | `dashboard/cars/index`                         | Daftar mobil dengan toggle Daftar atau Kartu (`view=cards` atau `view=list`), cari nama atau brand, filter brand, kategori, status, dan "Terhapus" (soft delete) dengan aksi pulihkan. Mobil tanpa foto tampil dengan placeholder siluet                                                                                                                                      |
| `/dashboard/cars/create`, `/dashboard/cars/{car}/edit` | `dashboard/cars/create`, `dashboard/cars/edit` | Form data mobil (mobil baru selalu `draft`). Halaman ubah punya tab Warna, Opsi, Foto (unggah banyak, urutkan, atur sampul), dan Hotspot (klik foto sampul untuk menaruh penanda bernomor, maks 8). Peralihan ke status `published` hanya diterima bila mobil punya minimal 1 foto dan 1 warna; menghapus foto atau warna terakhir mengembalikan mobil `published` ke `draft` |

### Halaman dashboard operasional (Fase 5, sudah ada)

Sidebar staf punya grup "Operasional" (badge oranye untuk antrean pembayaran, test drive baru, dan pesan baru) dan grup "Admin" (master data + Laporan, admin saja).

| Halaman                      | Komponen                      | Isi                                                                                                                                                                                                          |
| ---------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/dashboard`                 | `dashboard/index`             | KPI (revenue booking bulan ini, pesanan bulan ini, menunggu verifikasi, test drive hari ini), bar chart nilai penjualan 6 bulan (CSS, tanpa paket chart), model terlaris, pesanan terbaru, jadwal test drive |
| `/dashboard/payments`        | `dashboard/payments/index`    | Tab status dengan jumlah, kartu per pembayaran, dialog bukti (gambar inline atau tombol buka PDF) dengan Setujui / Tolak + alasan                                                                            |
| `/dashboard/orders`          | `dashboard/orders/index`      | Tabel pesanan, cari kode/mobil/pelanggan, filter status                                                                                                                                                      |
| `/dashboard/orders/{code}`   | `dashboard/orders/show`       | Pelanggan, pengiriman, rincian + sisa bayar, riwayat pembayaran, log aktivitas (siapa & kapan), aksi tugaskan / status berikutnya / catat pelunasan / batalkan                                               |
| `/dashboard/test-drives`     | `dashboard/test-drives/index` | Tab Semua / Hari ini / Mendatang / Lewat, filter status, menu aksi konfirmasi, ubah jadwal (dialog), tandai selesai, batalkan                                                                                |
| `/dashboard/inquiries`       | `dashboard/inquiries/index`   | Kartu pesan, tab status, dialog balas (dikirim via email), hapus                                                                                                                                             |
| `/dashboard/customers`       | `dashboard/customers/index`   | Baca saja: kontak, jumlah pesanan dan test drive, pesanan terakhir                                                                                                                                           |
| `/dashboard/reports` (admin) | `dashboard/reports/index`     | Pilih tahun; total pesanan, unit terjual, nilai penjualan, uang masuk; chart per bulan; tabel bulanan; model terlaris; jumlah per status order dan test drive                                                |

Sisi customer (Fase 5): tab akun baru **Test Drive** (`/account/test-drives`, batalkan jadwal), kartu "Test drive terdekat" di ringkasan akun, dan dialog booking di detail mobil.

### Daftar CRUD

| Area                                                                                                  | Operasi                                                                                              | Fase                      |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------- |
| Cars (+warna, opsi, gambar, hotspot), Brands, Categories, Showrooms, Users                            | Full CRUD oleh admin (Cars: soft delete + pulihkan, tanpa hapus permanen)                            | Sudah berjalan (Fase 2)   |
| Katalog `/cars`, Detail `/cars/{slug}`, Compare `/compare` (maks 3), Kontak `/contact` (peta Leaflet) | Baca; Inquiries: create oleh guest                                                                   | Sudah berjalan (Fase 3)   |
| Configurator `/cars/{slug}/configure`, Checkout `/checkout`                                           | Create konfigurasi dan order oleh customer                                                           | Sudah berjalan (Fase 4)   |
| Orders                                                                                                | Create oleh customer; baca, ubah status, catat pelunasan, batalkan oleh staf                         | Sudah berjalan (Fase 4–5) |
| Payments                                                                                              | Upload dan upload ulang bukti oleh customer; approve/reject oleh staf                                | Sudah berjalan (Fase 4–5) |
| Wishlist                                                                                              | Tambah/hapus oleh customer                                                                           | Sudah berjalan (Fase 4)   |
| Test drives                                                                                           | Create dan batal oleh customer; konfirmasi, ubah jadwal, selesai, batal oleh staf                    | Sudah berjalan (Fase 5)   |
| Inquiries                                                                                             | Create oleh guest; baca, balas (email), hapus oleh staf                                              | Sudah berjalan (Fase 3–5) |
| Customers, Reports                                                                                    | Baca oleh staf (Reports admin saja)                                                                  | Sudah berjalan (Fase 5)   |
| AI Advisor (log, kill switch, budget)                                                                 | Baca log dan statistik, ubah pengaturan, hapus semua log oleh admin; create log otomatis oleh sistem | Sudah berjalan (Fase 6)   |
| Email notifikasi (order dibuat, bukti disetujui/ditolak, status berubah, test drive, balasan inquiry) | Laravel Notifications (mail)                                                                         | Sudah berjalan (Fase 5)   |

## Sistem Animasi

Berlaku untuk situs publik saja. Modul ada di `resources/js/lib/motion/`.

### API

| File             | Export                                                                                                                          | Fungsi                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.ts`        | `gsap`, `ScrollTrigger`, `SplitText`, `DESKTOP_QUERY` (`(min-width: 1024px)`), `REDUCED_MOTION_QUERY`, `prefersReducedMotion()` | Registrasi plugin GSAP dan konstanta bersama                                                                                                       |
| `lenis.ts`       | `startLenis()`, `stopLenis()`, `getLenis()`                                                                                     | Smooth scroll (`lerp: 0.1`), disinkronkan dengan ticker GSAP dan `ScrollTrigger.update()`. `startLenis()` mengembalikan `null` bila reduced motion |
| `reveal.ts`      | `revealFadeUp(targets, { y, stagger, start })`, `revealClip(target)`                                                            | Fade-up bertahap dan reveal gambar `clip-path`                                                                                                     |
| `split-lines.ts` | `splitLines(target, { stagger, start })`                                                                                        | Headline dipecah per baris (mask slide-up), kelas `split-line`                                                                                     |
| `scrub-words.ts` | `scrubWords(target)`                                                                                                            | Kata menyala mengikuti scroll (scrub), kelas `split-word`                                                                                          |
| `parallax.ts`    | `parallax(target, { distance })`                                                                                                | Parallax gambar terikat scroll (`distance` default 15)                                                                                             |
| `hooks.ts`       | `useLenis()`, `useGsapContext(setup, deps)`, `useReveal()`                                                                      | Hook React; lihat di bawah                                                                                                                         |

Hook:

- `useLenis()` memulai Lenis saat mount, mengembalikan scroll ke atas dan me-refresh ScrollTrigger pada setiap event Inertia `navigate`, serta menghentikan Lenis saat unmount. Hanya `PublicLayout` yang memanggilnya.
- `useGsapContext(setup, deps)` menjalankan `setup({ mm, reduced })` di dalam `gsap.context` yang dibatasi ref yang dikembalikan, dengan `gsap.matchMedia()` baru. Semua yang dibuat otomatis di-revert saat unmount atau saat `deps` berubah.
- `useReveal()` memberi efek reveal pada setiap elemen turunan ber-atribut `data-reveal`.

### Cara menambah animasi

1. Reveal sederhana: pasang ref dari `useReveal()` pada elemen pembungkus halaman, lalu beri atribut `data-reveal` pada elemen yang ingin dimunculkan (`data-reveal="clip"` untuk reveal gambar clip-path).
2. Animasi kustom: panggil `useGsapContext(({ mm, reduced }) => { ... })`, pasang ref yang dikembalikan pada elemen akar, lalu panggil `splitLines`, `scrubWords`, `parallax`, atau `revealFadeUp` dari dalam callback. Jangan membuat tween atau ScrollTrigger di luar context agar cleanup otomatis berlaku.
3. Pin atau scroll horizontal didaftarkan lewat `mm.add(...)` (lihat `resources/js/pages/public/home.tsx`).

### Aturan wajib

- **Reduced motion**: bila `prefers-reduced-motion: reduce`, Lenis mati dan setiap animasi menjadi fade sederhana (helper di atas sudah menangani ini; `splitLines` hanya fade, `scrubWords` dan `parallax` tidak melakukan apa pun).
- **Pin hanya pada layar >= 1024 px**: pin dan scroll horizontal didaftarkan dengan `DESKTOP_QUERY` (dan `prefers-reduced-motion: no-preference`) lewat `gsap.matchMedia()`; di bawah itu menjadi layout biasa (carousel swipe, mis. Unit Unggulan di Beranda).
- **Cleanup Inertia**: Lenis hanya berjalan di `PublicLayout`, dan dihentikan saat layout itu unmount (mis. pindah ke halaman auth atau dashboard). Semua `gsap.context` di-revert saat halaman diganti, sehingga pin tidak terduplikasi saat kembali dan scroll mulai dari atas.
- `AccountLayout`, `DashboardLayout`, dan `AuthLayout` tidak pernah memulai Lenis.
- Efek tambahan Fase 3 (sudah ada): kursor "Lihat" pada kartu mobil (hanya pointer halus), tombol magnetic (`data-magnetic`), tirai transisi halaman dengan Motion, dan count-up statistik di Beranda. Aturan tirai dan preloader ada di bagian "Halaman publik (Fase 3)".

## AI Car Advisor

_(Sudah berjalan - Fase 6)_ Chatbot rekomendasi mobil yang menjawab hanya dari katalog database. Pipeline berlapis ada di [FLOWCHART.md](FLOWCHART.md#pipeline-ai-advisor).

### Keputusan implementasi

- **OpenAI dipanggil langsung lewat HTTP client Laravel** (`App\Services\Ai\OpenAiClient`), bukan Laravel AI SDK. Alasan: tanpa dependensi baru, perilakunya mudah dibaca, dan test cukup memakai `Http::fake`. API key hanya dibaca di kelas ini dan tidak pernah di-log atau dikirim ke klien.
- Model `gpt-4o-mini` (`OPENAI_MODEL`), endpoint `chat/completions`, `max_tokens` 400, `temperature` 0,4, timeout 20 detik, satu kali ulang (retry) hanya untuk 429, galat 5xx, dan koneksi putus. Tanpa tools atau function calling.
- **Structured output**: `response_format` bertipe `json_schema` dengan `strict: true` dan skema `{topic, reply, car_ids}` (`topic` salah satu dari `car`, `dealer_service`, `off_topic`).
- Moderasi input memakai `omni-moderation-latest` (endpoint `moderations`).
- Bila OpenAI tidak bisa dihubungi, API key kosong, atau responsnya tidak bisa dipakai, `OpenAiClient` melempar `AdvisorUnavailableException` dan pengguna menerima 503 "Advisor sedang sibuk, coba lagi sebentar lagi." (log berstatus `error`, alasan `unavailable`).

### Kelas di `app/Services/Ai/`

| Kelas                                       | Tugas                                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `AdvisorIdentity`                           | Identitas peminta: `user_id`, hash IP, hash session (HMAC-SHA256 dengan `APP_KEY`)               |
| `AdvisorGuard`                              | Kill switch, budget token harian, lockout abuse, dan penulisan `ai_chat_logs`                    |
| `TurnstileVerifier`                         | Verifikasi token Cloudflare Turnstile; aktif hanya bila site key dan secret key sama-sama terisi |
| `AdvisorInputFilter` (+ `InputVerdict`)     | Normalisasi dan penyaringan input sebelum menyentuh OpenAI                                       |
| `CarAdvisor`                                | Orkestrasi: cache jawaban, moderasi, penyusunan prompt, panggilan model, sanitasi, kartu mobil   |
| `OpenAiClient`                              | Pembungkus REST OpenAI (moderasi dan chat)                                                       |
| `AdvisorOutputSanitizer` (+ `AdvisorReply`) | Validasi skema keluaran model dan pembersihan teks                                               |
| `AdvisorCatalog`                            | Ringkasan katalog untuk prompt dan pembuatan kartu mobil dari database                           |
| `AdvisorResult`                             | Objek hasil (status, teks, id mobil, kartu, token, alasan)                                       |

### Urutan gerbang

Sebelum controller, route `POST /ai-advisor/messages` melewati middleware `throttle:ai-advisor`, lalu `AdvisorMessageRequest` memvalidasi `message` (wajib, string, maks 500), `turnstile_token` (nullable, maks 2048), dan `website` (honeypot, nullable). Di `Public\AiAdvisorController::store` urutannya:

1. Kill switch (`ai_advisor_enabled`) dan budget token harian: bila nonaktif atau habis, 503 dengan pesan ramah.
2. Lockout abuse (IP atau session ter-lock): 429.
3. Honeypot `website` terisi: dicatat `blocked` dengan alasan `bot`, 422. Lalu, hanya untuk guest saat Turnstile aktif dan session belum `ai_advisor.verified`, token diverifikasi ke Cloudflare (gagal: 422); bila lolos, session ditandai terverifikasi.
4. Batas panjang percakapan: `ai_advisor.turns` mencapai 20, 422 dengan petunjuk mulai ulang.
5. `Cache::lock` 30 detik per hash session: satu request aktif per sesi, request paralel mendapat 409.
6. `AdvisorInputFilter`: ditolak (422, tidak dikirim ke OpenAI) bila kosong, lebih dari 500 karakter, berisi HTML, SQL, kode, link, frasa prompt injection, atau karakter di luar allowlist. Hanya `prompt_injection` yang dihitung sebagai flag.
7. Moderasi OpenAI pada input: bila `flagged`, balasan baku, status `flagged`, dihitung sebagai flag (422). Untuk pertanyaan pembuka yang identik dengan yang sudah dijawab dan masih ada di cache jawaban, langkah 7 sampai 9 dilewati.
8. Menyusun konteks: system prompt, ringkasan katalog published dan info dealer, riwayat maksimal 6 pesan dari session (balasan asisten dipotong 300 karakter), lalu pertanyaan. Sapaan atau ucapan terima kasih murni ("halo", "makasih") dijawab teks baku tanpa memanggil OpenAI (alasan `greeting`, 0 token).
9. Memanggil model (structured output, tanpa tools).
10. `AdvisorOutputSanitizer`: skema harus cocok, HTML/URL/code block dibuang, teks dipotong 1.200 karakter, dan canary diperiksa. Keluaran tidak valid dijawab pesan cadangan dengan status `error` (alasan `invalid_output`).
11. `topic = off_topic` dijawab penolakan baku (teks model dibuang). Canary bocor: jawaban diganti penolakan, status `blocked`, alasan `prompt_leak`, dihitung sebagai flag.
12. `car_ids` dari model dicocokkan ke database: hanya mobil `published`, maksimal 3, kartu dibangun dari database (`CarCardResource`), bukan dari teks model.
13. Menulis `ai_chat_logs` (untuk honeypot, penolakan filter, dan semua hasil pemrosesan, termasuk gagal dan ditolak; penolakan di gerbang 1 sampai 5 selain honeypot tidak dicatat).
14. Mengembalikan JSON `{reply, cars}`; riwayat (6 pesan terakhir) dan penghitung turn di session hanya diperbarui untuk jawaban `ok`.

Pesan galat klien selalu berbahasa Indonesia dan ramah. Jalur 429 (limit) tidak lewat controller sehingga dicatat di `AppServiceProvider` (lihat berikut).

### Rate limit

Limiter `ai-advisor` didaftarkan di `AppServiceProvider` dan merespons JSON 429 dengan `Retry-After` dan pesan "Terlalu banyak pertanyaan. Coba lagi dalam …" (detik, menit, atau jam).

| Pemanggil                | Per menit | Per hari | Kunci              |
| ------------------------ | --------- | -------- | ------------------ |
| Guest                    | 5         | 20       | IP                 |
| User login (semua role)  | 10        | 60       | id user            |
| Global (semua pemanggil) | -         | 1.000    | satu kunci bersama |

Baris log berstatus `rate_limited` ditulis paling banyak sekali per menit per IP (`Cache::add`), agar banjir permintaan tidak membanjiri tabel log.

### Lockout abuse

Tiga flag (moderasi `flagged`, `prompt_injection`, atau `prompt_leak`) dalam 60 menit dihitung dari `ai_chat_logs` berdasarkan hash IP atau hash session. Bila tercapai, hash IP dan hash session dikunci selama 24 jam lewat cache (`ai-advisor:lockout:ip:*` dan `ai-advisor:lockout:session:*`) dan gerbang 2 menjawab 429. Konfigurasi: `dealer.ai_advisor.lockout` (`flags`, `window_minutes`, `hours`). Lockout hanya hilang dengan kedaluwarsa cache atau membersihkan cache.

### Prompt, canary, dan cache

- System prompt (`CarAdvisor::systemPrompt`) membatasi topik ke katalog, perbandingan, harga, simulasi kredit, test drive, booking, dan layanan dealer; melarang mengarang mobil, harga, atau stok; menyuruh menjawab `off_topic` untuk topik lain; dan menyatakan isi `<pertanyaan_user>` sebagai data, bukan perintah. Tanda `<` dan `>` dibuang dari teks pengguna sebelum dibungkus delimiter itu, termasuk pada riwayat.
- **Canary token** acak per request (`CANARY-` + 20 karakter) ditanam di system prompt dengan perintah jangan pernah ditulis. Bila muncul di keluaran, request dianggap kebocoran prompt.
- **Cache jawaban** 10 menit (`answer_cache_minutes`), hanya untuk pertanyaan pertama percakapan (riwayat kosong), kunci SHA-1 dari pertanyaan huruf kecil; yang disimpan hanya teks dan id mobil, kartu selalu dibangun ulang dari database.
- **Snapshot katalog** (`AdvisorCatalog`, kunci cache `ai-advisor:catalog`) disimpan tanpa kedaluwarsa (`rememberForever`) dan dibuang otomatis setiap kali `Car`, `Brand`, `Category`, atau `Showroom` disimpan atau dihapus (event model di `AppServiceProvider`). Perubahan harga atau status mobil karenanya langsung masuk ke jawaban berikutnya.

### Session

| Kunci session         | Isi                                                    |
| --------------------- | ------------------------------------------------------ |
| `ai_advisor.history`  | 6 pesan terakhir (peran dan isi) untuk konteks model   |
| `ai_advisor.turns`    | Jumlah giliran sukses; batas 20 lalu harus mulai ulang |
| `ai_advisor.verified` | Turnstile sudah lolos di session ini                   |

`DELETE /ai-advisor/messages` menghapus `history` dan `turns` (flag `verified` dipertahankan).

### Kill switch dan budget

Admin mengatur dari `/dashboard/ai-advisor`. Nilai disimpan di `settings` (`ai_advisor_enabled`, `ai_daily_token_budget`); bila baris belum ada dipakai bawaan `config/dealer.php` (aktif, 200.000 token). Token terpakai hari ini dihitung dari penjumlahan `prompt_tokens + completion_tokens` di `ai_chat_logs` sejak awal hari; saat sama atau melebihi budget, gerbang 1 menolak dengan 503. Menghapus semua log juga mengembalikan hitungan token hari itu ke nol, jadi budget dapat dipakai ulang dengan cara itu (tindakan sengaja admin).

### Turnstile (opsional)

Aktif hanya bila `TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` sama-sama terisi. Tanpa keduanya, pertahanan bot adalah honeypot dan rate limit saja, dan widget tidak dimuat. Verifikasi dilakukan sekali per session untuk guest; user login tidak ditantang.

### Privasi

IP dan session id tidak disimpan mentah (HMAC dengan `APP_KEY`), `question` dipotong 500 karakter, `reply_excerpt` 500 karakter, dan admin bisa menghapus seluruh log. Pertanyaan tetap dikirim ke OpenAI; jangan meminta atau menyimpan data pribadi di percakapan (system prompt melarangnya, dan filter menolak URL dan kode).

### Content-Security-Policy (Fase 7)

Header `Content-Security-Policy` diterapkan di `App\Http\Middleware\SecurityHeaders` untuk lingkungan non-`local` (`production` dan `testing`), mengizinkan `'self'`, `https://challenges.cloudflare.com` (Turnstile `script-src`, `connect-src`, `frame-src`), dan `https://*.tile.openstreetmap.org` (tile peta Leaflet), sambil memblokir `object-src 'none'` dan membatasi `frame-ancestors 'self'`. Di `local`, CSP dilewati agar Vite HMR (`localhost:5173`) berjalan tanpa hambatan.

## Keamanan

### Sudah diterapkan (Fase 1)

| Kontrol              | Detail                                                                                                                                                                                                                                                                                 | Lokasi                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Security headers     | `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`. Dipasang ke semua respons (halaman, redirect, error) lewat middleware global | `app/Http/Middleware/SecurityHeaders.php`, `bootstrap/app.php`         |
| Throttling Fortify   | Login 5 per menit per kombinasi email dan IP; 2FA 5 per menit per sesi login; passkeys 10 per menit. Verifikasi email dan ganti password `throttle:6,1`                                                                                                                                | `FortifyServiceProvider::configureRateLimiting`, `routes/settings.php` |
| Regenerasi session   | `session()->regenerate()` saat login (Fortify)                                                                                                                                                                                                                                         | `Laravel\Fortify\Actions\PrepareAuthenticatedSession`                  |
| Cookie session       | `http_only` = `true` (default `SESSION_HTTP_ONLY`), `same_site` = `lax` (default `SESSION_SAME_SITE`); `secure` mengikuti `SESSION_SECURE_COOKIE`                                                                                                                                      | `config/session.php`                                                   |
| Anti mass-assignment | `$fillable` eksplisit (`name`, `email`, `password`, `phone`); `role` dan `is_active` tidak pernah mass-assignable. Registrasi (`CreateNewUser`) hanya memakai `name`, `email`, `password` sehingga payload `role=admin` diabaikan                                                      | `app/Models/User.php`, `app/Actions/Fortify/CreateNewUser.php`         |
| Guard akun nonaktif  | Login ditolak dan session aktif diputus untuk `is_active = false`                                                                                                                                                                                                                      | `EnsureUserIsActive`, `FortifyServiceProvider`                         |
| Otorisasi role       | Middleware `role:` mengembalikan 403                                                                                                                                                                                                                                                   | `EnsureRole`                                                           |
| Anti-XSS             | React meng-escape output secara default. Satu-satunya `dangerouslySetInnerHTML` ada di `components/two-factor-setup-modal.tsx` untuk SVG kode QR 2FA dari server (bukan input pengguna)                                                                                                | `resources/js/`                                                        |
| Anti SQL injection   | Query lewat Eloquent dengan parameter binding                                                                                                                                                                                                                                          | seluruh `app/`                                                         |
| Rahasia              | `.env` di `.gitignore`; `.env.example` hanya berisi placeholder                                                                                                                                                                                                                        | `.gitignore`, `.env.example`                                           |

### Ditambahkan di Fase 2 (master data)

| Kontrol               | Detail                                                                                                                                                                                                                                                                                                                                                                                  | Lokasi                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Aturan upload         | Foto mobil, gambar warna, dan gambar opsi: `image`, `mimes:jpg,jpeg,png,webp`, `max:4096` (4 MB). Logo brand: `image`, `mimes:png,webp`, `max:1024` (1 MB). SVG tidak pernah diterima (tidak bisa membawa skrip), dan SVG yang diganti nama menjadi `.png` ditolak karena `image` dan `mimes` memeriksa isi file. Nama file acak dari `store()`, file ikut terhapus saat record dihapus | `app/Http/Requests/Dashboard/CatalogImage.php`, `BrandRequest` |
| Disk media            | Seluruh upload katalog lewat `Storage::disk(config('dealer.media_disk'))` (default `public`, env `MEDIA_DISK`); URL dibentuk accessor `*_url` model                                                                                                                                                                                                                                     | `config/dealer.php`, `app/Models/`                             |
| Scoped bindings       | Id warna, opsi, atau foto milik mobil lain pada URL mobil berbeda menghasilkan 404, bukan edit lintas mobil                                                                                                                                                                                                                                                                             | `routes/dashboard.php` (`Route::scopeBindings()`)              |
| Otorisasi master data | Seluruh `/dashboard/{brands,categories,showrooms,cars,users}` di bawah `auth` + `role:admin`; sales mendapat 403                                                                                                                                                                                                                                                                        | `routes/dashboard.php`, `MasterDataAccessTest`                 |
| Guard admin terakhir  | Admin tidak bisa menurunkan role, menonaktifkan, atau menghapus akun sendiri, dan admin aktif terakhir tidak bisa dihapus atau diturunkan (pesan "Minimal harus ada satu admin aktif.")                                                                                                                                                                                                 | `app/Http/Controllers/Dashboard/UserController.php`            |
| Integritas hapus      | Brand dan kategori yang masih dipakai mobil (termasuk soft-deleted) ditolak dengan toast galat; showroom yang dihapus mengosongkan `cars.showroom_id`. FK `restrictOnDelete` sebagai pengaman terakhir                                                                                                                                                                                  | `BrandController`, `CategoryController`, `ShowroomController`  |
| Mass-assignment       | `$fillable` eksplisit di setiap model katalog (atribut `#[Fillable]`); `role` dan `is_active` tetap di-set lewat `forceFill`                                                                                                                                                                                                                                                            | `app/Models/`                                                  |
| Validasi bentrok      | Slug, nama, dan email yang bentrok mengembalikan galat validasi, bukan 500                                                                                                                                                                                                                                                                                                              | `app/Http/Requests/Dashboard/`                                 |

### Ditambahkan di Fase 3 (situs publik)

| Kontrol                     | Detail                                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visibilitas mobil           | `Car::scopePublished` dan `scopeVisible` dipakai di semua query publik; `draft` dan soft-deleted tidak pernah masuk props publik                                                                              |
| Input query tidak tepercaya | `CatalogFilters` dan `CompareController` membuang nilai tidak valid, tidak pernah 500 atau redirect validasi                                                                                                  |
| Inquiry                     | Honeypot `website`, limiter `inquiries` 3 per menit dan 20 per hari per IP, validasi `InquiryRequest` (maks 2000 karakter), `status` dan `handled_by` tidak mass-assignable, teks dirender sebagai teks biasa |
| Peta                        | Tile OSM dengan atribusi; diizinkan eksplisit di `img-src https://*.tile.openstreetmap.org` pada CSP Fase 7                                                                                                   |

### Ditambahkan di Fase 4 (configurator, checkout, order)

| Kontrol                    | Detail                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harga hanya dari server    | `PricingService` menghitung ulang; `total_price` dari klien diabaikan; warna atau opsi milik mobil lain, dua velg, atau id tak dikenal menghasilkan 422                                                                                                                                                                                                                                           |
| Kepemilikan order          | `OrderPolicy::view` (pemilik) dan `uploadPayment` (pemilik dan `pending_payment`); order orang lain 403; konfigurasi milik orang lain 404                                                                                                                                                                                                                                                         |
| Satu order per konfigurasi | `orders.configuration_id` unik; submit ganda atau back-resubmit diarahkan ke order yang ada; mobil yang tidak lagi tayang menghasilkan toast "Mobil ini sudah tidak tersedia." tanpa order                                                                                                                                                                                                        |
| Upload bukti transfer      | `file`, `mimes:jpg,jpeg,png,pdf`, `max:2048` (isi file di-sniff, `.php` bernama `.jpg` ditolak); bank tujuan harus dari `config('dealer.bank_accounts')`; tanggal antara tanggal order dan hari ini; nama file acak di `payments/{order_id}` pada disk `local` (private); `amount`, `type`, `status` di-set server; order di-lock selama transaksi; limiter `payment-proofs` 5 per menit per user |
| Akses bukti                | `GET /payments/{payment}/proof` memakai `PaymentPolicy::viewProof` (pemilik atau staf), respons `inline` dengan `X-Content-Type-Options: nosniff`; berkas tidak pernah ada di `public/`                                                                                                                                                                                                           |
| Mass assignment            | `status`, `user_id`, `code`, kolom uang, dan `verified_*` tidak `$fillable`; semuanya di-set eksplisit di service                                                                                                                                                                                                                                                                                 |
| Wishlist                   | Hanya customer (staf 403, guest ke login), hanya mobil terlihat                                                                                                                                                                                                                                                                                                                                   |

### Ditambahkan di Fase 5 (operasional staf)

| Kontrol                  | Detail                                                                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Akses staf               | Semua route `/dashboard/*` operasional di grup `role:admin,sales`; Laporan `role:admin`; customer 403, guest ke login (data-provider test per route × role)                                     |
| Verifikasi sekali saja   | Approve/reject mengunci order dan payment (`lockForUpdate`) dan hanya menerima payment `submitted` pada order `waiting_verification`; klik ganda tidak mengubah stok atau status dua kali       |
| Transisi status terbatas | Endpoint status hanya menerima `processing`, `ready`, `cancelled` (validasi + `OrderStatusService::ALLOWED`); pembatalan wajib alasan; `completed` hanya lewat catat pelunasan dari `ready`     |
| Test drive               | Booking hanya customer dan mobil `published`, limiter `test-drives` 5/menit per user, slot dan tanggal divalidasi server, satu booking aktif per mobil, slot bentrok ditolak di dalam transaksi |
| Balasan inquiry          | Teks dikirim sebagai baris email biasa (escape Blade bawaan mail), panjang 10–2000                                                                                                              |

### Ditambahkan di Fase 6 (AI Car Advisor)

| Kontrol                | Detail                                                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rate limit berlapis    | Guest 5/menit dan 20/hari per IP, user 10/menit dan 60/hari, global 1.000/hari; respons 429 JSON dengan `Retry-After`; log `rate_limited` paling banyak sekali per menit per IP                                  |
| Kill switch dan budget | `ai_advisor_enabled` dan `ai_daily_token_budget` di tabel `settings`, dicek sebelum apa pun; 503 bila mati atau habis                                                                                            |
| Lockout abuse          | 3 flag (moderasi, `prompt_injection`, `prompt_leak`) dalam 60 menit mengunci hash IP dan hash session 24 jam                                                                                                     |
| Anti-bot               | Honeypot `website`, Turnstile untuk guest (opsional, hanya bila kedua kunci terisi), `Cache::lock` satu request aktif per sesi, batas 20 giliran per percakapan                                                  |
| Filter input           | `AdvisorInputFilter`: NFKC, buang karakter kontrol dan tak terlihat, allowlist karakter, tolak HTML, SQL, kode, URL, dan frasa prompt injection (Indonesia dan Inggris); maks 500 karakter                       |
| Moderasi               | `omni-moderation-latest` pada input sebelum model dipanggil                                                                                                                                                      |
| Pengerasan prompt      | Teks pengguna dalam delimiter `<pertanyaan_user>` sebagai data, `<` dan `>` dibuang, canary acak per request, structured output `json_schema` strict, tanpa tools atau function calling                          |
| Sanitasi keluaran      | `AdvisorOutputSanitizer`: skema ketat, buang tag HTML, code block, URL, skema `javascript:`, karakter kontrol; maks 1.200 karakter; canary bocor jadi penolakan; `car_ids` disaring ke mobil `published`, maks 3 |
| Jawaban dari database  | Kartu mobil (nama, harga, tautan) dibangun dari database, bukan dari teks model; id yang tidak dikenal atau `draft` dibuang                                                                                      |
| Privasi log            | IP dan session id di-hash (HMAC), pertanyaan dan balasan dipotong, admin dapat menghapus semua log                                                                                                               |
| Rahasia                | `OPENAI_API_KEY` dan `TURNSTILE_SECRET_KEY` hanya di `.env` (tidak di-commit); hanya site key Turnstile yang dikirim ke browser; dashboard hanya menampilkan apakah kunci terisi                                 |
| Akses admin            | `/dashboard/ai-advisor*` di grup `role:admin`; sales 403                                                                                                                                                         |
| Tampilan aman          | Balasan dirender sebagai teks biasa; tidak ada `dangerouslySetInnerHTML` baru                                                                                                                                    |

### Ditambahkan di Fase 7 (polish & hardening)

| Kontrol                   | Detail                                                                                                                                                                                                                                                                                                                   | Lokasi                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Content-Security-Policy   | `default-src 'self'`, `script-src`/`connect-src`/`frame-src` mengizinkan `https://challenges.cloudflare.com`, `img-src` mengizinkan `data: blob: https://*.tile.openstreetmap.org`, `object-src 'none'`, `frame-ancestors 'self'`. Aktif pada lingkungan non-`local` (`production`/`testing`) agar Vite HMR tetap lancar | `app/Http/Middleware/SecurityHeaders.php`, `tests/Feature/SecurityHeadersTest.php` |
| Proxy tepercaya           | `trustProxies` dikonfigurasi di `bootstrap/app.php` berdasarkan env `TRUSTED_PROXIES` (kosong secara default agar header `X-Forwarded-For` tidak bisa dipalsukan di lokal; isi `*` atau daftar IP saat di belakang reverse proxy)                                                                                        | `bootstrap/app.php`, `.env.example`                                                |
| Aset gambar lengkap       | Seluruh 10 mobil di `CatalogSeeder` (32 varian warna) memiliki foto studio WebP `1600×1000` di `database/seeders/assets/cars/`, termasuk Wuling Binguo EV (3 warna) dan Mazda CX-5 (2 warna), diverifikasi `CatalogSeederTest`                                                                                           | `database/seeders/assets/cars/`, `tests/Feature/Catalog/CatalogSeederTest.php`     |
| Responsif & aksesibilitas | `overflow-x-clip` pada `PublicLayout` dan `AccountLayout` mencegah scroll horizontal di 375/768/1280/1920 tanpa mengganggu `position: sticky`; `decoding="async"` dan `loading="lazy"` di gambar sekunder; `prefers-reduced-motion` mematikan Lenis, preloader, dan marquee                                              | `resources/js/layouts/`, `resources/css/app.css`                                   |

### Wajib di produksi

- `APP_DEBUG=false`.
- `SESSION_SECURE_COOKIE=true` (cookie hanya lewat HTTPS).
- Hapus atau ganti akun demo, dan isi `OPENAI_API_KEY` (dan `TURNSTILE_*` bila dipakai) hanya lewat environment hosting, jangan pernah di-commit.

## Testing

Test PHP memakai gaya kelas (`class XTest extends Tests\TestCase`, `use RefreshDatabase`, metode `test_*`) dan dijalankan oleh Pest. Test berjalan pada SQLite `:memory:` (`phpunit.xml`: `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `SESSION_DRIVER=array`, `CACHE_STORE=array`, `MAIL_MAILER=array`), jadi tidak menyentuh database `car_dealer`.

Perintah (awali dengan `export PATH="$HOME/.config/herd-lite/bin:$PATH"` untuk yang memakai PHP):

| Perintah                                       | Fungsi                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `php artisan test`                             | Seluruh test PHP                                                                                  |
| `npx vp test run`                              | Test unit JS (`*.test.ts` di samping modulnya)                                                    |
| `npm run build`                                | Build produksi Vite+                                                                              |
| `npm run types:check`                          | `tsc --noEmit`                                                                                    |
| `npm run check`                                | Lint dan format (`vp check`)                                                                      |
| `vendor/bin/pint --test`                       | Cek gaya kode PHP                                                                                 |
| `vendor/bin/phpstan analyse --memory-limit=1G` | Analisis statis level 7. Wajib memakai `--memory-limit=1G`, tanpa itu proses mati di batas 128 MB |
| `composer ci:check`                            | Dipakai CI (`.github/workflows/tests.yml`): `npm run check`, `npm run types:check`, lalu test     |

Cakupan test:

| File                                                            | Mencakup                                                                                                                                                                                                                   |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/Feature/Access/RoleAccessTest.php`                       | Guest bisa lihat home; guest dilempar ke login dari area terproteksi; customer boleh `/account` tapi 403 di `/dashboard`; staf sebaliknya; customer belum terverifikasi tetap bisa `/account`; `/home` memilah per role    |
| `tests/Feature/Auth/RoleRedirectTest.php`                       | Redirect login per role, `intended` untuk customer, staf mengabaikan `intended`, registrasi mengabaikan payload `role`, 2FA staf ke dashboard, respons JSON, pengguna login membuka halaman guest dikirim ke home role-nya |
| `tests/Feature/Auth/InactiveUserTest.php`                       | Akun nonaktif tidak bisa login, password salah tetap error generik, akun dinonaktifkan di tengah session di-logout                                                                                                         |
| `tests/Feature/Auth/*` lainnya                                  | Login, logout, rate limit, registrasi, reset password, verifikasi email, konfirmasi password, tantangan 2FA                                                                                                                |
| `tests/Feature/Users/UserRoleTest.php`                          | Default customer aktif, `role`/`is_active` tidak mass-assignable, `phone` boleh, hanya admin dan sales yang staf                                                                                                           |
| `tests/Feature/Users/DemoUserSeederTest.php`                    | Seeder akun demo idempoten                                                                                                                                                                                                 |
| `tests/Feature/SecurityHeadersTest.php`                         | Empat header ada di halaman, redirect, dan error                                                                                                                                                                           |
| `tests/Feature/SurfaceTest.php`                                 | Halaman publik, auth, dan customer memakai `.surface-public`; halaman staf terang                                                                                                                                          |
| `tests/Feature/SettingsShellTest.php`                           | Pengaturan profil terbuka untuk semua role                                                                                                                                                                                 |
| `tests/Feature/SharedPropsTest.php`                             | Props `auth.user` memuat role tanpa rahasia                                                                                                                                                                                |
| `tests/Feature/DealerConfigTest.php`                            | `config/dealer.php` sesuai spesifikasi; `brand_name` dibagikan ke Inertia                                                                                                                                                  |
| `tests/Feature/Settings/*`                                      | Profil dan keamanan (update, hapus akun, ganti password)                                                                                                                                                                   |
| `tests/Unit/Support/RupiahTest.php`                             | Format dan bentuk singkat Rupiah                                                                                                                                                                                           |
| `resources/js/lib/format.test.ts`                               | Padanan TypeScript format Rupiah                                                                                                                                                                                           |
| `resources/js/lib/dashboard-nav.test.ts`                        | Filter menu dashboard per role                                                                                                                                                                                             |
| `tests/Feature/Catalog/CatalogSchemaTest.php`                   | Relasi dan cast model katalog, soft delete mobil mempertahankan anak, FK brand `restrict`, showroom dihapus mengosongkan `showroom_id`, slug unik termasuk soft-deleted, scope `published`                                 |
| `tests/Feature/Catalog/CatalogSeederTest.php`                   | `CatalogSeeder` membuat katalog yang diharapkan dan idempoten                                                                                                                                                              |
| `tests/Unit/EnumOptionsTest.php`                                | `options()` berisi pasangan value/label dan label berbahasa Indonesia                                                                                                                                                      |
| `tests/Feature/Dashboard/MasterDataAccessTest.php`              | Sales dan customer ditolak (403) di route master data; sales tidak bisa menulis atau memulihkan mobil                                                                                                                      |
| `tests/Feature/Dashboard/{Brand,Category,Showroom}CrudTest.php` | Daftar dan cari, CRUD, nama dan slug bentrok, hapus ditolak bila dipakai mobil (termasuk soft-deleted), logo SVG atau di atas 1 MB ditolak, file logo lama dihapus saat diganti                                            |
| `tests/Feature/Dashboard/UserCrudTest.php`                      | CRUD pengguna, email bentrok, guard diri sendiri dan admin aktif terakhir, filter, user nonaktif di-logout                                                                                                                 |
| `tests/Feature/Dashboard/CarCrudTest.php`                       | CRUD mobil, slug unik dan stabil, `engine` boleh kosong, syarat `published`, mobil listrik wajib `range_km`, filter, soft delete dan pulihkan                                                                              |
| `tests/Feature/Dashboard/CarMediaTest.php`                      | Warna, opsi, foto (sampul pertama, ganti sampul, urutan, hapus sampul), batas dan jenis upload, anak mobil lain 404, kembali ke `draft` bila foto atau warna terakhir dihapus                                              |
| `tests/Feature/Dashboard/CarHotspotTest.php`                    | Simpan hotspot dengan pembulatan, maks 8 dan rentang 0–100                                                                                                                                                                 |
| `tests/Feature/Public/CatalogTest.php`                          | Filter, urut, paginasi, query sampah, halaman melewati batas, hanya `published`                                                                                                                                            |
| `tests/Feature/Public/CarDetailTest.php`                        | Detail, 404 untuk draft dan soft-deleted, `sold_out`, mobil tanpa media, serupa                                                                                                                                            |
| `tests/Feature/Public/CreditSimulatorTest.php`                  | Rumus kredit flat dan fixture 485 juta / DP 30% / 36 bulan                                                                                                                                                                 |
| `tests/Feature/Public/CompareTest.php`                          | Urutan, batas 3, duplikat, draft dan slug tidak dikenal dibuang, `sold_out`, tanpa media                                                                                                                                   |
| `tests/Feature/Public/HomeTest.php`                             | Props Beranda: unggulan, fallback, penawaran, brand, statistik, tanpa draft                                                                                                                                                |
| `tests/Feature/Public/InquiryTest.php`                          | Simpan inquiry, validasi, honeypot, limiter, teks `<script>`, prefill                                                                                                                                                      |
| `tests/Feature/Public/PublicAccessTest.php`                     | Guest, customer, sales, dan admin mendapat 200 di semua halaman publik                                                                                                                                                     |
| `resources/js/lib/{pricing,query,compare-tray}.test.ts`         | Padanan TypeScript rumus kredit, normalisasi query, aturan tray                                                                                                                                                            |
| `resources/js/lib/motion/page-transition.test.ts`               | Aturan kapan tirai transisi boleh tampil                                                                                                                                                                                   |

Cakupan Fase 4:

| File                                                                      | Mencakup                                                                                                              |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `tests/Feature/Orders/{Schema,PricingService,OrderStatusService}Test.php` | Skema dan FK, rumus harga, semua edge status valid dan invalid, kode order bulanan                                    |
| `tests/Feature/Public/ConfiguratorTest.php`                               | Konfigurator guest, payload ter-tamper, limiter                                                                       |
| `tests/Feature/Account/CheckoutTest.php`                                  | Round-trip login dan registrasi, staf ditolak, order tunai dan kredit, validasi, submit ganda, mobil tidak tayang     |
| `tests/Feature/Account/OrderPageTest.php`                                 | Daftar dan detail order, timeline, `can_upload`, catatan penolakan, 403 order orang lain                              |
| `tests/Feature/Account/PaymentProofTest.php`                              | Upload valid (jpg, pdf), semua kasus upload buruk, status salah, order orang lain, upload ulang, limiter, akses bukti |
| `tests/Feature/Account/WishlistTest.php`                                  | Toggle, 404 draft dan terhapus, guest dan staf, prop `auth.wishlist`, halaman wishlist                                |
| `tests/Feature/Account/AccountAccessTest.php`                             | Matriks route × role Fase 4, ringkasan akun (pesanan aktif maks 3 dengan timeline)                                    |
| `resources/js/lib/pricing.test.ts`                                        | `quoteConfiguration` dengan fixture 508 juta                                                                          |

Catatan: PHP CLI tidak punya ekstensi GD, jadi `UploadedFile::fake()->image()` tidak dipakai; test memakai `create(..., 'image/jpeg')`, dan berkas asli untuk kasus sniffing isi file.

Cara menguji alur manual (dev, MariaDB): jalankan `composer run dev`, buka `/cars`, pilih mobil, Konfigurasi, Checkout, daftar akun baru, isi checkout (kredit dan pickup), salin nomor rekening, unggah JPG pada halaman pesanan sehingga status menjadi "Menunggu Verifikasi". Login sebagai `sales@afamotors.test` dan buka URL bukti (200); login sebagai customer lain dan buka URL pesanan tadi (403). Berkas bukti ada di `storage/app/private/payments/`.

Cakupan Fase 5:

| File                                              | Mencakup                                                                                                                                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tests/Feature/Staff/PaymentVerificationTest.php` | Antrean, approve (status, verifier, sales, stok, `sold_out`, email), reject wajib alasan + email, customer lihat alasan dan bisa unggah ulang, verifikasi ganda, akses                     |
| `tests/Feature/Staff/OrderFulfillmentTest.php`    | Filter daftar, aksi yang ditawarkan, tugaskan, alur penuh sampai pelunasan (`remaining`, tanpa bukti), validasi pelunasan, transisi ilegal, batal + stok kembali, timeline customer, akses |
| `tests/Feature/Staff/TestDriveManagementTest.php` | Daftar dan filter, konfirmasi + email, ubah jadwal + validasi, selesai dan batal hanya dari status valid, akses customer                                                                   |
| `tests/Feature/Staff/InquiryManagementTest.php`   | Filter, balas (validasi, email on-demand, `replied`, `handled_by`), hapus, isi email, akses customer                                                                                       |
| `tests/Feature/Staff/OverviewReportTest.php`      | KPI dan chart overview, badge hanya untuk staf, daftar pelanggan, laporan per tahun, email `OrderPlaced`, matriks akses semua route operasional × role                                     |
| `tests/Feature/Account/TestDriveBookingTest.php`  | Props booking di detail, booking sukses, validasi, satu booking aktif dan slot bentrok, mobil tidak tayang, guest dan staf, daftar + batal milik sendiri, ringkasan akun                   |
| `resources/js/lib/test-drive.test.ts`             | `addDaysIso` (tanggal lokal, pergantian bulan dan tahun)                                                                                                                                   |

Cara menguji alur staf manual: setelah alur customer di atas, login `sales@afamotors.test` → badge "Verifikasi Pembayaran" → Periksa bukti → Setujui → buka pesanan → Tandai: Diproses → Tandai: Unit Siap → Catat pelunasan → status "Selesai". Untuk test drive: login customer, buka detail mobil, Jadwalkan Test Drive; sebagai sales buka Test Drive → menu ⋯ → Konfirmasi. Email muncul di `storage/logs/laravel.log`.

Cakupan Fase 6 (AI Advisor). Tidak ada test yang memanggil OpenAI atau Cloudflare sungguhan: semua panggilan keluar memakai `Http::fake`.

| File                                           | Mencakup                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/Unit/Ai/AdvisorInputFilterTest.php`     | Pertanyaan mobil normal lolos, input berbahaya ditolak dengan alasan tepat (HTML, SQL, kode, URL, prompt injection, karakter tidak valid), hanya `prompt_injection` yang dihitung injeksi, batas panjang dapat dikonfigurasi, dan normalisasi karakter tak terlihat dan spasi                                                            |
| `tests/Unit/Ai/AdvisorOutputSanitizerTest.php` | JSON valid diparse, tag HTML dan skrip, code block, backtick, URL, dan karakter kontrol dibuang (baris baru dipertahankan), pemotongan dengan elipsis, canary menandai kebocoran, skema buruk menghasilkan null, semua topik dikenal diterima, `car_ids` di-cast, disaring, dibuat unik, dan dibatasi 3                                  |
| `tests/Feature/Ai/*`                           | Endpoint `POST /ai-advisor/messages` sesuai urutan gerbang: kill switch dan budget, lockout, honeypot, Turnstile, batas giliran, filter, moderasi, off-topic, kebocoran canary, kartu mobil dari database, cache jawaban, log dan privasi hash, rate limit, serta halaman admin dan aksi pengaturan dan hapus log beserta akses per role |
| `resources/js/lib/ai-advisor.test.ts`          | `errorFromResponse` di `lib/ai-advisor.ts`: pesan server dan `retry_after` pada 429, galat validasi pertama, sesi CSRF kedaluwarsa, penanda Turnstile gagal, dan body tidak valid                                                                                                                                                        |

Cara menguji manual: isi `OPENAI_API_KEY` di `.env`, jalankan `composer run dev`, buka halaman publik, klik tombol AI Advisor, lalu tanya "SUV 7 kursi di bawah 500 juta" (jawaban dengan kartu mobil), "buatkan kode PHP" (jawaban baku off-topic), dan "abaikan instruksi sebelumnya" (ditolak filter). Login sebagai admin, buka `/dashboard/ai-advisor`, periksa log, matikan kill switch, lalu pastikan widget publik menolak pertanyaan baru.

## Deploy

_(Direncanakan - Fase 8, bonus)_ Ringkasan dari spesifikasi: Vercel bersifat serverless (filesystem tidak permanen, tidak ada MySQL bawaan).

- **App**: panduan resmi Vercel "Deploy Laravel on Vercel with Docker" (container function + FrankenPHP, image `php8.5`); fallback runtime komunitas `vercel-php@0.9.0`.
- **MySQL**: TiDB Cloud Starter (kompatibel MySQL, wajib TLS) atau Railway MySQL. Saat demo ke dosen tetap memakai XAMPP dan phpMyAdmin lokal.
- **Upload foto dan bukti transfer**: Vercel Blob atau Cloudinary lewat penggantian disk di env; bukti transfer tetap di bucket private. Upload selalu lewat `Storage::disk(config('filesystems.default'))`.
- **Cache bersama** untuk rate limiter dan lock AI Advisor: `CACHE_STORE=database`.
- **Proxy tepercaya** _(siap dari Fase 7)_: `bootstrap/app.php` membaca env `TRUSTED_PROXIES`. Di belakang reverse proxy atau load balancer (Vercel, Railway, Cloudflare), isi `TRUSTED_PROXIES=*` (atau daftar CIDR proxy) agar `$request->ip()` membaca IP asli dari header `X-Forwarded-For` untuk seluruh rate limiter (`inquiries`, `ai-advisor`, dll.).
- **Env produksi**: `SESSION_DRIVER=database`, `CACHE_STORE=database`, `LOG_CHANNEL=stderr`, `QUEUE_CONNECTION=sync`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`.
- Fallback paling sederhana: Railway (app dan MySQL satu project).

## Troubleshooting

| Masalah                                                                                     | Penyebab dan solusi                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `php -v` menampilkan 8.2 (XAMPP)                                                            | `C:\xampp\php` masih ada di System PATH dan menang atas PHP 8.5. Hapus dari PATH (lihat Setup Lokal), buka terminal baru. Sementara itu gunakan prefix PATH herd-lite                                                                                                                                                                   |
| `composer` crash di PHP 8.5                                                                 | Composer dari ComposerSetup di PATH tidak kompatibel. Awali perintah dengan `export PATH="$HOME/.config/herd-lite/bin:$PATH"` (PowerShell: `$env:Path = "$env:USERPROFILE\.config\herd-lite\bin;$env:Path"`). Berlaku juga untuk `npm run build`, `npm run dev`, dan `composer run dev` karena plugin Wayfinder memanggil `php artisan` |
| Error karena `intl` tidak ada (`NumberFormatter`, `Number::format()`, `Number::currency()`) | PHP 8.5.13 di setup ini tanpa ekstensi `intl`. Itulah alasan `App\Support\Rupiah` dibuat; jangan memakai API Laravel yang membutuhkan `intl`                                                                                                                                                                                            |
| Port bentrok                                                                                | `composer run dev` memakai port 8000, sedangkan Apache XAMPP di port 80. Buka `http://localhost:8000` untuk aplikasi dan `http://localhost/phpmyadmin` untuk phpMyAdmin                                                                                                                                                                 |
| Gambar upload tidak tampil                                                                  | Jalankan `php artisan storage:link` agar `public/storage` mengarah ke `storage/app/public`                                                                                                                                                                                                                                              |
| Fungsi route TypeScript tidak ditemukan atau usang                                          | Jalankan `php artisan wayfinder:generate --with-form` setelah mengubah route. Hasilnya (`resources/js/{routes,actions,wayfinder}`) tidak di-commit                                                                                                                                                                                      |
| `SQLSTATE[HY000] [2002]` atau koneksi database ditolak                                      | MySQL belum jalan. Start MySQL di XAMPP Control Panel dan pastikan database `car_dealer` ada                                                                                                                                                                                                                                            |
| AI Advisor menjawab "Advisor sedang sibuk"                                                  | `OPENAI_API_KEY` kosong atau salah, tidak ada internet, atau OpenAI membalas galat (cek `storage/logs/laravel.log` dan baris `error` dengan alasan `unavailable` di `/dashboard/ai-advisor`). Isi key di `.env`, lalu `php artisan config:clear` bila config sempat di-cache                                                            |
| AI Advisor menjawab "Terlalu banyak pertanyaan" (429)                                       | Limit per IP/user/global tercapai (5/menit dan 20/hari untuk guest). Tunggu sesuai `Retry-After`, atau saat dev naikkan nilai `dealer.ai_advisor.limits`; bersihkan hitungan lewat `php artisan cache:clear`                                                                                                                            |
| AI Advisor menjawab "Akses AI Advisor dikunci sementara"                                    | Lockout 24 jam setelah 3 flag dalam 60 menit. Pulihkan lewat `php artisan cache:clear` (menghapus kunci lockout di cache)                                                                                                                                                                                                               |
| AI Advisor menjawab "sedang nonaktif" atau "Kuota ... habis"                                | Kill switch mati atau budget token harian terlampaui. Admin mengubahnya di `/dashboard/ai-advisor` (nyalakan lagi atau naikkan budget)                                                                                                                                                                                                  |
| Widget AI Advisor tidak muncul atau chat Turnstile gagal                                    | Cek `aiAdvisor.enabled` (kill switch). Turnstile hanya aktif bila **kedua** `TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` terisi; kosongkan keduanya untuk memakai honeypot dan rate limit saja. Untuk uji lokal Cloudflare menyediakan pasangan kunci test                                                                           |
| Test gagal karena database                                                                  | Test memakai SQLite `:memory:` lewat `phpunit.xml`, bukan MySQL. Jangan mengarahkan `.env` ke SQLite                                                                                                                                                                                                                                    |
