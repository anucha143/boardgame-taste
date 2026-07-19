# UX Flows & Low-Fidelity Wireframes

> โครงการ: โปรไฟล์ผู้เล่นบอร์ดเกมสำหรับชุมชน (Non-commercial)  
> สถานะเอกสาร: Draft สำหรับ MVP  
> กลุ่มเป้าหมาย: Product, UX/UI, Frontend, Backend และ QA

> **Language decision (July 2026):** Public UI is English-only and `/en` is the canonical route. Thai labels below document the original UX intent and must be implemented with the equivalent English copy from `src/i18n/messages/en.ts`; do not add a language selector unless the owner explicitly changes this decision.

## 1. เป้าหมายของประสบการณ์

เว็บไซต์ช่วยให้ผู้เล่นบอร์ดเกมทำ 4 เรื่องหลักได้โดยใช้เวลาและความพยายามต่ำ:

1. บอกตัวตนและรสนิยมการเล่นผ่านโปรไฟล์ที่ควบคุมความเป็นส่วนตัวได้
2. ค้นหาเกมจากข้อมูล BoardGameGeek (BGG) แล้วจัดเข้าคลังส่วนตัวอย่างรวดเร็ว
3. บันทึกว่าเล่นอะไร เมื่อไร และรู้จักพฤติกรรมการเล่นของตนจากสถิติ
4. ค้นพบเกมที่น่าจะชอบ พร้อมแชร์โปรไฟล์เพื่อหาเพื่อนหรือชวนคนในชุมชนมาเล่น

### หลักการออกแบบ

- **เริ่มใช้งานได้เร็ว:** ผู้ใช้ข้าม onboarding ส่วนที่ยังไม่พร้อมตอบได้ และกลับมาเติมภายหลังได้
- **หนึ่งหน้ามีหนึ่งการกระทำหลัก:** CTA หลักต้องเด่นเพียงหนึ่งรายการต่อมุมมอง
- **เพิ่มเกมได้จากทุกจุดที่พบเกม:** Search result, Game detail และ Recommendation ใช้รูปแบบการเพิ่มเข้าคลังเดียวกัน
- **อธิบายคำแนะนำได้:** ทุกเกมแนะนำต้องมีเหตุผลสั้น ๆ เช่น “เพราะคุณชอบ cooperative และเกมน้ำหนักปานกลาง”
- **Privacy by default:** ข้อมูลติดต่อ พื้นที่ และประวัติการเล่นไม่เปิดสาธารณะโดยอัตโนมัติ
- **ข้อมูลมีที่มา:** หน้าที่ใช้ชื่อ รูป หรือรายละเอียดเกมจาก BGG ต้องแสดงแหล่งข้อมูลและลิงก์กลับอย่างชัดเจน
- **ใช้งานบนมือถือเป็นหลักได้:** การค้นหา เพิ่มสถานะ และบันทึกการเล่นต้องทำมือเดียวและไม่ต้องซูม

## 2. กลุ่มผู้ใช้และงานสำคัญ

| กลุ่ม | เป้าหมาย | ความต้องการด้าน UX |
|---|---|---|
| ผู้เล่นใหม่ | หาเกมที่เข้าถึงง่ายและคนเล่นด้วย | คำศัพท์ที่อธิบายง่าย ตัวกรองไม่ซับซ้อน คำแนะนำมีเหตุผล |
| ผู้เล่นประจำ | เก็บ collection, recent plays และสถิติ | Quick actions, ค้นหาเร็ว, บันทึก session ซ้ำได้ |
| ผู้จัดกลุ่ม/ชุมชน | ดูว่าใครสนใจเกมใดและแชร์นัดเล่น | Public profile อ่านง่าย ลิงก์แชร์ได้ ความพร้อมและพื้นที่แบบไม่เปิดเผยเกินจำเป็น |
| ผู้เยี่ยมชม | ดูโปรไฟล์จากลิงก์โดยไม่สมัคร | หน้า public โหลดเร็ว ไม่บังคับ login และมี CTA ที่ไม่รบกวน |

## 3. Information Architecture

```text
Boardgame Community
├─ Public
│  ├─ Landing
│  ├─ Explore / Search games
│  ├─ Game detail
│  ├─ Public player profile
│  ├─ Sign in / Sign up
│  ├─ Privacy policy
│  ├─ Community guidelines
│  └─ BGG attribution / Data source
└─ Member
   ├─ Home / Dashboard
   │  ├─ Quick actions
   │  ├─ Recommendations
   │  ├─ Recent plays
   │  └─ Personal summary
   ├─ Discover
   │  ├─ Search games
   │  ├─ Filters
   │  └─ Game detail
   ├─ My Games
   │  ├─ Favorites
   │  ├─ Want to play
   │  ├─ Played
   │  ├─ Owned / Want to buy
   │  └─ Custom sort and filters
   ├─ Plays
   │  ├─ Log a play
   │  ├─ Play history
   │  └─ Play detail / Edit
   ├─ My Profile
   │  ├─ Public preview
   │  ├─ Edit profile
   │  └─ Share profile
   └─ Settings
      ├─ Account
      ├─ Preferences
      ├─ Privacy and visibility
      ├─ Notifications (future-ready)
      └─ Export / Delete account
```

### Route map ที่เสนอ

| Route | สิทธิ์ | หน้าที่หลัก |
|---|---|---|
| `/` | Public | อธิบายคุณค่าและพาไปค้นหาเกมหรือสมัครสมาชิก |
| `/discover` | Public | ค้นหาและกรองเกม |
| `/games/[bggId]` | Public | ดูรายละเอียดเกมและเพิ่มเข้าคลังเมื่อ login |
| `/u/[username]` | Public ตาม privacy | โปรไฟล์ที่แชร์ได้ |
| `/onboarding` | Member | ตั้งค่าโปรไฟล์และรสนิยมเริ่มต้น |
| `/home` | Member | Dashboard ส่วนตัว |
| `/library` | Member | คลังเกมส่วนตัว |
| `/plays` | Member | ประวัติ session |
| `/plays/new` | Member | บันทึกการเล่น |
| `/profile/edit` | Member | แก้ไขข้อมูลโปรไฟล์ |
| `/settings` | Member | บัญชี preference และ privacy |

## 4. Navigation Model

### Desktop (กว้างตั้งแต่ `lg`)

- Header คงตำแหน่งใน flow ของหน้า ไม่จำเป็นต้อง sticky ทุกหน้า
- ซ้าย: Logo ไป `/home` เมื่อ login หรือ `/` เมื่อเป็น guest
- กลาง: `หน้าหลัก`, `ค้นหาเกม`, `เกมของฉัน`, `ประวัติการเล่น`
- ขวา: ปุ่มหลัก `+ บันทึกการเล่น`, เมนู avatar และ account
- Search อาจเป็นช่องใน header เฉพาะหน้าที่มีพื้นที่พอ หรือใช้ปุ่มไป `/discover`; ห้ามมี search สองชุดในหน้าเดียวกัน

