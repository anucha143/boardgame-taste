# BGG Catalog Plan 5 — Safe Rollout, Observability, and Compatibility

> วันที่: 2026-08-10  
> สถานะ: implementation และ local rehearsal เท่านั้น  
> ฐานโค้ด: Plan 4 commit `09eac9f`  
> Branch: `codex/bgg-catalog-plan5-safe-rollout`

## เป้าหมาย

Plan 5 ทำให้ full-catalog discovery เปิดและปิดได้โดยไม่ต้องลบ snapshot หรือย้อน migration เพิ่ม metric ที่วัดผล rollout ได้โดยไม่เก็บ raw query/ตัวตน และกำหนด compatibility window ก่อนถอด endpoint รุ่นเดิม

งานนี้ไม่อนุญาต deployment, hosted migration, production import, traffic split, environment mutation หรือ production BGG load test โดยอัตโนมัติ ขั้นเหล่านั้นต้องใช้ release candidate SHA เดียวกันและการอนุมัติจาก operator

## Server-only feature flags

| Flag                       | `off`                                                                     | `on`                                                                    |
| -------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `CATALOG_DUMP_IMPORT`      | importer เป็น dry-run ได้ แต่ `--apply` ถูกปฏิเสธ                         | อนุญาต `--apply` ใน environment ที่มี service role และได้รับอนุมัติแล้ว |
| `CATALOG_V2_SEARCH`        | หน้า Discover ใช้ legacy client และ `/api/catalog/discover` ตอบ safe 404  | หน้า Discover ใช้ bounded snapshot API                                  |
| `CATALOG_LAYOUT_SWITCHER`  | v2 UI บังคับ list layout และไม่เขียน preference ใหม่                      | เปิด Cards/List/Compact table                                           |
| `CATALOG_DEMAND_HYDRATION` | ปิด enqueue/partial-detail queue และกลับไป synchronous legacy detail path | เปิด queue, partial detail และ background hydration                     |

Flags ไม่มี prefix `NEXT_PUBLIC_` และไม่ถูกส่งเป็น client bundle ค่า local/test รักษาพฤติกรรม Plan 4 (`v2/layout/hydration=on`, `dump import=off`) แต่ production build ต้องกำหนดค่าทั้งสี่ตัวอย่างชัดเจน

## Rollout sequence

1. **Internal:** deploy exact reviewed SHA ใน environment ภายใน เปิด v2/layout/hydration; คง dump import `off` นอกช่วง import ที่อนุมัติ ทดสอบทั้ง flags-on และ flags-off rehearsal
2. **Preview:** apply additive migrations, import snapshot ที่ตรวจ checksum แล้วใน non-production, ตรวจ deep health, search SLO, queue burst ด้วย fixture upstream และ accessibility
3. **Small production percentage:** ใช้ provider traffic split ระหว่าง deployment ที่ exact SHA เดียวกันแต่ rollout flags ต่างกัน เริ่ม 5–10%; ห้าม load test BGG production
4. **Full production:** เพิ่ม traffic เมื่อ guardrails คงที่ครบ observation window และ operator primary/backup รับ warning/critical test alert แล้ว
5. ปิด `CATALOG_DUMP_IMPORT` ทันทีหลัง import ทุกครั้ง ไม่ว่าการ import สำเร็จหรือไม่

การเปิด traffic จริงยังเป็น operator gate เพราะ repository นี้ยังไม่มีหลักฐาน provider dashboard, named alert recipients, preview snapshot หรือ production configuration สำหรับ Plan 5

## Guardrails และ telemetry

Structured logs เก็บเฉพาะ allowlisted fields:

- search: `durationMs`, success/failure, `resultCountBucket`, `queryLengthBucket`, `matchMode`, `noResults`, sort, page type, cache strategy และ snapshot age
- hydration: queue/claim/success/retry/dead-letter counts, fresh cache hits, refreshed details, stale fallbacks, attempt count และ allowlisted upstream status category
- protected rollout health: active snapshot ID/time/row count/age, queue depth/oldest age/status counts/max attempts และ boolean flags
- database load proxy: protected deep-health query latency

ห้าม log raw query, cursor, BGG response body/token, private library state, email หรือ user identity

Initial release guardrails ยังคงตามแผนหลัก:

