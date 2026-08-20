# Architecture for the MVP

## ข้อสรุป

สำหรับ MVP นี้ให้ใช้ **Next.js + TypeScript + Supabase** ในรูปแบบ **modular monolith**: มี web application และ backend เดียว แต่แบ่งโค้ดเป็นโมดูลตามโดเมนชัดเจน ไม่เริ่มด้วย microservices, queue cluster หรือ Redis

เหตุผลคือระบบช่วงแรกมีผู้ใช้ไม่เกินราว 1,000 คน งานส่วนใหญ่เป็น CRUD, search, สถิติ และ policy ด้าน privacy ซึ่งต้องใช้ transaction และความสัมพันธ์ของข้อมูลมากกว่า distributed scaling

## Stack ที่แนะนำ

| ชั้น                | เลือกใช้                                                                | หน้าที่                                                    | เหตุผล                                                                               |
| ------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Web / BFF           | Next.js App Router + TypeScript                                         | หน้าเว็บ, server rendering, route handlers, server actions | โค้ด frontend/backend อยู่ที่เดียวและ SEO/share metadata ทำได้ดี                     |
| UI                  | Tailwind CSS + Base UI                                                  | layout และ accessible interaction primitives               | ทำ mobile-first ได้เร็ว โดยไม่ต้องเขียน keyboard/focus behavior เอง                  |
| Validation          | Zod                                                                     | ตรวจ input ที่ browser และ server                          | ป้องกันข้อมูลผิดรูปก่อนถึงฐานข้อมูล                                                  |
| Authentication      | Supabase Auth + `@supabase/ssr`                                         | session, OAuth/email login, identity                       | ไม่ต้องสร้างระบบ password/session เอง                                                |
| Database            | Supabase PostgreSQL                                                     | relational data, SQL, RLS, backup, views/functions         | เหมาะกับความสัมพันธ์ user-game-play และสถิติ                                         |
| Schema / migrations | Supabase CLI SQL migrations + generated TypeScript types                | version schema, RLS policies, database functions           | RLS และ migrations เป็น source of truth เดียว; ยังไม่เพิ่ม ORM ซ้ำซ้อน               |
| File storage        | Supabase Storage                                                        | avatar ที่ผู้ใช้เลือกอัปโหลด                               | ใช้ storage policy แยกจาก database policy                                            |
| BGG adapter         | Node.js server module + `fast-xml-parser`                               | call XML API, parse, map, retry, cache                     | token ไม่รั่วและ UI ไม่ผูกกับ XML                                                    |
| Scheduled work      | protected Next.js cron route + ตาราง job ใน PostgreSQL                  | refresh game metadata และคำนวณ recommendation              | เริ่มเล็ก ใช้ระบบที่มีอยู่ก่อน                                                       |
| Error / metrics     | structured logs + Sentry (เมื่อเปิด beta)                               | error tracing และ BGG health                               | เห็น timeout, 202/429/5xx และ privacy failures                                       |
| Tests               | Vitest + Playwright                                                     | unit/integration/E2E                                       | ครอบคลุม scoring, RLS/auth และ user journeys                                         |
| Deployment          | Vercel production + Cloudflare Workers staging ผ่าน OpenNext + Supabase | deploy web แบบ parallel โดย data services ยังอยู่ Supabase | พิสูจน์ Free-plan parity โดยไม่รบกวน production และคง Vercel เป็น rollback reference |

### เหตุผลที่ยังไม่ใส่ Prisma หรือ Drizzle

สำหรับรุ่นแรก ให้ใช้ Supabase client ที่มี user session และ SQL migrations โดยตรงก่อน เพราะ RLS เป็นส่วนสำคัญของ privacy model และจะมี schema/policy source of truth เพียงชุดเดียว

Prisma หรือ Drizzle เป็นทางเลือกที่ดีเมื่อ query server-side ซับซ้อนมากขึ้น แต่ไม่ควรใส่พร้อมกันเพียงเพราะ “ต้องมี ORM” โดยเฉพาะ Prisma ที่มักเชื่อมด้วยสิทธิ์ database กว้างและอาจข้าม RLS ได้ หากเลือกเพิ่มภายหลัง ให้เลือก **Drizzle** สำหรับ query server-only และคง Supabase SQL migrations/RLS เป็นหลัก

