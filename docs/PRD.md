# Product Requirements Document (PRD)

## Board Game Player Profile Community

| รายการ | รายละเอียด |
|---|---|
| สถานะเอกสาร | Draft สำหรับกำหนดขอบเขต MVP |
| ประเภทโครงการ | เว็บไซต์ชุมชนแบบ non-commercial |
| กลุ่มเป้าหมายเริ่มต้น | ผู้เล่นบอร์ดเกมในประเทศไทย |
| ขนาดทีมที่สมมติ | Solo developer หรือทีม 2–3 คน |
| ขนาดระบบช่วง MVP | น้อยกว่า 1,000 บัญชีผู้ใช้ |
| วันที่จัดทำ | 11 กรกฎาคม 2026 |
| เจ้าของผลิตภัณฑ์ | ยังไม่ระบุ |

> เอกสารนี้กำหนด “สิ่งที่ต้องสร้างและเหตุผล” สำหรับ MVP ข้อกำหนดทางเทคนิคเชิงลึก เช่น schema, API contract และ deployment plan ควรแยกเป็นเอกสารออกแบบระบบภายหลัง

---

## 1. Executive Summary

Board Game Player Profile Community คือเว็บไซต์ที่ช่วยให้คนรักบอร์ดเกมสร้างตัวตนในฐานะผู้เล่น เก็บรายการเกมที่ชอบ เกมที่สนใจ เกมที่เคยเล่นและประวัติการเล่น ดูสถิติส่วนตัว ค้นหาเกมจากฐานข้อมูลขนาดใหญ่ของ BoardGameGeek (BGG) และค้นพบเกมที่น่าจะเหมาะกับตนผ่านคำแนะนำที่อธิบายเหตุผลได้

ผู้ใช้สามารถเผยแพร่หน้าโปรไฟล์ด้วย URL เฉพาะตัวเพื่อแนะนำรสนิยมและเกมที่อยากเล่นให้เพื่อนหรือคนในชุมชนรู้จัก โดยควบคุมได้ว่าข้อมูลส่วนใดเป็นสาธารณะ ไม่แสดงในระบบค้นหา หรือเป็นส่วนตัว

MVP จะเน้นวงจรคุณค่าหลักดังนี้:

1. สร้างโปรไฟล์และระบุความชอบ
2. ค้นหาเกมและเพิ่มเกมเข้าคลังส่วนตัวอย่างรวดเร็ว
3. บันทึกการเล่นและเห็นสถิติที่มีความหมาย
4. ได้รับคำแนะนำเกมแบบ rule-based/content-based พร้อมเหตุผล
5. แชร์โปรไฟล์เพื่อเริ่มบทสนทนาหรือชวนกันเล่นนอกแพลตฟอร์ม

MVP จะไม่ใช้ AI/LLM และจะไม่นำข้อมูลจาก BGG ไปฝึกโมเดลใด ๆ ระบบคำแนะนำจะคำนวณแบบ deterministic จาก metadata ของเกมและพฤติกรรมที่ผู้ใช้ให้ไว้โดยชัดแจ้ง

---

## 2. Vision และ Product Principles

### 2.1 Vision

ทำให้ผู้เล่นบอร์ดเกมแต่ละคนมี “นามบัตรการเล่น” ที่ดูแลได้ง่าย ช่วยจำประสบการณ์ของตน ค้นพบเกมใหม่ และเชื่อมต่อกับคนที่น่าจะเล่นเกมด้วยกันได้

### 2.2 Value Proposition

- **สำหรับผู้เล่น:** รวมตัวตน ความชอบ คลังเกม ประวัติ และสถิติไว้ในหน้าเดียว
- **สำหรับเพื่อนหรือกลุ่มเล่น:** ดูได้อย่างรวดเร็วว่าเจ้าของโปรไฟล์ชอบเกมแบบใดและกำลังอยากเล่นอะไร
- **สำหรับผู้เริ่มต้น:** ค้นพบเกมจากข้อมูลจริงและคำแนะนำที่อธิบายได้ โดยไม่ต้องเข้าใจศัพท์เฉพาะทั้งหมดตั้งแต่แรก
- **สำหรับชุมชน:** มีรูปแบบโปรไฟล์มาตรฐานที่แชร์ง่ายและเคารพความเป็นส่วนตัว

### 2.3 Product Principles

1. **เร็วต่อการบันทึก:** การเพิ่มเกมหรือบันทึกการเล่นต้องใช้ขั้นตอนน้อย
2. **ผู้ใช้เป็นเจ้าของการเปิดเผย:** ข้อมูลติดต่อ ตำแหน่ง และกิจกรรมจะไม่ถูกเผยแพร่โดยไม่ตั้งใจ
3. **อธิบายได้:** คำแนะนำเกมต้องบอกเหตุผล ไม่ใช้คะแนนลึกลับเพียงอย่างเดียว
4. **แยกแหล่งข้อมูลชัดเจน:** ข้อมูลจาก BGG และข้อมูลที่ผู้ใช้สร้างต้องไม่ปะปนจนทำให้เข้าใจผิด
5. **เคารพ BGG:** ใช้เฉพาะ API ที่ได้รับอนุญาต ลดจำนวน request, cache ฝั่ง server และให้เครดิตตามเงื่อนไข
6. **สร้างเท่าที่ดูแลไหว:** ลดภาระ real-time, moderation และโครงสร้างพื้นฐานให้เหมาะกับทีมเล็ก

---

## 3. Problem Statement

ปัจจุบันข้อมูลของผู้เล่นหนึ่งคนมักกระจายอยู่หลายที่ เช่น รายการเกมในแชต รูปถ่าย session บันทึกส่วนตัว และบัญชี BGG ทำให้เกิดปัญหา:

- จำไม่ได้ว่าเคยเล่นเกมใด เมื่อใด หรือชอบเพราะอะไร
- อธิบายรสนิยมการเล่นให้เพื่อนใหม่เข้าใจได้ยาก
- รายการ “อยากเล่น” ไม่อยู่ในรูปที่แชร์และอัปเดตได้ง่าย
- การเลือกเกมใหม่จากฐานข้อมูลขนาดใหญ่ใช้เวลาและมีข้อมูลมากเกินไป
- คำแนะนำทั่วไปไม่คำนึงถึงจำนวนผู้เล่น เวลา ความซับซ้อน และประวัติของแต่ละคน
- หน้าโปรไฟล์โซเชียลทั่วไปไม่ได้ออกแบบมาเพื่อสื่ออัตลักษณ์ของผู้เล่นบอร์ดเกม

โอกาสของผลิตภัณฑ์คือการเชื่อม “การบันทึก” “การค้นพบ” และ “การแชร์ตัวตน” ให้เป็นวงจรเดียว โดยไม่พยายามแทนที่ BGG หรือสร้างเครือข่ายสังคมขนาดใหญ่ตั้งแต่รุ่นแรก

---

## 4. Target Users, Personas และ Jobs to Be Done

### Persona A — ผู้เล่นหน้าใหม่ที่กำลังสำรวจ

- เล่นมาไม่เกิน 1–2 ปี
- รู้ชื่อเกมบางเกม แต่ยังไม่รู้ category/mechanic ที่ตนชอบ
- ต้องการคำแนะนำที่เข้าใจง่ายและไม่หนักเกินไป

**JTBD:** “เมื่อฉันเพิ่งเริ่มเล่นบอร์ดเกม ฉันอยากเก็บเกมที่ชอบและให้ระบบช่วยสะท้อนรสนิยม เพื่อเลือกเกมถัดไปได้มั่นใจขึ้น”

### Persona B — ผู้เล่นประจำที่ชอบเก็บสถิติ

- เล่นเป็นประจำกับหลายกลุ่ม
- ต้องการบันทึก session, คะแนนส่วนตัว และดูแนวโน้มการเล่น
- มีรายการเกมที่เล่นแล้วและอยากเล่นจำนวนมาก

**JTBD:** “เมื่อฉันเล่นเกมจบ ฉันอยากบันทึก session ได้ภายในไม่กี่วินาที เพื่อกลับมาดูประวัติและสถิติได้โดยไม่รู้สึกว่าเป็นงานเอกสาร”

### Persona C — ผู้จัดกลุ่มหรือคนที่ชวนเพื่อนเล่น

- มักเป็นผู้เลือกเกมและรวมคน
- ต้องการบอกว่าเล่นเกมแบบใด จำนวนคนเท่าไร และสนใจเกมอะไร
- ต้องการลิงก์เดียวส่งใน LINE, Discord หรือ Facebook

**JTBD:** “เมื่อฉันจะชวนคนใหม่มาเล่น ฉันอยากส่งโปรไฟล์เดียวที่อธิบายความชอบและเกมที่อยากเล่น เพื่อหาเกมร่วมกันได้เร็วขึ้น”

