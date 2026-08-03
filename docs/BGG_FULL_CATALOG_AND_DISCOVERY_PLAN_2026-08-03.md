# BoardgameTaste — แผน Full-Catalog Discovery และ Layout ทางเลือก

> จัดทำ: 2026-08-03 (Asia/Bangkok)  
> สถานะ: แผนงานเท่านั้น ยังไม่ได้เปลี่ยน production, schema หรือ runtime  
> เป้าหมาย: ทำให้ผู้ใช้ค้นหาเกมจากฐานข้อมูล BGG ได้ครอบคลุมมากขึ้นและเลือกมุมมองผลลัพธ์ได้ โดยยังรักษาความเร็ว ความเสถียร ข้อกำหนดของ BGG และเอกลักษณ์ของ BoardgameTaste

## 1. คำตอบสั้น

ทำได้ แต่ไม่ควรดึง “รายละเอียดเต็มของทุกเกม” จาก BGG XML API มาเก็บพร้อมกัน

แนวทางที่เหมาะสมคือแยก catalog เป็นสองชั้น:

1. **Full lightweight index:** นำเข้า official BGG CSV dump ซึ่ง BGG แนะนำสำหรับชื่อ, BGG ID, rank และ average rating ของเกมทั้งหมด แล้วใช้ PostgreSQL ค้นหา/เรียงลำดับ/แบ่งหน้า
2. **Hydrated detail cache:** ดึงรูป, ปี, จำนวนผู้เล่น, เวลา, complexity, category, mechanic และ description จาก BGG XML API เฉพาะเกมที่จำเป็น แล้ว cache แบบมี freshness, stale fallback, retry และ single-flight ตามสถาปัตยกรรมเดิม

วิธีนี้ทำให้การค้นชื่อครอบคลุมกว่าปัจจุบันมากโดยไม่ต้องยิง BGG ทุกครั้ง และไม่ต้องโหลดข้อมูลหลายแสนแถวหรือรายละเอียดหนักทั้งหมดเข้าบราวเซอร์

## 2. สิ่งที่ตรวจสอบแล้ว ณ วันที่จัดทำแผน

### Repository

- Branch ปัจจุบันคือ `master`
- `HEAD` และ `origin/master` อยู่ที่ `6cb2cfe63fc196de9795318f7a205fc1d4aca256`
- `git pull --ff-only origin master` เป็น `Already up to date`
- มี user-owned change ที่ยังไม่ commit ใน `docs/AGENT_HANDOFF_2026-08-02.md`; แผนนี้ไม่แก้หรือทับการเปลี่ยนแปลงนั้น
- ใช้ Graphify query ก่อนอ่าน source เฉพาะจุดตาม `AGENTS.md`

### Production แบบ read-only

- `GET https://boardgame-taste.vercel.app/api/catalog/browse` คืน `193` เกม, `cache: indexed`, `expanding: false`
- `GET /api/catalog/search?q=Azul` คืน `47` title matches; response ที่ตรวจมีรูปหรือ thumbnail `18` รายการ
- หลักฐาน handoff เดิมมี browse index `181` เกม แสดงว่า index โตขึ้นได้ แต่ไม่ได้เติบโตเป็น full catalog

### พฤติกรรมปัจจุบันจาก source

- `/api/catalog/browse` โหลด `games` จาก Supabase สูงสุด `500` แถวและส่งทั้งหมดให้ client ก่อน filter/pagination ใน browser
- browse จะเริ่ม background hydration เฉพาะเมื่อ index มีน้อยกว่า `120` เกม; production มี 193 เกมจึงคืน `expanding: false`
- seed catalog มีประมาณ 100 BGG IDs และ hydration ปกติทำครั้งละ 12 เกม
- cron hydrate เพิ่มสูงสุด 3 batches ต่อรอบ และเน้น hot list กับ seed เดิม ไม่ใช่การ enumerate catalog ทั้งหมด
- live title search เรียก BGG search, rank แล้วตัดสูงสุด `50` ผลลัพธ์
- detail enrichment ของ search จำกัดที่ `12` เกมแรก; เมื่อ hydrate สำเร็จจึงเขียนรายละเอียดเกมลงตาราง `games`
- Discover ปัจจุบัน filter และ sort ใน browser, แสดงครั้งละ 12 รายการผ่าน `Load more`, และบังคับใช้ `GameCard layout="list"`
- component `GameCard` รองรับ `grid` และ `list` อยู่แล้ว แต่ Discover ยังไม่มีตัวเลือก layout

