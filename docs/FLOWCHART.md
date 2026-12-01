# Flowchart & Diagram — Pemecut Motors

Diagram di bawah ditulis dengan Mermaid, sehingga tampil otomatis di GitHub, dan akan diekspor ke PNG/SVG untuk laporan di Fase 7. Ini adalah draf yang diperbarui sampai Fase 4: yang sudah berjalan adalah alur autentikasi, arsitektur dasar, skema katalog dan inquiries, alur admin untuk master data mobil, serta penjelajahan guest (Beranda, Katalog, Detail, Compare, Kontak) dan sequence inquiry, sisanya adalah rencana dari spesifikasi dan akan diperbarui di akhir setiap fase. Penjelasan teknis ada di [DOKUMENTASI.md](DOKUMENTASI.md).

## Alur Guest → Customer

```mermaid
flowchart TD
    start(["Guest membuka situs"]) --> home["Beranda /"]
    home --> catalog["Katalog /cars: cari, filter, urut"]
    home --> detail
    catalog --> detail["Detail /cars/slug: galeri, spesifikasi, simulator kredit"]
    detail --> compare["Compare /compare?cars=... (maks 3)"]
    catalog --> compare
    compare --> detail
    detail --> contact["Kontak /contact: kirim inquiry atau jadwalkan test drive"]
    home --> contact
    contact --> inquiry_saved["Inquiry tersimpan (status new)"]
    detail --> browse["Selesai menjelajah"]
    browse --> configure["Configure mobil (disimpan di session)"]
    configure --> checkout_btn["Klik Checkout"]
    checkout_btn --> logged_in{"Sudah login?"}
    logged_in -->|belum| auth_page["Login atau Register"]
    auth_page -->|kembali ke URL intended| checkout_form
    logged_in -->|sudah| checkout_form["Checkout: data kontak"]
    checkout_form --> scheme["Pilih skema bayar (Cash atau Kredit)"]
    scheme --> delivery["Pilih pickup showroom atau delivery"]
    delivery --> review["Review pesanan"]
    review --> order_created["Order dibuat: pending_payment"]
    order_created --> instructions["Halaman instruksi bayar: nominal, rekening, batas waktu"]
    instructions --> upload["Upload bukti (jpg/png/pdf)"]
    upload --> waiting["Status: waiting_verification"]
    waiting --> verify{"Sales memverifikasi"}
    verify -->|disetujui| booking_paid["Status: booking_paid"]
    verify -->|ditolak dengan alasan| reupload["Customer melihat alasan dan upload ulang"]
    reupload --> upload
    booking_paid --> account["Pantau timeline di /account"]
```

## Sequence Inquiry Kontak

```mermaid
sequenceDiagram
    actor G as Guest
    participant B as Browser (Inertia)
    participant L as Limiter inquiries
    participant C as ContactController
    participant D as Database

    G->>B: Isi form /contact lalu kirim
    B->>L: POST /contact
    alt lebih dari 3 per menit atau 20 per hari per IP
        L-->>B: Redirect kembali + toast galat "Terlalu banyak pesan terkirim"
    else dalam batas
        L->>C: store(InquiryRequest)
        alt validasi gagal
            C-->>B: Galat per field (nama, email, pesan maks 2000)
        else honeypot website terisi
            C-->>B: Toast sukses (tidak ada baris disimpan)
        else valid
            C->>D: INSERT inquiries (status new)
            C-->>B: Redirect kembali + toast sukses
        end
    end
```

## Verifikasi Pembayaran & Proses Order (Sales)

Sudah berjalan (Fase 5). Setiap kotak bertanda ✉ mengirim email ke customer.

```mermaid
flowchart TD
    queue["Antrean /dashboard/payments (badge di sidebar)"] --> preview["Dialog: lihat bukti transfer (gambar atau PDF)"]
    preview --> decision{"Bukti valid?"}
    decision -->|ya, approve| booking_paid["Payment approved, order booking_paid, stok -1 ✉"]
    decision -->|tidak, reject + alasan| back_pending["Payment rejected, order kembali ke pending_payment ✉"]
    back_pending --> customer_upload["Customer lihat alasan dan upload ulang bukti"]
    customer_upload --> queue
    booking_paid --> assign["Tugaskan ke saya (sales_id)"]
    assign --> processing["Tandai: Diproses (verifikasi dokumen atau approval leasing) ✉"]
    processing --> ready["Tandai: Unit Siap ✉"]
    ready --> settle["Catat pelunasan: payment remaining approved"]
    settle --> completed["Status: completed ✉"]
    booking_paid -.->|Batalkan + alasan| cancelled["Status: cancelled, stok +1 ✉"]
    processing -.->|Batalkan + alasan| cancelled
    ready -.->|Batalkan + alasan| cancelled
```