### Persona D — ผู้ดูแลชุมชน (Operational Persona)

- เป็นเจ้าของโครงการหรือผู้ดูแลจำนวนน้อย
- ต้องตอบรายงานเนื้อหา ลบ spam และรับมือเหตุขัดข้อง

**JTBD:** “เมื่อมีรายงานหรือพฤติกรรมผิดกติกา ฉันอยากเห็นข้อมูลที่จำเป็นและระงับการเผยแพร่ได้อย่างรวดเร็ว โดยไม่ต้องเข้าถึงข้อมูลส่วนตัวเกินจำเป็น”

---

## 5. Goals และ Non-goals

### 5.1 Goals ของ MVP

1. ผู้ใช้ใหม่สร้างโปรไฟล์ที่แชร์ได้และเพิ่มเกมอย่างน้อย 3 เกมได้ภายใน 10 นาที
2. ผู้ใช้ค้นหาเกมจาก BGG และจัดเข้าคลังส่วนตัวได้โดยไม่ออกจากเว็บไซต์
3. ผู้ใช้บันทึก play session หนึ่งรายการได้ภายใน 60 วินาที
4. ระบบสรุปสถิติพื้นฐานจากกิจกรรมจริงและแสดง recent plays ได้ถูกต้อง
5. ระบบเสนอเกมที่เกี่ยวข้องพร้อมเหตุผลและให้ผู้ใช้ซ่อนคำแนะนำที่ไม่สนใจได้
6. หน้าโปรไฟล์สาธารณะดูดีบนมือถือ แชร์ได้ และไม่เปิดเผยข้อมูลละเอียดอ่อนโดยค่าเริ่มต้น
7. การใช้ข้อมูล BGG เป็นไปตามการอนุมัติและข้อกำหนด non-commercial
8. ระบบมีความเรียบง่ายเพียงพอที่ทีมเล็กจะดูแลผู้ใช้น้อยกว่า 1,000 คนได้

### 5.2 Non-goals ของ MVP

- แชตหรือ direct messaging ภายในเว็บไซต์
- ระบบ follow, feed, reactions หรือ comments
- การสร้างกิจกรรม นัดหมาย โต๊ะเล่น หรือ tournament
- ระบบค้นหาผู้เล่นตามตำแหน่งแบบละเอียดหรือแผนที่
- marketplace, ร้านค้า, affiliate link, โฆษณา, การรับเงิน หรือสมาชิกแบบเสียเงิน
- แอปมือถือ native
- การ sync เขียนข้อมูลกลับไปยัง BGG
- การนำเข้าคลังหรือ plays จากบัญชี BGG โดยอัตโนมัติ
- ระบบจัดการ collection สำหรับซื้อขาย แลกเปลี่ยน หรือยืมเกม
- recommendation ด้วย ML, generative AI หรือ LLM
- การแปล แก้ไข หรือสร้างคำอธิบายใหม่จากข้อมูล BGG
- การพยายามเป็นสารานุกรมหรือคู่แข่งโดยตรงของ BGG

---

## 6. Scope และลำดับความสำคัญ

ใช้ระดับความสำคัญดังนี้:

- **P0:** ต้องมีเพื่อเปิด MVP
- **P1:** ควรมีหากเวลาเพียงพอ แต่ไม่บล็อก pilot
- **P2:** หลังพิสูจน์การใช้งานแล้ว

| Capability | Priority | หมายเหตุ |
|---|---:|---|
| สมัคร/เข้าสู่ระบบ/ออกจากระบบ | P0 | email magic link หรือวิธีที่เทียบเท่า |
| Onboarding และตั้งค่าความชอบ | P0 | ข้ามบางคำถามและกลับมาแก้ได้ |
| โปรไฟล์ public/unlisted/private | P0 | privacy-first |
| ค้นหาและดูรายละเอียดเกมจาก BGG | P0 | ผ่าน backend และ cache |
| คลังเกมและสถานะเกม | P0 | played, favorite, want to play, owned |
| ปักหมุดเกมบนโปรไฟล์ | P0 | จำกัดจำนวนเพื่อให้หน้าอ่านง่าย |
| บันทึก play session | P0 | ฟอร์มสั้นและแก้ไขย้อนหลังได้ |
| Recent plays และสถิติพื้นฐาน | P0 | คำนวณจากข้อมูลผู้ใช้ |
| คำแนะนำแบบ rule/content-based | P0 | มีเหตุผลและ feedback |
| แชร์ลิงก์และ social preview | P0 | ไม่บังคับให้ผู้ชมล็อกอินสำหรับ public/unlisted |
| รายงานโปรไฟล์และ moderation ขั้นพื้นฐาน | P0 | รองรับ spam/abuse |
| ส่งออกและลบบัญชี | P0 | อาจดำเนินการผ่านคำขอในช่วง pilot |
| QR code โปรไฟล์ | P1 | สะดวกสำหรับงานพบปะ |
| filter การค้นหาขั้นสูง | P1 | players, play time, weight, category/mechanic |
| กราฟสถิติรายเดือน | P1 | ไม่จำเป็นต่อวงจรหลัก |
| ค้นหาผู้เล่นหรือ LFG | P2 | ต้องออกแบบ safety/moderation เพิ่ม |

---

## 7. Functional Requirements

### 7.1 Account และ Authentication

**FR-AUTH-01 — สมัครและเข้าสู่ระบบ (P0)**

- ผู้ใช้สมัครด้วยอีเมลและยืนยันการครอบครองอีเมล
- รองรับการเข้าสู่ระบบ ออกจากระบบ และกู้คืนสิทธิ์เข้าถึง
- ห้ามเปิดเผยว่ามีอีเมลใดอยู่ในระบบผ่านข้อความ error
- session ต้องหมดอายุและเพิกถอนได้

**FR-AUTH-02 — อายุและข้อตกลง (P0)**

- ผู้ใช้ต้องยืนยันว่าอายุอย่างน้อย 18 ปีใน MVP
- ต้องยอมรับ Terms of Community และ Privacy Notice ก่อนสร้างบัญชี
- บันทึกเวอร์ชันและเวลาที่ให้ความยินยอม

**FR-AUTH-03 — ลบบัญชีและส่งออกข้อมูล (P0)**

- ผู้ใช้ขอไฟล์ส่งออกข้อมูลที่ตนสร้างในรูป JSON หรือ CSV ได้
- การลบบัญชีต้องซ่อนหน้า public ทันที และลบข้อมูลจากระบบหลักภายใน 30 วัน ยกเว้นข้อมูลที่จำเป็นต้องเก็บเพื่อความปลอดภัยหรือกฎหมาย
- ต้องอธิบายข้อจำกัดของการลบจาก backup และระยะเวลา retention ให้ชัดใน Privacy Notice

### 7.2 Onboarding และ Preferences

**FR-ONB-01 — Onboarding แบบสั้น (P0)**

หลังสมัคร ผู้ใช้ตั้งค่าได้ดังนี้:

- display name และ unique slug
- รูป avatar แบบ optional
- bio สั้น
- ระดับประสบการณ์: beginner/intermediate/experienced หรือไม่ระบุ
- play style: casual/competitive/cooperative/mixed
- จำนวนผู้เล่นที่ชอบ
- ช่วงเวลาเล่นที่สะดวก เช่น ต่ำกว่า 30, 30–60, 60–120, มากกว่า 120 นาที
- ระดับความซับซ้อนที่สบายใจ
- categories/mechanics ที่ชอบ โดยใช้ค่าจาก BGG ที่เก็บในระบบ
- จังหวัดหรือพื้นที่กว้าง ๆ แบบ optional; ไม่รับที่อยู่หรือพิกัดละเอียดใน MVP
- สถานะ “เปิดรับคำชวนเล่น” แบบ opt-in

**FR-ONB-02 — Progressive onboarding (P0)**

- ผู้ใช้ข้าม preference ที่ไม่ทราบได้
- ระบบแนะนำให้เพิ่มเกมที่ชอบหรือสนใจอย่างน้อย 3 เกมเพื่อเพิ่มคุณภาพคำแนะนำ
- ทุกค่าแก้ไขภายหลังได้

### 7.3 Player Profile

**FR-PRO-01 — แก้ไขโปรไฟล์ (P0)**

- ผู้ใช้แก้ display name, slug, bio, avatar, ความชอบ, พื้นที่กว้าง ๆ และลิงก์ติดต่อที่อนุญาตได้
- slug ต้อง unique, case-insensitive, มีรายการคำสงวน และมีข้อความแนะนำเมื่อซ้ำ
- จำกัดความยาวและ sanitize ข้อความ/URL เพื่อป้องกัน XSS, spam และ phishing

**FR-PRO-02 — Visibility (P0)**

โปรไฟล์มี 3 ระดับ:

1. **Public:** ผู้มีลิงก์และ search engine เข้าถึงได้
2. **Unlisted:** ผู้มีลิงก์เข้าถึงได้ แต่ต้องใส่ `noindex`; ไม่ถือว่าเป็นข้อมูลลับ
3. **Private:** เฉพาะเจ้าของที่เข้าสู่ระบบเข้าถึงได้

ค่าเริ่มต้นหลังสมัครคือ **Private** จนผู้ใช้ดู preview และยืนยันเผยแพร่ การเปลี่ยนเป็น Public/Unlisted ต้องเป็นการกระทำโดยชัดแจ้ง

**FR-PRO-03 — เนื้อหาบนหน้าแชร์ (P0)**

หน้า public/unlisted แสดงเฉพาะข้อมูลที่เจ้าของอนุญาต ได้แก่:

- display name, avatar, bio และพื้นที่กว้าง ๆ
- style, player count, play time, category/mechanic ที่ชอบ
- เกมปักหมุด เกมโปรด เกมที่อยากเล่น และ recent plays
- สถิติย่อ เช่น จำนวน session และเกมไม่ซ้ำ
- สถานะเปิดรับคำชวนและช่องทางติดต่อแบบ opt-in
- เครดิตและลิงก์กลับ BGG สำหรับข้อมูลเกม

**FR-PRO-04 — Pin และจัดลำดับเกม (P0)**

- เจ้าของปักหมุดเกมบนโปรไฟล์ได้ไม่เกิน 6 เกม
- ลากหรือกำหนดลำดับได้ หรืออย่างน้อยเลือกอันดับแบบง่าย
- เอาเกมออกจากคลังแล้วต้องถูกถอดจาก pinned list ด้วย

**FR-PRO-05 — Shareability (P0)**

- มีปุ่ม copy link และใช้ Web Share API เมื่ออุปกรณ์รองรับ
- public/unlisted profile มี Open Graph metadata ที่ไม่รวมข้อมูล private
- preview ต้องใช้ fallback image ที่โครงการเป็นเจ้าของ หากไม่มี avatar ที่อนุญาต
- เมื่อเปลี่ยนเป็น Private ลิงก์เดิมต้องไม่เผยเนื้อหาเดิม

### 7.4 Game Discovery และ BGG Integration

**FR-GAME-01 — ค้นหาเกม (P0)**

- ค้นหาด้วยชื่อเกมหรือชื่อทางเลือกอย่างน้อย 2 ตัวอักษร
- แสดงชื่อ ปีที่ออก thumbnail และชนิด board game/expansion เพื่อช่วยแยกรายการซ้ำ
- แสดง loading, empty, API unavailable และ retry state ที่เข้าใจง่าย
- ผลลัพธ์ที่มีใน cache ต้องแสดงก่อน และ refresh ข้อมูลที่หมดอายุโดยไม่บล็อกเมื่อทำได้

**FR-GAME-02 — รายละเอียดเกม (P0)**

- แสดงข้อมูลที่ BGG API ให้และจำเป็นต่อการตัดสินใจ ได้แก่ ชื่อ ภาพ ปี จำนวนผู้เล่น เวลา อายุขั้นต่ำ weight, categories, mechanics, rating และคำอธิบาย (ถ้ามี)
- แสดงข้อมูลต้นทางโดยไม่ให้ผู้ใช้แก้ไข และระบุ “ข้อมูลจาก BoardGameGeek”
- มีลิงก์ไปหน้ารายการนั้นบน BGG
- แยก personal rating/status/notes ออกจาก BGG rating และ metadata ด้วย label ชัดเจน

**FR-GAME-03 — Filter (P1)**

- กรองตามจำนวนผู้เล่น เวลาเล่น weight, category/mechanic และชนิดเกม
- filter ต้องทำงานบนชุดข้อมูลที่ระบบมี โดยไม่แสดงนัยว่าเป็นการค้นหาฐานข้อมูล BGG ทั้งหมดหากไม่ใช่

**FR-GAME-04 — Cache และ fallback ที่ผู้ใช้รับรู้ได้ (P0)**

- เมื่อ BGG ช้าหรือใช้งานไม่ได้ ผู้ใช้ยังเห็นเกมที่เคย cache และข้อมูลส่วนตัวได้
- แสดงสถานะ “ข้อมูลเกมอาจยังไม่อัปเดต” เมื่อใช้ cache เก่า
- ไม่ลบรายการในคลังของผู้ใช้เพียงเพราะดึง BGG ไม่สำเร็จ

### 7.5 Personal Game Library

**FR-LIB-01 — สถานะเกม (P0)**

หนึ่งเกมมีสถานะได้หลายค่า:

- Played
- Favorite
- Want to play
- Owned

นอกจากนี้มี “Not interested/ซ่อนจากคำแนะนำ” ซึ่งไม่จำเป็นต้องแสดงบน public profile

**FR-LIB-02 — ข้อมูลส่วนตัวของเกม (P0)**

- ให้ personal rating 1–10 แบบ optional
- เขียน note ส่วนตัวแบบ optional และ private โดยค่าเริ่มต้น
- แสดงวันที่เพิ่มและเวลาที่แก้ไขล่าสุด
- การ toggle สถานะต้องตอบสนองทันทีและป้องกันการสร้างข้อมูลซ้ำ

**FR-LIB-03 — ดูและจัดการคลัง (P0)**

- ดูรายการทั้งหมดและกรองตาม status
- sort อย่างน้อยตามเพิ่มล่าสุด เล่นล่าสุด ชื่อ และ personal rating
- เปิด game detail หรือบันทึก session จากรายการได้

### 7.6 Play Sessions

**FR-PLAY-01 — บันทึก session (P0)**

ข้อมูลขั้นต่ำ:

- เกม (required)
- วันที่เล่น (required; default เป็นวันนี้)
- จำนวนผู้เล่น (optional)
- ระยะเวลาจริงเป็นนาที (optional)
- สถานที่แบบข้อความกว้าง ๆ (optional และ private โดยค่าเริ่มต้น)
- คะแนน/ผลลัพธ์และผู้ชนะ (optional)
- ความรู้สึกหรือ note (optional และ private โดยค่าเริ่มต้น)
- รายชื่อผู้เล่นร่วมแบบข้อความหรือ nickname (optional; ไม่สร้างบัญชี/แท็กผู้อื่นใน MVP)

**FR-PLAY-02 — Validation และแก้ไข (P0)**

- ห้ามวันที่อนาคต ยกเว้นอนุญาตเป็น planned play ซึ่งไม่อยู่ใน MVP
- duration และ player count ต้องอยู่ในช่วงสมเหตุผลที่กำหนด
- ผู้ใช้แก้ไขหรือลบ session ของตนได้
- เมื่อบันทึก session เกมนั้นต้องได้สถานะ Played โดยอัตโนมัติ

**FR-PLAY-03 — Recent plays (P0)**

- dashboard แสดงรายการล่าสุดตามวันที่เล่น
- public profile แสดงเฉพาะข้อมูล session ที่เจ้าของอนุญาต โดยค่าเริ่มต้นแสดงเฉพาะเกมและวันที่แบบไม่ระบุสถานที่/ผู้ร่วมเล่น/note
- session ที่ลบหรือเปลี่ยน private ต้องหายจาก public view และ social preview

### 7.7 Statistics

**FR-STAT-01 — สถิติพื้นฐาน (P0)**

- จำนวน session ทั้งหมด
- จำนวนเกมไม่ซ้ำที่เคยเล่น
- เวลารวมจาก session ที่มี duration โดยระบุว่าคำนวณจากรายการที่กรอกเวลาเท่านั้น
- เกมที่เล่นบ่อยที่สุด
- categories/mechanics ที่พบมากในเกมที่เล่น
- recent activity ตามเดือนอย่างน้อย 6 เดือน (P1 สำหรับกราฟ; P0 สำหรับตัวเลขรวม)

**FR-STAT-02 — ความถูกต้องและคำอธิบาย (P0)**

- สถิติต้องเปลี่ยนตามการเพิ่ม แก้ไข หรือลบ session
- ระบุวิธีนับเมื่อข้อมูลไม่ครบ เช่น session ที่ไม่มี duration ไม่นับในเวลารวม
- BGG rating ต้องไม่ถูกนำไปแสดงเป็น personal rating หรือกลับกัน

### 7.8 Recommendation

**FR-REC-01 — Candidate selection (P0)**

- สร้าง candidate จากเกมที่ระบบมี metadata เพียงพอ
- ใช้สัญญาณจาก Favorite, Want to play, personal rating, categories/mechanics, player count, play time และ weight preference
- ลดอันดับหรือตัดเกมที่ Not interested
- ไม่แนะนำ expansion โดยไม่มี base game โดยไม่อธิบายความสัมพันธ์
- สามารถเลือก “แนะนำเกมใหม่ที่ยังไม่เคยเล่น” หรือยอมรวมเกม Played ได้ในอนาคต; MVP default เป็นเกมที่ยังไม่เคยเล่น