### ข้อกำหนด BGG ที่เกี่ยวข้อง

- BGG ระบุว่า official CSV dump เป็นวิธีที่แนะนำเมื่อต้องการชื่อ, IDs, ranks และ average rating ของเกมทั้งหมด
- XML detail request รองรับไม่เกิน 20 IDs ต่อครั้ง และ BGG แนะนำให้ request จาก server, cache ผล และลดจำนวน request ให้ต่ำที่สุด
- การใช้งานต้องเป็นไปตาม application approval, non-commercial scope, attribution และ `Powered by BGG`; ห้ามนำข้อมูลไป train AI/LLM
- ห้ามใช้ undocumented JSON endpoints หรือ scraping หน้าเว็บไซต์เพื่อเติมข้อมูลที่ XML API/official dump ไม่ได้เปิดให้ใช้

## 3. สาเหตุที่ผู้ใช้ค้นหาเกมไม่เจอในปัจจุบัน

ปัญหามีสองแบบซึ่ง UI ปัจจุบันดูคล้ายกัน:

1. **Browse/filter ไม่เจอ:** ระบบค้นเฉพาะ persistent index 193 เกมเมื่อช่องค้นหามีข้อความสั้นกว่า 2 ตัวอักษรหรือไม่ได้ค้นชื่อ จึงไม่ใช่ full BGG catalog
2. **Live title search ไม่เจอหรือดูไม่สมบูรณ์:** BGG search อาจหา title ได้ แต่ BoardgameTaste แสดงสูงสุด 50 รายการและ enrich รายละเอียดเพียง 12 รายการแรก เกมลำดับหลังจึงอาจไม่มีภาพ/metadata สำหรับ filter และอาจพึ่ง availability ของ BGG ในการค้นครั้งแรก

นอกจากนี้ browse endpoint ส่ง catalog ก้อนเดียวและ filter ที่ client จึงไม่เหมาะกับการขยายเป็นหลายแสนรายการ แม้จะเพิ่ม limit จาก 500 ก็ไม่ใช่วิธีที่ปลอดภัยต่อ performance

## 4. Product scope และหลักการออกแบบ

### เป้าหมาย

- ค้นด้วยชื่อแล้วเจอเกมที่มีอยู่ใน official BGG full-game dump แม้รายละเอียดเกมนั้นยังไม่เคย cache
- เปิดหน้า Discover แล้ว browse, sort, filter และ pagination ผ่าน server โดยไม่ส่ง full catalog ไป browser
- เลือกมุมมองได้อย่างน้อย 3 แบบ: `Cards`, `List`, `Compact table`
- ให้ผลค้นหาแรกตอบเร็วจาก local index; hydration ของรายละเอียดไม่ขวางผล title search
- รักษา BGG attribution, server-only token, retry/backoff, stale fallback และ fixture-based tests
- รองรับ keyboard, screen reader, 320 px, 200% zoom และ reduced motion

### ไม่ใช่เป้าหมาย

- ไม่ clone หน้าตา, navigation, สี, logo หรือ interaction ของ BGG
- ไม่ mirror comments, forums, reviews, user ratings, marketplace หรือ user-generated BGG content
- ไม่ scrape BGG HTML และไม่เรียก undocumented JSON API
- ไม่รับประกันว่าทุกรายการจะมีรูป/category/mechanic ทันที; full coverage ขั้นแรกคือค้นชื่อและเปิดไปยัง BGG ID ได้
- ไม่โหลด full catalog เข้า client และไม่ hydrate รายละเอียดทุกเกมพร้อมกัน
- ไม่เพิ่ม AI/semantic search; ranking ต้อง deterministic และอธิบายได้

## 5. Target architecture

