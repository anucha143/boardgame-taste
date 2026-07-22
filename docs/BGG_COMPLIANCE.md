# BGG Integration and Compliance Checklist

เอกสารนี้เป็น checklist เชิงวิศวกรรมสำหรับโครงการ non-commercial ไม่ใช่คำแนะนำทางกฎหมาย ให้ตรวจหน้า policy ต้นทางอีกครั้งก่อนเปิด beta และทุกครั้งที่รูปแบบโครงการเปลี่ยน

## แหล่งอ้างอิงหลัก

- [Using the XML API](https://boardgamegeek.com/using_the_xml_api)
- [BGG XML API2](https://boardgamegeek.com/wiki/page/BGG_XML_API2)
- [XML API Terms of Use](https://boardgamegeek.com/wiki/page/XML_API_Terms_of_Use)
- [BGG Terms of Service](https://boardgamegeek.com/terms)
- [Powered by BGG logos](https://drive.google.com/drive/folders/1k3VgEIpNEY59iTVnpTibt31JcO0rEaSw)

บันทึกวันที่ตรวจล่าสุด: 15 กรกฎาคม 2026

หน้า Using the XML API ระบุ version date: 2025-07-02

ผลการตรวจครั้งนี้ยืนยันว่า application เกือบทุกประเภทต้องลงทะเบียนและได้รับอนุมัติ, token ต้องส่งเป็น Bearer token ไปยัง `boardgamegeek.com` ฝั่ง server, ควร cache และลดจำนวน request, และ public-facing app ต้องแสดงโลโก้ Powered by BGG ที่ลิงก์กลับไปยัง BoardGameGeek นโยบายเปลี่ยนได้ จึงยังต้องตรวจซ้ำก่อนเปิด beta

## ก่อนเริ่ม integration

- [ ] ลงทะเบียน application กับ BGG และได้รับอนุมัติ
- [x] ระบุวัตถุประสงค์ว่าเป็น community project แบบ non-commercial ตามความเป็นจริง
- [ ] เก็บหลักฐาน approval และ policy version ไว้ใน private project records
- [x] บังคับให้ Application Token มาจาก secret environment ฝั่ง server และ production build ขาด token ไม่ได้
- [x] adapter ไม่ส่ง token ใน URL/client response และมี regression test ตรวจ Authorization header ฝั่ง server

## ระหว่างพัฒนา

- [x] เรียก `https://boardgamegeek.com/xmlapi2/` ผ่าน BGG adapter กลางเท่านั้น
- [x] กำหนด timeout และจำนวน retry สูงสุด
- [x] เคารพ `202 Accepted` ด้วย delayed retry ไม่วน request ทันที
- [x] ทำ cache และ request coalescing เพื่อลดคำขอซ้ำ
- [x] จำกัด concurrency ของ upstream และ rate ของ public catalog routes ที่ application level
- [x] เก็บ sanitized XML fixtures สำหรับ tests แทนการยิง BGG ทุก test run
- [x] แยก BGG-derived data, source timestamp และ user-generated data
- [x] map ข้อมูลเป็น typed fields โดยไม่เปลี่ยนสาระหรืออ้างว่าเป็นข้อมูลที่ผู้ใช้สร้าง
- [x] ไม่ใช้ข้อมูล BGG เพื่อ train หรือ fine-tune AI/LLM; recommendation เป็น deterministic rules

## Public-facing UI

- [x] ใช้ SVG “Powered by BGG” จากชุดไฟล์ทางการ ในขนาดอ่านได้และลิงก์กลับ BGG
- [x] แสดง source attribution ใกล้ข้อมูลเกมหรือในองค์ประกอบที่เข้าถึงได้ชัดเจน
- [x] ลิงก์แต่ละเกมกลับไปยังหน้าที่สอดคล้องบน BGG เมื่อเหมาะสม
- [x] แยก BGG rating ออกจาก personal rating ด้วย label ชัดเจน
- [x] ระบุชัดว่า BoardgameTaste ไม่ได้เป็นบริการในเครือ ได้รับการรับรอง หรือสนับสนุนโดย BGG
- [x] ระบุในหน้า Data sources/Terms ว่า BoardGameGeek เป็นแหล่งข้อมูลภายนอก

## Guardrails ด้าน non-commercial

ต้องหยุดและทบทวน license ก่อนเพิ่มสิ่งต่อไปนี้:

- โฆษณา sponsorship หรือ affiliate links
- subscription, paid tier, donation perk หรือ feature ที่ต้องจ่ายเงิน
- marketplace, paid event หรือ commission จากร้านค้า
- การขาย/ให้สิทธิ์ข้อมูล รายงาน หรือ API ของแพลตฟอร์ม
- การใช้เว็บสนับสนุนกิจกรรมทางธุรกิจ แม้ผู้ใช้ปลายทางไม่เสียเงิน
- การโอนโครงการให้บริษัทหรือองค์กรที่ใช้ในเชิงพาณิชย์

## Incident response

หาก token รั่ว:

1. เพิกถอนหรือ rotate token ทันที
2. ปิดเส้นทางที่รั่วและตรวจ deployment artifacts/logs
3. ตรวจ request volume และผลกระทบต่อ BGG
4. บันทึก incident และเพิ่ม regression test

หาก BGG เปลี่ยน API หรือ policy:

1. หยุด job ที่อาจไม่สอดคล้องกับข้อกำหนดใหม่
2. เปรียบเทียบ policy และ contract กับ implementation ปัจจุบัน
3. ปรับ adapter, cache, attribution หรือ product scope
4. รัน contract และ end-to-end tests ก่อนเปิด traffic กลับ

## Production gate

- [x] ตรวจ policy จาก URL ต้นทางเมื่อ 15 กรกฎาคม 2026; ต้องตรวจซ้ำหากเปิด beta หลัง 14 สิงหาคม 2026
- [ ] BGG application ยังอยู่ในสถานะอนุมัติ
- [ ] attribution ผ่านการตรวจบน mobile และ desktop จาก release commit เดียวกับ production
- [ ] secret scan ของ production artifact ไม่พบ Application Token
- [ ] load test ใช้ mock/fixture ไม่สร้างภาระแก่ BGG
- [x] automated tests ครอบคลุม timeout, `202`, `401`, `429`, `5xx`, malformed/unsafe XML และ stale-cache fallback
- [ ] มีช่องทางติดต่อสำหรับคำขอลบข้อมูลและรายงานปัญหา

รายการที่ยังไม่ผ่านในหัวข้อนี้เป็น owner/release gates ห้ามตีความว่าเอกสารหรือ automated test สามารถแทน BGG approval, production artifact scan, ช่องทางติดต่อจริง หรือการตรวจ release candidate ได้
