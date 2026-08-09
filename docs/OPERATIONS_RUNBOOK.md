# BoardgameTaste Operations Runbook

เอกสารนี้เป็น source of truth สำหรับการเปิด beta, เฝ้าระวัง, กู้คืน และรับมือเหตุขัดข้องของ BoardgameTaste การมี runbook ใน repository ไม่ได้แปลว่าบริการภายนอกถูกตั้งค่าแล้ว รายการที่ระบุว่า **Owner gate** ต้องมีเจ้าของโครงการยืนยันพร้อมหลักฐานก่อน production deploy

## 1. Production owner gates

ห้ามเปิด public production จนกว่าจะครบทุกข้อ:

- [ ] BGG อนุมัติ non-commercial application และออก Application Token
- [ ] กำหนด primary operator และ backup operator อย่างน้อยอย่างละ 1 คน
- [ ] ตั้งอีเมลอุทธรณ์/เหตุฉุกเฉินใน `NEXT_PUBLIC_SUPPORT_EMAIL` และทดสอบรับ-ตอบจริง
- [ ] เปิด daily backup ของ Supabase และเลือกระยะ retention ที่ผ่านการทบทวนด้าน PDPA/กฎหมาย
- [ ] ทำ restore drill ไปยัง project แยกสำเร็จภายในไตรมาสปัจจุบัน
- [ ] เชื่อม uptime, error monitoring และ alert delivery ไปยัง primary + backup operator
- [ ] เก็บ production secrets ใน secret manager ของ platform และทดสอบ rotation
- [ ] ตรวจ Terms, Privacy Notice, retention และ subprocessors กับผู้เชี่ยวชาญที่เหมาะสม
- [ ] ผ่าน release checklist ในหัวข้อ 2 จาก commit เดียวกับที่จะ deploy

Production build มี fail-closed validation: ต้องใช้ Supabase mode, live BGG adapter, BGG token, rate-limit secret, catalog discovery cursor secret, cron secret, health-check secret และ support email

## 2. Release checklist

รันจาก clean checkout ของ commit ที่จะปล่อย โดยไม่ใช้ production credentials ในเครื่อง developer:

```powershell
npm ci
npx supabase start
npx supabase db reset
npx supabase db lint --local --level warning
npx supabase test db
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Performance smoke ถูกแยกจาก E2E ปกติเพื่อไม่วัด development build ให้ build แล้วเปิด `npm run start` ในอีก terminal จากนั้นรัน:

```powershell
$env:RUN_PERFORMANCE_E2E = "1"
npx playwright test tests/e2e/performance.spec.ts --project=mobile
```

CI รัน fixture browser matrix และมี job แยกที่เปิด local Supabase, lint schema, รัน pgTAP, ตรวจ generated types และรัน real Supabase browser journey

ตรวจเพิ่มก่อน promote production:

- `/api/health` ตอบ `200` จาก preview deployment
- protected `/api/health?deep=1` ตอบ `200` และ `dependencies.database.status=ok`
- แยกทดสอบ Create account, Sign in ด้วยบัญชีเดิม, resend โดยใช้เฉพาะอีเมลล่าสุด, ลิงก์หมดอายุ, onboarding, TOTP 2FA, private/public preview, avatar upload, social PNG, export, delete request และ moderator journey บน preview
- ยืนยัน custom SMTP sender, monitored reply/support path, delivery rate และ provider throttle ก่อนเปิด public beta; `NEXT_PUBLIC_SUPPORT_EMAIL` อย่างเดียวไม่ใช่ SMTP configuration
- ตรวจ mobile 320 px, desktop, keyboard-only, 200% zoom และ reduced motion
- automated browser matrix ผ่านบน Chrome, Firefox และ Playwright WebKit; ตรวจซ้ำด้วย Safari จริงบน macOS และ screen reader อย่างน้อยหนึ่งตัวจาก release candidate
- ตรวจ public response ว่าไม่มี email, private note, participant name, broad play location หรือ moderation data
- ตรวจ BGG attribution และยืนยันว่า browser bundle/log ไม่มี `BGG_APPLICATION_TOKEN` หรือ service-role key
- ใช้ migration ใหม่แบบ forward-only; ห้ามแก้ migration ที่เคย apply แล้ว
- บันทึก deployment URL, commit SHA, migration ล่าสุด, ผู้ตรวจ และเวลาปล่อย

## 3. Required environment and secret ownership

| Variable                               | Exposure            | Rotation trigger                                       |
| -------------------------------------- | ------------------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL`                 | Public              | domain/canonical URL เปลี่ยน                           |
| `NEXT_PUBLIC_SUPABASE_URL`             | Public              | project เปลี่ยน                                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public              | project/key rotation                                   |
| `NEXT_PUBLIC_SUPPORT_EMAIL`            | Public              | ช่องทางอุทธรณ์เปลี่ยน                                  |
| `SUPABASE_SERVICE_ROLE_KEY`            | Server only         | สงสัยรั่ว, ผู้ดูแลออก, scheduled rotation              |
| `RATE_LIMIT_SECRET`                    | Server only         | สงสัยรั่วหรือ scheduled rotation                       |
| `CATALOG_DISCOVERY_CURSOR_SECRET`      | Server only         | สงสัยรั่ว, cursor invalidation หรือ scheduled rotation |
| `BGG_APPLICATION_TOKEN`                | Server only         | BGG revoke/rotate หรือสงสัยรั่ว                        |
| `CRON_SECRET`                          | Server only         | สงสัยรั่วหรือ scheduled rotation                       |
| `HEALTHCHECK_SECRET`                   | Server/monitor only | monitor เปลี่ยนหรือสงสัยรั่ว                           |