```text
Official BGG CSV dump
        |
        v
Scheduled importer ---- validation/staging ---- atomic catalog snapshot
                                               |
                         +---------------------+--------------------+
                         |                                          |
                         v                                          v
              PostgreSQL title search                    Server-side browse/filter
              (local, fast, paginated)                   (cursor pagination)
                         |                                          |
                         +---------------------+--------------------+
                                               |
                                               v
                                  Lightweight search results
                                               |
                              open/visible/popular items only
                                               v
                                BGG XML detail hydration queue
                                               |
                                               v
                         Existing games/detail/taxonomy cache + stale fallback
```

### 5.1 แยก “catalog identity” ออกจาก “hydrated detail”

เพิ่มตารางใหม่ เช่น `bgg_catalog_items` สำหรับข้อมูลเบาจาก dump แทนการยัด placeholder ลง `games`:

| Field | จุดประสงค์ |
| --- | --- |
| `bgg_id` | primary key และลิงก์ไป detail cache |
| `primary_name` | ชื่อสำหรับแสดงและค้นหา |
| `normalized_name` | deterministic normalized search key |
| `game_rank` | rank จาก official dump; nullable |
| `average_rating` | average rating จาก official dump; nullable |
| `snapshot_version` | ระบุรอบนำเข้า |
| `source_fetched_at` | freshness ของ dump |
| `is_active` | soft retirement เมื่อรายการหายจาก snapshot ใหม่ |

ตาราง `games`, `game_names`, `taxonomies`, `game_taxonomies` เดิมยังเป็น detail cache ที่มี freshness ไม่ต้องเปลี่ยนความหมายเดิม

ก่อน migration จริงต้องทำ spike ตรวจ header/schema, encoding, duplicate IDs, จำนวนแถว, ranked/unranked coverage และวิธี authorization ของ dump ปัจจุบัน ห้ามเดาชื่อคอลัมน์จากเอกสาร

### 5.2 Search index

เริ่มจาก PostgreSQL เพื่อไม่เพิ่ม external service:

- exact normalized name
- prefix name
- token/substring match ด้วย `pg_trgm` เมื่อจำเป็น
- ranking deterministic: exact > prefix > token/substring > BGG rank > average rating > name > BGG ID
- เก็บ alternate name เฉพาะที่ได้จาก XML detail ที่ hydrate แล้ว และรวมเข้าดัชนีค้นหาโดยอ้างอิงแหล่งข้อมูลชัดเจน
- query ต้องใช้ index และ server-side limit; ห้าม `%term%` full table scan โดยไม่มี trigram index

พิจารณา Algolia/Meilisearch/OpenSearch ภายหลังเฉพาะเมื่อ load test พิสูจน์ว่า PostgreSQL ไม่ถึง SLO; ยังไม่ควรเพิ่ม dependency ตั้งแต่เฟสแรก

### 5.3 Import pipeline

สร้าง script/worker server-only ที่ทำงานเป็นรอบ:

1. ดาวน์โหลด official dump ด้วย application authorization โดยไม่ log token หรือ URL ที่มี secret
2. จำกัด response size, timeout และ content type; คำนวณ checksum
3. parse แบบ streaming ไป staging table ไม่เก็บทั้งไฟล์ใน memory
4. validate row count, duplicate rate, malformed IDs และ drop percentage เทียบ snapshot ก่อนหน้า
5. abort หาก snapshot หดผิดปกติ; ไม่ทับ catalog ที่ดีด้วยไฟล์เสีย
6. upsert/set snapshot version ใน transaction หรือใช้ staging-table swap
7. soft-retire รายการที่หายไปหลังผ่าน safety threshold
8. เก็บ metrics: rows, added, updated, retired, duration, bytes, checksum, snapshot age

กำหนด cadence เริ่มต้นวันละครั้งหรือตามความถี่ที่ BGG อนุญาต ไม่ download ต่อ user request และไม่ผูกรวมกับ cron maintenance route ที่มี account deletion โดยตรง ควรแยก job/command เพื่อจำกัด blast radius

### 5.4 Detail hydration

