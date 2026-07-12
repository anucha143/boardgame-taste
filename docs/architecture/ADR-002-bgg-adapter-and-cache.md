# ADR-002: ครอบ BGG API ด้วย Server-side Adapter และ Local Cache

## Status

Accepted

## Context

BGG XML API2 ต้องใช้ application authorization มี rate/availability constraints และส่งข้อมูลเป็น XML ขณะที่ UI ต้องการข้อมูลที่มีรูปทรงคงที่และตอบสนองเร็ว

## Decision

browser เรียก application API ของเราเท่านั้น จากนั้น BGG adapter ฝั่ง server จะส่งคำขอ แปลง XML เป็น internal model และเก็บผลใน PostgreSQL cache พร้อมเวลา fetch และ expiry

## Rationale

- Application Token ไม่ถูกส่งถึง client
- ลดคำขอซ้ำและผลกระทบต่อ BGG
- UI ไม่ผูกกับ XML schema โดยตรง
- cached game detail ยังใช้งานได้ระหว่าง upstream outage ชั่วคราว

## Trade-offs

- ข้อมูลอาจไม่สดทันที
- ต้องดูแล invalidation, retry และ mapping code
- search ที่ยังไม่เคย cache ยังพึ่งพา availability ของ BGG

## Mitigation

- ใช้ stale-while-revalidate สำหรับข้อมูลที่เหมาะสม
- แสดงเวลาอัปเดตและ source attribution
- จำกัด retry ด้วย exponential backoff และ jitter
- ใช้ single-flight lock ป้องกัน cache stampede

## Revisit Trigger

- BGG เปลี่ยน policy หรือ API contract
- ปริมาณข้อมูลทำให้ PostgreSQL cache ไม่เหมาะสม
- ต้องการ full-catalog search ที่ API search รองรับไม่เพียงพอ