## Alur Admin

Master data sudah berjalan sejak Fase 2, tugas staf dan laporan sejak Fase 5, kontrol AI Advisor sejak Fase 6.

```mermaid
flowchart TD
    admin(["Admin login"]) --> dashboard["/dashboard"]
    dashboard --> staff_tasks["Semua tugas sales: verifikasi, orders, test drive, inquiries, pelanggan"]
    dashboard --> master["Kelola master data (hanya admin)"]
    dashboard --> users["Users dan role"]
    dashboard --> reports["Laporan per tahun /dashboard/reports"]
    dashboard --> advisor["AI Advisor /dashboard/ai-advisor"]
    master --> brands["Brands: nama dan logo"]
    master --> categories["Categories"]
    master --> showrooms["Showrooms: kota, alamat, koordinat"]
    master --> cars_new["Cars: tambah mobil baru"]
    cars_new --> draft["Tersimpan sebagai draft"]
    draft --> fill_media["Tab Foto dan Warna, opsi, hotspot"]
    fill_media --> ready{"Minimal 1 foto dan 1 warna?"}
    ready -->|belum| draft
    ready -->|ya| publish["Ubah status ke published (tayang)"]
    publish --> sold_out["Stok habis: sold_out"]
    publish -->|hapus foto atau warna terakhir| draft
    publish --> trash["Hapus: soft delete, bisa dipulihkan"]
    trash -->|restore| draft
    users --> create_sales["Buat akun admin, sales, atau customer"]
    users --> deactivate["Nonaktifkan akun (bukan diri sendiri, bukan admin aktif terakhir)"]
    reports --> sales_chart["Grafik nilai penjualan per bulan"]
    reports --> revenue["Uang masuk (booking fee + pelunasan)"]
    reports --> top_model["Top model"]
    reports --> status_mix["Jumlah per status order dan test drive"]
    advisor --> kill_switch["Kill switch"]
    advisor --> budget["Budget token harian"]
    advisor --> logs["Log, filter status, dan grafik 14 hari"]
    advisor --> purge["Hapus semua log"]
```

## Booking Test Drive

Sudah berjalan (Fase 5).

```mermaid
flowchart TD
    detail["Detail mobil (published)"] --> schedule["Klik Jadwalkan Test Drive"]
    schedule --> logged_in{"Sudah login?"}
    logged_in -->|belum| prompt["GET /cars/{slug}/test-drive → login/register"]
    prompt --> back["Kembali ke detail ?jadwal=1, dialog terbuka"]
    back --> pick
    logged_in -->|customer| pick["Dialog: showroom, tanggal besok..+30 hari, jam 09/11/13/15"]
    pick --> check{"Valid? booking aktif lain untuk mobil ini? slot sudah dipakai?"}
    check -->|ditolak| pick
    check -->|ok| requested["Status: requested (tampil di /account/test-drives)"]
    requested --> sales_review{"Sales di /dashboard/test-drives"}
    sales_review -->|Konfirmasi ✉| confirmed["Status: confirmed"]
    sales_review -->|Ubah jadwal ✉| confirmed
    sales_review -->|Batalkan ✉| cancelled["Status: cancelled"]
    requested -->|customer batal| cancelled
    confirmed -->|customer batal sebelum jadwal| cancelled
    confirmed -->|Tandai selesai| completed["Status: completed"]
```

## State Diagram Status Order

```mermaid
stateDiagram-v2
    [*] --> pending_payment
    pending_payment --> waiting_verification : upload bukti
    waiting_verification --> booking_paid : approve
    waiting_verification --> pending_payment : reject
    booking_paid --> processing
    processing --> ready
    ready --> completed
    pending_payment --> cancelled
    waiting_verification --> cancelled
    booking_paid --> cancelled
    processing --> cancelled
    ready --> cancelled
    completed --> [*]
    cancelled --> [*]
    note right of cancelled
        Final di Fase 4 (OrderStatusService::ALLOWED)
    end note
```

## Sequence Checkout & Upload Bukti (Fase 4)