**FR-REC-02 — Scoring แบบอธิบายได้ (P0)**

- เป็น rule-based/content-based และกำหนด version ของสูตร
- ตัวอย่างองค์ประกอบคะแนน: mechanic match, category match, player-count fit, duration fit, weight fit, community/BGG quality signal และ popularity floor
- ห้ามใช้ข้อมูล BGG เพื่อ train AI/LLM
- ต้องมี fallback “เกมกำลังนิยม/เกมที่เข้ากับ preference ทั่วไป” เมื่อข้อมูลผู้ใช้น้อย พร้อมบอกว่าคำแนะนำยังไม่เฉพาะบุคคล

**FR-REC-03 — Explanation และ feedback (P0)**

- การ์ดแต่ละใบแสดงเหตุผล 1–3 ข้อ เช่น “ตรงกับ worker placement และเล่นได้ดีที่ 4 คน”
- ผู้ใช้เพิ่มเกมเป็น Want to play/Favorite หรือกด Not interested ได้จากการ์ด
- เก็บ feedback เพื่อปรับคะแนนครั้งถัดไปโดยไม่ใช้เพื่อฝึกโมเดล AI
- ไม่กล่าวอ้างว่าผู้ใช้ “จะชอบแน่นอน”

### 7.9 Moderation และ Administration

**FR-MOD-01 — รายงานเนื้อหา (P0)**

- ผู้ชมรายงาน public/unlisted profile ได้โดยเลือกเหตุผล: harassment/hate, explicit content, impersonation, personal information, spam/phishing, copyright หรืออื่น ๆ
- ป้องกัน report spam ด้วย rate limit และ CAPTCHA/risk check ตามความเหมาะสม
- ผู้รายงานได้รับหมายเลขอ้างอิงโดยไม่เปิดเผยตัวตนผู้ดูแล

**FR-MOD-02 — เครื่องมือผู้ดูแลขั้นต่ำ (P0)**

- ผู้ดูแลที่ได้รับสิทธิ์เท่านั้นดู queue, เหตุผล, URL, timestamp และ snapshot ของเนื้อหาที่ถูกรายงานได้
- การดำเนินการ: dismiss, hide profile, remove specific user content, suspend account และบันทึกเหตุผล
- ทุกการดำเนินการมี audit log
- ไม่แสดง token, password, private notes หรือข้อมูลที่ไม่จำเป็นต่อการพิจารณา

**FR-MOD-03 — การอุทธรณ์และเหตุฉุกเฉิน (P0)**

- มีช่องทางติดต่อเพื่ออุทธรณ์
- ผู้ดูแลซ่อนโปรไฟล์ชั่วคราวได้ทันทีเมื่อมีความเสี่ยงต่อความปลอดภัยหรือข้อมูลส่วนบุคคล
- กำหนดเป้าหมายตอบรายงานร้ายแรงภายใน 24 ชั่วโมง และรายงานทั่วไปภายใน 3 วันทำการสำหรับช่วง pilot

---

## 8. Core User Stories และ Acceptance Criteria

### US-01 — สมัครและเริ่มใช้งาน

**ในฐานะ** ผู้ใช้ใหม่ **ฉันต้องการ** สมัครและตั้งค่าโปรไฟล์แบบสั้น **เพื่อให้** เริ่มเก็บเกมได้ทันที

**Acceptance Criteria**

- Given ผู้ใช้ยังไม่มีบัญชี, when กรอกอีเมลที่ถูกต้องและยืนยันลิงก์, then ระบบสร้างบัญชีและพาเข้าสู่ onboarding
- Given ผู้ใช้ยังกรอก preference ไม่ครบ, when กดข้าม, then สามารถเข้าหน้าหลักได้และกลับมาแก้ไขภายหลัง
- Given slug ถูกใช้งานแล้ว, when บันทึก, then ระบบไม่ยอมรับและเสนอทางเลือกโดยไม่ทำข้อมูลอื่นหาย
- Given โปรไฟล์ยังไม่เคยเผยแพร่, then visibility เริ่มต้นเป็น Private

### US-02 — ค้นหาเกม

**ในฐานะ** ผู้เล่น **ฉันต้องการ** ค้นหาเกมด้วยชื่อ **เพื่อให้** เพิ่มเกมที่ถูกต้องเข้าคลัง

**Acceptance Criteria**

- Given พิมพ์ชื่ออย่างน้อย 2 ตัวอักษร, when หยุดพิมพ์, then แสดงผลลัพธ์ที่สัมพันธ์พร้อมชื่อ ปี ภาพ และชนิดเกม
- Given ชื่อเดียวกันมีหลาย edition/expansion, then ข้อมูลที่แสดงต้องช่วยแยกรายการได้
- Given BGG unavailable แต่มี cache, then แสดง cache พร้อมคำเตือนเรื่องความสดของข้อมูล
- Given ไม่มีผลลัพธ์, then แสดง empty state และวิธีลองค้นหาใหม่ ไม่แสดงหน้า error เปล่า

### US-03 — เพิ่มและจัดสถานะเกม

**ในฐานะ** ผู้เล่น **ฉันต้องการ** เพิ่มสถานะหลายแบบให้เกม **เพื่อให้** คลังสะท้อนความสัมพันธ์จริงของฉันกับเกมนั้น

**Acceptance Criteria**

- Given เปิด game card/detail, when toggle Favorite หรือ Want to play, then สถานะบันทึกโดยไม่สร้าง record ซ้ำ
- Given บันทึกสำเร็จ, then UI สะท้อนสถานะใหม่และยังถูกต้องหลัง refresh
- Given เอาสถานะสุดท้ายออก, then ระบบถามหรือจัดการอย่างชัดเจนว่าจะคง personal note/rating ไว้หรือไม่
- Given เกมถูกปักหมุด, when ลบเกมออกจากคลังทั้งหมด, then เกมถูกถอดจาก pinned profile

### US-04 — บันทึกการเล่นอย่างรวดเร็ว

**ในฐานะ** ผู้เล่นประจำ **ฉันต้องการ** บันทึก session หลังเล่นจบ **เพื่อให้** ประวัติและสถิติอัปเดต

**Acceptance Criteria**

- Given เลือกเกมและวันที่แล้ว, when กดบันทึก, then session ถูกสร้างแม้ field optional ว่าง
- Given session ใหม่ของเกมที่ยังไม่เป็น Played, then ระบบเพิ่ม Played อัตโนมัติ
- Given กรอกวันที่อนาคตหรือค่าติดลบ, then ระบบบล็อกและบอกวิธีแก้ที่ field นั้น
- Given แก้ไขหรือลบ session, then recent plays และสถิติเปลี่ยนตามภายในเวลาที่กำหนด

### US-05 — ดูสถิติของตน

**ในฐานะ** ผู้เล่น **ฉันต้องการ** ดูสถิติสรุป **เพื่อให้** เข้าใจพฤติกรรมการเล่นของตน

**Acceptance Criteria**

- Given มีอย่างน้อยหนึ่ง session, then dashboard แสดงจำนวน session และเกมไม่ซ้ำถูกต้อง
- Given บาง session ไม่มี duration, then เวลารวมคำนวณเฉพาะรายการที่มีค่าและมีคำอธิบาย
- Given ยังไม่มี session, then แสดง empty state พร้อม CTA บันทึกครั้งแรก

### US-06 — รับคำแนะนำเกม

**ในฐานะ** ผู้เล่น **ฉันต้องการ** เห็นเกมที่น่าจะเหมาะกับฉันพร้อมเหตุผล **เพื่อให้** ตัดสินใจเพิ่มเข้ารายการอยากเล่นได้

**Acceptance Criteria**

- Given มีเกมโปรด/preference เพียงพอ, when เปิดหน้า recommendations, then แสดงรายการเรียงตามสูตรที่ versioned
- Given การ์ดคำแนะนำหนึ่งใบ, then มีเหตุผลอย่างน้อยหนึ่งข้อที่อิงกับข้อมูลจริงของผู้ใช้/เกม
- Given ผู้ใช้กด Not interested, then เกมนั้นหายจากรายการและไม่กลับมาในรอบถัดไป เว้นแต่ผู้ใช้ยกเลิก feedback
- Given ข้อมูลยังไม่พอ, then ระบบแจ้งว่าเป็นคำแนะนำทั่วไปและชวนเพิ่มเกมอย่างน้อย 3 เกม

### US-07 — เผยแพร่และแชร์โปรไฟล์

**ในฐานะ** ผู้จัดกลุ่ม **ฉันต้องการ** แชร์โปรไฟล์ **เพื่อให้** คนอื่นเห็นเกมที่ฉันชอบและอยากเล่น

**Acceptance Criteria**

