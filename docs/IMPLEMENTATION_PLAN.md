# Implementation Plan

## เป้าหมาย

ส่งมอบ MVP ที่ทำให้ผู้ใช้ใหม่เดินทางครบวงจรได้ตั้งแต่สร้างโปรไฟล์ ค้นหาเกม บันทึกกิจกรรม รับคำแนะนำ ไปจนถึงแชร์โปรไฟล์ โดยรักษาความเป็นส่วนตัวและเงื่อนไขการใช้ BGG ตั้งแต่ต้น

## หลักการส่งมอบ

- ทำ vertical slice ที่ใช้งานได้จริงทีละส่วน
- ใช้ modular monolith และฐานข้อมูลเดียวใน MVP
- เรียก BGG ผ่าน server-side adapter เท่านั้น
- ให้ recommendation อธิบายเหตุผลได้และไม่ใช้โมเดล AI
- ทุก milestone ต้องมี automated tests และตรวจ accessibility ของเส้นทางสำคัญ

## สถานะ ณ 15 กรกฎาคม 2026

เครื่องหมาย `[x]` หมายถึงมี implementation และหลักฐานทดสอบใน repository แล้ว ส่วน `[ ]` คือ owner/release gate หรือการตรวจภายนอกที่ยังห้ามสมมติว่าเสร็จ เว็บไซต์ยังไม่พร้อมเปิด production จนกว่ารายการเหล่านี้และ [Operations Runbook](OPERATIONS_RUNBOOK.md) จะผ่านจาก release commit เดียวกัน

งานหลัง MVP และลำดับ owner gates สำหรับ Agent อยู่ใน [NEXT_DEVELOPMENT_ROADMAP.md](NEXT_DEVELOPMENT_ROADMAP.md) โดยถือการตัดสินใจล่าสุดว่า public UI เป็น English-only และ `/en` เป็น canonical route

หลักฐานล่าสุดจาก clean local release run:

- `npm run check`: lint, typecheck, unit/integration 30 tests และ optimized production build ผ่าน
- `supabase db reset` + `supabase db lint --local --level warning` + `supabase test db`: migrations 001–008, schema lint 0 ข้อ และ pgTAP 97/97 ผ่าน
- fixture Playwright: 56 tests ผ่านบน desktop Chrome, mobile 320 px, Firefox และ Playwright WebKit; performance/live suites แยกรันตาม environment
- accessibility/reflow matrix: axe ระดับ serious/critical ผ่าน 6 หน้าสมาชิกทั้งสี่ browser projects, keyboard-only/focus trap/skip link ผ่าน, reduced motion ผ่าน, 320 px reflow ผ่าน และ text resize 200% ผ่านหน้าสำคัญ
- real Supabase Playwright: 1 full journey ผ่าน รวม auth, privacy/isolation, recommendation snapshot/feedback, moderation, export และ deletion purge
- optimized mobile performance smoke: 1 test ผ่านภายใต้ 4G simulation และ CPU slowdown 4 เท่า
- production dependency audit: 0 known vulnerabilities และ committed-source secret pattern scan ไม่พบค่า secret

## Milestone 0 — Foundation และ BGG proof of concept

- [ ] ลงทะเบียน BGG application สำหรับโครงการ non-commercial — owner gate
- [x] ยืนยันข้อกำหนด attribution และบันทึกวันที่ตรวจ policy
- [x] สร้าง Next.js project ด้วย TypeScript, Tailwind CSS, lint และ formatter
- [x] ตั้งค่า Supabase development project และ environment validation
- [x] บันทึก ADR ว่าใช้ Supabase SQL migrations/generated types โดยไม่เพิ่ม ORM ซ้ำซ้อน
- [x] สร้าง BGG client สำหรับ `search`, `thing` และ `hot`
- [x] รองรับ XML parsing, timeout, bounded retry, `202 Accepted` และ typed errors
- [x] เพิ่ม integration tests ด้วย XML fixtures โดยไม่ยิง production API ใน test suite
- [ ] health check และ structured logging เสร็จแล้ว; external error monitoring/alert delivery ยังเป็น owner gate

เกณฑ์ผ่าน: ระบบค้นหาเกมจาก BGG ผ่าน backend ได้ เก็บ cache ได้ และไม่เปิดเผย token ต่อ browser

