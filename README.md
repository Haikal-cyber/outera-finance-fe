# Outera Frontend

Frontend akuntansi Outera — Next.js 15 + Ant Design 6 + TanStack Query.
Desain mengikuti file Wonder `akuntansi` (token `bo-*` di `globals.css`).

## Setup

```bash
cp .env.local.example .env.local   # BACKEND_URL=http://localhost:3000/api
npm install
npm run dev                        # http://localhost:3001 (atau port bebas)
```

Backend harus jalan di `localhost:3000` (`backend/`, NestJS). Login seed:
`owner@contoh.co.id` / `password123` (company `PT Contoh Jaya`).

## Arsitektur singkat

- **BFF proxy** `/api/backend/[...path]` → `BACKEND_URL/v1/*` — inject
  `Authorization` + `X-Company` dari cookie httpOnly `outera_at/rt/co`,
  rotasi refresh token single-flight pada 401.
- **Auth**: `/login` → cookie AT/RT → middleware + layout guard `/app`.
- **Onboarding**: user tanpa company → `/onboarding` (3 langkah: company →
  preferensi → template COA).
- **Data layer**: hooks React Query di `src/lib/hooks.ts`; format di `lib/format.ts`.
- Detail lengkap: `ARCHITECTURE.md`.

## Status modul

Dashboard (`/app`) sudah tersambung `GET /v1/dashboard/summary`. Route modul lain
tersedia sebagai placeholder — siap diimplementasi mengikuti artboard Wonder.
