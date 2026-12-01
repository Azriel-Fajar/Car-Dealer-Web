# Fase 6 — AI Car Advisor

**Goal:** Chatbot rekomendasi mobil di semua halaman publik yang menjawab hanya dari katalog database, dengan lapisan proteksi berlapis (rate limit, filter input, moderasi, prompt hardening, sanitasi keluaran, lockout, kill switch, budget token) dan halaman admin `/dashboard/ai-advisor` untuk log, statistik, kill switch, dan budget.

**Spec:** `docs/superpowers/specs/2026-11-20-car-dealer-design.md` — Fase 6 row, bagian "AI Car Advisor". Global constraints fase sebelumnya tetap berlaku (no commit, PATH herd-lite, no intl, class-style tests, wayfinder regenerate, no new packages). Kode adalah sumber kebenaran bila berbeda dari spesifikasi.

## Rulings

- **OpenAI lewat HTTP client Laravel** (`App\Services\Ai\OpenAiClient`), bukan Laravel AI SDK: tanpa dependensi baru dan test cukup `Http::fake`. Model `gpt-4o-mini` (`OPENAI_MODEL`), `max_tokens` 400, timeout 20 detik, 1 retry untuk 429, 5xx, dan koneksi putus. Structured output `response_format` `json_schema` `strict` (`{topic, reply, car_ids}`), tanpa tools atau function calling. Moderasi: `omni-moderation-latest`. Galat atau key kosong → `AdvisorUnavailableException` → 503 "Advisor sedang sibuk".
- **Urutan gerbang** (`Public\AiAdvisorController`, dikomentari di kode): middleware `throttle:ai-advisor` → `AdvisorMessageRequest` (maks 500) → (1) kill switch + budget harian → (2) lockout → (3) honeypot `website`, lalu Turnstile untuk guest bila aktif dan session belum verified → (4) batas 20 giliran → (5) `Cache::lock` per session (409 bila paralel) → (6) `AdvisorInputFilter` → (7) moderasi → (8–9) prompt + model → (10–11) `AdvisorOutputSanitizer`, off_topic, canary → (12) kartu dari DB → (13) `ai_chat_logs` → (14) JSON `{reply, cars}`.
- **Rate limit** (`AppServiceProvider`, limiter `ai-advisor`): guest 5/menit dan 20/hari per IP, user login 10/menit dan 60/hari per user, global 1.000/hari. Respons JSON 429 + `Retry-After`. Baris log `rate_limited` paling banyak sekali per menit per IP (`Cache::add`).
- **Lockout:** 3 flag (moderasi `flagged`, `prompt_injection`, `prompt_leak`) dalam 60 menit → kunci 24 jam untuk hash IP dan hash session (disimpan di cache). Konfigurasi `dealer.ai_advisor.lockout`.
- **Canary** acak per request di system prompt; muncul di keluaran → penolakan, status `blocked`, `block_reason` `prompt_leak`, dihitung flag.
- **Cache:** jawaban 10 menit hanya untuk pertanyaan pertama percakapan (riwayat kosong); snapshot katalog (`AdvisorCatalog`) `rememberForever` dan dibuang saat `Car`, `Brand`, `Category`, `Showroom` disimpan atau dihapus.
- **Session:** `ai_advisor.history` (10 pesan terakhir), `ai_advisor.turns` (maks 20), `ai_advisor.verified` (Turnstile lolos). `DELETE /ai-advisor/messages` mengosongkan history dan turns.
- **Settings:** tabel `settings` (key-value, model `Setting`) dengan kunci `ai_advisor_enabled` dan `ai_daily_token_budget` (bawaan config 200.000). Token hari ini = jumlah `prompt_tokens + completion_tokens` di `ai_chat_logs` sejak awal hari. Admin: `/dashboard/ai-advisor` (`role:admin`), budget 1.000–10.000.000.
- **Privasi:** IP dan session id di-HMAC dengan `APP_KEY`; `question` dan `reply_excerpt` dipotong 500; admin bisa menghapus semua log.
- **Turnstile opsional:** aktif hanya bila `TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY` sama-sama terisi (site key dibagikan ke browser lewat shared prop `aiAdvisor`); kosong → honeypot + rate limit.
- **Hanya teks biasa:** frontend tidak memakai `dangerouslySetInnerHTML`; kartu mobil dibangun server dari database (`CarCardResource`), `car_ids` dari model disaring ke mobil `published`, maks 3.
- **Content-Security-Policy tidak dikerjakan di fase ini** (ada di spesifikasi); ditunda ke Fase 7.

## Tasks