## ภาพรวมระบบ

```mermaid
flowchart LR
    U[Browser] --> N[Next.js application\nVercel production or Cloudflare staging]
    N --> A[Supabase Auth]
    N --> D[Domain modules\nprofiles · games · library · plays · recommendations]
    D --> P[(Supabase PostgreSQL)]
    D --> S[Supabase Storage\navatars]
    D --> B[BGG adapter\nNode runtime]
    B --> X[BoardGameGeek XML API2]
    C[Protected cron trigger] --> J[Refresh / recommendation worker]
    J --> P
    J --> B
    N --> O[Error and usage monitoring]
```

### Request flow

1. Browser ส่ง session cookie ไป Next.js
2. Next.js ตรวจ identity ผ่าน Supabase Auth
3. Domain module ตรวจ authorization และ validate input ด้วย Zod
4. Module อ่าน/เขียน PostgreSQL ภายใต้ RLS หรือใช้ server-only projection ที่จำกัด fields
5. ถ้าต้องใช้ game metadata ที่ยังไม่ fresh จะเรียก BGG adapter เท่านั้น
6. Adapter แปลง XML เป็น internal model, เขียน cache และคืนข้อมูลที่ UI ใช้ได้

บน Cloudflare, Edge-compatible `middleware.ts` ทำเฉพาะ locale redirect และ Supabase cookie refresh ส่วนหน้าสมาชิกทุกหน้าบังคับ dynamic rendering และตรวจ identity + fresh MFA assurance ซ้ำที่ server page boundary ก่อน render ดังนั้น middleware ไม่ใช่ authorization boundary ส่วน API ที่มีข้อมูลสมาชิกยังใช้ server auth utility และ Supabase RLS ตามเดิม

Browser **ห้าม** เรียก BGG โดยตรง และห้ามเห็น BGG Application Token หรือ Supabase service-role key

## Module boundaries

| Module          | เป็นเจ้าของข้อมูล             | ความรับผิดชอบ                             |
| --------------- | ----------------------------- | ----------------------------------------- |
| identity        | `auth.users`, `profiles`      | login, username, account lifecycle        |
| profiles        | profile preferences/privacy   | public projection และ privacy preview     |
| catalog         | `games`, taxonomy, BGG cache  | game metadata, search, source attribution |
| library         | `user_games`, statuses        | favorite, interested, owned, note, rating |
| plays           | `play_sessions`, participants | log/edit/delete play และ source ของสถิติ  |
| recommendations | runs/items/feedback           | deterministic score และ reason codes      |
| moderation      | reports/actions               | report/block/admin workflow               |

โมดูลหนึ่งไม่ควร query/write ตารางภายในของอีกโมดูลโดยตรง หากต้องใช้ข้อมูลข้ามโดเมน ให้เรียก service/query function ที่เจ้าของโมดูลเปิดไว้

## BGG integration and cache

### หลักการ

- เรียก API จาก Node.js runtime ฝั่ง server เท่านั้น
- เก็บ Application Token เป็น server secret และ redact ออกจาก logs
- parse XML แบบปิด DTD/external entities และจำกัดขนาด response
- แปลง XML เป็น internal DTO ก่อนบันทึก ไม่ส่ง XML ผ่านไปถึง UI
- เก็บ URL ของรูปจาก BGG; ไม่ mirror หรือแปลงรูปเป็น asset ของเราใน MVP
- แสดง BGG attribution และลิงก์กลับทุก public surface ที่ใช้ข้อมูลนั้น

### Cache strategy

| ข้อมูล           | ที่เก็บ                         | Freshness ที่เสนอ                          | เมื่อ BGG มีปัญหา                           |
| ---------------- | ------------------------------- | ------------------------------------------ | ------------------------------------------- |
| Search response  | `bgg_search_cache`              | 15 นาที                                    | แสดงผล cache ถ้ายังมี พร้อมแจ้ง freshness   |
| Game detail      | normalized `games` และ taxonomy | refresh หลัง 7 วัน, stale ได้สูงสุด 30 วัน | แสดง metadata เก่าและข้อมูลผู้ใช้ได้        |
| Hot list         | cache table                     | 1 ชั่วโมง                                  | ซ่อน/แสดงผลล่าสุดที่มี; ไม่ทำให้หน้าอื่นล้ม |
| XML test fixture | repository, sanitized           | ไม่ใช่ cache production                    | ใช้ทดสอบ parser โดยไม่เรียก BGG             |