### Mobile (ต่ำกว่า `lg`)

- Bottom navigation 5 รายการ: `หน้าหลัก`, `ค้นหา`, `บันทึก`, `เกมของฉัน`, `โปรไฟล์`
- `บันทึก` เป็น action ตรงกลาง แต่ยังต้องมีข้อความ ไม่ใช้ไอคอนอย่างเดียว
- Bottom navigation แบบ fixed ต้องเผื่อ `safe-area-inset-bottom` และ content padding ด้านล่าง
- Settings, privacy และ sign out อยู่ในเมนูบนหน้าโปรไฟล์ ไม่เพิ่มเป็นแท็บที่หก
- เมื่อ keyboard เปิดในฟอร์ม ให้ซ่อน bottom navigation หากบดบังปุ่ม submit และคงปุ่ม submit ไว้ใน document flow

### Guest navigation

- แสดง `ค้นหาเกม`, `เข้าสู่ระบบ`, `สร้างโปรไฟล์`
- ผู้เยี่ยมชมดู Search, Game detail และ Public profile ได้โดยไม่ต้องสมัคร
- เมื่อกด action ที่ต้อง login ให้เก็บ intended action และกลับมาทำต่อหลัง authentication เช่น เพิ่มเกม “Cascadia” เป็น `อยากเล่น`

## 5. โครงสร้างเนื้อหาและคำเรียกมาตรฐาน

ใช้คำเดียวกันทั้งระบบเพื่อลดความสับสน:

| แนวคิด | Label ภาษาไทย | หลีกเลี่ยง |
|---|---|---|
| Collection รวม | เกมของฉัน | คลัง/Collection สลับกันใน UI |
| Want to play | อยากเล่น | Wishlist เมื่อไม่ได้หมายถึงซื้อ |
| Favorite | เกมโปรด | Like, Love ปะปนกัน |
| Played status | เคยเล่นแล้ว | เล่นแล้ว เมื่ออาจสับสนกับ session ล่าสุด |
| Play record | บันทึกการเล่น | Log, Match, Session ปะปนกัน |
| Recommendation | เกมที่น่าจะถูกใจ | AI เลือกให้ หากไม่ได้ใช้ AI |
| Complexity | ความซับซ้อน | Weight โดยไม่มีคำอธิบาย |

สถานะเกมหนึ่งเกมเลือกได้หลายค่า ยกเว้นสถานะที่ขัดกันโดยตรง:

- `เกมโปรด`, `อยากเล่น`, `เคยเล่นแล้ว`, `มีเกมนี้`, `อยากซื้อ`, `กำลังเรียนรู้`, `ไม่สนใจ`
- `ไม่สนใจ` ต้องเอาเกมออกจาก recommendation และยกเลิก `เกมโปรด`/`อยากเล่น` หลังผู้ใช้ยืนยัน
- `ปักหมุดบนโปรไฟล์` เป็นการตั้งค่าการแสดงผล ไม่ใช่สถานะของเกม

## 6. Key User Flows

### 6.1 สมัครและสร้างโปรไฟล์ครั้งแรก

```text
Landing / Public page
  → Sign up
  → ยืนยันบัญชี (ถ้ามี)
  → Step 1: ชื่อที่แสดง + username
  → Step 2: แนวเกม / mechanic ที่ชอบ
  → Step 3: รูปแบบการเล่น จำนวนคน เวลา และความซับซ้อน
  → Step 4: เลือกเกมเริ่มต้น 3–5 เกม (ชอบ / เคยเล่น / อยากเล่น)
  → Step 5: พื้นที่โดยประมาณ + privacy preview
  → Dashboard พร้อมคำแนะนำชุดแรก
```

ข้อกำหนด:

- แสดง progress เช่น `2 จาก 5` และปุ่ม `ข้ามตอนนี้` ในขั้นที่ไม่จำเป็น
- บันทึกแต่ละ step อัตโนมัติหลังผ่าน validation เพื่อกลับมาทำต่อได้
- ห้ามบังคับกรอกชื่อจริง วันเกิด เพศ ตำแหน่งละเอียด หรือช่องทางติดต่อ
- Username ตรวจรูปแบบทันทีหลังหยุดพิมพ์และเสนอทางเลือกเมื่อซ้ำ
- ขั้นเลือกเกมต้องใช้ search เดียวกับระบบหลัก แต่ลดตัวกรองให้เหลือสิ่งจำเป็น
- ก่อนจบแสดง public preview และค่า visibility ของ `พื้นที่`, `ความพร้อม`, `เกมล่าสุด`
- ถ้าข้ามข้อมูลความชอบ ให้ Dashboard แสดง CTA เดียวคือ `ตั้งค่าความชอบเพื่อรับคำแนะนำ`

### 6.2 ค้นหาเกมและเพิ่มในเกมของฉัน

```text
Discover
  → พิมพ์ชื่อเกม
  → Results (ชื่อใกล้เคียง + ปี + thumbnail)
  → กรองจำนวนคน / เวลา / ความซับซ้อน / category
  → Quick add หรือเปิด Game detail
  → เลือกสถานะ
  → บันทึกสำเร็จ
  → อยู่หน้าเดิมและเห็นสถานะใหม่ทันที
```

ข้อกำหนด:

- Search ทำงานเมื่อ submit หรือหลังหยุดพิมพ์ช่วงสั้น ๆ; ต้องยกเลิก request เก่าเมื่อ query เปลี่ยน
- Result card มี action `+ เพิ่ม` หนึ่งจุด เปิด popover/bottom sheet ของสถานะ
- การเพิ่มสถานะเป็น optimistic ได้ แต่ต้องย้อนค่ากลับและแสดง error ใกล้ action หากบันทึกไม่สำเร็จ
- ถ้าชื่อซ้ำ ให้ปีที่เผยแพร่และชนิดรายการช่วยแยก; MVP ควรแสดงเฉพาะ board game ที่รองรับ
- Filter ที่เลือกต้องปรากฏเป็น removable chips และมี `ล้างทั้งหมด`
- Back จาก Game detail ต้องคืน query, filters และตำแหน่ง scroll เดิม

### 6.3 บันทึกการเล่นล่าสุด

```text
Global “บันทึกการเล่น”
  → เลือกเกม (Recent / My Games / Search)
  → วันที่และเวลา (default: วันนี้)
  → จำนวนผู้เล่น + ระยะเวลา
  → เพิ่มผู้เล่น/ชื่อเล่น (optional)
  → ผลลัพธ์ ผู้ชนะ คะแนน สถานที่ และโน้ต (optional)
  → Review summary
  → Save
  → Success: ดูบันทึก / บันทึกอีกเกม / กลับหน้าหลัก
```

ข้อกำหนด:

- หลังเลือกเกมแล้วอนุญาต `บันทึกแบบเร็ว` ด้วยเกม + วันที่ + จำนวนผู้เล่นเท่านั้น
- ค่า duration และ player count อาจเสนอจากข้อมูลเกม แต่ผู้ใช้แก้ได้
- รายชื่อเพื่อนใน MVP เป็น display name ใน session ได้โดยไม่สร้างบัญชีให้บุคคลนั้น
- ปุ่มลบ session ใช้ Alert Dialog และบอกผลกระทบว่าสถิติจะถูกคำนวณใหม่
- ถ้าเครือข่ายหลุดระหว่างกรอก ให้เก็บ draft ในเครื่องโดยไม่เก็บข้อมูลอ่อนไหวเกินจำเป็น และแจ้งว่ากู้คืน draft แล้ว

### 6.4 ดูและตอบสนองต่อเกมแนะนำ

```text
Dashboard / Recommendation section
  → ดูเหตุผลที่แนะนำ
  → เปิด Game detail
  ├─ เพิ่มเป็น “อยากเล่น” → ใช้เป็น positive signal
  ├─ เพิ่มเป็น “เกมโปรด” → ใช้เป็น strong positive signal
  └─ “ไม่สนใจ” → ซ่อน + ขอเหตุผลแบบ optional
```

- ต้องมี `ทำไมถึงแนะนำเกมนี้` ที่อ่านได้ ไม่แสดง score ภายในหรือกล่าวอ้างว่า AI
- `ไม่สนใจ` undo ได้จาก toast ชั่วคราวและแก้คืนได้ใน Settings > Preferences
- เมื่อ recommendation ยังไม่พร้อม ใช้รายการ popular/accessible ที่ระบุว่า `เกมน่าสนใจในชุมชน` ไม่แอบอ้างว่า personalized

### 6.5 แชร์โปรไฟล์เพื่อชวนเล่น

```text
My Profile
  → Preview public profile
  → ตรวจ visibility
  → Share
  ├─ Copy link
  ├─ Native share (อุปกรณ์ที่รองรับ)
  └─ QR code (optional หลัง MVP)
  → ผู้รับเปิด /u/[username] โดยไม่ต้อง login
  → ดูเกมโปรด + อยากเล่น + พื้นที่โดยประมาณ
  → Copy invitation / ช่องทางติดต่อที่เจ้าของอนุญาต
```

- ก่อนแชร์ครั้งแรก แสดงข้อความสรุปว่าข้อมูลใดเปิดสาธารณะ พร้อมลิงก์แก้ privacy
- ห้ามแสดงอีเมล เบอร์โทร ตำแหน่งละเอียด หรือรายชื่อบุคคลใน session โดยค่าเริ่มต้น
- หากเจ้าของปิดโปรไฟล์ แสดงหน้า `โปรไฟล์นี้เป็นส่วนตัว` โดยไม่เปิดเผยว่าบัญชีถูกลบ/ระงับหรือมีข้อมูลอะไร

### 6.6 แก้ privacy และตรวจผลลัพธ์

```text
Settings > Privacy
  → เลือก visibility ต่อกลุ่มข้อมูล
  → Save
  → เปิด Public preview
  → ยืนยันผลลัพธ์
```

ระดับ visibility ใน MVP:

- `สาธารณะ`: ทุกคนที่มีลิงก์เห็นได้
- `สมาชิกเท่านั้น`: ผู้ที่ login เท่านั้น (ใช้เฉพาะเมื่อมีเหตุผลชัดเจน)
- `เฉพาะฉัน`: เจ้าของเห็นเท่านั้น

ข้อมูลติดต่อและพื้นที่ควร default เป็น `เฉพาะฉัน`; เกมโปรดและเกมที่อยากเล่น default เป็น `สาธารณะ` แต่ผู้ใช้เห็นและเปลี่ยนได้ใน onboarding

## 7. State, Feedback, Error และ Empty-state Design

### 7.1 กฎร่วมทุกหน้า

| State | รูปแบบ UX |
|---|---|
| Initial loading | ใช้ structural skeleton ที่มีรูปทรงใกล้เนื้อหาจริง ไม่ใช้ spinner กลางหน้าสำหรับทั้งหน้า |
| Background refresh | คงข้อมูลเดิมไว้ แสดงสถานะขนาดเล็ก `กำลังอัปเดต…` และไม่ block interaction |
| Action loading | ปิดเฉพาะปุ่มที่กำลังทำงาน คง label พร้อมข้อความ `กำลังบันทึก…` และป้องกัน submit ซ้ำ |
| Success | เปลี่ยน UI ต้นทางให้เห็นผลทันที; ใช้ toast สำหรับผลเสริม ไม่ใช้ toast เป็นหลักฐานเดียว |
| Validation error | แสดงใต้ field พร้อมสรุปด้านบนเมื่อหลาย field; focus ไป error แรกหลัง submit |
| Server error | แสดงใกล้ action พร้อม `ลองอีกครั้ง`; เก็บ input/draft ไว้ |
| Offline | แถบสถานะไม่รบกวน: `ออฟไลน์อยู่ การเปลี่ยนแปลงบางอย่างยังไม่ถูกบันทึก` |
| Empty state | บอกเหตุผลสั้น ๆ และมี CTA ชัดเจนเพียงหนึ่งรายการ |
| Permission denied | อธิบายสิ่งที่ดูไม่ได้โดยไม่เปิดเผยข้อมูล และมีทางกลับที่ปลอดภัย |
| Destructive action | Alert Dialog: ชื่อสิ่งที่จะลบ ผลกระทบ ปุ่มยกเลิกเป็น default focus |

### 7.2 State เฉพาะ BGG integration

| เหตุการณ์ | สิ่งที่ผู้ใช้เห็น |
|---|---|
| ค้นหายังไม่เริ่ม | ตัวอย่างคำค้นและ game discovery chips |
| Query สั้น/คลุมเครือ | คำแนะนำให้พิมพ์ชื่อเพิ่ม โดยไม่ใช้สี error |
| กำลังค้นหา | Skeleton result 4–6 แถว และประกาศสถานะผ่าน live region |
| ไม่พบเกม | `ไม่พบ “…”` + CTA `ล้างตัวกรอง`; เสนอให้ตรวจการสะกด |
| BGG ตอบช้า | คง skeleton/ข้อมูล cache พร้อม `ใช้เวลานานกว่าปกติ` และปุ่ม retry เมื่อ timeout |
| BGG ใช้งานไม่ได้แต่มี cache | แสดงผล cache พร้อม `ข้อมูลอาจไม่ล่าสุด` และเวลาอัปเดตโดยประมาณ |
| BGG ใช้งานไม่ได้และไม่มี cache | Error ภายในพื้นที่ผลค้นหา ไม่ทำให้ navigation หรือเกมของฉันล่ม |
| รูปโหลดไม่ได้ | Placeholder ที่มีชื่อเกม ไม่ใช้ alt text ซ้ำกับข้อความชื่อเกมข้างภาพ |
| รายละเอียดบางส่วนไม่มี | ซ่อน field หรือแสดง `ไม่มีข้อมูล` เฉพาะ field สำคัญ ห้ามแสดง `0` แทน missing |