```mermaid
sequenceDiagram
    actor G as Guest / Customer
    participant C as Configurator
    participant S as Session
    participant A as Auth (login/register)
    participant K as Checkout
    participant O as OrderPlacementService
    participant P as PaymentController
    participant D as Disk local (private)

    G->>C: POST /cars/{slug}/configure (warna, opsi)
    C->>C: PricingService hitung ulang total
    C->>S: checkout.configuration_id = id
    C-->>G: redirect /checkout
    G->>K: GET /checkout
    alt belum login
        K-->>G: redirect /login (url.intended = /checkout)
        G->>A: login atau register
        A-->>G: redirect /checkout (customer)
    end
    K->>K: claim konfigurasi (user_id null menjadi user)
    G->>K: POST /checkout (kontak, skema, pengiriman)
    K->>O: place() dalam transaksi
    O->>O: kode PM-yymm-seq, snapshot, riwayat "Pesanan dibuat"
    O-->>G: redirect /account/orders/{code}
    G->>P: POST payments (bank, pengirim, tanggal, file)
    P->>P: validasi, lock order, cek status pending_payment
    P->>D: simpan payments/{order_id}/acak.jpg
    P->>P: Payment submitted, transisi ke waiting_verification
    P-->>G: redirect order + toast
```

## State Diagram Status Pembayaran

```mermaid
stateDiagram-v2
    [*] --> submitted : customer upload bukti
    submitted --> approved : sales approve (booking fee)
    submitted --> rejected : sales reject + alasan
    [*] --> approved : staf catat pelunasan (type remaining, tanpa bukti)
    approved --> [*]
    rejected --> [*]
```

## Sequence Autentikasi & Session

```mermaid
sequenceDiagram
    actor Guest
    participant App as Laravel (route /checkout)
    participant Auth as Middleware auth
    participant Session as Session (tabel sessions)
    participant Fortify as Fortify (POST /login)
    participant Redirect as RoleRedirectResponse

    Guest->>App: GET /checkout
    App->>Auth: cek login
    Auth->>Session: simpan url.intended = /checkout
    Auth-->>Guest: redirect ke /login
    Guest->>Fortify: POST /login (email, password)
    Fortify->>Fortify: authenticateUsing: cek password dan is_active
    alt akun nonaktif
        Fortify-->>Guest: error "Akun Anda telah dinonaktifkan"
    else kredensial valid
        Fortify->>Session: regenerate session id
        Fortify->>Redirect: toResponse
        alt role customer
            Redirect->>Session: baca url.intended
            Redirect-->>Guest: redirect ke /checkout (default /account)
        else role admin atau sales
            Redirect->>Session: hapus url.intended
            Redirect-->>Guest: redirect ke /dashboard
        end
    end
```

## Pipeline AI Advisor

Urutan sesuai `Public\AiAdvisorController` (gerbang 1 sampai 5 berjalan sebelum filter; hanya yang lolos semua gerbang sampai ke OpenAI). Rate limit dan validasi berjalan lebih dulu sebagai middleware dan FormRequest.

