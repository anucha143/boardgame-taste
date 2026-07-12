# Boardgame Community Profile

เว็บไซต์ชุมชนแบบ non-commercial สำหรับคนที่ชื่นชอบบอร์ดเกม ผู้ใช้สร้างโปรไฟล์ ค้นหาเกม บันทึกคลังและประวัติการเล่น ดูสถิติ รับคำแนะนำเกม และแชร์โปรไฟล์เพื่อหาเพื่อนเล่นได้ โดยใช้ BoardGameGeek (BGG) XML API2 เป็นแหล่งข้อมูลเกม

## สถานะ

อยู่ในช่วง product discovery และออกแบบ MVP ยังไม่มี application code

## สมมติฐานของ MVP

- พัฒนาโดยผู้พัฒนาคนเดียวหรือทีมขนาดเล็ก
- รองรับผู้ใช้ช่วงแรกไม่เกินประมาณ 1,000 คน
- เป็นโครงการชุมชนที่ไม่มีโฆษณา ค่าสมาชิก หรือการขายข้อมูล
- เก็บข้อมูลบัญชี โปรไฟล์ ความชอบ และประวัติการเล่นในระบบของเรา
- ใช้ BGG เฉพาะข้อมูลเกมที่ API อนุญาต และแสดงที่มาชัดเจน
- ไม่มี chat, marketplace, tournament หรือ native mobile app ในรุ่นแรก

## เอกสารโครงการ

- [Product requirements](docs/PRD.md)
- [User flows และ wireframes](docs/UX_FLOWS_AND_WIREFRAMES.md)
- [System architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATA_MODEL.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [BGG compliance checklist](docs/BGG_COMPLIANCE.md)
- [Architecture decisions](docs/architecture/)

## Technology direction

- Next.js และ TypeScript
- Tailwind CSS และ Base UI สำหรับ accessible interaction primitives
- Supabase: PostgreSQL, authentication, storage, RLS และ SQL migrations
- Server-side BGG integration พร้อม cache, retry และ rate limiting
- Zod สำหรับ input validation; `fast-xml-parser` สำหรับ XML จาก BGG
- Vitest สำหรับ unit/integration tests และ Playwright สำหรับ critical user journeys

Technology direction นี้ยังเป็นข้อเสนอสำหรับ MVP และสามารถเปลี่ยนได้ผ่าน Architecture Decision Record (ADR)

## BGG compliance

- ลงทะเบียน application และเก็บ Application Token ฝั่ง server เท่านั้น
- แสดง “Powered by BGG” พร้อมลิงก์กลับไปยัง BoardGameGeek ใน public-facing views ที่ใช้ข้อมูล BGG
- ไม่ใช้ข้อมูล BGG เพื่อฝึก AI หรือ LLM
- ไม่ใช้ API หรือข้อมูลเพื่อวัตถุประสงค์เชิงพาณิชย์
- แยกข้อมูลต้นทางจาก BGG ออกจากข้อมูลที่ผู้ใช้สร้างในระบบ

อ้างอิง: [Using the XML API](https://boardgamegeek.com/using_the_xml_api), [BGG XML API2](https://boardgamegeek.com/wiki/page/BGG_XML_API2) และ [XML API Terms of Use](https://boardgamegeek.com/wiki/page/XML_API_Terms_of_Use)

## Milestone แรก

Milestone แรกถือว่าเสร็จเมื่อผู้ใช้สมัครบัญชี สร้างโปรไฟล์ ค้นหาเกม เพิ่มเกมลงคลัง บันทึกการเล่น ดูสถิติพื้นฐาน รับคำแนะนำพร้อมเหตุผล และแชร์ public profile ได้จากระบบที่ deploy แล้ว