### 7.3 Empty states รายหน้า

| หน้า/ส่วน | ข้อความ | CTA หลัก |
|---|---|---|
| Dashboard ก่อนมีข้อมูล | `เริ่มสร้างโปรไฟล์ผู้เล่นของคุณ` | `เลือกเกมที่คุณชอบ` |
| เกมของฉัน | `ยังไม่มีเกมในรายการ` | `ค้นหาเกม` |
| ประวัติการเล่น | `ยังไม่มีบันทึกการเล่น` | `บันทึกเกมแรก` |
| Recommendation ยังไม่มี signal | `บอกสิ่งที่คุณชอบ แล้วเราจะหาเกมที่ใกล้เคียงให้` | `ตั้งค่าความชอบ` |
| เกมโปรดบน public profile | `ผู้เล่นคนนี้ยังไม่ได้แสดงเกมโปรด` | ไม่มี CTA สำหรับผู้เยี่ยมชม |
| ผลจาก filter ว่าง | `ไม่มีเกมที่ตรงกับตัวกรองทั้งหมด` | `ล้างตัวกรอง` |

## 8. Responsive Low-Fidelity Wireframes

Wireframe เป็นลำดับชั้นของข้อมูล ไม่ใช่ visual specification ระยะห่าง สี และ typography ให้ใช้ design tokens ของระบบในขั้น UI design

### 8.1 Onboarding

Desktop:

```text
+--------------------------------------------------------------------------+
| LOGO                                      บันทึกแล้วอัตโนมัติ | ออกจากระบบ |
+--------------------------------------------------------------------------+
|  Step 2 of 5   [========------------------]                              |
|                                                                          |
|  บอกเราว่าคุณชอบเกมแบบไหน              +----------------------------+  |
|  เลือกได้หลายรายการ                      | Preview                    |  |
|                                          | [Avatar] Display name      |  |
|  แนวเกม                                  | ชอบ: Strategy, Coop       |  |
|  [Strategy ✓] [Party] [Family ✓]         | เวลา: 30–90 นาที          |  |
|  [Cooperative ✓] [Abstract]              | Visibility: Public        |  |
|                                          +----------------------------+  |
|  ความซับซ้อนที่ชอบ                                                   |
|  ( ) เบา  (●) ปานกลาง  ( ) หนัก                                     |
|                                                                          |
|  [ข้ามตอนนี้]                                  [ย้อนกลับ] [ถัดไป →]     |
+--------------------------------------------------------------------------+
```

Mobile:

```text
+------------------------------+
| LOGO                  2 / 5   |
| [========------------]        |
|                              |
| คุณชอบเกมแบบไหน              |
| เลือกได้หลายรายการ           |
|                              |
| [Strategy ✓] [Party]         |
| [Family ✓]   [Co-op ✓]       |
| [Abstract]                   |
|                              |
| ความซับซ้อน                  |
| ( ) เบา                      |
| (●) ปานกลาง                 |
| ( ) หนัก                     |
|                              |
| [        ถัดไป →          ]  |
| [ข้ามตอนนี้]      [ย้อนกลับ] |
+------------------------------+
```

Responsive notes:

- Desktop ใช้ form หลัก + preview สองคอลัมน์; tablet/mobile ซ่อน preview ไว้หลัง `ดูตัวอย่างโปรไฟล์`
- CTA mobile อยู่หลังเนื้อหา ไม่ fixed ทับ keyboard; touch target อย่างน้อย 44×44 CSS px
- Chip ต้อง wrap ตามเนื้อหาและมีสถานะ selected ที่ไม่พึ่งสีเพียงอย่างเดียว

### 8.2 Dashboard

Desktop:

```text
+--------------------------------------------------------------------------+
| LOGO | หน้าหลัก | ค้นหาเกม | เกมของฉัน | ประวัติ       [+ บันทึกการเล่น] |
+--------------------------------------------------------------------------+
| สวัสดี, MeepleMai                         [ดูโปรไฟล์] [แชร์โปรไฟล์]      |
| พร้อมหาเกมถัดไปหรือยัง?                                                |
|                                                                          |
| +----------------+ +----------------+ +----------------+                  |
| | เล่นทั้งหมด 42 | | เดือนนี้ 6     | | ชั่วโมงรวม 58 |                  |
| +----------------+ +----------------+ +----------------+                  |
|                                                                          |
| เกมที่น่าจะถูกใจ                                      [ดูทั้งหมด →]     |
| [Game card] [Game card] [Game card] [Game card]                           |
|  เหตุผล...   เหตุผล...   เหตุผล...   เหตุผล...                            |
|                                                                          |
| +--------------------------------------+ +------------------------------+ |
| | เล่นล่าสุด                            | | อยากเล่นต่อไป               | |
| | Game A · เมื่อวาน · 4 คน             | | [Game] [Game] [Game]         | |
| | Game B · 5 ก.ค. · 2 คน               | |                              | |
| | [ดูประวัติทั้งหมด]                    | | [เปิดเกมของฉัน]              | |
| +--------------------------------------+ +------------------------------+ |
| Powered by BGG ↗                                                        |
+--------------------------------------------------------------------------+
```

Mobile:

```text
+------------------------------+
| LOGO        [Search] [Avatar] |
| สวัสดี, MeepleMai            |
| พร้อมหาเกมถัดไปหรือยัง?       |
|                              |
| เล่น 42 | เดือนนี้ 6 | 58 ชม. |
|                              |
| เกมที่น่าจะถูกใจ      ดูทั้งหมด|
| [Image] Game A               |
| เพราะคุณชอบ cooperative      |
| [อยากเล่น]         [เพิ่มเติม] |
|                              |
| เล่นล่าสุด                   |
| Game B · เมื่อวาน · 4 คน     |
| Game C · 5 ก.ค. · 2 คน      |
|                              |
| อยากเล่นต่อไป        ดูทั้งหมด|
| [Game] [Game] →              |
+------------------------------+
| Home | Search | Log | Games | Me |
+------------------------------+
```

Responsive notes:

- สถิติ desktop เป็น cards; mobile เป็นแถวสรุปที่เลื่อนได้เฉพาะเมื่อจำเป็น และตัวเลขใช้ `tabular-nums`
- Recommendation mobile เป็น card แนวตั้งหนึ่งใบต่อแถว ห้าม carousel ที่ซ่อนเนื้อหาโดยไม่มีทางเลือก `ดูทั้งหมด`
- เมื่อ onboarding ไม่ครบ ให้แทน recommendation section ด้วย empty state + CTA เดียว

### 8.3 Search / Discover

Desktop:

