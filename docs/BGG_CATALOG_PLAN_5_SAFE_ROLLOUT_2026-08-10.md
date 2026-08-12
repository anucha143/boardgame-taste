# BGG Catalog Plan 5 — Safe Rollout, Observability, and Compatibility

> วันที่: 2026-08-10  
> สถานะ: Production full-title index เปิดใช้งานแล้วภายใต้ no-cost boundary
> ฐานโค้ด: Plan 4 commit `09eac9f`  
> Branch: `codex/profile-social-catalog-ux-overhaul`

## Production completion — 2026-08-12 (no-cost boundary)

- Production canonical คือ `https://boardgame-taste.vercel.app` และชี้ไปที่ READY deployment `dpl_HCHtTmpBnnGnCoaUH13pT1s523kh` จาก source SHA `965b951` (`sin1`). Immutable URL คือ `https://boardgame-taste-eqgaronu4-shiniji123s-projects.vercel.app`; rollback target ที่คง flags เดิมปิดทั้งหมดคือ `dpl_GLsVHYckUYP5Wt1qNQCCQQ9d6rCp`.
- Production flags คือ `CATALOG_DUMP_IMPORT=off`, `CATALOG_V2_SEARCH=on`, `CATALOG_LAYOUT_SWITCHER=off`, `CATALOG_DEMAND_HYDRATION=off`. ดังนั้นผู้ใช้ได้ full-title discovery แล้ว แต่ importer, layout switcher และ background demand hydration ยัง fail-closed.
- Production Supabase ใช้ active snapshot `335ecd5a-a301-4c3e-b908-74581a1509c2`: 179,619/179,619 valid distinct rows, 0 invalid, 0 duplicates, 31,059 ranked, 148,560 unranked และ checksum `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`. Failed snapshot count หลัง cleanup เป็นศูนย์; database ใช้ 181 MB ณ 2026-08-12.
- Importer เปลี่ยน batch write เป็น idempotent upsert, retry transient network failure แบบ bounded สูงสุด 5 ครั้ง และตรวจ persisted row count ก่อน activate. การ import จริงสำเร็จใน 230,669 ms. Failed staging snapshots สองชุด (60,000 และ 56,000 rows) ถูกตรวจว่า failed แล้วลบแบบ cascade หลัง active snapshot สำเร็จ; staging สองชุดนี้กู้คืนไม่ได้และไม่กระทบ active snapshot.
- BGG live adapter ทดสอบผ่านกับ BGG ID `84876` (`The Castles of Burgundy`) และยืนยัน fresh cache ใน Production. Public surfaces มี `Powered by BGG` attribution; ไม่มีการทำ load test ไปยัง BGG API.
- เพิ่ม covering name-sort index `202608100005_bgg_catalog_name_sort_index.sql`. Production 20-sample cache-miss name browse ผ่านที่ p95/max 107 ms; title และ rank gates ผ่านแล้ว. Smoke test วันที่ 2026-08-12 ยืนยัน health/page HTTP 200, rank/name `resultCount=179619`, ค้น `Azul` ได้ และ `coverage=full-title-index`; error-level logs ของ deployment ว่าง.
- เพิ่ม `202608100006_harden_plan5_function_execute_privileges.sql` และ apply ทั้ง Production/Preview. ACL ของ Plan 5 `SECURITY DEFINER` RPC ทั้ง 7 ตัวเหลือ `postgres`/`service_role`; `anon` และ `authenticated` ถูกถอดออก. Local schema lint ผ่านและ pgTAP ผ่าน 211/211 รวม regression assertions ของสิทธิ์ทุก RPC.
- ไม่ได้เปิด paid Vercel Drains/alerts, Rolling Releases/traffic split, paid Supabase Branching หรือ scheduled private-repository Actions. Named paid alert delivery และ percentage canary จึงไม่ใช่หลักฐานของ rollout นี้ตามคำสั่งไม่ก่อค่าใช้จ่าย; monitoring ใช้ Vercel Runtime Logs/structured events และ rollback deployment ที่พร้อมใช้งาน.
- ระหว่าง operation ตัว Supabase CLI แสดง legacy service-role key ใน private tool output โดยไม่ร้องขอ reveal; key รุ่น legacy ถูก disable อยู่แล้ว. Modern secret key ถูกใช้เฉพาะ process memory และไม่ถูกพิมพ์หรือบันทึกใน repository.

## Operator execution — 2026-08-10 (historical pre-production checkpoint)

ส่วนนี้เป็นหลักฐาน checkpoint ก่อน Production completion ด้านบน และคงไว้เป็นประวัติการตัดสินใจแบบ Free/Hobby เท่านั้น:

