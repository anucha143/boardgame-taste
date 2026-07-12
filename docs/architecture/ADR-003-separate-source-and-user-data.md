# ADR-003: แยกข้อมูลต้นทาง BGG ออกจากข้อมูลของผู้ใช้

## Status

Accepted

## Context

ข้อมูลเกมมี BoardGameGeek เป็นแหล่งต้นทางและอยู่ภายใต้ข้อกำหนดของ BGG ส่วน ratings, notes, preferences และ play sessions เป็นข้อมูลที่ผู้ใช้สร้างภายในชุมชนและมีข้อกำหนด privacy/retention ต่างกัน

## Decision

เก็บ BGG-derived fields ในตารางกลุ่ม game catalog พร้อม source metadata และเก็บข้อมูลผู้ใช้ในตารางที่อ้าง `game_id` ด้วย foreign key ห้ามคัดลอก user-generated fields เข้า game catalog

## Rationale

- ระบุ provenance และ attribution ได้ชัดเจน
- refresh หรือลบ cached BGG data ได้โดยไม่ทำลายประวัติผู้ใช้
- ใช้ privacy policy และ account deletion กับข้อมูลผู้ใช้ได้ถูกต้อง
- ลดความเสี่ยงนำข้อมูล BGG ไปใช้เกินวัตถุประสงค์

## Trade-offs

- query ต้อง join หลายตาราง
- ต้องออกแบบ fallback เมื่อ game cache ถูกลบหรือ refresh ล้มเหลว

## Mitigation

- ใช้ stable internal game ID และเก็บ BGG ID เป็น unique external identifier
- ใช้ projection/query layer สำหรับหน้าที่อ่านข้อมูลรวม
- กำหนด retention และ deletion behavior ต่อกลุ่มข้อมูลอย่างชัดเจน

## Revisit Trigger

- เพิ่มแหล่งข้อมูลเกมมากกว่าหนึ่ง provider
- BGG กำหนด retention/deletion policy ใหม่
- community เปิดให้สร้างเกมที่ไม่มีใน BGG