- title search API p95 ≤ 300 ms
- browse/filter API p95 ≤ 400 ms สำหรับ 24 รายการ
- title search คืน lightweight results โดยมี BGG requests บน critical path เท่ากับ 0
- hydration batch ≤ 12
- BGG 429/5xx warning > 5%/15 นาที, critical > 20%/10 นาที
- no-result rate ต้องเทียบกับ production baseline และลดลงอย่างมีนัยสำคัญก่อน full rollout

Snapshot freshness และ queue age ถูกส่งเป็นตัวเลขดิบให้ dashboard; alert threshold ต้องผูกกับ cadence/scheduler ที่ operator อนุมัติ ห้ามซ่อน threshold ที่ยังไม่ได้ตกลงไว้ใน application code

## Compatibility consumer inventory

| Surface                      | Known repository consumers                                    | สถานะ                                                                 |
| ---------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------- |
| `/api/catalog/browse`        | `onboarding-game-picker.tsx`, `legacy-discover-client.tsx`    | retained; `Deprecation: true`, successor link, no Sunset date         |
| `/api/catalog/search`        | `onboarding-game-picker.tsx`, `legacy-discover-client.tsx`    | retained; `Deprecation: true`, successor link, no Sunset date         |
| `/api/catalog/discover`      | `discover-client.tsx`, local verifier, Plan 3/4 browser tests | v2 primary; safe 404 when flag off                                    |
| `/api/catalog/hydration`     | `status-button.tsx`                                           | demand signal; safe 404 when hydration flag off                       |
| `/api/catalog/games/[bggId]` | detail polling and public detail flow                         | partial state when hydration on; synchronous legacy fallback when off |

Compatibility window เริ่มเมื่อ Plan 5 ถูก deploy จริง ไม่ใช่วันที่เขียนเอกสารนี้ ห้ามกำหนด `Sunset` หรือถอด browse/search จนกว่า:

1. ผ่านอย่างน้อย 30 วันหลังประกาศ deprecation ใน production
2. inventory ไม่มี consumer ที่ยังต้องใช้ payload เดิม หรือมี migration แล้ว
3. production telemetry ไม่พบ consumer นอก allowlist อย่างน้อย 14 วันติดกัน
4. rollback build/flag ไม่ต้องใช้ endpoint เดิมแล้ว
5. การถอด contract อยู่ใน release ถัดไปพร้อม review และ browser evidence

## Rollback rehearsal

ลำดับ rollback ที่ไม่ทำลายข้อมูล:

1. ปิด `CATALOG_DUMP_IMPORT`
2. ปิด `CATALOG_DEMAND_HYDRATION`; jobs และ snapshot อยู่ครบ
3. ปิด `CATALOG_LAYOUT_SWITCHER` หากต้องลด UX surface โดยยังใช้ v2 search
4. ปิด `CATALOG_V2_SEARCH`; Discover กลับไป legacy client และ compatibility endpoints
5. ตรวจ shallow/deep health, legacy browse/search, attribution และ account/library journeys

ห้ามลบ active/retired snapshot, reset hosted database หรือย้อน forward-only migration เพื่อ rollback web traffic

Automated browser rehearsal ใช้ `tests/e2e/catalog-rollout.spec.ts` โดยตั้ง flags ทั้งหมดเป็น `off`; ต้องพิสูจน์ว่าไม่มี `/api/catalog/discover` request จาก Discover, legacy headers อยู่ครบ และ title search ใช้งานได้ ส่วน API test ของ `/api/catalog/hydration` พิสูจน์แยกว่าปิดอย่างสุภาพก่อน rate limit/queue work

## Release gates ที่ยังต้องมี operator

- preview/production environment ตั้ง flags ครบโดยไม่เปิดเผยค่า server-only
- provider dashboard แสดง p95, success/no-result, DB latency, queue depth/age, BGG status/cache hit และ snapshot freshnessจาก exact release SHA
- warning และ critical test alert ถึง primary และ backup operator
- preview full-size snapshot/load evidence และ fixture queue burst ผ่าน
- production canary traffic split, observation window และ rollback rehearsal ผ่าน
- attribution audit ครบทุก public surface

จนกว่าจะครบทุกข้อ Plan 5 ถือว่า code-ready/local-rehearsed แต่ยังไม่ถือว่า production rollout เสร็จ
