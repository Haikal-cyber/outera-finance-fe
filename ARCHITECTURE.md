# Arsitektur Frontend — OUTERA

Dokumen ini menjelaskan arsitektur aplikasi frontend dan best practice performa
yang diterapkan agar backoffice tetap responsif (tidak lag/lemot).

## Tech Stack

| Lapisan | Teknologi | Versi |
|---|---|---|
| Framework | Next.js (App Router) | 15.5.29 |
| UI runtime | React | 19.1 |
| Bahasa | TypeScript | 5.x |
| Komponen | Ant Design | 6.7 |
| Data fetching | TanStack Query | 5.108 |
| Styling | Tailwind CSS v4 + design token `bo-*` | 4.x |
| Ikon | lucide-react + @ant-design/icons | — |
| Tipografi | Poppins (wajib) + Inter via `next/font` | — |
| Tanggal | dayjs | — |
| Telemetri | web-vitals (CLS/INP/LCP/TTFB) | 6.x |

## Struktur Direktori

```
frontend/
├── next.config.ts            # distDir terpisah dev/prod + optimizePackageImports
├── src/
│   ├── middleware.ts         # guard: /app butuh cookie RT; /login redirect bila sudah login
│   ├── app/
│   │   ├── layout.tsx        # Poppins + Inter → AntdProvider → Providers, lang="id"
│   │   ├── providers.tsx     # QueryClientProvider
│   │   ├── page.tsx          # redirect ke /app
│   │   ├── login/            # halaman login (split editorial + form)
│   │   ├── onboarding/       # wizard: company → preferensi → template COA
│   │   ├── api/              # route handler (BFF)
│   │   │   ├── auth/         # login, register, logout, refresh (set/unset cookie)
│   │   │   ├── backend/      # [...path] — proxy terautentikasi ke backend
│   │   │   └── company/      # daftar company + set cookie company aktif
│   │   └── app/              # ─── backoffice (auth required) ───
│   │       ├── layout.tsx    # guard cookie → AppShell (sidebar + topbar)
│   │       ├── _components/  # app-shell.tsx, nav.ts
│   │       ├── page.tsx      # Dashboard (data nyata /v1/dashboard/summary)
│   │       ├── sales/        # invoices, payments, credit-notes, quotes, orders,
│   │       │                 #   deliveries, customers
│   │       ├── purchases/    # bills, payments, orders, receipts, debit-notes,
│   │       │                 #   suppliers
│   │       ├── expenses/
│   │       ├── cash-bank/    # accounts, transactions, transfers
│   │       ├── accounting/   # journals, coa, ledger, trial-balance, periods
│   │       ├── contacts/
│   │       ├── reports/      # balance-sheet, income-statement, ar-aging, ap-aging
│   │       ├── tax/, settings/, audit/
│   ├── components/
│   │   ├── antd.tsx          # AntdProvider: tema OUTERA, locale id_ID, cssVar
│   │   └── app-ui.tsx        # PageHeader, Panel, Metric, StatusBadge, ModulePlaceholder
│   └── lib/
│       ├── api.ts            # URL API, nama cookie, semua tipe domain
│       ├── fetcher.ts        # api(): proxy + retry 401 + error handling
│       ├── hooks.ts          # React Query hooks (data layer)
│       ├── format.ts         # rp(), dateFmt(), dateTime(), bucketLabel
│       ├── cn.ts             # className join helper
│       └── server/backend.ts # backendFetch: inject auth + X-Company + rotasi 401
└── docs/redesign/pages/      # implementation report per halaman
```

## Model Rendering

- **Login & onboarding** — Client Components (form-driven).
- **Backoffice `/app/*`** — `app/app/layout.tsx` (server) memvalidasi cookie RT lalu membungkus `AppShell` (sidebar + topbar).
- **Halaman backoffice** — Client Components (state filter, form, tabel interaktif). Data selalu lewat hooks React Query, tidak ada fetch langsung di komponen.

```
Browser ──▶ Next.js middleware (auth guard, cepat: cek cookie saja)
        ──▶ /app layout (server, redirect bila tak ada RT)
        ──▶ AppShell + halaman client
              └─▶ api() ──▶ /api/backend/[...path] ──▶ BACKEND_URL/v1/…
                      (cookie AT/RT/CO di-attach server-side)
```

## Lapisan API (BFF Proxy)

Semua request backend melewati `src/app/api/backend/[...path]/route.ts`:

- Cookie `outera_at` (access token, 15 mnt), `outera_rt` (refresh token, 30 hari), `outera_co` (company aktif) — semuanya `httpOnly`, tidak tersentuh JS client.
- Proxy menyuntik `Authorization: Bearer` + `X-Company`, meneruskan method/body apa adanya dan membuang hop-by-hop headers.
- **Rotasi token single-flight**: bila 401, `refreshTokens()` dipanggil sekali — request paralel lain menunggu promise yang sama. Tidak ada thundering herd ke `/auth/refresh` dan request di-retry transparan.
- Client `api()` di `fetcher.ts` menambah retry satu kali (300 ms) bila 401 — mengantisipasi cookie yang baru saja dirotasi oleh request paralel.
- Error backend diteruskan apa adanya (`{code, message, details, trace_id}`) dan dibungkus `ApiRequestError` di client.