- Given เจ้าของเลือก Public/Unlisted และยืนยัน preview, when ผู้ชมเปิด URL, then ดูข้อมูลที่อนุญาตได้โดยไม่ต้องล็อกอิน
- Given ช่องทางติดต่อไม่ได้ opt-in, then ต้องไม่ปรากฏใน HTML, metadata หรือ API response สาธารณะ
- Given เจ้าของเปลี่ยนเป็น Private, then URL สาธารณะไม่แสดงข้อมูลเดิมและไม่ควรถูก cache แบบ public ต่อ
- Given กด share บนอุปกรณ์ที่รองรับ, then เปิด native share sheet; ถ้าไม่รองรับต้อง copy URL ได้

### US-08 — ควบคุมข้อมูลส่วนตัว

**ในฐานะ** ผู้ใช้ **ฉันต้องการ** เลือกว่าข้อมูลใดถูกเผยแพร่ **เพื่อให้** แชร์โปรไฟล์ได้โดยไม่เสี่ยงเกินจำเป็น

**Acceptance Criteria**

- Given บันทึก session ใหม่, then สถานที่ รายชื่อผู้ร่วมเล่น ผลคะแนน และ note เป็น private โดยค่าเริ่มต้น
- Given เลือก Unlisted, then หน้าใส่ `noindex` และมีข้อความอธิบายว่าผู้มีลิงก์ยังดูได้
- Given ขอส่งออกข้อมูล, then ได้รับไฟล์หรือสถานะคำขอในกรอบเวลาที่ Privacy Notice ระบุ
- Given ยืนยันลบบัญชี, then public profile ถูกซ่อนทันทีและผู้ใช้ได้รับคำยืนยันขั้นตอนถัดไป

### US-09 — รายงานโปรไฟล์ไม่เหมาะสม

**ในฐานะ** ผู้ชม **ฉันต้องการ** รายงานเนื้อหาที่เป็นอันตราย **เพื่อให้** ชุมชนปลอดภัย

**Acceptance Criteria**

- Given อยู่หน้า public/unlisted profile, when กด Report และเลือกเหตุผล, then ส่งรายงานได้โดยไม่ต้องเปิดเผยข้อมูลผู้รายงานต่อเจ้าของโปรไฟล์
- Given ส่งสำเร็จ, then แสดงหมายเลขอ้างอิงและไม่ให้ส่งซ้ำถี่เกิน rate limit
- Given ผู้ดูแล hide profile, then หน้า public ไม่แสดง user-generated content แต่เก็บ audit trail สำหรับการทบทวน

### US-10 — ใช้งานระหว่าง BGG ขัดข้อง

**ในฐานะ** ผู้ใช้เดิม **ฉันต้องการ** เข้าถึงคลังและประวัติของฉันแม้ BGG ช้า **เพื่อให้** ข้อมูลส่วนตัวไม่ผูกกับ uptime ของผู้ให้บริการภายนอกทั้งหมด

**Acceptance Criteria**

- Given BGG timeout, when เปิดคลัง, then รายการที่เคยบันทึกยังโหลดได้จากฐานข้อมูลของระบบ
- Given game metadata มี cache, then แสดงข้อมูล cache พร้อมสถานะ freshness
- Given game detail ยังไม่เคย cache, then แสดง error ที่ retry ได้โดยไม่ทำให้ทั้งหน้า dashboard ล้ม

---

## 9. Information Architecture ระดับผลิตภัณฑ์

เส้นทางหน้าหลักที่คาดหวัง:

- `/` — landing page และคำอธิบาย non-commercial
- `/sign-in`, `/sign-up` — authentication
- `/onboarding` — ตั้งค่าโปรไฟล์และ preference
- `/dashboard` — recent plays, quick actions, summary
- `/games` — search/discovery
- `/games/{bggId}` — game detail และสถานะส่วนตัว
- `/library` — personal game library
- `/plays/new`, `/plays/{id}/edit` — session form
- `/recommendations` — รายการแนะนำและ feedback
- `/settings/profile` — profile editor
- `/settings/privacy` — visibility, public fields, export/delete
- `/u/{slug}` — public/unlisted player profile
- `/report` หรือ report modal — ส่งรายงาน
- `/admin/reports` — moderation queue เฉพาะผู้มีสิทธิ์

Navigation บนมือถือควรให้เข้าถึง Search, Library, Log Play และ Profile ได้ภายในหนึ่งหรือสอง tap

---

## 10. Data Ownership และ Privacy Requirements

### 10.1 การแบ่งประเภทข้อมูล

| ประเภท | ตัวอย่าง | เจ้าของ/แหล่งข้อมูล | ค่าเริ่มต้น |
|---|---|---|---|
| Account data | อีเมล, auth identifiers | ผู้ใช้/ระบบ | Private |
| Profile data | display name, bio, avatar | ผู้ใช้ | Private จนเผยแพร่ |
| Contact data | LINE/Discord/social URL | ผู้ใช้ | Private, opt-in เท่านั้น |
| Coarse location | จังหวัด/พื้นที่กว้าง ๆ | ผู้ใช้ | Private, opt-in เท่านั้น |
| Activity data | session, result, notes | ผู้ใช้ | Private; เปิดบางส่วนได้ |
| Game metadata | ชื่อ ภาพ rating, mechanic | BGG | แสดงพร้อม attribution |
| Derived data | สถิติและ recommendation score | ระบบคำนวณ | Private เว้นแต่กำหนดให้แชร์ |
| Safety data | reports, moderation audit | ระบบ | Restricted to moderators |

### 10.2 Privacy Rules

- เก็บข้อมูลเท่าที่จำเป็นต่อฟีเจอร์ (data minimization)
- ห้ามเก็บที่อยู่จริง พิกัด GPS เบอร์โทร หรือวันเกิดใน MVP
- ช่องทางติดต่อภายนอกเป็น optional และมีคำเตือนว่าการเผยแพร่ทำให้บุคคลทั่วไปติดต่อได้
- รายชื่อผู้ร่วมเล่นเป็น free text/private; ห้ามทำให้ดูเหมือนบุคคลนั้นยินยอมมี public profile
- API ทุก endpoint ต้อง enforce authorization ฝั่ง server ไม่พึ่งการซ่อนปุ่มใน UI
- Public response ต้องใช้ allowlist ของ field; ห้าม serialize object ผู้ใช้ทั้งหมดแล้วค่อยซ่อนฝั่ง client
- Public และ private cache keys ต้องแยกกัน; เมื่อถอนการเผยแพร่ต้อง purge public cache
- เก็บ secret และ BGG token ใน secret manager/environment ฝั่ง server และห้ามส่งไป browser/log
- analytics ต้องหลีกเลี่ยง PII, full contact URL, private notes และ raw moderation content
- ระบุ retention, export, deletion, cookie และ subprocessors ใน Privacy Notice
- ทำ incident response ขั้นพื้นฐาน: ตรวจจับ จำกัดผลกระทบ แจ้งเจ้าของโครงการ และประเมินการแจ้งผู้ใช้/หน่วยงานตามกฎหมายที่ใช้บังคับ

> โครงการควรตรวจข้อกำหนด PDPA และกฎหมายที่เกี่ยวข้องกับผู้เชี่ยวชาญก่อนเปิดสาธารณะ เอกสารนี้ไม่ใช่คำปรึกษาทางกฎหมาย

---

## 11. Community Safety และ Moderation Policy

### 11.1 เนื้อหาที่ห้าม

- การคุกคาม ข่มขู่ hate speech หรือเลือกปฏิบัติ
- เนื้อหาทางเพศโจ่งแจ้งหรือรุนแรงไม่เหมาะสม
- doxxing หรือเผยแพร่ข้อมูลส่วนตัวของผู้อื่น
- การปลอมตัว หลอกลวง phishing หรือ spam
- เนื้อหาผิดกฎหมายหรือละเมิดทรัพย์สินทางปัญญา
- การใช้โปรไฟล์เพื่อขายสินค้า โฆษณา รับชำระเงิน หรือกิจกรรมเชิงพาณิชย์ที่ขัดขอบเขตโครงการ/BGG

### 11.2 Enforcement Ladder

1. เตือนและขอแก้ไขสำหรับกรณีเล็กน้อย
2. ซ่อนเนื้อหาหรือโปรไฟล์ชั่วคราว
3. ระงับบัญชีแบบมีกำหนด
4. ปิดบัญชีถาวรสำหรับความเสี่ยงร้ายแรงหรือทำผิดซ้ำ
5. เก็บหลักฐาน/ประสานหน่วยงานที่เกี่ยวข้องเมื่อมีหน้าที่ตามกฎหมายหรืออันตรายเร่งด่วน

ทีมเล็กควรลดพื้นผิว moderation ด้วยการไม่เปิด comments, messaging และการอัปโหลดรูป session ใน MVP รูป avatar ควรมีข้อจำกัดชนิด/ขนาดไฟล์ การสแกนพื้นฐาน และปุ่ม report