หลักปฏิบัติ:

1. แยก production, preview และ local secrets
2. ห้ามส่ง secret ผ่าน chat, issue, screenshot, client log หรือ `NEXT_PUBLIC_*`
3. หมุน secret ทีละตัว อัปเดต consumer แล้วตรวจ health ก่อนเพิกถอนค่าก่อนหน้า
4. หลัง rotation ตรวจ auth, cron, rate limit, deep health และ BGG request
5. หากสงสัยรั่ว ให้ rotate ทันที แล้วค้น log จาก request ID โดยไม่คัดลอกข้อมูลส่วนบุคคล

สำหรับ `CATALOG_DISCOVERY_CURSOR_SECRET` ให้สร้างค่าใหม่จาก random bytes อย่างน้อย 32 bytes
(เช่น `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"`)
เก็บเฉพาะใน server-side secret manager/environment และห้ามใส่ `NEXT_PUBLIC_*`, browser bundle,
log หรือ chat การเปลี่ยนค่านี้จะทำให้ cursor เดิมใช้ต่อไม่ได้ตามนโยบาย bounded lifetime

## 4. Health checks, monitoring, and alerts

### Endpoints

- `GET /api/health`: shallow liveness ไม่มี dependency query และไม่มีข้อมูลลับ
- `GET /api/health?deep=1` พร้อม `Authorization: Bearer <HEALTHCHECK_SECRET>`: ตรวจ database connectivity; ไม่ส่ง error detail หรือ secret กลับ client
- `GET /api/cron/bgg-refresh` พร้อม `Authorization: Bearer <CRON_SECRET>`: ทำ BGG refresh, image repair และ account deletion worker
- บน Vercel Hobby งานนี้รันวันละครั้งเวลา `03:00 UTC` (`10:00 Asia/Bangkok`) ตามข้อจำกัดของแพ็กเกจ; ถ้า queue/retry latency ต้องต่ำกว่านี้ ให้ย้าย scheduler หรืออัปเกรดแพ็กเกจก่อนเปลี่ยนกลับเป็นรายชั่วโมง

### Minimum monitors

| Signal               |                   Warning |                  Critical |
| -------------------- | ------------------------: | ------------------------: |
| Shallow uptime       |           fail 2 ครั้งติด |       fail 3 ครั้ง/5 นาที |
| Deep database health |             latency > 1 s |        non-200 2 ครั้งติด |
| HTTP 5xx             |            > 1% / 10 นาที |             > 5% / 5 นาที |
| p75 LCP              |                   > 2.5 s |                     > 4 s |
| BGG 429/5xx          |            > 5% / 15 นาที |           > 20% / 10 นาที |
| Cron                 | ไม่มี success > 2 ชั่วโมง | ไม่มี success > 4 ชั่วโมง |
| Account purge        |                failed > 0 |    ค้างเกิน retention SLA |
| Moderation queue     |      serious > 12 ชั่วโมง |      serious > 24 ชั่วโมง |

Alert ต้องถึง primary และ backup operator พร้อม environment, timestamp, URL/route, request ID และ runbook link ห้ามแนบ request body, email, contact URL, note หรือ moderation snapshot

### Catalog telemetry contract

ระบบเขียน structured log ที่ provider สามารถนำไปสร้าง metric/dashboard ได้โดยตรง:

