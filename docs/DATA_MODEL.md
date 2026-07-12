# Database Design

## แนวทาง

ใช้ **Supabase PostgreSQL** เป็นฐานข้อมูลหลัก เพราะข้อมูลมีความสัมพันธ์ชัดเจน: ผู้ใช้หนึ่งคนมีหลายเกม หลาย session แต่ละเกมมีหลาย category/mechanic และ recommendation ต้อง join ข้อมูลเหล่านี้เพื่อให้เหตุผลที่ตรวจสอบได้

ออกแบบเป็น normalized schema สำหรับข้อมูลหลัก แล้วเพิ่ม cache, index และ summary เฉพาะจุดที่มี query pattern ชัดเจน หลีกเลี่ยงเก็บ structured data ทุกอย่างเป็น JSONB

## หลักการที่ใช้

- ใช้ UUID จาก `auth.users.id` เป็น user identity; domain records ใช้ UUID ที่สร้างด้วย `gen_random_uuid()`
- ใช้ `timestamptz` สำหรับเวลาที่เกิด event และ `date` สำหรับ “วันที่เล่น” ที่ผู้ใช้ระบุ
- ทุกตารางที่แก้ไขได้มี `created_at` และ `updated_at`
- ใช้ `text` + `CHECK` สำหรับสถานะที่ยังเปลี่ยนบ่อย แทน PostgreSQL enum ใน MVP
- เก็บ BGG metadata แยกจาก user-generated data โดยเด็ดขาด
- ทำ foreign key, unique constraint และ RLS ให้รับประกันความถูกต้องก่อนพึ่ง application code