```text
+--------------------------------------------------------------------------+
| LOGO | หน้าหลัก | ค้นหาเกม | เกมของฉัน | ประวัติ       [+ บันทึกการเล่น] |
+--------------------------------------------------------------------------+
| ค้นหาเกม                                                                 |
| [ ค้นหาด้วยชื่อเกม เช่น Azul...                              ] [ค้นหา]    |
|                                                                          |
| +----------------------+ +---------------------------------------------+ |
| | ตัวกรอง              | | ผลลัพธ์ 128 รายการ          Sort: เกี่ยวข้อง | |
| | Players [2]–[5]      | | [img] Azul (2017)       2–4 | 30–45m       | |
| | Time    [30]–[90]    | |       Abstract · Family       [+ เพิ่ม] [>] | |
| | Complexity [กลาง]    | |---------------------------------------------| |
| | Category [Family]    | | [img] Azul: Summer...     2–4 | 30–45m       | |
| | [ล้างทั้งหมด]        | |       Abstract · Strategy     [+ เพิ่ม] [>] | |
| +----------------------+ +---------------------------------------------+ |
|                                                                          |
| Data and images from BoardGameGeek · Powered by BGG ↗                    |
+--------------------------------------------------------------------------+
```

Mobile:

```text
+------------------------------+
| ←  ค้นหาเกม                  |
| [ Azul...              ][🔍] |
| [ตัวกรอง 2] [เรียง: เกี่ยวข้อง]|
| [2–4 คน ×] [ไม่เกิน 60 นาที ×]|
|                              |
| 24 ผลลัพธ์                   |
| +--------------------------+ |
| |[img] Azul (2017)         | |
| |      2–4 คน · 30–45 นาที | |
| |      Abstract · Family   | |
| | [     + เพิ่มเกม      ]  | |
| +--------------------------+ |
| +--------------------------+ |
| |[img] Azul: Summer...     | |
| | ...                      | |
| +--------------------------+ |
| Powered by BGG ↗             |
+------------------------------+
| Home | Search | Log | Games | Me |
+------------------------------+
```

Responsive notes:

- Mobile filters เปิดใน bottom sheet/drawer ที่ใช้ accessible dialog primitive; แสดงจำนวน filter บน trigger
- Result list ใช้ list semantics; title เป็นลิงก์ ส่วน `+ เพิ่มเกม` เป็น button แยกกัน
- หลีกเลี่ยง infinite scroll ใน MVP; ใช้ `โหลดเพิ่มเติม` หรือ pagination เพื่อรักษาตำแหน่งและรองรับ keyboard

### 8.4 Game Detail

Desktop:

```text
+--------------------------------------------------------------------------+
| LOGO | หน้าหลัก | ค้นหาเกม | เกมของฉัน | ประวัติ       [+ บันทึกการเล่น] |
+--------------------------------------------------------------------------+
| ← กลับไปผลค้นหา                                                        |
| +----------------------+ +---------------------------------------------+ |
| |                      | | Cascadia (2021)                             | |
| |      Cover image     | | 1–4 คน · 30–45 นาที · อายุ 10+              | |
| |                      | | ความซับซ้อน: ปานกลาง                        | |
| +----------------------+ | [อยากเล่น ✓] [+ สถานะอื่น] [บันทึกการเล่น]   | |
|                          +---------------------------------------------+ |
|                                                                          |
| เกี่ยวกับเกม                                                              |
| คำอธิบายแบบย่อ...                                      [อ่านเพิ่มเติม] |
|                                                                          |
| Categories                 Mechanics                 Credits             |
| Strategy, Family           Tile placement           Designer...         |
|                                                                          |
| เกมที่คล้ายกัน                                                         |
| [Game] [Game] [Game]                                                      |
|                                                                          |
| ข้อมูลและรูปภาพจาก BoardGameGeek  [เปิดหน้าบน BGG ↗]                    |
+--------------------------------------------------------------------------+
```

Mobile:

```text
+------------------------------+
| ← ผลค้นหา          [Share]   |
| [       Cover image        ] |
| Cascadia (2021)              |
| 1–4 คน · 30–45 นาที · 10+   |
| ความซับซ้อน: ปานกลาง        |
|                              |
| [      อยากเล่น          ]  |
| [สถานะอื่น] [บันทึกการเล่น]  |
|                              |
| เกี่ยวกับเกม                 |
| คำอธิบายแบบย่อ...            |
| [อ่านเพิ่มเติม]               |
|                              |
| Categories / Mechanics       |
| [Strategy] [Tile placement]  |
|                              |
| เกมที่คล้ายกัน               |
| [Game] [Game] →              |
| ข้อมูลจาก BGG · เปิดต้นฉบับ ↗ |
+------------------------------+
```

Responsive notes:

- ภาพใช้ aspect ratio คงที่และกำหนดพื้นที่ล่วงหน้าเพื่อลด layout shift
- Description ยาวใช้ line clamp พร้อมปุ่มจริงที่เปลี่ยน `aria-expanded`; ไม่ใช้ข้อความตัดที่อ่านต่อไม่ได้
- Rating จาก BGG ต้องติด label แหล่งที่มาและไม่ปะปนกับคะแนนส่วนตัวของผู้ใช้

### 8.5 Log a Play

Desktop:

```text
+--------------------------------------------------------------------------+
| ← ยกเลิก                     บันทึกการเล่น                                |
+--------------------------------------------------------------------------+
| +--------------------------------------------------+ +------------------+ |
| | 1. เกม *                                         | | สรุป             | |
| | [ Search เกม / เลือกจากเกมล่าสุด...           ] | | [Game cover]     | |
| | [Recent A] [Recent B] [Recent C]                  | | Cascadia         | |
| |                                                   | | วันนี้ · 4 คน    | |
| | 2. วันที่ * [11/07/2026]  เวลา [19:00]            | | 60 นาที          | |
| | 3. จำนวนผู้เล่น * [-] [4] [+]                     | |                  | |
| | 4. ระยะเวลา [60] นาที                             | | [บันทึกแบบเร็ว]  | |
| | 5. ผู้เล่นและผลลัพธ์            [ขยาย optional]   | +------------------+ |
| | 6. สถานที่ / โน้ต               [ขยาย optional]   |                      |
| |                                                   |                      |
| | [ยกเลิก]                        [บันทึกการเล่น]    |                      |
| +--------------------------------------------------+                      |
+--------------------------------------------------------------------------+
```

Mobile:

```text
+------------------------------+
| ← ยกเลิก    บันทึกการเล่น    |
|                              |
| เกม *                         |
| [ค้นหาหรือเลือกเกม...       ] |
| ล่าสุด: [A] [B] [C] →        |
|                              |
| วันที่ *                      |
| [11/07/2026]  [19:00]        |
|                              |
| จำนวนผู้เล่น *                |
| [ − ]       4 คน       [ + ] |
|                              |
| ระยะเวลา [ 60 ] นาที          |
|                              |
| [เพิ่มผู้เล่นและผลลัพธ์  ›]    |
| [เพิ่มสถานที่และโน้ต      ›]   |
|                              |
| [     บันทึกการเล่น       ]  |
+------------------------------+
```

Responsive notes:

- Field ที่จำเป็นแสดงก่อน optional sections และใช้ native input ที่เหมาะกับวัน เวลา และตัวเลข
- เมื่อ submit ผิดพลาด ให้เลื่อนไปและ focus field แรกที่ผิด โดยคงค่าทุก field
- ถ้าเปิดจาก Game detail ให้ preselect เกม; ถ้าเปิดจาก session เดิมด้วย `บันทึกอีกครั้ง` ให้ copy เฉพาะเกม จำนวนคน และ duration ไม่ copy ผู้ชนะ/คะแนนโดยไม่แจ้ง

### 8.6 Public Profile

Desktop:

```text
+--------------------------------------------------------------------------+
| LOGO                     [ค้นหาเกม]              [เข้าสู่ระบบ] [สมัคร]    |
+--------------------------------------------------------------------------+
| +--------------------------------------------------------------------+   |
| | [Avatar]  MeepleMai                         [แชร์] [ชวนเล่นเกมนี้]   |   |
| | Casual strategist · Bangkok area                                 |   |
| | ชอบ cooperative, tile placement · มักเล่น 2–4 คน · 30–90 นาที    |   |
| | กำลังมองหากลุ่มเล่น ●                                            |   |
| +--------------------------------------------------------------------+   |
|                                                                          |
| เกมโปรด                                                                  |
| [Game] [Game] [Game] [Game]                                               |
|                                                                          |
| เกมที่อยากเล่น                                                           |
| [Game] [Game] [Game] [Game]                                               |
|                                                                          |
| เล่นล่าสุด (เฉพาะที่เจ้าของเปิดเผย)       สถิติโดยย่อ                    |
| Game A · 2 วันที่แล้ว                      42 plays · 18 games             |
| Game B · 1 สัปดาห์ก่อน                    ชอบเล่นที่สุด: Cooperative      |
|                                                                          |
| [รายงานโปรไฟล์]                         Powered by BGG ↗                  |
+--------------------------------------------------------------------------+
```

Mobile:

```text
+------------------------------+
| LOGO             [Share] [⋯] |
|          [Avatar]            |
|          MeepleMai           |
| Casual strategist            |
| Bangkok area                 |
| มักเล่น 2–4 คน · 30–90 นาที  |
| ● กำลังมองหากลุ่มเล่น         |
|                              |
| [      ชวนเล่นเกมนี้       ] |
|                              |
| เกมโปรด              ดูทั้งหมด|
| [Game] [Game] →              |
|                              |
| เกมที่อยากเล่น        ดูทั้งหมด|
| [Game] [Game] →              |
|                              |
| เล่นล่าสุด                   |
| Game A · 2 วันที่แล้ว        |
|                              |
| สถิติ  42 plays · 18 games   |
| Powered by BGG ↗             |
+------------------------------+
```

Responsive notes:

- เจ้าของโปรไฟล์เห็น `แก้ไขโปรไฟล์` และ `ดูแบบสาธารณะ`; ผู้เยี่ยมชมไม่เห็น controls สำหรับเจ้าของ
- `ชวนเล่นเกมนี้` ใน MVP อาจเปิด share composer ที่ให้เลือกหนึ่งเกมและ copy ข้อความ; ไม่สื่อว่ามี chat หากยังไม่มี
- พื้นที่แสดงระดับจังหวัด/เขตกว้าง ๆ เท่านั้น และไม่ฝังแผนที่ตำแหน่งส่วนบุคคล
- Public page ไม่มี bottom navigation ของสมาชิกสำหรับ guest เพื่อไม่สร้าง dead ends

### 8.7 Settings

Desktop:

```text
+--------------------------------------------------------------------------+
| LOGO | หน้าหลัก | ค้นหาเกม | เกมของฉัน | ประวัติ       [+ บันทึกการเล่น] |
+--------------------------------------------------------------------------+
| การตั้งค่า                                                                |
| +----------------------+ +---------------------------------------------+ |
| | บัญชี                | | ความเป็นส่วนตัว                             | |
| | ความชอบ              | | โปรไฟล์ทั้งหมด   [สาธารณะ          v]      | |
| | ความเป็นส่วนตัว  ●   | | เกมโปรด          [สาธารณะ          v]      | |
| | การแจ้งเตือน          | | เกมที่อยากเล่น    [สาธารณะ          v]      | |
| | ข้อมูลของฉัน          | | เล่นล่าสุด        [เฉพาะฉัน         v]      | |
| +----------------------+ | พื้นที่            [เฉพาะฉัน         v]      | |
|                          | ช่องทางติดต่อ       [เฉพาะฉัน         v]      | |
|                          |                                             | |
|                          | [ดูตัวอย่างโปรไฟล์สาธารณะ]     [บันทึก]     | |
|                          +---------------------------------------------+ |
|                                                                          |
| Danger zone: [ส่งออกข้อมูล] [ลบบัญชี…]                                   |
+--------------------------------------------------------------------------+
```

Mobile:

```text
+------------------------------+
| ←  การตั้งค่า                |
| [บัญชี] [ความชอบ] [Privacy] →|
|                              |
| ความเป็นส่วนตัว              |
|                              |
| โปรไฟล์ทั้งหมด               |
| [สาธารณะ                  v] |
| เกมโปรด                      |
| [สาธารณะ                  v] |
| เกมที่อยากเล่น               |
| [สาธารณะ                  v] |
| เล่นล่าสุด                   |
| [เฉพาะฉัน                 v] |
| พื้นที่                      |
| [เฉพาะฉัน                 v] |
|                              |
| [ดูตัวอย่างแบบสาธารณะ]       |
| [       บันทึก           ]  |
|                              |
| ข้อมูลของฉัน                 |
| [ส่งออกข้อมูล] [ลบบัญชี…]     |
+------------------------------+
```

Responsive notes:

- Desktop ใช้ side navigation; mobile ใช้หน้ารายการหมวดแล้ว drill-in หรือ horizontal tabs ที่ scroll ได้และมี label ครบ
- Save button เปิดใช้งานเมื่อมีการเปลี่ยนแปลง; หากออกจากหน้าก่อนบันทึก ให้เตือนเมื่อมี unsaved changes จริงเท่านั้น
- `ลบบัญชี` ใช้ Alert Dialog และอาจต้องยืนยันตัวตนซ้ำ; ห้ามวางติดกับ Save

## 9. Responsive Layout Rules

ใช้ Tailwind default breakpoints และปรับตามเนื้อหา:

| ขนาด | แนวทาง |
|---|---|
| Mobile `< 640px` | หนึ่งคอลัมน์, full-width primary CTA, bottom navigation, filter ใน sheet |
| Small/Tablet `640–1023px` | หนึ่งหรือสองคอลัมน์ตามเนื้อหา, card grid 2 คอลัมน์, navigation แบบ mobile |
| Desktop `≥ 1024px` | content container, side filters/summary, card grid 3–4 คอลัมน์ |

ข้อกำหนด:

- Container ใช้ max-width จาก Tailwind scale และ padding มาตรฐาน; ไม่ใช้ค่าพิกเซลสุ่ม
- หน้าฟอร์มจำกัดความกว้างบรรทัดเพื่ออ่านง่าย ไม่ยืด input เต็มจอกว้างโดยไม่มีเหตุผล
- Card grid ใช้ CSS grid; รายการ search ใช้ list layout เพื่อเทียบข้อมูลได้ง่าย
- ห้ามใช้ `h-screen`; ใช้ `min-h-dvh`/`h-dvh` เมื่อจำเป็น และทดสอบ mobile browser chrome
- Fixed/sticky elements ต้องไม่บัง focused element, error message หรือท้ายเนื้อหา
- รองรับข้อความไทยยาวขึ้น 30% โดยไม่ตัด CTA สำคัญ; ใช้ line clamp เฉพาะเนื้อหาทุติยภูมิ

## 10. Component Inventory

| Component | ใช้ที่ | หมายเหตุพฤติกรรม |
|---|---|---|
| App header / Bottom nav | ทุกหน้าสมาชิก | active state มีทั้งรูปทรง/indicator และข้อความ |
| Game card (compact/full) | Dashboard, Search, Profile | title, year, thumbnail, metadata, status action |
| Game status menu | ทุกจุดที่เพิ่มเกม | primitive เดียวกัน; desktop popover, mobile sheet |
| Search field | Discover, onboarding, log play | label ที่เข้าถึงได้, clear button, submit behavior ชัดเจน |
| Filter panel/sheet | Discover, Library | removable chips สะท้อน state เดียวกัน |
| Play form | New/Edit play | required ก่อน optional, draft recovery |
| Visibility select | Onboarding, Settings | มีคำอธิบายผลของแต่ละระดับ ไม่ใช้ icon อย่างเดียว |
| Stats summary | Dashboard, Profile | ตัวเลข `tabular-nums`; มีข้อความแทนกราฟ |
| Recommendation card | Dashboard | แสดงเหตุผล, feedback และ add status |
| Skeleton | รายการ/รายละเอียด | โครงสร้างตรงกับ content จริง ไม่มี animation ที่รบกวน |
| Empty state | ทุก collection | ข้อความสั้น + CTA เดียว |
| Alert dialog | Delete/irreversible | accessible primitive, cancel เป็น default focus |
| Toast | Undo/ผลเสริม | ไม่ใช่ช่องทางเดียวของ error หรือ success |
| BGG attribution | Game pages/results/footer | แสดง `Powered by BGG` และลิงก์ต้นทาง |

## 11. Accessibility Requirements

เป้าหมายขั้นต่ำคือ WCAG 2.2 ระดับ AA สำหรับ flow หลัก

### โครงสร้างและ keyboard

- ทุกหน้ามี `<main>` หนึ่งจุด, heading hierarchy ต่อเนื่อง และ skip link ไปเนื้อหาหลัก
- ทุก interaction ใช้ element ที่ถูกชนิด: link สำหรับนำทาง, button สำหรับ action, form control สำหรับ input
- ใช้ accessible primitives จากระบบเดียวกัน (เช่น Radix ที่มากับ shadcn/ui หากเลือก stack นี้) สำหรับ Dialog, Alert Dialog, Popover, Select และ Tabs; ไม่สร้าง keyboard/focus behavior เอง
- Focus indicator ต้องเห็นชัดและไม่ถูก `overflow`, sticky header หรือ bottom nav บัง
- Modal ต้อง trap focus, คืน focus ให้ trigger เมื่อปิด และปิดด้วย Escape ยกเว้นขั้นยืนยันที่มีเหตุผลชัดเจน
- Card ห้ามซ้อน interactive element ภายในลิงก์ทั้งใบ; title link และ action button ต้องแยก focus target

### Form และ feedback

- ทุก field มี visible label; placeholder ไม่ใช้แทน label
- ระบุ required ด้วยข้อความ/สัญลักษณ์ที่อธิบาย และเชื่อม error ผ่าน `aria-describedby`
- Error ต้องระบุวิธีแก้ ไม่ใช้เพียง “ข้อมูลไม่ถูกต้อง” และต้องอยู่ใกล้ต้นเหตุ
- ไม่ปิดกั้น paste ใน input/textarea และไม่ล้างค่าหลัง request ล้มเหลว
- Async search ใช้ live region แบบสุภาพเพื่อประกาศ `พบ 24 เกม` หรือ `ค้นหาไม่สำเร็จ` โดยไม่ประกาศทุก keystroke
- Success ที่เปลี่ยนสถานะต้องมองเห็นใน control ต้นทาง เช่น `อยากเล่น ✓` ไม่พึ่ง toast เพียงอย่างเดียว

### สี ตัวอักษร รูป และ motion

- ข้อความปกติมี contrast อย่างน้อย 4.5:1 และข้อความขนาดใหญ่ 3:1; UI component/focus indicator อย่างน้อย 3:1
- สถานะห้ามสื่อด้วยสีอย่างเดียว ต้องมี label, icon หรือรูปทรงร่วมด้วย
- Body text บน mobile ไม่ต่ำกว่า 16 CSS px; รองรับ zoom 200% โดยไม่สูญเสียข้อมูลหรือ action
- Heading ใช้ `text-balance`, body ใช้ `text-pretty`, ตัวเลขสถิติใช้ `tabular-nums`
- รูปปกเกมมี alt เป็นชื่อเกมเมื่อรูปให้ข้อมูล; ถ้าชื่ออยู่ติดกันและรูปเป็นเพียงตกแต่งให้ใช้ alt ว่างเพื่อลดการอ่านซ้ำ
- Icon-only button ต้องมี accessible name/`aria-label` แต่ใน action สำคัญควรมี visible label
- ไม่เพิ่ม animation โดยไม่มีเหตุผล; feedback ที่จำเป็นไม่เกิน 200ms, ใช้เฉพาะ `opacity`/`transform` และรองรับ `prefers-reduced-motion`

### Touch และ responsive

- Touch target อย่างน้อย 44×44 CSS px และมีระยะห่างพอไม่ให้กดผิด
- ทดสอบ orientation, text resize, browser zoom และ keyboard overlay
- Bottom sheet และ fixed navigation ต้องคำนึงถึง safe area
- ตารางหรือกราฟต้องมีข้อความสรุป/รายการข้อมูลทางเลือก และไม่บังคับเลื่อนสองแกนเพื่อทำ flow หลัก

## 12. UI Baseline Constraints

ข้อกำหนดนี้ใช้เป็น guardrail ตอนสร้าง component และหน้าเว็บ:

- ใช้ Tailwind CSS defaults และ design tokens ของโปรเจกต์ก่อนสร้างค่า arbitrary
- ใช้ component primitives ที่มีอยู่ก่อน และไม่ผสม primitive systems ใน interaction surface เดียวกัน
- ใช้ accent color เพียงหนึ่งสีต่อ view; ห้าม gradient, glow หรือเงาที่ทำหน้าที่เป็น affordance หลัก
- ใช้ Tailwind default shadow scale และ fixed z-index scale ที่ประกาศส่วนกลาง
- Square controls ใช้ `size-*`; conditional classes ใช้ `cn` (`clsx` + `tailwind-merge`)
- Loading ใช้ structural skeleton; empty state มี next action เดียวที่ชัดเจน
- Destructive/irreversible actions ใช้ Alert Dialog เสมอ
- Error แสดงติดกับ action/field ที่ก่อให้เกิด error
- ห้ามใช้ `h-screen`; fixed elements ต้องรองรับ safe-area inset
- Text หนาแน่นใช้ `truncate` หรือ `line-clamp` โดยมีทางอ่านฉบับเต็มเมื่อเนื้อหาสำคัญ
- ไม่แก้ letter spacing (`tracking-*`) โดยไม่มีข้อกำหนดจาก visual design
- ไม่ใช้ `will-change` นอก active animation และไม่ animate blur/backdrop ขนาดใหญ่
- หากจำเป็นต้องใช้ JavaScript animation ให้ใช้ `motion/react`; entrance ใช้ `ease-out`, interaction feedback ≤ 200ms และไม่ animate layout properties
- หลีกเลี่ยง `useEffect` เมื่อ state นั้นคำนวณจาก render logic ได้ เพื่อป้องกัน UI กระพริบและ state ไม่ตรงกัน

## 13. Privacy, Trust และ Community Safety

- Public profile ต้องมี `ดูแบบสาธารณะ` เพื่อให้เจ้าของตรวจสิ่งที่คนอื่นเห็นได้จริง
- Visibility เป็นรายกลุ่มข้อมูล ไม่ใช้ toggle เดียวที่ทำให้ข้อมูลอ่อนไหวทั้งหมดเปิดพร้อมกันโดยไม่อธิบาย
- Session ที่มีชื่อเพื่อนต้องไม่เผยแพร่ชื่อเหล่านั้นบน public profile โดยอัตโนมัติ
- พื้นที่ใช้ระดับกว้าง เช่น จังหวัด/เขต; ไม่ขอพิกัดบ้านหรือสถานที่ประจำเป็นค่าเริ่มต้น
- ช่องทางติดต่อแสดงเฉพาะที่ผู้ใช้กรอกและเปิดเผยเอง พร้อมข้อความเตือนก่อนเปิด public
- มี entry point `รายงานโปรไฟล์` และ `บล็อกผู้ใช้` เมื่อ community interaction เปิดใช้ แม้ moderation workflow เต็มรูปแบบอาจอยู่ phase ถัดไป
- การปิด/ลบบัญชีต้องอธิบาย retention, export และผลต่อ public URL อย่างชัดเจน
- ข้อมูล BGG กับข้อมูลที่ผู้ใช้สร้างต้องแสดงแหล่งที่มาต่างกัน โดยเฉพาะ rating และคำอธิบาย

## 14. UX Acceptance Criteria สำหรับ MVP

### Onboarding

- ผู้ใช้ผ่าน onboarding ด้วย keyboard อย่างเดียวได้
- ข้าม optional step แล้วเข้าสู่ Dashboard ได้โดยไม่เกิด dead end
- Refresh/ปิดแท็บแล้วกลับมาทำต่อจาก step ล่าสุดได้
- Username ซ้ำมีข้อความและทางเลือกที่แก้ได้ทันที
- ผู้ใช้เห็น public preview และ visibility ก่อนเผยแพร่โปรไฟล์

### Search และ Game detail

- Search state แยก initial, loading, results, no results, cached และ service error ได้ชัด
- Back navigation คืน query, filter และตำแหน่งเดิม
- เพิ่ม/เปลี่ยนสถานะเกมจาก result และ detail ได้โดย behavior เดียวกัน
- เมื่อ BGG ล่ม ข้อมูลส่วนตัวและ navigation ยังใช้งานได้
- ทุกหน้าที่ใช้ข้อมูล BGG มี attribution และ source link ที่เหมาะสม

### Log a play

- บันทึกแบบเร็วได้ด้วยข้อมูลจำเป็นเท่านั้น
- Validation error ไม่ล้างค่าที่กรอกและพา focus ไปจุดที่ต้องแก้
- Submit ซ้ำไม่สร้าง session ซ้ำ
- ลบ session ต้องยืนยันและบอกผลต่อสถิติ
- Draft ที่กู้คืนมีข้อความแจ้งและผู้ใช้ทิ้ง draft ได้

### Public profile และ Settings

- Public profile เปิดจากลิงก์ได้โดยไม่ login เมื่อเจ้าของตั้งเป็น public
- ผู้เยี่ยมชมไม่เห็นข้อมูลที่ตั้ง `สมาชิกเท่านั้น` หรือ `เฉพาะฉัน` แม้ตรวจ network response
- เจ้าของดู preview แบบ guest ได้โดยไม่ต้อง logout
- เปลี่ยน privacy แล้ว public preview สะท้อนผลทันทีหลังบันทึก
- Share link มี metadata สำหรับชื่อผู้เล่น คำแนะนำตัว และภาพที่ไม่เปิดเผยข้อมูลส่วนตัว

### Responsive และ Accessibility

- Flow หลักผ่านที่ความกว้าง 320px โดยไม่มี horizontal page scroll
- ใช้ keyboard ทำ onboarding, search/filter, add status, log play และ privacy settings ได้ครบ
- Screen reader รับรู้ heading, field errors, async search result count และ dialog state
- Focus ไม่ถูก header/bottom navigation บัง และกลับ trigger หลังปิด overlay
- UI รองรับ 200% zoom, reduced motion และสี contrast ตาม AA

## 15. ลำดับการทำ Prototype และทดสอบ

1. Prototype flow `Search → Game detail → อยากเล่น` เพื่อทดสอบ mental model ของสถานะเกม
2. Prototype `Onboarding → Dashboard recommendation` เพื่อวัดว่าข้อมูลที่ขอมากเกินไปหรือไม่
3. Prototype `Log a play แบบเร็ว` บนมือถือ โดยตั้งเป้ากรอกให้น้อยและย้อนแก้ได้
4. Prototype `Privacy settings → Public preview → Share` เพื่อยืนยันว่าผู้ใช้เข้าใจสิ่งที่เปิดเผย
5. ทดสอบกับผู้เล่นใหม่ ผู้เล่นประจำ และผู้จัดกลุ่มอย่างน้อยกลุ่มละหลายคน โดยวัด task completion, จุดลังเล และความเข้าใจคำว่า `อยากเล่น`, `เคยเล่นแล้ว`, `บันทึกการเล่น`
6. ตรวจ keyboard, screen reader, 320px, 200% zoom, slow network, offline และ BGG failure ก่อน visual polish

ผลจากการใช้ baseline นี้: หน้าจอควรสงบ อ่านลำดับได้ชัด และให้เกม/ตัวตนของผู้เล่นเป็นจุดเด่น โดยไม่พึ่ง gradient, animation หรือองค์ประกอบตกแต่งที่แย่งความสนใจจากงานหลัก