---

## 12. BGG API, Licensing และ Attribution Constraints

ตรวจสอบแหล่งข้อมูลทางการล่าสุด ณ วันที่จัดทำเอกสาร:

- [Using the XML API](https://boardgamegeek.com/using_the_xml_api) (หน้าอ้างอิงระบุ version date 2025-07-02)
- [BGG XML API2](https://boardgamegeek.com/wiki/page/BGG_XML_API2)
- [XML API Terms of Use](https://boardgamegeek.com/wiki/page/XML_API_Terms_of_Use)
- [BGG XML API Commercial Use](https://boardgamegeek.com/wiki/page/BGG_XML_API_Commercial_Use)

ข้อกำหนดที่ถือเป็น release blocker:

1. **ลงทะเบียนและรออนุมัติ:** ต้องลงทะเบียน application แบบ non-commercial กับ BGG ก่อนใช้งานจริง การอนุมัติอาจใช้เวลาหนึ่งสัปดาห์หรือมากกว่า
2. **Application Token:** ส่ง `Authorization: Bearer <token>` ผ่าน HTTPS ไปยัง `boardgamegeek.com` โดยไม่มี `www`; token อยู่ฝั่ง server เท่านั้น
3. **Server-side access:** browser ไม่เรียก BGG โดยตรง การค้นหาและรายละเอียดทั้งหมดผ่าน backend เพื่อปกป้อง token และควบคุม traffic
4. **Cache และลด request:** cache response/normalized metadata, deduplicate concurrent request และตั้ง timeout/retry/backoff เพื่อลดภาระต่อ BGG
5. **Rate limit แบบปรับได้:** BGG ยังไม่กำหนดตัวเลข usage limit ตายตัวในหน้าคำแนะนำ จึงต้อง monitor usage page และปรับ concurrency/TTL ได้โดยไม่ deploy ใหม่
6. **Attribution:** public-facing pages ที่ใช้ข้อมูล BGG ต้องแสดงชื่อ BoardGameGeek เป็นแหล่งข้อมูลและโลโก้ “Powered by BGG” ที่อ่านได้ พร้อมลิงก์กลับ BGG
7. **ไม่แก้ไขข้อมูลต้นทาง:** ไม่เปิดให้แก้ BGG metadata และไม่แปล/เขียนทับต้นฉบับ ค่าที่ระบบคำนวณเองต้องติด label ว่าเป็นข้อมูลของแพลตฟอร์ม
8. **Strictly non-commercial:** ห้ามโฆษณา ค่าสมาชิก สิทธิพิเศษแลกเงิน การขายสินค้า affiliate หรือการระดมเงิน/บริจาคโดยไม่ประเมิน license ใหม่ เนื่องจากเอกสาร BGG ระบุว่าการรับบริจาคก็ต้องใช้ commercial license แม้อาจไม่มีค่าธรรมเนียม
9. **No AI/LLM training:** ห้ามใช้ข้อมูล XML API หรือข้อมูลบน BGG เพื่อ train AI/LLM โดยเด็ดขาด MVP ไม่ทำ ML training ใด ๆ
10. **เฉพาะ endpoint ที่อนุญาต:** ใช้ XML API/XML API2 หรือ data dump ที่ได้รับสิทธิ์เท่านั้น ห้าม scrape หน้าเว็บหรือใช้ private API ที่ไม่ได้รับอนุญาต
11. **Collection HTTP 202:** หากเพิ่ม import collection ในอนาคต ต้องรองรับสถานะ `202 Accepted` ด้วย delayed retry; ฟีเจอร์นี้ไม่อยู่ใน MVP
12. **API เปลี่ยน/ถอนสิทธิ์ได้:** adapter ต้องแยกจาก domain model, มี contract tests และ fallback เพราะ BGG เปลี่ยน API/policy หรือถอน license ได้
13. **XML security:** parser ต้องปิด external entity/DTD, จำกัดขนาด response และป้องกัน malformed XML
14. **รูปภาพ:** แสดงรูปที่ได้ผ่าน API โดยไม่ดัดแปลงเนื้อหา ให้เครดิต BGG และทบทวนวิธี cache/proxy กับเงื่อนไขล่าสุดก่อน production
15. **Policy review:** ตรวจหน้า terms ก่อนทุก public release และอย่างน้อยทุก 90 วัน พร้อมบันทึกวันที่/ผู้ตรวจ

หากอนาคตโครงการจะหารายได้ สนับสนุนธุรกิจ หรือรับบริจาค ต้องหยุดเปิดฟีเจอร์นั้น ติดต่อ BGG และได้รับ commercial license/authorization ที่เหมาะสมก่อน

---

## 13. Non-functional Requirements

### Performance

- หน้า dashboard/library ที่ใช้ข้อมูลในระบบ: p75 LCP ไม่เกิน 2.5 วินาทีบน mobile 4G ระดับกลาง
- การ toggle สถานะเกม: feedback ใน UI ภายใน 200 ms และยืนยันผล server โดยทั่วไปไม่เกิน 2 วินาที
- cached game search: p95 server response ไม่เกิน 1.5 วินาที
- uncached BGG request: timeout ที่กำหนดได้; หน้า UI ต้องไม่ค้างโดยไม่มีสถานะ progress/retry
- paginate/infinite load; ห้ามส่งคลังหรือประวัติทั้งหมดโดยไม่จำกัด

### Reliability

- เป้าหมาย uptime ของระบบ 99% ต่อเดือนในช่วง pilot โดยแยก incident จาก BGG outage
- core personal data ต้องอ่านได้แม้ BGG unavailable
- database backup อย่างน้อยรายวัน ทดสอบ restore ก่อน public launch และอย่างน้อยรายไตรมาส
- operation ที่ retry ต้อง idempotent เพื่อไม่สร้าง session/library record ซ้ำ

### Security

- ใช้ HTTPS ทุกหน้า, secure/httpOnly/sameSite cookie ตามรูปแบบ auth
- ป้องกัน CSRF, XSS, injection, SSRF และ broken access control
- rate limit สำหรับ auth, search proxy, profile view ที่ผิดปกติ, report และ mutation endpoint
- validate และ normalize URL/contact field; ไม่ render user HTML
- least privilege สำหรับ database, storage และ moderator
- dependency/secret scan และทดสอบ authorization ก่อน release
- ห้าม log email แบบเต็ม, auth token, BGG token, private note หรือ contact data

### Accessibility และ Responsive Design

- เป้าหมาย WCAG 2.1 AA สำหรับ user journey หลัก
- ใช้งานด้วย keyboard, focus state ชัด, label/form error ที่ screen reader อ่านได้
- contrast เพียงพอและไม่ใช้สีเป็นสัญญาณเดียว
- responsive ตั้งแต่หน้าจอ 320 px และรองรับ touch target ที่เหมาะสม
- alt text สำหรับภาพ UI; ภาพเกมใช้ชื่อเกมเป็นข้อความทดแทนที่เป็นกลาง

### Compatibility และ Localization

- รองรับ browser รุ่นปัจจุบันสองรุ่นล่าสุดของ Chrome, Safari, Edge และ Firefox
- Public UI เป็นภาษาอังกฤษเท่านั้น; ชื่อและข้อความต้นทางจาก BGG แสดงตามที่ได้รับโดยไม่อ้างว่าแปลแล้ว
- รองรับ Unicode ใน display name/bio แต่ slug ใช้ชุดอักขระที่ระบบกำหนดชัดเจน
- เก็บเวลาเป็น UTC และแสดงตาม timezone ผู้ใช้; default `Asia/Bangkok`

### Observability

- structured logs พร้อม request/correlation ID โดยไม่ใส่ PII
- error monitoring, uptime check และ alert เมื่อ BGG failure rate สูง
- dashboard ติดตาม BGG request count, cache hit rate, latency, 202/429/5xx และ token authorization failure
- audit log สำหรับการเปลี่ยน privacy, account deletion และ moderation action

---

## 14. Recommendation Logic — MVP Baseline

สูตรจริงควรทดลองกับชุดข้อมูลตัวอย่างและบันทึกเป็น version เช่น `content_v1` แนวทางเริ่มต้น:

| Signal | ตัวอย่างน้ำหนักเริ่มต้น | หมายเหตุ |
|---|---:|---|
| Favorite mechanics overlap | +3 ต่อ match | จำกัดคะแนนสูงสุด |
| Favorite categories overlap | +2 ต่อ match | จำกัดคะแนนสูงสุด |
| Preferred player count fit | +3 | ใช้ช่วง min/max และ best count ถ้ามี |
| Preferred duration fit | +2 | ลดตามระยะห่าง |
| Preferred weight fit | +2 | ไม่ตีความ weight เป็นคุณภาพ |
| Similarity กับเกม personal rating สูง | +1 ถึง +4 | ต้องมี metadata พอ |
| BGG quality/popularity guardrail | +0 ถึง +2 | ใช้เพื่อหลีกเลี่ยงรายการข้อมูลน้อย ไม่ให้ครองสูตร |
| Already played | -4 หรือ exclude | MVP default exclude |
| Not interested | exclude | ผู้ใช้ย้อนกลับได้ |

ข้อกำหนดเพิ่มเติม:

- normalize คะแนนเพื่อไม่ให้เกมที่มี tags มากได้เปรียบโดยอัตโนมัติ
- diversity rule: ไม่ให้ recommendation หน้าแรกเป็น series/mechanic เดียวทั้งหมด
- เก็บ `algorithm_version`, input summary และ reason codes เพื่อ debug
- ไม่เก็บสำเนา preference ที่เกินจำเป็นใน analytics
- วัด acceptance แยกจาก click เพื่อไม่หลงกับ curiosity click
- ใช้ editorial fallback list เฉพาะเกมที่ cache ถูกต้องและระบุว่า “ยอดนิยม/เริ่มต้น” ไม่เรียกว่า personalized

---

## 15. Analytics และ Success Metrics

### 15.1 North-star Metric

**Weekly Meaningful Players (WMP):** จำนวนผู้ใช้ไม่ซ้ำต่อสัปดาห์ที่ทำอย่างน้อยหนึ่ง meaningful action ได้แก่ เพิ่ม/เปลี่ยนสถานะเกม บันทึก session บันทึก recommendation เป็น Want to play หรือเผยแพร่/แชร์โปรไฟล์

เหตุผล: การเปิดหน้าอย่างเดียวไม่แสดงว่าผลิตภัณฑ์ช่วยจัดการตัวตนหรือกิจกรรมการเล่นจริง

### 15.2 เป้าหมาย Pilot

ประเมินเมื่อมีผู้สมัครอย่างน้อย 100 คนหรือครบ 8 สัปดาห์หลังเปิด invite beta:

| Metric | นิยาม | เป้าหมายเริ่มต้น |
|---|---|---:|
| Activation rate | ภายใน 24 ชม. สร้างโปรไฟล์และเพิ่ม ≥3 เกม หรือบันทึก ≥1 session | ≥50% |
| Time to first value | median เวลาจากยืนยันบัญชีถึงเพิ่มเกมแรก | ≤5 นาที |
| Profile completion | มีชื่อ, preference อย่างน้อย 2 ค่า และเกม ≥3 เกม | ≥60% |
| W4 retained activation | ผู้ activated กลับมาทำ meaningful action ในสัปดาห์ที่ 4 | ≥25% |
| Play logging adoption | activated users ที่บันทึก session อย่างน้อย 1 ครั้งใน 30 วัน | ≥35% |
| Recommendation save rate | recommendation impression ที่นำไปสู่ Want to play/Favorite ภายใน 7 วัน | ≥12% |
| Recommendation hide rate | impression ที่ถูก Not interested | เฝ้าดู; >35% เป็นสัญญาณทบทวนสูตร |
| Profile publish rate | activated users ที่เลือก Public/Unlisted | ≥30% |
| Share intent | published profiles ที่กด copy/share อย่างน้อยหนึ่งครั้ง | ≥25% |
| Search success | search session ที่คลิก detail หรือเพิ่มเกม | ≥70% |
| BGG cache hit rate | request metadata/search ที่ตอบจาก cache | ≥80% หลัง warm-up |
| Critical privacy incidents | การเผยข้อมูล private ต่อผู้ไม่มีสิทธิ์ | 0 |

### 15.3 Guardrail Metrics

- BGG request/error/429 rate และจำนวน request ต่อ active user
- profile report rate และ median moderation response time
- account deletion rate และเหตุผลแบบ optional
- p75 LCP, API p95 latency, frontend error-free sessions
- recommendation concentration และ diversity
- จำนวนข้อมูล public ที่ถูก search engine index หลังผู้ใช้เปลี่ยนเป็น Private (ต้องติดตามและมี removal workflow)

### 15.4 Event Taxonomy ขั้นต่ำ

- `account_verified`
- `onboarding_completed` (ไม่ส่งค่าข้อความอิสระ)
- `game_search_performed` (เก็บ normalized/hashed หรือหลีกเลี่ยง raw query หากไม่จำเป็น)
- `game_detail_viewed`
- `library_status_changed`
- `play_logged`, `play_edited`, `play_deleted`
- `recommendation_impressed`, `recommendation_saved`, `recommendation_hidden`
- `profile_visibility_changed`, `profile_share_clicked`
- `report_submitted`
- `bgg_request_completed` พร้อม status/latency/cache flag แต่ไม่มี token

ผู้ใช้ต้องได้รับคำอธิบาย analytics/cookie ที่ตรงกับการใช้งานจริง และหลีกเลี่ยง third-party tracking ที่ไม่จำเป็น

---

## 16. Risks และ Mitigations

| ความเสี่ยง | ผลกระทบ | ความน่าจะเป็น | แนวทางลดความเสี่ยง |
|---|---|---:|---|
| BGG ไม่อนุมัติหรือถอน license | สูงมาก | กลาง | ขออนุมัติก่อนลงทุน integration เต็ม; แยก adapter; มี degraded mode/export plan |
| BGG policy เปลี่ยน | สูง | กลาง | review ทุก 90 วัน/ก่อน release; เก็บ policy decision log; feature flag ปิด BGG surface |
| request มากเกินจนถูก rate limit | สูง | กลาง | server cache, dedup, configurable TTL/concurrency, monitoring และ backoff |
| BGG outage/ข้อมูลช้า | กลาง | สูง | stale-while-revalidate, graceful error, ไม่ผูก personal data read กับ BGG |
| token รั่วจาก browser/log | สูง | ต่ำ–กลาง | server-only secret, redact log, rotate token, egress control |
| game search ได้รายการซ้ำ/edition ผิด | กลาง | สูง | แสดงปี/type/BGG ID; detail confirmation; รองรับ merge mapping เฉพาะ local reference อย่างระวัง |
| Cold start ทำให้คำแนะนำไม่ดี | กลาง | สูง | onboarding 3 เกม, preference ชัด, editorial fallback, explanation และ feedback |
| สูตรแนะนำเอนเอียงไปเกมยอดนิยม | กลาง | กลาง | cap popularity weight, diversity rule, ตรวจ concentration |
| เปิดเผยข้อมูลติดต่อ/สถานที่โดยไม่ตั้งใจ | สูงมาก | กลาง | private default, coarse location, preview ก่อน publish, allowlist public API, privacy tests |
| harassment/spam ผ่าน public profile | สูง | กลาง | ไม่ทำ DM/comments, report/rate limit, moderation SLA, contact opt-in |
| ทีมเล็กดูแล moderation ไม่ทัน | สูง | กลาง | จำกัด UGC, invite beta, automation เฉพาะ spam, pause signup/visibility feature flag |
| Scope creep ทำให้ MVP ไม่เสร็จ | กลาง | สูง | ยึด P0, timebox, ไม่ทำ LFG/chat/import BGG ใน MVP |
| ข้อมูลสถิติผิดเพราะ session ไม่ครบ | กลาง | กลาง | อธิบาย denominator, validation, recalculation tests, user-editable records |
| XML parser vulnerability | สูง | ต่ำ–กลาง | disable DTD/XXE, response size limit, timeout, dependency patching |
| รูป/ข้อความ BGG มีข้อจำกัดสิทธิ์เฉพาะ | สูง | กลาง | ใช้เฉพาะข้อมูลผ่าน API ตาม license, ไม่ดัดแปลง, attribution และ review ก่อน launch |
| non-commercial scope เปลี่ยนโดยไม่รู้ตัว | สูงมาก | กลาง | ห้าม ads/payment/donation ด้วย policy; release checklist ต้องถามเรื่อง monetization ทุกครั้ง |
| Retention ต่ำเพราะผู้ใช้ไม่เล่นทุกสัปดาห์ | กลาง | กลาง | วัดรายเดือนประกอบ, ทำ quick log และคุณค่าจาก profile/library แม้ไม่มี session ใหม่ |

---

## 17. Open Assumptions และคำถามที่ต้องตัดสินใจ

รายการต่อไปนี้เป็นสมมติฐาน ไม่ใช่ข้อสรุปถาวร เจ้าของผลิตภัณฑ์ต้องยืนยันก่อนหรือระหว่าง discovery:

| ID | สมมติฐาน/คำถาม | ค่าเริ่มต้นใน PRD | ต้องตัดสินใจก่อน |
|---|---|---|---|
| OA-01 | กลุ่มอายุขั้นต่ำ | 18 ปี เพื่อหลีกเลี่ยงข้อมูลผู้เยาว์ใน MVP | เปิด beta |
| OA-02 | ประเทศ/ภาษา | international audience, English-only UI, game metadata ตาม BGG | ออกแบบ UI |
| OA-03 | รูปแบบ auth | email magic link; social login optional | implementation |
| OA-04 | ระดับ visibility | Private default; Public/Unlisted opt-in | implementation |
| OA-05 | ตำแหน่ง | จังหวัด/พื้นที่กว้าง ๆ เท่านั้น ไม่มี GPS | implementation |
| OA-06 | ข้อมูล recent plays สาธารณะ | เกม+วันที่เท่านั้น; รายละเอียดอื่น private | usability test |
| OA-07 | ช่องทางติดต่อ | external links แบบ opt-in; ไม่มี DM | safety review |
| OA-08 | Personal notes | private เท่านั้นใน MVP | implementation |
| OA-09 | BGG collection import | ไม่ทำใน MVP | หลัง pilot |
| OA-10 | Recommendation | deterministic content-based, ไม่ใช้ ML/LLM | ก่อน build |
| OA-11 | Monetization/donation | ไม่มีทุกชนิด | ทุก release |
| OA-12 | BGG approval | จะได้รับ non-commercial license/token | ก่อน integration production |
| OA-13 | Public indexing | เฉพาะ Public; Unlisted เป็น noindex | SEO/privacy review |
| OA-14 | Avatar storage | ผู้ใช้อัปโหลดได้พร้อม moderation หรือใช้ generated initials เป็น fallback | ก่อน build upload |
| OA-15 | ผู้ร่วม session | free text/private ไม่เชื่อมบัญชี | implementation |
| OA-16 | Data export SLA | ดาวน์โหลดเองหรือดำเนินการภายใน 7 วันช่วง pilot | Privacy Notice |
| OA-17 | Account deletion | ซ่อนทันที purge ระบบหลัก ≤30 วัน | Privacy Notice |
| OA-18 | ผู้ดูแล | อย่างน้อย 1 primary + 1 backup contact | เปิด public |
| OA-19 | Stack | web app + relational DB + server-side BGG adapter | architecture decision |
| OA-20 | ระยะทำ MVP | ประมาณ 6–8 สัปดาห์สำหรับ P0 เมื่อ scope ไม่เปลี่ยน | planning |

คำถามวิจัยกับผู้ใช้ที่ควรถามใน discovery:

1. ผู้เล่นให้คุณค่ากับ “สถิติ” หรือ “โปรไฟล์แชร์” มากกว่ากันในสัปดาห์แรก?
2. สถานะ 4 แบบเพียงพอหรือจำเป็นต้องมี “อยากซื้อ/เคยมี/กำลังเรียนรู้” ตั้งแต่แรก?
3. ผู้ใช้ยินดีกรอก session รายละเอียดระดับใดก่อนรู้สึกเป็นภาระ?
4. การระบุจังหวัดและช่องทางติดต่อช่วยให้เกิดคำชวนจริงหรือสร้างความกังวลด้าน privacy?
5. เหตุผลคำแนะนำแบบใดเข้าใจง่ายที่สุดสำหรับผู้เล่นหน้าใหม่?
6. ผู้ใช้แยก base game, expansion และ edition ได้ดีเพียงใดจากผลค้นหา?

---

## 18. MVP Rollout Plan

### Phase 0 — Discovery และ BGG Approval

- สัมภาษณ์ผู้เล่น 5–8 คน ครอบคลุม personas A–C
- ทำ clickable wireframe และทดสอบ onboarding/search/log/share
- ลงทะเบียน BGG application แบบ non-commercial
- ทดสอบ XML API adapter, token, cache และ failure modes
- ยืนยัน privacy decisions และ Community Guidelines

### Phase 1 — Private Alpha

- 10–20 คนจากกลุ่มที่รู้จัก
- เปิด P0 core: auth, profile, search, library, sessions
- ตรวจ data correctness, access control และ speed ของ quick log
- moderation ใช้ช่องทางติดต่อภายในและปิด indexing

### Phase 2 — Invite Beta

- 50–200 คน
- เปิด recommendation, sharing, public/unlisted และ report flow
- วัด activation, search success, recommendation feedback และ privacy incidents
- จำกัด signup ได้ด้วย invite/feature flag หาก BGG usage หรือ moderation สูงเกินกำลัง

### Phase 3 — Public MVP

- เปิดสมัครทั่วไปเมื่อผ่าน release gates
- ทบทวน P1 จากข้อมูลจริง ไม่สร้าง social/LFG จนมีหลักฐานความต้องการและแผน safety

---

## 19. Release Gates และ Definition of Done

MVP ถือว่าพร้อมเปิด public เมื่อ:

- [ ] BGG อนุมัติ application และ token production ใช้งานได้
- [ ] ทุกหน้าที่ใช้ข้อมูล BGG มี attribution และ “Powered by BGG” ที่ถูกต้อง
- [ ] ไม่มี ads, payment, donation, affiliate หรือ commercial integration
- [ ] P0 user stories ผ่าน acceptance test บน desktop และ mobile
- [ ] automated tests ครอบคลุม public/private authorization, account deletion และ cache purge
- [ ] ทดสอบว่า private contact/session/note ไม่ปรากฏใน HTML, API, OG metadata, log หรือ analytics
- [ ] BGG outage, timeout, malformed XML, 401/403, 429 และ 5xx มี graceful handling
- [ ] XML parser ปิด DTD/external entities และมี response size limit
- [ ] backup/restore drill สำเร็จ
- [ ] Privacy Notice, Terms of Community และ Community Guidelines เผยแพร่แล้ว
- [ ] report flow, moderator backup และ escalation contact พร้อมใช้งาน
- [ ] accessibility audit ของเส้นทางหลักไม่มี critical blocker
- [ ] performance budget ผ่านบนอุปกรณ์มือถือเป้าหมาย
- [ ] error monitoring, BGG usage monitoring และ secret rotation procedure พร้อม
- [ ] เจ้าของผลิตภัณฑ์ยืนยัน open assumptions ที่เป็น release blocker

---

## 20. Post-MVP Decision Framework

พิจารณาฟีเจอร์ถัดไปจากหลักฐาน ไม่ใช่จำนวนคำขออย่างเดียว:

- เพิ่ม BGG collection import เมื่อผู้ใช้จำนวนมากติดขัดกับการเพิ่มเกมทีละรายการ และทีมรองรับ 202/retry/consent ได้
- เพิ่ม LFG/ค้นหาผู้เล่นเมื่อ profile share ถูกใช้จริง มี moderation capacity และมี privacy design สำหรับตำแหน่ง/การติดต่อ
- เพิ่มกราฟและ achievement เมื่อ play logging retention ดีพอ ไม่ใช่เพื่อกลบปัญหาการบันทึกที่ยุ่งยาก
- เพิ่ม follow/feed/comments เฉพาะเมื่อมีเหตุผลชัดว่าช่วยเกิดการเล่นจริง และมีแผน abuse prevention
- ก่อนรับเงิน โฆษณา affiliate หรือ donation ทุกกรณี ต้องประเมิน business model, BGG commercial license, ภาษี และข้อกำหนดกฎหมายใหม่ทั้งหมด

---

## Appendix A — Glossary

- **BGG:** BoardGameGeek แหล่งข้อมูลเกมภายนอก
- **Library:** คลังเกมส่วนตัวและสถานะที่ผู้ใช้กำหนด
- **Play session:** เหตุการณ์การเล่นเกมหนึ่งครั้ง
- **Mechanic:** กลไกหลักของเกม เช่น deck building, worker placement
- **Category:** ธีมหรือหมวดของเกม เช่น fantasy, economic
- **Weight:** ค่าความซับซ้อนตามข้อมูล BGG ไม่ใช่คะแนนคุณภาพ
- **Public:** เข้าถึงและ index ได้
- **Unlisted:** เข้าถึงด้วยลิงก์ แต่ขอไม่ให้ search engine index; ไม่ใช่ความลับ
- **Private:** เฉพาะเจ้าของที่ผ่านการยืนยันตัวตน
- **WMP:** Weekly Meaningful Players ตามนิยามในหัวข้อ Success Metrics
- **P0/P1/P2:** ลำดับความสำคัญของฟีเจอร์

## Appendix B — Source of Truth

- BGG metadata มี `bgg_id` เป็น external identifier และถือ BGG เป็น source of truth สำหรับค่าที่ API ส่งมา
- สถานะเกม personal rating, notes, preferences, sessions และ profile เป็นข้อมูลของแพลตฟอร์ม/ผู้ใช้
- recommendation และสถิติเป็น derived data ของแพลตฟอร์ม ต้องแสดงวิธีคิดหรือคำอธิบายเท่าที่จำเป็น
- เมื่อข้อมูลขัดกัน UI ต้องแสดง label แหล่งที่มาชัดเจนและไม่เขียนทับข้อมูล BGG ด้วยค่าของผู้ใช้
