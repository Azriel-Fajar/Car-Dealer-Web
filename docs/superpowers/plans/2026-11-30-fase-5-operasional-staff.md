# Fase 5 - Operasional Staff + Email Notifikasi

**Goal:** Sales/admin menjalankan alur penjualan end-to-end dari `/dashboard`: verifikasi bukti transfer (approve/reject), proses order (assign → processing → ready → catat pelunasan → completed / cancel), kelola test drive (customer booking dari Detail mobil), balas inquiry, lihat customers, overview KPI + chart, reports (admin). Customer menerima email di tiap titik penting (`MAIL_MAILER=log` → `storage/logs/laravel.log`).

**Spec:** `docs/superpowers/specs/2026-11-20-car-dealer-design.md` - Fase 5 row, "User flow → Sales", "Staff `/dashboard`", "Fitur tambahan → Email notifikasi". Global constraints Fase 4 tetap berlaku (no commit, PATH herd-lite, no intl, class-style tests, wayfinder regenerate, no new packages).

## Rulings

- **No Recharts** (tidak ada di `package.json`, aturan "no new packages"): bar chart dibuat dengan CSS/SVG sederhana (`components/dashboard/bar-chart.tsx`).
- **Verifikasi pembayaran** (`App\Services\PaymentVerificationService`): hanya payment `submitted` pada order `waiting_verification` (row lock order). Approve → payment `approved` + `verified_by/at`, order → `booking_paid` (note "Pembayaran booking fee disetujui"), `sales_id` = verifier bila kosong, stok mobil −1 (stok 0 → mobil `sold_out`). Reject → `rejection_note` wajib 5–255, payment `rejected`, order → `pending_payment` (note "Bukti transfer ditolak: …"). Status lain → toast error, tidak ada perubahan.
- **Proses order** (`App\Services\OrderFulfillmentService`): staff hanya boleh ke `processing`, `ready`, `cancelled` lewat endpoint status (transisi lain → toast error). `cancelled` wajib alasan. `completed` hanya lewat **catat pelunasan** dari `ready`: membuat payment `type=remaining`, `status=approved`, `amount` (1 – 10 M, default `subtotal − booking_fee`), `sender_name`, `sender_bank`, `transfer_date` ≤ hari ini, `proof_path` null (kolom dijadikan nullable). Aksi staff apa pun mengisi `sales_id` bila kosong. Cancel setelah `booking_paid` mengembalikan stok (+1, `sold_out` → `published`). Semua lewat `OrderStatusService` dengan `lockForUpdate`.
- **Test drive**: tabel `test_drives` (user, car, showroom nullable nullOnDelete, `scheduled_at`, status `requested|confirmed|completed|cancelled`, `sales_id`, `notes` ≤ 500). Slot dari `config('dealer.test_drive')` (`slots` 09:00/11:00/13:00/15:00, `max_days_ahead` 30); tanggal besok s/d +30 hari. Booking `POST /cars/{slug}/test-drive` (customer, mobil published, throttle 5/menit): satu booking aktif per user per mobil; slot (mobil+showroom+waktu) yang sudah aktif ditolak. `GET /cars/{slug}/test-drive` (auth+customer) → redirect ke detail `?jadwal=1` (dialog langsung terbuka) - dipakai guest agar kembali setelah login. Customer: `/account/test-drives` + batal (requested/confirmed, jadwal belum lewat). Staff: `/dashboard/test-drives` confirm (requested→confirmed), reschedule (requested/confirmed → confirmed, waktu baru), complete (confirmed→completed), cancel (→cancelled).
- **Inquiries**: `/dashboard/inquiries` (filter status, search), balas = kirim email balasan (10–2000 char) ke email pengirim → `replied`, `handled_by`; hapus inquiry.
- **Customers**: `/dashboard/customers` read-only (search, jumlah order & test drive).
- **Overview KPI**: revenue booking bulan ini (Σ amount payment `booking_fee` approved, `verified_at` bulan ini), pesanan bulan ini (non-cancelled), pembayaran menunggu verifikasi, test drive hari ini (requested/confirmed). Chart 6 bulan terakhir = nilai penjualan (Σ subtotal order yang mencapai `booking_paid` ke atas, per bulan dibuat). Top model (5), pesanan terbaru (5), jadwal test drive mendatang (5).
- **Reports** (admin, `?year=`): per bulan jumlah order, order terjual (booking_paid+), nilai penjualan, revenue booking fee + pelunasan; top model; breakdown status.
- **Badge sidebar**: shared prop `dashboard.pending_payments` (staff saja, lazy).
- **Email** (Notifications, channel `mail`, Bahasa Indonesia): `OrderPlaced`, `PaymentApproved`, `PaymentRejected`, `OrderStatusChanged` (processing/ready/completed/cancelled), `TestDriveUpdated` (confirmed/rescheduled/cancelled oleh staff), `InquiryReplied` (on-demand ke email pengirim). Dikirim setelah transaksi commit.

## Tasks

1. Schema + enum + model test drive, proof_path nullable, config.
2. Services: PaymentVerificationService, OrderFulfillmentService, stok.
3. Notifications + wiring (placement, verification, fulfillment, test drive, inquiry).
4. Dashboard controllers + routes + shared badge + tests (payments, orders, test drives, inquiries, customers, overview, reports, access matrix).
5. Customer side test drive (booking dialog, account page, overview card) + tests.
6. UI dashboard pages + sidebar.
7. Docs, green list, browser e2e (sales approve → process → complete; email muncul di log).

## Progress (2026-11-30)

**Status: Fase 5 selesai (inline, tanpa subagent).** Semua task 1–7 done. Green list: pest 394/394, vp 46/46, types, check, build, pint, phpstan lolos. Browser e2e di MariaDB: customer booking test drive (dialog auto-open via `?jadwal=1`) → sales approve bukti PM-2611-0002 → Diproses → Unit Siap → Catat pelunasan → Selesai; reschedule test drive → Dikonfirmasi; laporan admin tampil; 7 halaman dashboard tanpa overflow di 375 px; tanpa console error. Email tercatat di `storage/logs/laravel.log`.

**Execution rulings (ditambahkan saat eksekusi):**
- R1: Timezone aplikasi diganti `UTC` → `Asia/Jakarta` (`APP_TIMEZONE`). Alasan: jadwal test drive tampil 20.00 padahal dipilih 13:00. Data dev lama (dibuat saat UTC) tampil 7 jam lebih awal; tidak dimigrasi.
- R2: `payments.proof_path` jadi nullable (pelunasan staf tanpa bukti); `PaymentProofController` 404 bila null; `proof_url` null di props.
- R3: Shared prop `dashboard` juga memuat `new_inquiries` dan `requested_test_drives` (badge sidebar), bukan hanya `pending_payments`.
- R4: Tujuan pelunasan = rekening dealer + `Tunai` + `Leasing`.
- R5: `OrderPlaced` dikirim dari `CheckoutController` setelah order dibuat (bukan di dalam transaksi).

**Deferred / catatan untuk fase berikut:**
- Deferred Fase 4 yang belum disentuh: claim konfigurasi guest tanpa cocok session; race `OrderCode` di order pertama bulan; `note`/`rejection_note` `string(255)`.
- Tidak ada auto-cancel order lewat `payment_due_at` (tanpa cron, sesuai spec).
- `docs/flowchart/` export PNG tetap Fase 7.