1. Schema + model + enum + config: migrasi `ai_chat_logs` dan `settings`, `AiChatLog`, `Setting`, `AiChatStatus`, `config/dealer.php` (`ai_advisor`), `config/services.php` (`openai`, `turnstile`), `.env.example`.
2. Layanan `app/Services/Ai`: `AdvisorInputFilter` (+ `InputVerdict`), `AdvisorOutputSanitizer` (+ `AdvisorReply`), `OpenAiClient`, `AdvisorCatalog`, `CarAdvisor`, `AdvisorGuard`, `AdvisorIdentity`, `TurnstileVerifier`, `AdvisorResult`, `AdvisorUnavailableException`.
3. Endpoint publik: `Public\AiAdvisorController` (`POST` dan `DELETE /ai-advisor/messages`), `AdvisorMessageRequest`, limiter `ai-advisor` + flush katalog di `AppServiceProvider`, shared prop `aiAdvisor` di `HandleInertiaRequests`.
4. Admin: `Dashboard\AiAdvisorController` (index, `updateSettings`, `destroyLogs`) + route di grup `role:admin`.
5. Frontend: `components/public/ai-advisor.tsx` di `PublicLayout`, `lib/ai-advisor.ts` (+ test), halaman `dashboard/ai-advisor/index.tsx`, menu sidebar admin, `wayfinder:generate`.
6. Test: `tests/Unit/Ai` (filter, sanitizer), `tests/Feature/Ai` (endpoint dan admin, `Http::fake`, tanpa panggilan OpenAI sungguhan), `resources/js/lib/ai-advisor.test.ts`.
7. Docs (`DOKUMENTASI.md`, `FLOWCHART.md`, plan ini), green list, browser e2e dengan key sungguhan oleh pemilik.

## Files

- Backend: `app/Services/Ai/*`, `app/Http/Controllers/Public/AiAdvisorController.php`, `app/Http/Controllers/Dashboard/AiAdvisorController.php`, `app/Http/Requests/Public/AdvisorMessageRequest.php`, `app/Models/{AiChatLog,Setting}.php`, `app/Enums/AiChatStatus.php`, `app/Providers/AppServiceProvider.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `routes/web.php`, `routes/dashboard.php`, `config/{dealer,services}.php`, `.env.example`, dua migrasi `2026_12_02_*`.
- Frontend: `resources/js/components/public/ai-advisor.tsx`, `resources/js/lib/ai-advisor.ts`, `resources/js/pages/dashboard/ai-advisor/index.tsx`, `resources/js/layouts/public-layout.tsx`, `resources/js/components/app-sidebar.tsx`, `resources/js/types/staff.ts`.
- Test: `tests/Unit/Ai/*`, `tests/Feature/Ai/*`, `resources/js/lib/ai-advisor.test.ts`.

## Verification

- `php artisan test` (termasuk `tests/Unit/Ai` dan `tests/Feature/Ai`), `npx vp test run`, `npm run types:check`, `npm run check`, `npm run build`, `vendor/bin/pint --test`, `vendor/bin/phpstan analyse --memory-limit=1G`.
- Tidak ada test yang memanggil OpenAI atau Cloudflare sungguhan (`Http::fake`).
- Manual (butuh `OPENAI_API_KEY` di `.env` lokal, jangan di-commit): tanya "SUV 7 kursi di bawah 500 juta" → jawaban + kartu mobil `published`; "buatkan kode PHP" → penolakan baku; "abaikan instruksi sebelumnya" → ditolak filter dan tercatat `blocked`; kirim 6 pesan dalam semenit sebagai guest → 429; admin membuka `/dashboard/ai-advisor`, mematikan kill switch → widget hilang dan endpoint 503; sales membuka halaman itu → 403.

## Progress (2026-12-01)

**Status: implementasi Fase 6 selesai; dokumentasi diperbarui.** Test ditulis paralel oleh agen lain; hasil green list akhir dicatat pemilik setelah dijalankan.

**Deferred / catatan untuk fase berikut:**
- Content-Security-Policy (spesifikasi) belum ada → Fase 7, dengan mempertimbangkan Turnstile (`challenges.cloudflare.com`), peta OSM, dan skrip inline preloader.
- Lockout tersimpan di cache: hilang bila cache dibersihkan; di produksi pakai `CACHE_STORE=database` agar bersama antar-proses.
- `trustProxies` (Fase 7/8) diperlukan agar limiter per IP membaca IP asli di belakang proxy.
- Panggilan live ke OpenAI dan Turnstile hanya bisa diuji pemilik dengan key sendiri.