## Data Layer — TanStack Query

Satu QueryClient di `providers.tsx` dengan kebijakan global:

```ts
{ staleTime: 60_000, gcTime: 5 * 60_000, retry: 1, refetchOnWindowFocus: false }
```

- Semua akses data terpusat di `src/lib/hooks.ts`: `useMe`, `useCompanies`, `useSelectCompany`, `useDashboardSummary`, dst. Mutasi meng-`invalidate` query-key terkait lewat helper `invalidate()`.
- `placeholderData: keepPreviousData` dipakai di query ber-paginasi/filter — UI tidak flash "Memuat…" dan tidak ada layout jump saat ganti halaman/filter.
- Query-key disiplin: `["invoices", filters]`, `["invoice", id]` — cache reuse maksimal saat navigasi bolak-balik.

## Design System

- **Token CSS** di `globals.css`: `--color-bo-*` (surface, canvas, sand, cream, accent `#2e62ff`, border, ink/muted/receding, success/warning/danger/info, scrim). **Nilai diambil dari file Wonder `akuntansi`** — bukan tebakan. Dipakai lewat utility Tailwind (`bg-bo-surface`, `text-bo-muted`, …) — tidak ada nilai hex tersebar.
- **Primitive shared** di `app-ui.tsx`: `PageHeader`, `Panel`, `Metric`, `StatusBadge`, `ModulePlaceholder`.
- **Tema antd** (`components/antd.tsx`): `cssVar`, locale `id_ID`, token warna/radius mengikuti token `bo-*` — antd selaras dengan design.
- Icon: `lucide-react`.

## Best Practice Performa (Anti-Lag)

### 1. Bundle & render cost

- `optimizePackageImports: ["antd", "@ant-design/icons", "lucide-react"]` — tree-shaking per modul.
- Font via `next/font` (`display: "swap"`, subset latin) — self-hosted, tanpa FOUT blocking, tanpa request Google Fonts.
- Styling Tailwind/token — nol runtime CSS-in-JS untuk UI kustom; antd v6 memakai CSS variables.
- `useMemo` untuk data turunan berat; state lokal minimal di setiap halaman.
- Tabel dibatasi server-side + paginasi — tidak ada tabel raksasa di DOM.

### 2. Jaringan & cache

- `staleTime: 60s` + `gcTime: 5 mnt` — navigasi kembali ke halaman yang baru dibuka terasa instan (cache hit).
- `refetchOnWindowFocus: false` — tidak ada refetch storm saat user berpindah tab.
- `retry: 1` global.
- `keepPreviousData` — paginasi/filter mulus tanpa flicker.
- Rotasi refresh-token single-flight — puluhan request paralel pasca-kedaluwarsa hanya memicu 1 call refresh.
- `distDir` terpisah (`.next-dev` untuk dev, `.next` untuk prod) — `next dev` tidak membaca artefak produksi (anti crash & dev cepat via Turbopack).

### 3. Perceived performance

- Auth gate di middleware + layout server — redirect terjadi sebelum render.
- Skeleton/placeholder render cepat (antd `Skeleton`, Metric pulse) — halaman terasa hidup meski data menyusul.

### 4. Observabilitas

- `web-vitals` tersedia di deps — laporkan CLS/INP/LCP/TTFB per path saat pipeline `/api/vitals` ditambahkan.

## Konvensi Pengembangan

- `AGENTS.md` adalah aturan wajib: Wonder design = sumber kebenaran visual; antd = fondasi; Poppins wajib; tidak menghapus API/validasi/CRUD/permission/filter/paginasi; setiap kontrol interaktif harus berfungsi.
- Format mata uang/tanggal lewat `lib/format.ts` (`rp`, `dateFmt`, `dateTime`) — jangan format manual.
- Endpoint & tipe domain lewat `lib/api.ts` + hooks di `lib/hooks.ts` — jangan `fetch` langsung dari komponen.
- Warna lewat token `bo-*` / kelas antd — jangan hex literal bila ada token.
- Sebelum selesai: `npx tsc --noEmit`, `npm run lint`, `npm run build`, + uji interaksi.

## Perintah

```bash
npm run dev      # dev server (Turbopack, .next-dev)
npm run build    # produksi ke .next — JALANKAN SEQUENTIAL dengan start
npm start        # serve hasil build
npm run lint     # ESLint
```

> Penting: selalu `npm run build && npm start` (berurutan). `&` menjalankan
> keduanya bersamaan → `next start` membaca `.next` yang belum jadi.
