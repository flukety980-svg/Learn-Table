# Learn-Table — ระบบจัดตารางสอนและภาระงานสอน

เว็บแอปพลิเคชันสำหรับจัดตารางสอนและคำนวณภาระงานสอน (วิทยาลัยเทคนิคระยอง — แผนกวิชาเทคโนโลยีสารสนเทศและการสื่อสาร) พัฒนาด้วย **React + TypeScript + Vite + Tailwind CSS + Firebase**

## ความสามารถหลัก
- **CRUD ข้อมูลพื้นฐาน 7 ส่วน:** ข้อมูลครู, รายวิชา, กลุ่มเรียน, แผนกวิชา, ห้องเรียน, ภาคเรียน, ข้อมูลสถานศึกษาและผู้ลงนาม 4 ตำแหน่ง
- **มอบหมายการสอน (Teaching Assignments):** จับคู่วิชา-ครู-กลุ่มเรียน (รองรับเรียนรวม/เรียนแยก)-ห้องเรียน และรูปแบบการแบ่งคาบ พร้อมสรุปภาระสอนครู 18–50 คาบ/สัปดาห์
- **เงื่อนไขการจัดตาราง (Hard & Soft Constraints):**
  - Hard: จันทร์–ศุกร์ 11 คาบ (`08:30–19:30`), พักกลางวันคาบ 4 หรือ 5 ทุกกลุ่มทุกวัน, สงวนวันพุธคาบ 8–9 เป็นคาบกิจกรรม, ห้ามครู/กลุ่ม/ห้องซ้อนทับ, ภาระสอนครู 18–50 คาบ/สัปดาห์
  - Soft: วัน/คาบที่ครูไม่สะดวกสอน และคาบ Home Room 1 คาบ/สัปดาห์
- **จัดตารางอัตโนมัติ & แก้ไขโต้ตอบได้:** มุมมองรายครู / รายกลุ่มเรียน / รายห้องเรียน พร้อมตัวตรวจจับการชนแบบ Real-time
- **พิมพ์รายงาน (A4 แนวนอน):** รูปแบบตารางสอนมาตรฐาน พร้อมส่งออก CSV

## การติดตั้งและใช้งาน
```bash
npm install
cp .env.example .env.local   # ใส่ค่า Firebase Config ใน .env.local
npm run dev                  # รันโหมดพัฒนา
npm test                     # รันชุดทดสอบ
npm run build                # สร้าง production build
```

> **หมายเหตุความปลอดภัย:** ห้าม commit ไฟล์ `.env`, `.env.local`, `GitHub.md` หรือไฟล์ที่มี Key/Token ขึ้น repository เด็ดขาด

## GitHub Actions & Firebase Hosting
- Workflow อยู่ที่ `.github/workflows/ci-deploy-firebase.yml` โดยจะรัน `npm run lint`, `npm test`, `npm run build`, อัปโหลด artifact `dist` และ deploy ไปยัง **Firebase Hosting** (`learn-table-eb0dc`) เมื่อ push ขึ้น branch `main` (ยังคง Repository เป็น Private ได้)
- หากต้องการให้ GitHub Actions deploy ขึ้น Firebase Hosting และเชื่อมต่อ Cloud Firestore ให้เพิ่ม Repository Secrets ใน **Settings → Secrets and variables → Actions**:
  - `FIREBASE_SERVICE_ACCOUNT` (Service Account JSON สำหรับ Firebase Hosting Deploy)
  - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`