## Entity relationship diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : owns
    PROFILES ||--|| PROFILE_PRIVACY_SETTINGS : configures
    PROFILES ||--|| USER_PREFERENCES : has
    PROFILES ||--o{ USER_TAXONOMY_PREFERENCES : selects
    TAXONOMIES ||--o{ USER_TAXONOMY_PREFERENCES : is_preferred
    GAMES ||--o{ GAME_TAXONOMIES : has
    TAXONOMIES ||--o{ GAME_TAXONOMIES : classifies
    AUTH_USERS ||--o{ USER_GAMES : manages
    GAMES ||--o{ USER_GAMES : appears_in
    USER_GAMES ||--o{ USER_GAME_STATUSES : has
    AUTH_USERS ||--o{ PLAY_SESSIONS : logs
    GAMES ||--o{ PLAY_SESSIONS : played_in
    PLAY_SESSIONS ||--o{ PLAY_PARTICIPANTS : includes
    AUTH_USERS ||--o{ RECOMMENDATION_RUNS : receives
    RECOMMENDATION_RUNS ||--o{ RECOMMENDATION_ITEMS : contains
    GAMES ||--o{ RECOMMENDATION_ITEMS : suggests
    AUTH_USERS ||--o{ RECOMMENDATION_FEEDBACK : gives
    GAMES ||--o{ RECOMMENDATION_FEEDBACK : concerns
    GAMES ||--o{ BGG_SYNC_JOBS : refreshes
```

## ตารางหลัก

### Identity and profile

| Table | คอลัมน์สำคัญ | หมายเหตุ |
|---|---|---|
| `auth.users` | managed by Supabase Auth | source of truth สำหรับ identity; ไม่แก้ตารางนี้เอง |
| `profiles` | `id PK/FK auth.users`, `display_name`, `public_slug UNIQUE`, `bio`, `city_region`, `avatar_path`, `profile_visibility`, `is_discoverable` | เก็บตัวตนที่ application ใช้; ไม่เก็บ contact โดย default |
| `profile_privacy_settings` | `profile_id PK`, `show_city_region`, `show_favorites`, `show_interested`, `show_recent_plays`, `show_statistics`, `show_contact`, `updated_at` | แยก field-level visibility ออกจาก profile content |
| `user_preferences` | `user_id PK`, `min_players`, `max_players`, `max_playtime_minutes`, `preferred_weight_min/max`, `experience_level`, `looking_for_group` | ใช้ onboarding และ scoring; nullable ได้ |
| `user_taxonomy_preferences` | `user_id`, `taxonomy_id`, `affinity` | preference ต่อ category/mechanic; `affinity` เช่น `like`, `avoid` |

`profiles.public_slug` ใช้ lowercase และบังคับรูปแบบด้วย `CHECK` เช่น `^[a-z0-9-]{3,32}$` รวมถึง reserved slug list ใน application

### BGG game catalog

| Table | คอลัมน์สำคัญ | หมายเหตุ |
|---|---|---|
| `games` | `id`, `bgg_id UNIQUE`, `primary_name`, `year_published`, `min_players`, `max_players`, `min_playtime_minutes`, `max_playtime_minutes`, `min_age`, `image_url`, `thumbnail_url`, `description_source`, `bgg_rating`, `bayes_rating`, `complexity_weight`, `bgg_url`, `fetched_at`, `refresh_after`, `source_updated_at` | มีเฉพาะ metadata ที่ BGG ให้; BGG เป็น source of truth |
| `game_names` | `game_id`, `name`, `name_type`, `is_primary`, `search_document` | รองรับ alternate name และ local search ในอนาคต |
| `taxonomies` | `id`, `bgg_id`, `kind`, `name`, `normalized_name` | `kind` = `category` หรือ `mechanic`; unique `(kind, bgg_id)` |
| `game_taxonomies` | `game_id`, `taxonomy_id` | junction table; primary key `(game_id, taxonomy_id)` |
| `bgg_search_cache` | `query_key PK`, `query_text`, `response_json`, `fetched_at`, `expires_at` | transient external search cache; JSONB เหมาะเพราะเป็น response ชั่วคราว |
| `bgg_sync_jobs` | `id`, `game_id`, `job_type`, `status`, `attempts`, `next_run_at`, `locked_at`, `last_error_code` | durable refresh/retry queue ขนาดเล็ก; ไม่เก็บ token หรือ raw XML |

ใน MVP ไม่ต้อง ingest catalog ทั้งหมดและไม่ต้องเก็บ raw XML ระยะยาว: ค่อย cache เกมที่ถูกค้นหา, อยู่ใน library หรือเป็น candidate ของ recommendation

### Personal library

| Table | คอลัมน์สำคัญ | หมายเหตุ |
|---|---|---|
| `user_games` | `id`, `user_id`, `game_id`, `personal_rating`, `personal_note`, `pinned_at`, `created_at`, `updated_at` | unique `(user_id, game_id)`; note/rating เป็น private เสมอใน MVP |
| `user_game_statuses` | `user_game_id`, `status`, `created_at` | status หลายค่าได้ เช่น `favorite`, `interested`, `owned`, `want_to_buy`, `learning`, `disliked` |

`played` ไม่ควรเป็น status ที่ผู้ใช้เพิ่มเอง เพราะอนุมานจาก `play_sessions` ได้ ผู้ใช้ที่อยาก mark ว่าเคยเล่นโดยไม่บันทึกรายละเอียดสามารถสร้าง “minimal play session” ได้

### Play log and statistics

| Table | คอลัมน์สำคัญ | หมายเหตุ |
|---|---|---|
| `play_sessions` | `id`, `user_id`, `game_id`, `played_on`, `duration_minutes`, `location_label`, `notes`, `visibility`, `created_at`, `updated_at` | `visibility` default `private`; location/notes ไม่ public โดย default |
| `play_participants` | `id`, `play_session_id`, `profile_id NULL`, `guest_display_name NULL`, `score NULL`, `is_winner` | บังคับว่าต้องมี `profile_id` หรือ `guest_display_name` อย่างใดอย่างหนึ่ง |
| `user_game_stats` | view หรือ materialized view ภายหลัง | รวมจำนวนครั้ง, latest play, hours; ไม่สร้าง table ตั้งแต่วันแรก |

ต้องมี `CHECK (duration_minutes IS NULL OR duration_minutes >= 0)` และ `CHECK (profile_id IS NOT NULL OR guest_display_name IS NOT NULL)` บน participant

### Recommendations and safety

| Table | คอลัมน์สำคัญ | หมายเหตุ |
|---|---|---|
| `recommendation_runs` | `id`, `user_id`, `algorithm_version`, `input_hash`, `generated_at`, `expires_at` | reproducible snapshot ของการจัดอันดับ |
| `recommendation_items` | `id`, `run_id`, `game_id`, `rank`, `score`, `reason_codes JSONB`, `created_at` | `reason_codes` เก็บองค์ประกอบที่อธิบายได้ เช่น mechanic match; JSONB เหมาะกับ evidence ที่เปลี่ยนได้ |
| `recommendation_feedback` | `id`, `user_id`, `game_id`, `action`, `created_at` | action เช่น `saved`, `dismissed`, `opened`; ใช้ปรับ candidate/filter ไม่ใช่ ML training |
| `profile_reports` | `id`, `reporter_user_id`, `reported_user_id`, `reason`, `details`, `status`, `created_at` | MVP safety/moderation; จำกัดสิทธิ์อ่านเฉพาะ moderator |
| `audit_events` | `id`, `actor_user_id`, `event_type`, `target_type`, `target_id`, `metadata`, `created_at` | เก็บ privacy change/deletion/moderation แบบย่อและ redacted |

## Constraints and delete behavior

| ความสัมพันธ์ | กฎ |
|---|---|
| `profiles.id → auth.users.id` | `ON DELETE CASCADE` เพื่อเก็บข้อมูลบัญชีที่ลบตาม account lifecycle |
| `user_games.user_id → auth.users.id` | `ON DELETE CASCADE` |
| `play_sessions.user_id → auth.users.id` | `ON DELETE CASCADE`; ถ้าต้องการ retention เชิง moderation ให้ anonymize ก่อนลบแทน |
| `user_games.game_id → games.id` | `ON DELETE RESTRICT`; ไม่ลบเกมที่ผู้ใช้บันทึกไว้ |
| `play_sessions.game_id → games.id` | `ON DELETE RESTRICT` |
| `play_participants.play_session_id` | `ON DELETE CASCADE` |
| `recommendation_items.run_id` | `ON DELETE CASCADE` |

ระบบต้อง enforce จำนวน pinned games สูงสุดใน transaction ฝั่ง server (เช่น 5 รายการ) เพราะเป็นกฎข้ามหลาย row ที่ simple check constraint ทำไม่ได้

## Index plan

เริ่มจาก index ที่ตรงกับหน้าจอจริงและตรวจด้วย `EXPLAIN ANALYZE` ก่อนเพิ่ม index ใหม่

| Query pattern | Index |
|---|---|
| เปิด profile จาก URL | `UNIQUE profiles(public_slug)` |
| หา game จาก BGG ID | `UNIQUE games(bgg_id)` |
| เปิด library / sort ล่าสุด | `user_games(user_id, updated_at DESC)` |
| filter library ตาม status | `user_game_statuses(status, user_game_id)` และ join กับ `user_games(user_id, id)` |
| recent plays | `play_sessions(user_id, played_on DESC)` |
| สถิติเกมต่อคน | `play_sessions(user_id, game_id, played_on DESC)` |
| latest recommendation | `recommendation_runs(user_id, generated_at DESC)` |
| ลำดับ item ใน run | `UNIQUE recommendation_items(run_id, rank)` |
| claim pending job | partial index `bgg_sync_jobs(next_run_at) WHERE status = 'pending'` |
| ล้าง cache หมดอายุ | `bgg_search_cache(expires_at)` |

local full-text/trigram search เป็น optimization ระยะสองเท่านั้น: MVP ค้นหาผ่าน BGG และ local cache ก่อน เมื่อ catalog ที่ cache โตพอจึงเพิ่ม `pg_trgm` หรือ `tsvector` index บน `game_names.name`

## Row Level Security

### Policy baseline

- `games`, `game_names`, `taxonomies`, `game_taxonomies`: read-only สำหรับ application/public projection; ไม่มี client write
- `profiles`, preferences, library, plays, recommendations: เปิด RLS; owner อ่าน/เขียนเฉพาะ record ของตน
- `profile_reports`, `audit_events`, `bgg_sync_jobs`, search cache: ไม่มี direct client access
- public profile: route handler/server query เลือกเฉพาะ field ที่ privacy setting อนุญาต; ไม่เปิด `SELECT *` ของ raw table ให้ anonymous

ตัวอย่างแนวคิด policy ของ `user_games`:

```sql
alter table public.user_games enable row level security;

create policy "owner manages own library"
on public.user_games
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
```

ทุก policy ต้องมี integration test ทั้งกรณี owner, user อื่น และ anonymous รวมถึงทดสอบว่าข้อมูล private ไม่อยู่ใน public API response หรือ Open Graph metadata

## Data lifecycle

| ข้อมูล | กฎที่เสนอ |
|---|---|
| BGG game cache ที่ไม่ถูกอ้างอิง | ล้างหลังไม่มีการใช้งาน 90 วัน หรือ refresh on demand; ทบทวน policy BGG ก่อน production |
| Search cache | expiry 15 นาที และ cleanup ตาม schedule |
| Recommendation snapshot/feedback | เก็บ 90 วันสำหรับ debugging/quality; aggregate metrics ต่อได้โดยไม่ผูกตัวบุคคล |
| Audit event | 180 วันโดย default, จำกัด metadata และไม่เก็บ private note |
| Account deletion | ซ่อนทันที; purge PII/owned data ตาม Privacy Notice ภายใน 30 วัน ยกเว้นข้อมูลที่จำเป็นต่อ abuse/security ตามที่แจ้ง |
| Backup | ใช้ retention ของ Supabase และแจ้งข้อจำกัดใน Privacy Notice |

## Migration workflow

1. สร้าง migration SQL ใน `supabase/migrations/` และ review schema, RLS, indexes พร้อมกัน
2. รัน migration กับ local database และข้อมูลทดสอบก่อน
3. regenerate TypeScript database types หลัง schema เปลี่ยน
4. deploy แบบ expand → backfill → switch code → contract สำหรับการเปลี่ยนที่ breaking
5. เพิ่ม column เป็น nullable ก่อน, backfill, แล้วจึงใส่ `NOT NULL`
6. สร้าง index ใหญ่ด้วย `CREATE INDEX CONCURRENTLY` ใน production และมี rollback plan

อย่าใช้ `SELECT *` ใน production query และอย่าเพิ่ม index ทุก field: index เพิ่ม latency ของ write และต้นทุน maintenance