- success: `catalog.search.completed`, `catalog.game.completed`, `catalog.hot.completed`
- failure: `catalog.search.failed`, `catalog.game.failed`, `catalog.hot.failed`
- full-catalog success/failure: `catalog.discover.completed`, `catalog.discover.failed`
- rollout health: `catalog.rollout.health`; ใช้ protected aggregate snapshot/queue RPC เท่านั้น
- ฟิลด์มาตรฐาน: `timestamp`, `level`, `requestId`, `route`, `durationMs`
- success เพิ่ม `cache` (`miss`, `fresh`, `stale`)
- failure เพิ่ม `code`, `retryable` และ `upstreamStatus` เมื่อทราบค่า เช่น BGG `202`, `429` หรือ HTTP `5xx`
- discovery เพิ่มเฉพาะ `queryLengthBucket`, `resultCountBucket`, `matchMode`, `noResults`, page/cache strategy และ snapshot age; ห้ามเพิ่ม raw query/cursor
- hydration เพิ่ม queue depth/age/status counts, cache-hit/refreshed/stale-fallback counts และ attempt/status category โดยไม่เก็บ BGG ID ใน aggregate dashboard

Protected `GET /api/health?deep=1` ส่ง database latency, boolean catalog rollout flags, active snapshot freshness/rows และ aggregate detail queue health ค่าเหล่านี้ห้ามเพิ่มลง shallow public health response

### Catalog Plan 5 flags และ rollback

- production ต้องตั้ง `CATALOG_DUMP_IMPORT`, `CATALOG_V2_SEARCH`, `CATALOG_LAYOUT_SWITCHER` และ `CATALOG_DEMAND_HYDRATION` เป็น `off` หรือ `on` อย่างชัดเจน
- ปิด dump import ก่อนเสมอ จากนั้นปิด demand hydration/layout/v2 search ตามลำดับเหตุการณ์
- การปิด v2 search ต้องกลับไป `/api/catalog/browse` และ `/api/catalog/search`; ทั้งสอง route มี `Deprecation: true` และ successor link แต่ยังไม่มี `Sunset`
- ห้ามลบ snapshot หรือย้อน migration ระหว่าง flag rollback ดู consumer inventory และ release gates ใน `BGG_CATALOG_PLAN_5_SAFE_ROLLOUT_2026-08-10.md`

ห้ามเพิ่ม raw search query, response body, BGG token, email, private note หรือข้อมูลผู้ใช้ลง telemetry contract นี้ การมี log contract ใน repository ยังไม่ถือว่า P0.2 ผ่านจนกว่าจะเชื่อม provider จริง ส่ง warning/critical test alert ถึง operator ทั้งสองคน และเก็บหลักฐานตาม release candidate เดียวกัน

## 5. Backup and restore

### Policy

- เปิด automated database backup อย่างน้อยวันละครั้ง
- เปิด PITR เมื่อ plan ที่เลือกและความเสี่ยงข้อมูลผู้ใช้รองรับ
- เก็บ Storage (`avatars`) ในขอบเขต backup/restore ที่กำหนด ไม่ถือว่า database backup ครอบคลุมไฟล์
- ทดสอบ restore ก่อน public launch และอย่างน้อยรายไตรมาส
- restore drill ต้องใช้ isolated project และ synthetic accounts; ห้ามเขียนทับ production เพื่อ “ทดสอบ”

### Restore drill

1. บันทึก backup timestamp, production migration version และผู้อนุมัติ
2. สร้าง isolated Supabase project ที่ไม่มี public traffic
3. restore backup ตาม workflow ของ provider
4. apply เฉพาะ compensating migrations ที่อยู่หลัง backup และผ่าน review แล้ว
5. ตรวจ row counts ของ profiles, libraries, plays, reports และ deletion requests โดยไม่ export raw PII ลง log
6. รัน database tests/RLS smoke tests กับ restored project
7. ตรวจ public allowlist, private avatar access, moderator-only audit และ account deletion worker
8. บันทึก RTO/RPO จริง, ความคลาดเคลื่อน และ corrective action
9. ทำลาย drill project และ credentials หลังเก็บหลักฐานที่ไม่ใช่ข้อมูลผู้ใช้

### Production recovery

การ restore production ต้องมีผู้อนุมัติ 2 คนเมื่อทำได้ กำหนด recovery point, ประเมินข้อมูลหลังจุดนั้นที่จะสูญหาย, ปิด writes/maintenance mode, restore, ตรวจ invariants แล้วจึงเปิด traffic ห้ามรัน `supabase db reset` กับ remote production

## 6. Deployment and database rollback

### Web rollback

1. หยุด promote deployment ใหม่
2. rollback/instant rollback ไปยัง deployment ที่ทราบว่าดี
3. ตรวจ shallow + deep health และ critical journeys
4. ถ้า schema ใหม่ไม่ backward compatible ให้ปิด traffic หรือ deploy compatibility fix แทนการ rollback web อย่างเดียว