## Milestone 1 — Identity และ player profile

- [x] แยก email-link Sign in และ Create account ออกจากกัน โดย Sign in ห้ามสร้างบัญชีใหม่ พร้อม sign-out และ recovery สำหรับลิงก์เก่า/หมดอายุ
- [x] เพิ่ม optional TOTP 2FA และบังคับ AAL2 ก่อนเข้าถึงหน้าสมาชิกเมื่อผู้ใช้เปิดใช้งาน
- [x] สร้าง profile onboarding แบบข้ามบางคำถามได้
- [x] เก็บชื่อแสดงผล bio พื้นที่ ระดับประสบการณ์ และสถานะหาเพื่อนเล่น; public UI ปัจจุบันเป็น English-only
- [x] เก็บ preference ด้านจำนวนผู้เล่น เวลา ความซับซ้อน category และ mechanic
- [x] เพิ่ม username validation, reserved names และ unique public slug
- [x] เพิ่ม privacy controls สำหรับตำแหน่ง ช่องทางติดต่อ interests, library และ recent plays
- [x] สร้างหน้าแก้ไขโปรไฟล์และ preview public profile
- [x] เพิ่ม authorization/RLS tests ป้องกันการอ่านและแก้ไขข้ามบัญชี

เกณฑ์ผ่าน: ผู้ใช้สร้างและแก้ไขโปรไฟล์ได้ และผู้เยี่ยมชมเห็นเฉพาะข้อมูลที่เจ้าของอนุญาต

## Milestone 2 — Game discovery และ personal library

- [x] สร้าง search UI พร้อม debounce, incremental pagination และ error recovery
- [x] สร้างหน้า game detail จาก cache พร้อมลิงก์และโลโก้ attribution ไป BGG
- [x] เพิ่มสถานะ `played`, `favorite`, `interested`, `owned`, `want_to_buy`, `learning` และ `disliked`
- [x] รองรับ personal rating, private note และ pinned games แบบเรียงลำดับสูงสุด 6 เกม
- [x] เพิ่ม quick actions จาก search result และ game detail
- [x] สร้างหน้า library พร้อม filter, sort, added/updated timestamps, incremental pagination และ empty state
- [x] เพิ่ม cache refresh job, bounded upstream concurrency และ protection จาก cache stampede
- [x] ทดสอบ duplicate actions, stale cache, timeout, `202`, `401`, `429`, `5xx` และ malformed XML
- [x] แสดงเวลา freshness, slow/stale state และ recovery UI บน search/game detail พร้อม structured telemetry ที่ไม่เก็บ raw query หรือข้อมูลส่วนตัว

เกณฑ์ผ่าน: ผู้ใช้ค้นหา ดูรายละเอียด และจัดเกมลงคลังส่วนตัวได้แม้ BGG ล่มชั่วคราวสำหรับเกมที่ cache แล้ว

## Milestone 3 — Play logging และ statistics

- [x] สร้างฟอร์มบันทึก session ด้วย game, date, duration, player count และ optional result
- [x] รองรับชื่อ guest แบบข้อมูลส่วนตัวของเจ้าของบัญชีและไม่เผยแพร่บน public profile
- [x] เพิ่ม edit/delete พร้อม confirmation สำหรับ destructive action
- [x] แสดง recent plays บน dashboard และ profile ตาม privacy setting
- [x] คำนวณจำนวน session ชั่วโมงรวม เกมที่เล่นบ่อย และกิจกรรมรายเดือน
- [x] ใช้ timezone ของผู้ใช้ในการจัดกลุ่มวันที่
- [x] เพิ่ม test สำหรับ boundary ของวันที่ concurrent update และ access control

เกณฑ์ผ่าน: ผู้ใช้บันทึกและแก้ไข session แล้วเห็นสถิติที่คำนวณถูกต้องได้

## Milestone 4 — Explainable recommendations

- [x] สร้าง candidate set จากเกมที่มี metadata เพียงพอใน local cache
- [x] คำนวณคะแนนจาก explicit preferences, favorites, ratings และ play history
- [x] ลดหรือตัดเกมที่ disliked, player count ไม่เหมาะ หรืออยู่นอกเวลาเล่นที่เลือก
- [x] บันทึก recommendation snapshot, score components และ reason codes
- [x] แสดงคำอธิบายสั้น เช่น “เหมาะกับ 2 คนและใช้กลไกที่คุณชอบ”
- [x] เพิ่ม feedback `not_interested`, undo และ `save_for_later`
- [x] วัด impression, detail view และ library-add ด้วย event allowlist ที่ไม่เก็บ private content
- [x] ทดสอบ cold start, sparse profile, implicit taste signals และ deterministic ranking