- ผลจาก local title index แสดงได้ทันทีด้วยชื่อ/rank/rating แม้ยังไม่มีรูป
- enqueue detail hydration เมื่อผู้ใช้เปิดเกม, เพิ่มเข้าคลัง หรือรายการอยู่ในผลลัพธ์หน้าแรก/เป็น hot item
- ใช้ existing `CatalogService.getGames()` และ batch ไม่เกิน 12 ตาม safety limit ของโปรเจกต์ แม้ BGG รองรับสูงสุด 20
- deduplicate queue ด้วย `bgg_id`; มี priority, attempts, exponential backoff, jitter และ dead-letter/failed state
- จำกัด concurrency และ request pacing ตาม policy/ผล production probe; ไม่ hard-code pacing ใหม่โดยไม่มี load evidence
- UI ใช้ placeholder ที่มีขนาดคงที่แล้ว revalidate เฉพาะ card ที่ได้ detail เพื่อเลี่ยง layout shift
- ไม่ enqueue ทุกรายการที่ user scroll ผ่านอย่างรวดเร็ว; ใช้ visibility dwell หรือเปิด detail/action เป็นสัญญาณหลัก

## 6. API contract ที่เสนอ

แทน browse response ก้อนเดียวด้วย server-side query:

```text
GET /api/catalog/discover
  ?q=azul
  &players=2
  &maxMinutes=60
  &complexity=medium
  &type=boardgame
  &category=...
  &mechanic=...
  &sort=relevance|rank|rating|name|year|complexity
  &cursor=...
  &limit=24
```

Response ควรมี:

- `items`: lightweight fields รวมกับ hydrated detail ถ้ามี
- `pageInfo.nextCursor` และ `pageInfo.hasNextPage`
- `resultCount`: exact เมื่อ query plan ทำได้เร็ว หรือ `null`/approximate พร้อม copy ที่ไม่ทำให้เข้าใจผิด
- `catalogSnapshotAt` และ `detailFreshness` แยกกัน
- `coverage`: `full-title-index` หรือ degraded mode
- `requestId`; `cache-control` ที่เหมาะกับ public catalog query และไม่รวมข้อมูลส่วนตัว

ใช้ cursor pagination แทน offset ลึกเพื่อให้ performance คงที่และลด duplicate/skip เมื่อ snapshot เปลี่ยน ระหว่าง rollout ให้คง `/api/catalog/search`, `/api/catalog/browse` และ request headers เดิมไว้จน client ทั้งหมด migrate แล้ว เพื่อรักษา backward compatibility

ข้อจำกัดของ filter ต้องสื่อให้ถูกต้อง: category, mechanic, players, time และ complexity ใช้ได้สมบูรณ์เฉพาะรายการที่ hydrate แล้ว ในเฟสแรก query ที่ใช้ filter เหล่านี้ควรค้นจาก hydrated subset และแสดง coverage note ไม่ควรทำเหมือน filter ครอบคลุม full lightweight catalog

## 7. UX และ Layout chooser

### 7.1 ตัวเลือกมุมมอง

เพิ่ม segmented control ที่มี label ชัดเจน:

- **Cards:** ภาพเด่น เหมาะกับการค้นพบ; 1 คอลัมน์บนมือถือ, 2 บน tablet, 3–4 บน desktop
- **List:** รูปขนาดเล็กพร้อมข้อมูลสำคัญและ quick action; เป็นวิวปัจจุบันที่อ่านง่าย
- **Compact table:** ได้แรงบันดาลใจจากความหนาแน่นของ BGG แต่ใช้ design tokens และ visual identity ของ BoardgameTaste

Compact table บน desktop อาจมี `Rank`, cover, `Title / year`, `BGG rating`, players, time, complexity และ library action เฉพาะข้อมูลที่เรามีสิทธิ์และมีจริง ห้ามแสดงคอลัมน์หลอก เช่น Num Voters, Your Rating หรือ Shop หาก data model ยังไม่มีข้อมูลนั้น

บน viewport แคบ table ต้องเปลี่ยนเป็น compact list หรือซ่อนคอลัมน์รองอย่างมีลำดับ ห้ามบังคับ horizontal scroll สำหรับ action หลัก

### 7.2 State และ URL

