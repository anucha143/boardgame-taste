# BGG Integration and Compliance Checklist

เอกสารนี้เป็น checklist เชิงวิศวกรรมสำหรับโครงการ non-commercial ไม่ใช่คำแนะนำทางกฎหมาย ให้ตรวจหน้า policy ต้นทางอีกครั้งก่อนเปิด beta และทุกครั้งที่รูปแบบโครงการเปลี่ยน

## แหล่งอ้างอิงหลัก

- [Using the XML API](https://boardgamegeek.com/using_the_xml_api)
- [BGG XML API2](https://boardgamegeek.com/wiki/page/BGG_XML_API2)
- [XML API Terms of Use](https://boardgamegeek.com/wiki/page/XML_API_Terms_of_Use)
- [BGG Terms of Service](https://boardgamegeek.com/terms)

บันทึกวันที่ตรวจล่าสุด: 11 กรกฎาคม 2026

## ก่อนเริ่ม integration

- [ ] ลงทะเบียน application กับ BGG และได้รับอนุมัติ
- [ ] ระบุวัตถุประสงค์ว่าเป็น community project แบบ non-commercial ตามความเป็นจริง
- [ ] เก็บหลักฐาน approval และ policy version ไว้ใน private project records
- [ ] เก็บ Application Token ใน secret manager/environment ฝั่ง server
- [ ] ยืนยันว่า token ไม่ปรากฏใน client bundle, browser network request, source map หรือ log

## ระหว่างพัฒนา

- [ ] เรียก `https://boardgamegeek.com/xmlapi2/` ผ่าน BGG adapter กลางเท่านั้น
- [ ] กำหนด timeout และจำนวน retry สูงสุด
- [ ] เคารพ `202 Accepted` ด้วย delayed retry ไม่วน request ทันที
- [ ] ทำ cache และ request coalescing เพื่อลดคำขอซ้ำ
- [ ] จำกัด concurrency และ rate ที่ application level
- [ ] เก็บ sanitized XML fixtures สำหรับ tests แทนการยิง BGG ทุก test run
- [ ] แยก BGG-derived data, source timestamp และ user-generated data
- [ ] ไม่ดัดแปลงข้อมูลต้นทางจนทำให้สาระหรือที่มาคลาดเคลื่อน
- [ ] ไม่ใช้ข้อมูล BGG เพื่อ train หรือ fine-tune AI/LLM

## Public-facing UI

- [ ] แสดงโลโก้ “Powered by BGG” ในขนาดอ่านได้และลิงก์กลับ BGG
- [ ] แสดง source attribution ใกล้ข้อมูลเกมหรือในองค์ประกอบที่เข้าถึงได้ชัดเจน
- [ ] ลิงก์แต่ละเกมกลับไปยังหน้าที่สอดคล้องบน BGG เมื่อเหมาะสม
- [ ] แยก BGG rating ออกจาก personal/community rating ด้วย label ชัดเจน
- [ ] ไม่ทำให้ผู้ใช้เข้าใจว่าเว็บไซต์เป็นบริการอย่างเป็นทางการของ BGG
- [ ] ระบุใน About/Terms ว่า BoardGameGeek เป็นแหล่งข้อมูลภายนอกและอาจไม่พร้อมใช้งาน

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

- [ ] ผู้ดูแลโครงการตรวจ policy จาก URL ต้นทางภายใน 30 วันก่อนเปิด beta
- [ ] BGG application ยังอยู่ในสถานะอนุมัติ
- [ ] attribution ผ่านการตรวจบน mobile และ desktop
- [ ] secret scan ไม่พบ Application Token
- [ ] load test ใช้ mock/fixture ไม่สร้างภาระแก่ BGG
- [ ] fallback UI ทำงานเมื่อ BGG timeout, ตอบ `202`, `429` หรือ `5xx`
- [ ] มีช่องทางติดต่อสำหรับคำขอลบข้อมูลและรายงานปัญหา