ใช้ retry แบบ bounded exponential backoff พร้อม jitter และ deduplicate concurrent request ต่อ BGG ID เดียวกัน การตอบ `202` ต้องเข้าคิว retry แบบหน่วงเวลา ไม่วนทันที

## Scheduled work

ไม่ต้องมี Redis หรือ message broker ใน MVP ใช้ตาราง `bgg_sync_jobs` เป็น durable queue เล็ก ๆ และ protected cron route ทำงานเป็น batch จำกัดจำนวนงาน

- `pending` → `running` → `succeeded` / `retryable` / `failed`
- claim งานด้วย transaction และ row lock (`FOR UPDATE SKIP LOCKED`)
- จำกัด attempts, เก็บ `next_run_at`, error code และไม่เก็บ token/private payload ใน error
- refresh เฉพาะเกมที่ผู้ใช้เรียกดู, อยู่ใน library, หรืออยู่ใน recommendation candidate set

ให้พิจารณา Upstash Redis หรือ queue provider ก็ต่อเมื่อ cron เริ่มชนเวลา execution, งาน refresh สะสม, หรือ BGG rate limiting ต้องคุมข้ามหลาย instance อย่างแม่นยำ

## Security and privacy baseline

- เปิด RLS ทุกตารางที่เก็บข้อมูลผู้ใช้
- user-created records มี `user_id` ที่อ้างถึง `auth.users.id`; policy หลักคือ `auth.uid() = user_id`
- ไม่ให้ anonymous/client role อ่าน raw profile, note, session, contact, recommendation หรือ job table
- public profile ใช้ server-side allowlist projection ตาม privacy settings; **ห้าม** ส่ง profile object ทั้งก้อนแล้วซ่อนด้วย UI
- service-role key ใช้เฉพาะ cron/admin server path และห้ามนำเข้าฝั่ง client
- avatar bucket แยกจาก private attachments และใช้ storage policy ให้เจ้าของเขียนได้เท่านั้น
- ใช้ audit event สำหรับ privacy change, account deletion และ moderation action โดยไม่บันทึกความลับหรือ note เต็มข้อความ
- จำกัด public cache และ purge หน้า/OG metadata เมื่อ profile เปลี่ยนเป็น private

`unlisted` ไม่ใช่ private: ใครที่ได้ URL ก็เข้าถึงได้ จึงไม่ควรใช้กับ contact details หรือ play notes ที่ละเอียด

## Scale path

| สัญญาณ                                | การเปลี่ยนที่ควรทำ                                                   |
| ------------------------------------- | -------------------------------------------------------------------- |
| BGG refresh กระทบ web latency         | แยก worker/queue ก่อนแยกทั้ง service                                 |
| local game search ช้าเมื่อ catalog โต | เพิ่ม trigram/full-text index และ precomputed search document        |
| สถิติใช้เวลานาน                       | เพิ่ม summary table หรือ materialized view ตามช่วงวัน                |
| cache miss/rate limit สูง             | เพิ่ม Redis rate limiter และ shared short-lived cache                |
| ผู้ใช้/ทีม/traffic โตหลายระดับ        | แยก catalog ingestion หรือ recommendation worker เป็น service เดี่ยว |

ไม่ควรเริ่มจาก microservices เพราะปัญหาเหล่านี้ยังไม่มีหลักฐานใน MVP

## Operational checklist

- migrations อยู่ใน version control และ deploy ตามลำดับ
- environment แยก local, preview และ production
- production ใช้ backup/PITR ตาม plan ที่เลือก และทดสอบ restore ก่อน beta
- monitor BGG latency/status, cache hit rate, job backlog และ error rate
- ไม่รัน load test กับ BGG จริง; ใช้ fixture/mock แทน
- rotate BGG token และ Supabase secrets ตาม incident/runbook