- เก็บ view ใน URL เช่น `?view=cards|list|table` เพื่อ share/back-forward ได้
- เก็บ preference ใน storage key แบบใหม่ที่ขึ้นต้น `meeplemate-` หรือใช้ account preference แบบ backward-compatible; ห้าม rename key เดิม
- filter/sort/query/cursor อยู่ใน URL เท่าที่เหมาะสม
- เมื่อเปลี่ยน layout ห้าม refetch result set โดยไม่จำเป็น
- เมื่อกลับจาก game detail ให้ restore query, filter, layout และตำแหน่งผลลัพธ์

### 7.3 Search states

- แยกข้อความ `Searching the full BGG title index` ออกจาก `Loading game details`
- รายการที่ยังไม่ hydrate แสดงชื่อ, rank/rating ที่มี, BGG attribution และ neutral cover placeholder
- ผู้ใช้ยังเปิด detail หรือเพิ่มเข้าคลังได้; action นั้นค่อย hydrate server-side
- ประกาศจำนวนผลผ่าน polite live region หลัง debounce ไม่ประกาศทุก keystroke
- ให้ pagination/Load more ที่ keyboard ใช้งานได้; ไม่ใช้ infinite scroll เป็นค่าเริ่มต้น

## 8. Performance และ reliability budgets

ตั้ง baseline จาก production ก่อนเริ่ม แล้วใช้เป้าหมายเริ่มต้นดังนี้:

| Metric | เป้าหมายเริ่มต้น |
| --- | --- |
| local title search API p95 | ≤ 300 ms ใน region เดียวกับ database |
| browse/filter API p95 | ≤ 400 ms สำหรับ page 24 รายการ |
| initial JSON | ≤ 100 KB compressed ต่อหน้า |
| database rows returned | ≤ page limit + 1; ไม่ส่ง full catalog |
| BGG requests บน title search path | 0 สำหรับการคืน lightweight results |
| detail hydration batch | ≤ 12 IDs และ bounded concurrency |
| catalog availability เมื่อ BGG ล่ม | full lightweight search ยังใช้ได้จาก snapshot ล่าสุด |
| layout shift จาก cover | กำหนด aspect ratio/พื้นที่ล่วงหน้า |

เพิ่ม `ETag` หรือ snapshot-aware caching สำหรับ anonymous catalog queries ที่ไม่มีข้อมูลผู้ใช้ พิจารณา CDN cache เฉพาะ response ที่เป็น public และ deterministic; library state/action ต้องแยก request เพื่อไม่ให้ cache ข้อมูลส่วนตัวปะปน

## 9. แผนส่งมอบเป็นเฟส

### Phase 0 — Feasibility และ contract gate (P0)

- ยืนยัน application approval ครอบคลุม official CSV dump และวิธีส่ง token ปัจจุบัน
- ดาวน์โหลด sample แบบ read-only ใน local/preview โดยไม่ commit dump หรือ secret
- ตรวจ schema/row count/size/freshness และยืนยันความหมาย “all games” ของไฟล์จริง
- บันทึก baseline production: latency, payload, query success/no-result และ DB size
- ทำ ADR amendment หรือ ADR ใหม่สำหรับ two-tier catalog และ import lifecycle

**ผ่านเมื่อ:** มี sample report, licensing/attribution checklist, schema mapping และ capacity estimate โดยยังไม่เปลี่ยน production

### Phase 1 — Full lightweight catalog importer (P0)

- เพิ่ม forward-only migration สำหรับ catalog snapshot/staging และ indexes
- สร้าง streaming importer, validation, shrink guard, idempotency และ metrics
- เพิ่ม fixture dump ขนาดเล็กสำหรับ tests
- ทำ manual/admin command ก่อน schedule; ห้ามผูกกับ production cron จนผ่าน rehearsal
- import เข้า local Supabase และ preview ก่อน production

**ผ่านเมื่อ:** นำเข้า snapshot ซ้ำได้โดยผลเหมือนเดิม, rollback เป็นการสลับกลับ snapshot ก่อนหน้าได้, malformed/shrunken dump ไม่ทำลาย active catalog

### Phase 2 — Server-side search, filters และ pagination (P0)

