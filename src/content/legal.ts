import type { Locale } from "@/i18n";
import type { LegalSection } from "@/components/legal-page";

interface LegalDocument {
  title: string;
  summary: string;
  sections: LegalSection[];
}

export function getLegalDocuments(locale: Locale) {
  if (locale === "th") {
    return {
      terms: {
        title: "ข้อตกลงของชุมชน",
        summary: "กติกาที่ช่วยให้ MeepleMate เป็นพื้นที่แบ่งปันตัวตนของผู้เล่นบอร์ดเกมอย่างปลอดภัย เป็นมิตร และไม่แสวงหากำไร",
        sections: [
          { title: "การใช้บริการ", paragraphs: ["คุณต้องมีอายุอย่างน้อย 18 ปี ใช้ข้อมูลบัญชีที่คุณควบคุม และรับผิดชอบต่อเนื้อหาที่เผยแพร่ ห้ามใช้บริการเพื่อการค้า โฆษณา หลอกลวง หรือรบกวนผู้อื่น"] },
          { title: "เนื้อหาและความปลอดภัย", paragraphs: ["คุณยังเป็นเจ้าของข้อความ รูป และข้อมูลการเล่นที่สร้างขึ้น แต่อนุญาตให้ระบบประมวลผลเท่าที่จำเป็นเพื่อแสดงฟีเจอร์ที่ขอ เราอาจซ่อนหรือลบเนื้อหาที่ผิดกติกาเพื่อปกป้องชุมชน"], bullets: ["ไม่เปิดเผยข้อมูลส่วนบุคคลของผู้อื่น", "ไม่คุกคาม เกลียดชัง หรือแอบอ้าง", "ไม่ส่งสแปม ฟิชชิง หรือลิงก์อันตราย"] },
          { title: "ข้อมูลจากบุคคลที่สาม", paragraphs: ["ข้อมูลเกมบางส่วนมาจาก BoardGameGeek และอยู่ภายใต้เงื่อนไขของแหล่งข้อมูลนั้น MeepleMate เป็นโครงการอิสระและไม่ได้รับการรับรองจาก BoardGameGeek"] },
          { title: "การเปลี่ยนแปลงและการยุติ", paragraphs: ["เราอาจปรับบริการหรือข้อตกลงเมื่อกฎหมาย นโยบายต้นทาง หรือความเสี่ยงของชุมชนเปลี่ยน โดยจะแจ้งการเปลี่ยนแปลงที่มีนัยสำคัญก่อนมีผลเมื่อทำได้"] },
        ],
      },
      privacy: {
        title: "ประกาศความเป็นส่วนตัว",
        summary: "เราเก็บข้อมูลเท่าที่จำเป็น ให้คุณควบคุมสิ่งที่เผยแพร่ และไม่ขายข้อมูลส่วนบุคคลของคุณ",
        sections: [
          { title: "ข้อมูลที่เราใช้", paragraphs: ["ข้อมูลบัญชีประกอบด้วยอีเมลและตัวระบุการเข้าสู่ระบบ ข้อมูลโปรไฟล์ประกอบด้วยชื่อแสดงผล ความชอบ พื้นที่แบบกว้าง และค่าความเป็นส่วนตัว ข้อมูลกิจกรรมประกอบด้วยคลังเกม ประวัติการเล่น และ feedback ที่คุณเลือกให้"], bullets: ["บันทึกระบบจะไม่เก็บ token, private note หรือช่องทางติดต่อแบบเต็ม", "ข้อมูล BGG แยกออกจากข้อมูลที่ผู้ใช้สร้าง", "analytics ใช้เหตุการณ์ขั้นต่ำและไม่บันทึกเนื้อหาส่วนตัว"] },
          { title: "เหตุผลและฐานการใช้ข้อมูล", paragraphs: ["เราใช้ข้อมูลเพื่อยืนยันตัวตน ให้บริการฟีเจอร์ที่คุณร้องขอ รักษาความปลอดภัย ป้องกันการใช้งานผิด และปรับปรุงความน่าเชื่อถือ เราไม่ใช้ข้อมูล BGG หรือข้อมูลส่วนตัวเพื่อฝึกโมเดล AI"] },
          { title: "สิ่งที่ผู้อื่นเห็น", paragraphs: ["โปรไฟล์เริ่มเป็นส่วนตัว การเลือก Public หรือ Unlisted ต้องเกิดจากคุณโดยชัดแจ้ง Unlisted หมายถึงทุกคนที่มีลิงก์เปิดได้ ไม่ใช่ข้อมูลส่วนตัว โน้ตส่วนตัว ผลการเล่น และชื่อผู้ร่วมเล่นจะไม่อยู่ใน public projection"] },
          { title: "การเก็บรักษาและสิทธิ", paragraphs: ["คุณดาวน์โหลด แก้ไข หรือขอลบบัญชีได้ เมื่อยืนยันการลบ โปรไฟล์สาธารณะจะถูกซ่อนทันทีและข้อมูลในระบบหลักจะถูกลบภายใน 30 วัน เว้นแต่ต้องเก็บหลักฐานความปลอดภัยตามที่กฎหมายอนุญาต สำเนาสำรองหมดอายุตามรอบการเก็บรักษา"] },
          { title: "ผู้ให้บริการและการติดต่อ", paragraphs: ["ระบบใช้ผู้ให้บริการโฮสต์ ฐานข้อมูล และตรวจข้อผิดพลาดเท่าที่จำเป็น ก่อนเปิด beta สาธารณะ ผู้ดำเนินโครงการจะเผยแพร่ช่องทางติดต่อด้านความเป็นส่วนตัวที่มีผู้ตรวจสอบจริง"] },
        ],
      },
      guidelines: {
        title: "แนวทางชุมชน",
        summary: "คุยเรื่องเกมได้เต็มที่ แต่ต้องเคารพคนที่อยู่รอบโต๊ะเสมอ",
        sections: [
          { title: "เป็นมิตรกับผู้เล่นทุกระดับ", paragraphs: ["อธิบายด้วยความอดทน ไม่เหยียดผู้เล่นใหม่ และไม่ใช้ความชอบหรือประสบการณ์เป็นเหตุลดคุณค่าคนอื่น"] },
          { title: "เนื้อหาที่ไม่อนุญาต", paragraphs: ["ห้ามการคุกคาม ความเกลียดชัง เนื้อหาทางเพศที่ไม่เหมาะสม การข่มขู่ การแอบอ้าง การเปิดเผยข้อมูลส่วนบุคคล สแปม ฟิชชิง และการละเมิดทรัพย์สินทางปัญญา"] },
          { title: "การรายงานและการบังคับใช้", paragraphs: ["รายงานจะได้รับเลขอ้างอิง ผู้ดูแลอาจเตือน ซ่อนเนื้อหา จำกัดการใช้งาน ระงับ หรือลบบัญชีตามความรุนแรงและประวัติ ทุก action สำคัญมี audit log และช่องทางอุทธรณ์"] },
        ],
      },
      sources: {
        title: "ข้อมูลเกมและแหล่งที่มา",
        summary: "เราแยกข้อมูลจาก BoardGameGeek ออกจากข้อมูลส่วนตัวของคุณและแสดงที่มาในทุกจุดที่เหมาะสม",
        sections: [
          { title: "BoardGameGeek", paragraphs: ["ชื่อเกม ปีเผยแพร่ รูปภาพ จำนวนผู้เล่น เวลา กลไก หมวดหมู่ และคะแนน BGG อาจมาจาก BoardGameGeek XML API2 เราแสดง Powered by BGG และลิงก์กลับไปยังหน้าต้นทาง"] },
          { title: "ความเป็นอิสระ", paragraphs: ["MeepleMate เป็นโครงการชุมชนแบบไม่แสวงหากำไร ไม่ใช่ผลิตภัณฑ์ของ BoardGameGeek และไม่ได้รับการรับรองจาก BoardGameGeek ไม่มีโฆษณา affiliate payment หรือการใช้ข้อมูล BGG เพื่อฝึก AI"] },
          { title: "ความสดและ fallback", paragraphs: ["ข้อมูลเกมถูก cache เพื่อลดคำขอและให้หน้าที่เคยเปิดยังใช้งานได้เมื่อ BGG ขัดข้อง หน้าเว็บจะแจ้งเมื่อใช้ข้อมูลเก่า ข้อมูลส่วนตัวและประวัติของคุณยังใช้งานได้โดยไม่พึ่ง BGG"] },
        ],
      },
    } satisfies Record<string, LegalDocument>;
  }

  return {
    terms: {
      title: "Terms of Community",
      summary: "The rules that keep MeepleMate a safe, friendly, non-commercial place to share your board game identity.",
      sections: [
        { title: "Using the service", paragraphs: ["You must be at least 18, use an account you control, and take responsibility for what you publish. Do not use the service for advertising, commercial solicitation, deception, or harassment."] },
        { title: "Content and safety", paragraphs: ["You keep ownership of the text, images, and play data you create, while allowing the service to process it only as needed for the features you request. We may hide or remove content that breaks these rules to protect the community."], bullets: ["Do not expose another person’s private information.", "Do not harass, promote hate, or impersonate others.", "Do not post spam, phishing, malware, or dangerous links."] },
        { title: "Third-party data", paragraphs: ["Some game metadata comes from BoardGameGeek and remains subject to its applicable terms. MeepleMate is an independent project and is not endorsed by BoardGameGeek."] },
        { title: "Changes and termination", paragraphs: ["We may adapt the service or these terms when laws, source policies, or community risks change. Where practical, material changes will be announced before they take effect."] },
      ],
    },
    privacy: {
      title: "Privacy Notice",
      summary: "We collect only what is needed, give you control over what is public, and never sell your personal information.",
      sections: [
        { title: "Information we use", paragraphs: ["Account information includes email and sign-in identifiers. Profile information includes display name, preferences, broad area, and visibility choices. Activity information includes your game library, play history, and feedback you choose to provide."], bullets: ["Logs exclude tokens, private notes, and full contact details.", "BGG source data stays separate from user-created information.", "Analytics records a minimal event set without private content."] },
        { title: "Why we use it", paragraphs: ["We use information to authenticate you, provide requested features, secure the service, prevent abuse, and improve reliability. We do not use BGG data or private user data to train AI models."] },
        { title: "What others can see", paragraphs: ["Profiles start private. Public or Unlisted visibility requires your clear choice. Unlisted means anyone with the link can open it; it is not private. Personal notes, detailed results, and participant names never enter the public projection."] },
        { title: "Retention and your rights", paragraphs: ["You can download, correct, or request deletion of your account. After confirmed deletion, the public profile is hidden immediately and primary-system data is removed within 30 days unless limited safety evidence may lawfully be retained. Backups expire on their retention cycle."] },
        { title: "Providers and contact", paragraphs: ["The service uses hosting, database, and error-monitoring providers only where needed. Before public beta, the operator will publish a monitored privacy contact and the applicable operator details."] },
      ],
    },
    guidelines: {
      title: "Community Guidelines",
      summary: "Talk about games freely, while always respecting the people around the table.",
      sections: [
        { title: "Welcome every experience level", paragraphs: ["Explain patiently, avoid gatekeeping, and never use taste or experience to diminish another person."] },
        { title: "Not allowed", paragraphs: ["Harassment, hate, sexual exploitation, threats, impersonation, disclosure of private information, spam, phishing, and intellectual-property abuse are not allowed."] },
        { title: "Reporting and enforcement", paragraphs: ["Reports receive a reference. Moderators may warn, hide content, limit features, suspend, or remove an account in proportion to severity and history. Material actions are audited and can be appealed."] },
      ],
    },
    sources: {
      title: "Game data and attribution",
      summary: "We keep BoardGameGeek source data separate from your information and show attribution wherever it is relevant.",
      sections: [
        { title: "BoardGameGeek", paragraphs: ["Game names, publication years, images, player counts, times, mechanics, categories, and BGG ratings may come from the BoardGameGeek XML API2. We show Powered by BGG and link to the original game page."] },
        { title: "Independence", paragraphs: ["MeepleMate is an independent, non-commercial community project. It is not a BoardGameGeek product and is not endorsed by BoardGameGeek. There are no ads, affiliate links, payments, or AI training on BGG data."] },
        { title: "Freshness and fallback", paragraphs: ["Game metadata is cached to reduce requests and keep previously viewed pages useful during a BGG outage. The interface indicates stale data. Your own library and play history continue to work without BGG."] },
      ],
    },
  } satisfies Record<string, LegalDocument>;
}