### Database recovery

- migrations เป็น forward-only หลังถูก apply
- แก้ schema/data ด้วย migration ใหม่ที่ชดเชยและผ่าน local reset + pgTAP
- ห้ามลบ column/table ใน release เดียวกับที่หยุดใช้: deploy แบบ expand → migrate/read compatibility → contract
- migration ที่กระทบข้อมูลต้องระบุ precondition, validation query, batch/lock risk และ recovery path ใน PR/release note
- หาก migration ทำให้ข้อมูลเสีย ให้หยุด writes, เก็บหลักฐาน, ประเมิน PITR/restore เทียบกับ compensating repair แล้วขออนุมัติ

### Auth/legal rolling deployment

1. Apply `202607300002_remove_adult_gate.sql` first. Its trigger accepts both the rollback build's `2026-07-15` consent version and the new build's `2026-07-30` version while recording the exact supplied version.
2. Apply `202607300003_enforce_optional_mfa_aal.sql`. Confirm that an account with no verified factor still works at AAL1, while a synthetic enrolled account is denied by direct PostgREST/RPC at AAL1 and allowed at AAL2.
3. Deploy the application and verify separate sign-in/sign-up, newest-link recovery, onboarding, MFA challenge, avatar upload, and social-card download.
4. Keep both consent versions valid for the documented rollback window. Retire `2026-07-15` only in a later reviewed migration after old deployments and rollback traffic are decommissioned.

## 7. Incident response

ระดับเหตุการณ์:

- **SEV-1:** private data exposure, secret leak, unauthorized moderator action, data loss หรือ site-wide outage
- **SEV-2:** auth/write path เสีย, database degraded, account deletion worker ค้าง หรือ BGG outage ที่ทำให้ core path ใช้ไม่ได้
- **SEV-3:** partial degradation, stale catalog, performance regression หรือ UI defect ที่มี workaround

ลำดับตอบสนอง:

1. Acknowledge และตั้ง incident lead
2. จำกัดผลกระทบ: rollback, disable live adapter/public visibility หรือ rotate secret ตามประเภทเหตุ
3. รักษาหลักฐานที่จำเป็นโดยไม่เพิ่มการกระจาย PII
4. ตรวจ structured logs จาก request/correlation ID และ audit events
5. แจ้ง owner และประเมินหน้าที่แจ้งผู้ใช้/หน่วยงานกับผู้เชี่ยวชาญ
6. กู้บริการและตรวจ privacy/RLS invariants ก่อนเปิด traffic
7. เขียน timeline, root cause, impact, corrective action และ regression test

กรณี BGG ขัดข้อง ให้คง personal library/play reads, ใช้ stale cache ที่อนุญาต, ลด refresh concurrency และอย่าวน retry แบบไม่มี backoff

## 8. Moderation operations

- รายงาน serious safety/personal information: เป้าหมายตอบภายใน 24 ชั่วโมง
- รายงานทั่วไป: เป้าหมายตอบภายใน 3 วันทำการ
- ทุก action ต้องมีเหตุผลภายในและ audit event
- ใช้ remove specific content เมื่อแก้เฉพาะ bio, avatar, broad area หรือ contact links ได้
- ใช้ hide profile สำหรับความเสี่ยงเร่งด่วน และ suspend account สำหรับความเสี่ยงร้ายแรง/ทำผิดซ้ำ
- ผู้ดูแลไม่ควรคัดลอก snapshot ไปยังระบบทั่วไป
- อีเมลอุทธรณ์ต้องมี primary + backup owner และทดสอบอย่างน้อยรายไตรมาส

## 9. Account deletion worker

- คำขอลบซ่อน public profile ทันทีและกำหนด purge ไม่เกิน 30 วัน
- cron claim งานแบบ idempotent; failure ต้องคงสถานะให้ตรวจสอบ/ลองใหม่ได้
- purge ครอบคลุม auth identity, primary database rows และ avatar object
- report/audit ที่จำเป็นอาจคงอยู่แบบตัด user reference ตาม Privacy Notice
- alert เมื่อมี failed purge หรือคำขอเกิน SLA ห้ามแก้โดยลบ audit trail โดยตรง

## 10. Evidence record

บันทึกทุก release/restore/incident อย่างน้อย:

```text
Environment:
Commit SHA:
Deployment URL:
Latest migration:
Operator / reviewer:
Started / completed at (UTC):
Checks and result:
Rollback target:
Known external gates:
Follow-up owner and due date:
```