- เพิ่ม repository/query layer และ `/api/catalog/discover`
- exact/prefix/trigram ranking และ cursor pagination
- join hydrated detail แบบ optional โดยไม่ตัดรายการที่ยังไม่มี detailออกจาก title search
- migrate Discover client จาก full-array fetch/filter ไป URL-driven paginated query
- รักษา old endpoints ระหว่าง compatibility window

**ผ่านเมื่อ:** เกมที่อยู่ใน dump ค้นเจอจาก local index, BGG outage ไม่ทำให้ title search ล่ม, API ผ่าน query-plan/load test และไม่ส่ง catalog ทั้งหมดเข้า browser

### Phase 3 — Cards/List/Compact table (P1)

- เพิ่ม accessible layout selector และ URL preference
- reuse `GameCard` สำหรับ cards/list; สร้าง semantic table เฉพาะ desktop compact view
- responsive fallback, focus order, screen-reader labels และ state restoration
- เพิ่ม skeleton/placeholder ที่ไม่ทำให้ layout shift

**ผ่านเมื่อ:** ทั้งสาม layout ใช้ filter/action ชุดเดียวกัน, keyboard และ screen reader ใช้ได้, 320 px/200% zoom ไม่เสีย action หลัก และไม่มีการ refetch เมื่อสลับ layout

### Phase 4 — Demand-driven detail hydration (P1)

- เพิ่ม deduplicated priority queue สำหรับ missing/stale details
- hydrate จาก detail open, add-to-library และ curated first-page demand
- แสดง partial-data state และ revalidation อย่างสุภาพ
- จำกัด rate/concurrency พร้อม 202/429/5xx telemetry และ stale fallback

**ผ่านเมื่อ:** เกมใหม่มี lightweight result ทันที, detail เติมภายหลังโดยไม่บล็อก search และ traffic ต่อ BGG อยู่ใน budget ที่ได้รับอนุมัติ

### Phase 5 — Safe rollout และ cleanup (P1)

- feature flags: `catalog_dump_import`, `catalog_v2_search`, `catalog_layout_switcher`, `catalog_demand_hydration`
- rollout internal → preview → small production percentage → full production
- monitor search success, no-result rate, p95, DB load, queue depth/age, BGG status, cache hit และ snapshot freshness
- rollback flag ไป endpoints/UX เดิมได้โดยไม่ลบ snapshot
- deprecate old browse payload หลัง compatibility window และหลัง consumer inventory

**ผ่านเมื่อ:** SLO คงที่, no-result rate ลดลงอย่างมีนัยสำคัญ, ไม่มี BGG rate incident, attribution ครบ และ rollback rehearsal ผ่าน

## 10. Test strategy

### Unit

- CSV parsing/normalization, duplicate IDs, invalid rows และ checksum
- deterministic ranking รวม Unicode/punctuation/colon/edition names
- cursor encode/decode, stable ordering และ snapshot boundary
- layout preference และ URL state

### Integration/database

- migration/RLS: public app อ่านผ่าน server boundary; service role ไม่รั่วถึง client
- query plans ใช้ indexes สำหรับ exact/prefix/trigram และ pagination
- staging swap/transaction, shrink guard, idempotent re-import และ soft retirement
- optional join ระหว่าง lightweight item กับ hydrated detail

### API

- pagination, filters, invalid inputs, rate limits และ cache headers
- BGG unavailable แต่ lightweight search ยังสำเร็จ
- missing detail ไม่ทำให้ item หาย
- response ไม่มี token, private account/library fields หรือ raw query ใน logs

### E2E/accessibility

- ค้นเกมที่ไม่อยู่ใน old 193-game index แต่มีใน dump
- เปลี่ยน Cards/List/Table, เปิด detail แล้ว back กลับมาที่ state เดิม
- keyboard-only, screen reader result count, focus, 320 px, 200% zoom และ reduced motion
- BGG slow/202/429/5xx, stale detail และ neutral placeholder

### Load/capacity

- ทดสอบกับ snapshot ขนาดจริงใน non-production
- concurrent exact/prefix/common-term searches
- deep cursor pages, filter combinations, cold/warm cache และ import ขณะมี read traffic
- detail queue burst โดยใช้ fixture upstream เป็นค่าเริ่มต้น; ห้าม load test BGG production โดยตรง

## 11. Observability และ privacy

