# Implementation Plan

## เป้าหมาย

ส่งมอบ MVP ที่ทำให้ผู้ใช้ใหม่เดินทางครบวงจรได้ตั้งแต่สร้างโปรไฟล์ ค้นหาเกม บันทึกกิจกรรม รับคำแนะนำ ไปจนถึงแชร์โปรไฟล์ โดยรักษาความเป็นส่วนตัวและเงื่อนไขการใช้ BGG ตั้งแต่ต้น

## หลักการส่งมอบ

- ทำ vertical slice ที่ใช้งานได้จริงทีละส่วน
- ใช้ modular monolith และฐานข้อมูลเดียวใน MVP
- เรียก BGG ผ่าน server-side adapter เท่านั้น
- ให้ recommendation อธิบายเหตุผลได้และไม่ใช้โมเดล AI
- ทุก milestone ต้องมี automated tests และตรวจ accessibility ของเส้นทางสำคัญ

## Milestone 0 — Foundation และ BGG proof of concept

- [ ] ลงทะเบียน BGG application สำหรับโครงการ non-commercial
- [ ] ยืนยันข้อกำหนด attribution และบันทึกวันที่ตรวจ policy
- [ ] สร้าง Next.js project ด้วย TypeScript, Tailwind CSS, lint และ formatter
- [ ] ตั้งค่า Supabase development project และ environment validation
- [ ] เลือก ORM ผ่าน ADR และสร้าง migration pipeline
- [ ] สร้าง BGG client สำหรับ `search`, `thing` และ `hot`
- [ ] รองรับ XML parsing, timeout, bounded retry, `202 Accepted` และ typed errors
- [ ] เพิ่ม integration tests ด้วย XML fixtures โดยไม่ยิง production API ใน test suite
- [ ] เพิ่ม health check, structured logging และ error reporting ขั้นต้น

เกณฑ์ผ่าน: ระบบค้นหาเกมจาก BGG ผ่าน backend ได้ เก็บ cache ได้ และไม่เปิดเผย token ต่อ browser

## Milestone 1 — Identity และ player profile

- [ ] เพิ่ม email/social authentication และ sign-out
- [ ] สร้าง profile onboarding แบบข้ามบางคำถามได้
- [ ] เก็บชื่อแสดงผล bio พื้นที่ ภาษา ระดับประสบการณ์ และสถานะหาเพื่อนเล่น
- [ ] เก็บ preference ด้านจำนวนผู้เล่น เวลา ความซับซ้อน category และ mechanic
- [ ] เพิ่ม username validation, reserved names และ unique public slug
- [ ] เพิ่ม privacy controls สำหรับตำแหน่ง ช่องทางติดต่อ และกิจกรรม
- [ ] สร้างหน้าแก้ไขโปรไฟล์และ preview public profile
- [ ] เพิ่ม authorization tests ป้องกันการอ่านและแก้ไขข้ามบัญชี

เกณฑ์ผ่าน: ผู้ใช้สร้างและแก้ไขโปรไฟล์ได้ และผู้เยี่ยมชมเห็นเฉพาะข้อมูลที่เจ้าของอนุญาต

## Milestone 2 — Game discovery และ personal library

- [ ] สร้าง search UI พร้อม debounce, pagination และ error recovery
- [ ] สร้างหน้า game detail จาก cache พร้อมลิงก์และ attribution ไป BGG
- [ ] เพิ่มสถานะ `played`, `favorite`, `interested`, `owned`, `want_to_buy`, `learning` และ `disliked`
- [ ] รองรับ personal rating, note และ pinned games
- [ ] เพิ่ม quick actions จาก search result และ game detail
- [ ] สร้างหน้า library พร้อม filter, sort และ empty state
- [ ] เพิ่ม cache refresh job และ protection จาก cache stampede
- [ ] ทดสอบ duplicate actions, stale cache และ BGG outage

เกณฑ์ผ่าน: ผู้ใช้ค้นหา ดูรายละเอียด และจัดเกมลงคลังส่วนตัวได้แม้ BGG ล่มชั่วคราวสำหรับเกมที่ cache แล้ว

## Milestone 3 — Play logging และ statistics

- [ ] สร้างฟอร์มบันทึก session ด้วย game, date, duration, player count และ optional result
- [ ] รองรับผู้เล่นแบบสมาชิกและชื่อ guest โดยไม่เปิดเผยข้อมูลส่วนบุคคลเกินจำเป็น
- [ ] เพิ่ม edit/delete พร้อม confirmation สำหรับ destructive action
- [ ] แสดง recent plays บน dashboard และ profile ตาม privacy setting
- [ ] คำนวณจำนวน session ชั่วโมงรวม เกมที่เล่นบ่อย และกิจกรรมรายเดือน
- [ ] ใช้ timezone ของผู้ใช้ในการจัดกลุ่มวันที่
- [ ] เพิ่ม test สำหรับ boundary ของวันที่ concurrent update และ access control

เกณฑ์ผ่าน: ผู้ใช้บันทึกและแก้ไข session แล้วเห็นสถิติที่คำนวณถูกต้องได้

## Milestone 4 — Explainable recommendations

- [ ] สร้าง candidate set จากเกมที่มี metadata เพียงพอใน local cache
- [ ] คำนวณคะแนนจาก explicit preferences, favorites, ratings และ play history
- [ ] ลดหรือตัดเกมที่ disliked, player count ไม่เหมาะ หรืออยู่นอกเวลาเล่นที่เลือก
- [ ] บันทึก recommendation snapshot, score components และ reason codes
- [ ] แสดงคำอธิบายสั้น เช่น “เหมาะกับ 2 คนและใช้กลไกที่คุณชอบ”
- [ ] เพิ่ม feedback `not_interested` และ `save_for_later`
- [ ] วัด impression, detail view และ library-add โดยไม่เก็บข้อมูลติดตามเกินจำเป็น
- [ ] ทดสอบ cold start, sparse profile และ deterministic ranking

เกณฑ์ผ่าน: ผู้ใช้ที่มี preference ขั้นต่ำได้รับรายการแนะนำพร้อมเหตุผล และสามารถควบคุม feedback ได้

## Milestone 5 — Public sharing และ production readiness

- [ ] สร้าง public profile ด้วย server-rendered metadata
- [ ] เพิ่ม Open Graph image และ share action ที่ทำงานได้โดยไม่พึ่ง Web Share API อย่างเดียว
- [ ] แสดง pinned games, favorites, recent plays และ interests ตาม privacy setting
- [ ] เพิ่ม QR code โดยสร้างจาก public URL เท่านั้น
- [ ] เพิ่ม report profile, block และ moderation queue ขั้นพื้นฐานก่อนเปิดชุมชน
- [ ] เพิ่ม Terms, Privacy Policy, Community Guidelines และ account deletion flow
- [ ] ตรวจ keyboard navigation, screen reader labels, contrast และ responsive layouts
- [ ] รัน unit, integration, end-to-end, security และ performance smoke tests
- [ ] ตั้งค่า backup, monitoring, alerts และ deployment rollback procedure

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