```mermaid
flowchart TD
    req(["POST /ai-advisor/messages"]) --> rl{"throttle:ai-advisor: guest 5 per menit dan 20 per hari, user 10 dan 60, global 1000 per hari"}
    rl -->|limit lewat| r429["429 JSON + Retry-After (log rate_limited paling banyak 1 per menit per IP)"]
    rl -->|lolos| fr{"AdvisorMessageRequest: message wajib, maks 500"}
    fr -->|tidak valid| invalid["422 galat validasi"]
    fr -->|valid| g1{"1. Kill switch dan budget token harian"}
    g1 -->|mati atau budget habis| off["503 nonaktif atau kuota habis"]
    g1 -->|aktif| g2{"2. Lockout abuse (hash IP atau session)"}
    g2 -->|terkunci 24 jam| locked["429 akses dikunci sementara"]
    g2 -->|bebas| g3{"3. Honeypot website terisi?"}
    g3 -->|ya| bot["422 ditolak, log blocked alasan bot"]
    g3 -->|tidak| g3b{"Guest, Turnstile aktif, belum terverifikasi?"}
    g3b -->|ya, token gagal| tfail["422 verifikasi anti-bot gagal"]
    g3b -->|tidak perlu atau lolos, session verified| g4{"4. Giliran session sudah 20?"}
    g4 -->|ya| long["422 mulai ulang percakapan"]
    g4 -->|belum| g5{"5. Cache::lock 30 detik per session"}
    g5 -->|sedang diproses| busy["409 tunggu jawaban sebelumnya"]
    g5 -->|lock didapat| g6{"6. AdvisorInputFilter"}
    g6 -->|HTML, SQL, kode, link, karakter tidak valid| blocked["422, log blocked + alasan, tidak dikirim ke OpenAI"]
    g6 -->|prompt injection| inj["422, log blocked prompt_injection, dihitung flag"]
    g6 -->|bersih| cache{"Pertanyaan pertama dan ada di cache jawaban 10 menit?"}
    cache -->|ya| cards
    cache -->|tidak| g7{"7. OpenAI Moderation omni-moderation-latest"}
    g7 -->|flagged| flagged["422, log flagged, dihitung flag"]
    g7 -->|aman| g8["8. Susun prompt: aturan, katalog published, riwayat 10 pesan, canary acak, pertanyaan dalam delimiter"]
    g8 --> g9{"9. gpt-4o-mini json_schema strict tanpa tools"}
    g9 -->|OpenAI gagal atau key kosong| unavail["503 advisor sedang sibuk, log error"]
    g9 -->|respons| g10{"10. AdvisorOutputSanitizer"}
    g10 -->|skema tidak cocok| fallback["Pesan cadangan, log error invalid_output"]
    g10 -->|canary bocor| leak["422 penolakan, log blocked prompt_leak, dihitung flag"]
    g10 -->|sesuai| g11{"11. topic = off_topic?"}
    g11 -->|ya| offtopic["Penolakan baku, teks model dibuang"]
    g11 -->|tidak| cards["12. car_ids dicocokkan ke database: hanya published, maks 3, kartu dari DB"]
    cards --> g13["13. Tulis ai_chat_logs, simpan cache jawaban bila pertanyaan pertama"]
    offtopic --> g13
    g13 --> g14(["14. JSON reply dan cars; riwayat dan turns diperbarui di session"])
    flagged --> lock3{"3 flag dalam 60 menit?"}
    inj --> lock3
    leak --> lock3
    lock3 -->|ya| lockset["Kunci hash IP dan session 24 jam"]
```

## ERD