เก็บเฉพาะ allowlisted metrics:

- search duration, result count bucket, query length bucket, match mode และ cache/snapshot status
- no-result counter โดยไม่ log raw search query
- import status, snapshot age, rows changed, validation failures
- hydration queue depth/age, attempts, BGG status category และ cache hit
- layout choice aggregate เฉพาะเมื่ออยู่ใน analytics consent/scope เดิม

ห้ามเก็บ raw query, token, BGG response body, private library state หรือ user identity ใน catalog telemetry

## 12. ความเสี่ยงและทางลดความเสี่ยง

| ความเสี่ยง | ทางลดความเสี่ยง |
| --- | --- |
| BGG เปลี่ยน dump/API/policy | contract test, schema validation, feature flag, ADR และตรวจเอกสารทางการก่อน release |
| full catalog ใหญ่กว่าคาด | streaming import, staging, indexed server queries, page limits และ capacity test |
| ค้นเจอแต่ไม่มีรูป/filters | partial-data UX, lazy hydration, coverage note และ priority queue |
| BGG ถูกยิงมากเกินไป | local title search, cache, batch ≤ 12, dedup, bounded concurrency/backoff |
| snapshot เสียหรือหด | checksum, row thresholds, shrink guard, atomic switch และ retain previous snapshot |
| table เลียนแบบ BGG มากเกินไป | ใช้เพียงแนวคิด data density; คง BoardgameTaste tokens, typography, navigation และ attribution |
| filter ทำให้เข้าใจผิด | ระบุว่า metadata filters ครอบคลุม hydrated subset จนกว่าจะมี detail coverage เพียงพอ |
| migration กระทบ client เดิม | additive schema/API, compatibility window, feature flags และ rollback path |

## 13. Acceptance criteria ระดับผลิตภัณฑ์

- เกมที่มีใน official dump สามารถค้นด้วยชื่อและไปยัง BGG source/detail flow ได้ แม้ยังไม่เคยอยู่ใน `games` cache
- หน้า Discover ไม่ดาวน์โหลด full catalog และทุก query มี bounded page size
- ผู้ใช้เลือก Cards/List/Compact table ได้ และ preference/state ย้อนกลับได้
- title search ยังทำงานจาก local snapshot เมื่อ BGG XML API ใช้งานไม่ได้
- detail hydration ไม่บล็อกผล title search และไม่เกิน request budget
- attribution และ Powered by BGG แสดงในทุก public surface ที่ใช้ข้อมูล BGG
- ไม่มี undocumented endpoint, scraping, secret exposure, private-data leak หรือ AI training
- automated checks, Supabase tests, fixture E2E, accessibility และ load test ที่เกี่ยวข้องผ่าน
- Graphify และ handoff ถูกอัปเดตเมื่อ implementation/release evidence เปลี่ยนจริง

## 14. ลำดับที่แนะนำให้เริ่ม implement

เริ่มที่ **Phase 0: official dump feasibility + capacity spike** ก่อน เพราะเป็นตัวตัดสินทั้งความครอบคลุมจริง, schema, storage, cadence และสิทธิ์การใช้ข้อมูล โดยยังไม่เสี่ยงต่อ production

หาก sample ยืนยันว่า dump ให้ title/ID coverage ตามต้องการ ให้ทำ Phase 1 และ Phase 2 ก่อน layout chooser เพราะการเปลี่ยนหน้าตาโดยยังใช้ index 193 เกมจะไม่แก้สาเหตุหลักที่ค้นเกมไม่เจอ ส่วน Cards/List/Table ควรทำหลัง API pagination contract นิ่งเพื่อไม่ต้องรื้อ state management ซ้ำ

## 15. แหล่งข้อมูลทางการที่ใช้ประกอบแผน

- BGG — Using the XML API: https://boardgamegeek.com/using_the_xml_api
- BGG — XML API documentation และ CSV Downloads: https://boardgamegeek.com/wiki/page/bgg_xml_api
- BGG — XML API2: https://boardgamegeek.com/wiki/page/bgg_xml_api2
- BGG — XML API Terms of Use: https://boardgamegeek.com/wiki/page/XML_API_Terms_of_Use

