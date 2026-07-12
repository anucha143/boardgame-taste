# ADR-001: ใช้ Modular Monolith สำหรับ MVP

## Status

Accepted

## Context

โครงการเริ่มจากผู้พัฒนาคนเดียวหรือทีมเล็ก รองรับผู้ใช้ช่วงแรกประมาณไม่เกิน 1,000 คน และฟีเจอร์หลักเป็น CRUD, search, statistics และ recommendation แบบ deterministic ไม่มีความต้องการ scale แต่ละบริการอย่างอิสระในขณะนี้

## Decision

ใช้ Next.js application เดียวที่แบ่งขอบเขตโมดูลชัดเจน ได้แก่ identity, profiles, games, library, plays, recommendations และ moderation พร้อม PostgreSQL ฐานเดียว

## Rationale

- ส่งมอบและ deploy ได้เร็ว
- transaction และ authorization ข้ามข้อมูลทำได้ตรงไปตรงมา
- ลดภาระระบบ distributed สำหรับทีมเล็ก
- ยังสามารถแยก BGG ingestion หรือ recommendation worker ภายหลังได้

## Trade-offs

- module สามารถผูกกันแน่นได้หากไม่รักษา boundary
- background work แข่งขันทรัพยากรกับ web application ได้
- scale บางส่วนแยกอิสระไม่ได้ในช่วงแรก

## Mitigation

- กำหนด ownership ของตารางและ public service interface ต่อโมดูล
- ห้าม import database internals ข้ามโมดูลโดยตรง
- วัด latency และ queue depth ก่อนตัดสินใจแยก service

## Revisit Trigger

- background jobs กระทบ web latency อย่างต่อเนื่อง
- มีทีมย่อยที่ต้อง deploy อิสระ
- โมดูลใดต้อง scale มากกว่าส่วนอื่นอย่างมีนัยสำคัญ