```mermaid
erDiagram
    users ||--o{ configurations : "membuat"
    users ||--o{ wishlists : "menyimpan"
    users ||--o{ orders : "memesan"
    users ||--o{ test_drives : "booking"
    users ||--o{ ai_chat_logs : "mengirim"
    users |o--o{ inquiries : "menangani"
    brands ||--o{ cars : "memiliki"
    categories ||--o{ cars : "mengelompokkan"
    showrooms ||--o{ cars : "unit di showroom (nullable)"
    cars ||--o{ car_images : "memiliki"
    cars ||--o{ car_colors : "memiliki"
    cars ||--o{ car_options : "memiliki"
    cars ||--o{ configurations : "dikonfigurasi"
    cars ||--o{ wishlists : "disimpan"
    cars ||--o{ test_drives : "dijadwalkan"
    car_colors ||--o{ configurations : "dipilih"
    configurations ||--o{ configuration_option : "berisi"
    car_options ||--o{ configuration_option : "dipilih"
    configurations ||--o{ orders : "menjadi"
    showrooms ||--o{ orders : "pickup"
    showrooms ||--o{ test_drives : "lokasi"
    orders ||--o{ order_status_histories : "riwayat"
    orders ||--o{ payments : "dibayar"
    users ||--o{ order_status_histories : "mengubah"
    users ||--o{ payments : "memverifikasi"
    users ||--o{ orders : "ditangani sales"
    users ||--o{ test_drives : "ditangani sales"

    %% Sudah ada: users (Fase 1) dan tabel katalog (Fase 2). Tabel lain direncanakan.
    users {
        bigint id PK
        string name
        string email UK
        string phone
        enum role "admin, sales, customer"
        boolean is_active
        datetime email_verified_at
        string password
    }

    %% Fase 2 (sudah ada)
    brands {
        bigint id PK
        string name
        string slug UK
        string logo_path
    }

    %% Fase 2 (sudah ada)
    categories {
        bigint id PK
        string name
        string slug UK
    }

    %% Fase 2 (sudah ada)
    showrooms {
        bigint id PK
        string name
        string city
        string address
        string phone
        decimal lat
        decimal lng
    }

    %% Fase 2 (sudah ada)
    cars {
        bigint id PK
        bigint brand_id FK
        bigint category_id FK
        bigint showroom_id FK "nullable, null saat showroom dihapus"
        string name
        string slug UK
        smallint year
        bigint base_price "rupiah"
        enum fuel_type "petrol, diesel, hybrid, electric"
        enum transmission "manual, automatic, cvt, dct"
        string engine
        smallint power_hp
        smallint torque_nm
        decimal accel_0_100 "nullable"
        smallint top_speed
        int range_km "nullable"
        tinyint seats
        int mileage_km
        enum condition "new, used"
        int stock
        enum badge "new, verified, electric, classic, hot; nullable"
        enum status "draft, published, sold_out"
        text description
        json hotspots "maks 8 titik x y title description"
        boolean is_featured
        datetime deleted_at "soft delete"
    }

    %% Fase 2 (sudah ada)
    car_images {
        bigint id PK
        bigint car_id FK
        string path
        int sort_order
        boolean is_cover
    }

    %% Fase 2 (sudah ada)
    car_colors {
        bigint id PK
        bigint car_id FK
        string name
        char hex "7 karakter, mis. #1A2B3C"
        bigint price_delta
        string image_path
    }

    %% Fase 2 (sudah ada)
    car_options {
        bigint id PK
        bigint car_id FK
        enum group "wheels, interior, package"
        string name
        string description "maks 300 karakter"
        bigint price
        string image_path
    }

    configurations {
        bigint id PK
        bigint user_id FK
        bigint car_id FK
        bigint car_color_id FK
        bigint total_price
    }

    configuration_option {
        bigint configuration_id FK
        bigint car_option_id FK
        bigint price
    }

    wishlists {
        bigint id PK
        bigint user_id FK
        bigint car_id FK
    }

    orders {
        bigint id PK
        string code UK
        bigint user_id FK
        bigint configuration_id FK
        bigint showroom_id FK
        bigint sales_id FK
        string car_name
        string color_name
        bigint subtotal
        bigint booking_fee
        enum payment_scheme
        bigint dp_amount
        int tenor_months
        bigint monthly_installment
        enum delivery_method
        string delivery_address
        enum status
        datetime payment_due_at
        text notes
    }

    order_status_histories {
        bigint id PK
        bigint order_id FK
        enum status
        text note
        bigint changed_by FK
    }

    payments {
        bigint id PK
        bigint order_id FK
        enum type
        bigint amount
        string bank_destination
        string sender_name
        string sender_bank
        datetime transfer_date
        string proof_path
        enum status
        bigint verified_by FK
        datetime verified_at
        text rejection_note
    }

    test_drives {
        bigint id PK
        bigint user_id FK
        bigint car_id FK
        bigint showroom_id FK
        bigint sales_id FK
        datetime scheduled_at
        enum status
        text notes
    }

    inquiries {
        bigint id PK
        string name
        string email
        string phone
        string service
        text message
        enum status
        bigint handled_by FK
    }

    %% Fase 6: satu baris per pesan yang diproses; ip_hash dan session_id_hash berupa HMAC
    ai_chat_logs {
        bigint id PK
        bigint user_id FK
        char ip_hash
        char session_id_hash
        string question
        string reply_excerpt
        json recommended_car_ids
        int prompt_tokens
        int completion_tokens
        string status
        string block_reason
        datetime created_at
    }

    %% Fase 6: kunci ai_advisor_enabled dan ai_daily_token_budget
    settings {
        bigint id PK
        string key UK
        text value
    }
```

## Arsitektur

```mermaid
flowchart LR
    subgraph browser["Browser"]
        pages["React pages dan layouts (public, account, dashboard, auth)"]
        motion["lib/motion (Lenis, GSAP)"]
        pages --- motion
    end

    subgraph laravel["Laravel 13"]
        routes["Routes (routes/web.php, routes/dashboard.php)"]
        mw["Middleware: role, EnsureUserIsActive, SecurityHeaders"]
        controllers["Controllers dan Fortify"]
        services["Services dan Policies (termasuk app/Services/Ai)"]
        routes --> mw --> controllers --> services
    end

    db[("MariaDB: car_dealer")]
    storage_public[/"Storage disk public"/]
    storage_private[/"Storage disk private (bukti transfer)"/]
    openai["OpenAI API (chat dan moderation)"]
    turnstile["Cloudflare Turnstile (opsional)"]

    pages <-->|Inertia| routes
    controllers <--> db
    services <--> db
    services --> storage_public
    services --> storage_private
    services -->|HTTP client| openai
    services -.->|opsional| turnstile
```