เกณฑ์ผ่าน: ผู้ใช้ที่มี preference ขั้นต่ำได้รับรายการแนะนำพร้อมเหตุผล และสามารถควบคุม feedback ได้

## Milestone 5 — Public sharing และ production readiness

- [x] สร้าง public profile ด้วย server-rendered metadata
- [x] เพิ่ม Open Graph image และ share action ที่มี copy-link fallback
- [x] เพิ่ม social profile card ขนาด 1080 × 1350 ที่ดาวน์โหลดเป็น PNG ได้ โดยใช้เฉพาะข้อมูลใน public projection
- [x] แสดง pinned games, favorites, recent plays และ interests ตาม privacy setting
- [x] เพิ่ม QR code โดยสร้างจาก public URL เท่านั้น
- [x] เพิ่ม report profile, block, content-specific moderation, suspension และ audit trail
- [x] เพิ่ม Terms, Privacy Policy, Community Guidelines, full export และ account deletion/purge flow
- [ ] automated axe/keyboard/320 px/200% resize ผ่านบน Chrome, Firefox และ Playwright WebKit แล้ว; manual screen reader และ Safari จริงบน macOS จาก release candidate ยังต้องตรวจ
- [x] รัน unit, database integration/RLS, fixture/live end-to-end, security และ throttled performance smoke tests
- [ ] เขียน backup, monitoring, alerts และ rollback procedure แล้ว; การเชื่อมบริการจริงและ restore drill ยังเป็น owner gate

เกณฑ์ผ่าน: เส้นทางหลักผ่านบน mobile และ desktop, ไม่มีข้อมูล private รั่ว และมี operational checklist ก่อนเปิด beta

## ลำดับ dependency

```text
BGG registration ──> BGG adapter/cache ──> Search/game detail ──> Library
                           │                                      │
Auth ──> Profile/privacy ──┼──────────────────────────────────────┤
                                                                  ├─> Recommendations
Library ──> Play logging ──> Statistics ──────────────────────────┘
Profile + Library + Plays ──> Public sharing ──> Beta launch
```

## Test strategy

- Unit: recommendation scoring, privacy projection, validation และ XML mapping
- Integration: database constraints, BGG adapter/cache, authorization และ statistics queries
- End-to-end: onboarding, search-to-library, log play, privacy preview และ public share
- Contract fixtures: เก็บ sanitized XML responses เพื่อจับการเปลี่ยนแปลง parser
- Manual checks: screen reader, keyboard-only, mobile viewport และ degraded BGG behavior

## Definition of Done

งานหนึ่งรายการเสร็จเมื่อ:

- Acceptance criteria ผ่านและมีหลักฐานทดสอบตามความเสี่ยง
- Authorization และ privacy impact ได้รับการตรวจ
- Loading, empty, error และ success states ครบ
- UI ใช้งานด้วย keyboard และมี accessible name
- ไม่มี secret หรือข้อมูลส่วนบุคคลอยู่ใน log/client bundle
- Schema/API/docs ถูกปรับให้ตรงกับ implementation
- มี rollback หรือ migration recovery path เมื่อแตะ production data

## ตัวชี้วัด beta

- ผู้สมัครใหม่อย่างน้อย 60% สร้างโปรไฟล์เสร็จ
- ผู้ที่สร้างโปรไฟล์อย่างน้อย 50% เพิ่มเกมแรกภายใน session แรก
- ผู้ใช้ที่ active อย่างน้อย 40% บันทึก play session ภายใน 30 วัน
- Recommendation-to-library conversion อย่างน้อย 10% โดยไม่ใช้ dark pattern
- Search success rate อย่างน้อย 95% เมื่อ BGG พร้อมให้บริการ
- ไม่มีเหตุการณ์ข้อมูล private แสดงบน public profile

ตัวเลขทั้งหมดเป็นสมมติฐานเริ่มต้นและควรปรับหลัง private beta