- Production canonical `https://boardgame-taste.vercel.app` ชี้ไปที่ exact Plan 5 deployment `dpl_GLsVHYckUYP5Wt1qNQCCQQ9d6rCp` จาก source SHA `bb2d9dad`; flags ทั้งสี่ยังคง `off` และ shallow health/legacy browse ผ่าน ขณะที่ `/api/catalog/discover` ตอบ safe 404 ตามที่ออกแบบไว้ Rollback deployment คือ `dpl_426LX82cgWYRT3Q8pfpGFLrGoHn7`.
- สร้าง Supabase Free project แยกชื่อ `BoardgameTaste-Preview` (`ekbpakytwwgnnxapkmnr`, Singapore) แทน Supabase Branching แบบเสียเงิน ใช้ additive migrations ครบ 18 รายการถึง `202608100004_nine_plus_player_filter.sql` และ import snapshot ที่ตรวจ checksum แล้วจำนวน 179,619 แถว (31,059 ranked / 148,560 unranked), snapshot `a9071f25-5d2c-4e20-b6eb-7f3e33386643`, source SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`.
- Preview Vercel รุ่นปัจจุบันคือ `dpl_23Gi1pd8C7rBo7hBBqTAvMUmCZLo` ที่ `https://boardgame-taste-i67zcd3a2-shiniji123s-projects.vercel.app`. Functions ทำงานใน region `sin1`; shallow health และ full-index rank browse ตอบ 200, `resultCount=179619`, `coverage=full-title-index`.
- Branch-scoped Preview flags ปัจจุบันคือ `CATALOG_DUMP_IMPORT=off`, `CATALOG_V2_SEARCH=on`, `CATALOG_LAYOUT_SWITCHER=on`, `CATALOG_DEMAND_HYDRATION=off`. Hydration ถูก rollback เป็น `off` เพราะ fixture adapter ทำให้ deployment ก่อนหน้าสร้าง `BGG_GAME_NOT_FOUND` dead letters; deployment ปัจจุบันยืนยัน `hydrationScheduled=false`, queue candidate เป็นศูนย์ และไม่พบ error-level Runtime Log หลัง deploy.
- Cache-miss server timings จาก deployment ปัจจุบัน: rank browse 8 samples มี p95 301 ms (ผ่านเกณฑ์ 400 ms); title search warm 5 samples มี p95 199 ms (ผ่าน 300 ms) แต่เมื่อรวม cold request แรกเป็น 308 ms; name browse มี cold cache-miss 648 ms เพียงหนึ่ง sample และ request ต่อมาถูก CDN cache จึงยังมี sample ไม่พอสำหรับประกาศ gate ผ่าน.
- Dashboard แบบไม่เสียเงินใช้ Vercel Runtime Logs/structured events ที่มีอยู่แล้ว และมี reusable evaluators `npm run verify:catalog-rollout-http` กับ `npm run verify:catalog-rollout-logs`. การประเมิน logs ใช้คำสั่ง `vercel logs --deployment <preview> --no-follow --since 1h --json --limit 1000 | node scripts/evaluate-catalog-rollout-logs.mjs` โดยตั้ง `CATALOG_ROLLOUT_EXPECT_HYDRATION=off` สำหรับ Preview รุ่นนี้.
- ไม่เปิด Vercel Drains/paid alerting, Supabase Branching หรือ Vercel Rolling Releases/traffic split เพราะไม่อยู่ใน no-cost boundary. ไม่สร้าง scheduled GitHub Actions บน private repository เพราะอาจใช้ billable Actions minutes. Named warning/critical delivery จึงยังไม่ผ่าน และไม่มีการทำ production canary percentage.
- Production database ยังไม่ได้รับ Plan 5 hosted migrations หรือ full catalog import. ขั้นนี้ถูกพักไว้จนกว่า name-browse warm samples, BGG live adapter/hydration rehearsal, named primary/backup alert delivery, attribution audit และ canary/rollback gates จะผ่านด้วยวิธีที่ operator อนุมัติและไม่ก่อค่าใช้จ่าย.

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

รายการที่ต้องใช้ paid provider capability ยังคงไม่ถูกเปิดตาม no-cost boundary. Production full-title discovery ถือว่าเปิดใช้งานแล้วจาก operator approval, full import, SLO evidence, live-adapter smoke test, rollback target และ runtime monitoring ข้างต้น; layout switcher/demand hydration ยังแยกปิดได้และยังไม่ถือว่า rollout เสร็จจนกว่าจะเปิดโดย operator ในอนาคต
