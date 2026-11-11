# API Reference: ระบบสื่อการสอนและจัดการชั้นเรียนออนไลน์

ทุก Endpoint อยู่ภายใต้ prefix `/api`
รูปแบบการตอบกลับมาตรฐาน:
- สำเร็จ: JSON ข้อมูล หรือ `{ ok: true }`
- ผิดพลาด: `{ statusCode: number, message: string, error?: string }`

การยืนยันตัวตน: ส่ง Header `Authorization: Bearer <accessToken>`

---

## 1. Authentication (`/api/auth`)

### 1.1 สมัครสมาชิก
- **Method:** `POST /api/auth/register`
- **Auth:** Public
- **Body:**
  ```json
  {
    "email": "student@test.com",
    "password": "password123",
    "firstName": "สมชาย",
    "lastName": "ใจดี",
    "role": "STUDENT", // "TEACHER" | "STUDENT"
    "studentId": "65000001" // เฉพาะ STUDENT
  }
  ```
- **Response 201:**
  ```json
  {
    "accessToken": "...",
    "refreshToken": "...",
    "user": { "id": "uuid", "email": "...", "firstName": "...", "lastName": "...", "role": "STUDENT" }
  }
  ```

### 1.2 เข้าสู่ระบบ
- **Method:** `POST /api/auth/login`
- **Auth:** Public
- **Body:** `{ "email": "...", "password": "..." }`
- **Response 200:** `{ "accessToken": "...", "refreshToken": "...", "user": { ... } }`

### 1.3 ต่ออายุ Token (Rotate Refresh Token)
- **Method:** `POST /api/auth/refresh`
- **Auth:** Public
- **Body:** `{ "refreshToken": "..." }`
- **Response 200:** `{ "accessToken": "...", "refreshToken": "..." }`

### 1.4 ข้อมูลผู้ใช้ปัจจุบัน
- **Method:** `GET /api/auth/me`
- **Auth:** Bearer Token
- **Response 200:** `{ "id": "...", "email": "...", "firstName": "...", "lastName": "...", "role": "..." }`

### 1.5 ออกจากระบบ
- **Method:** `POST /api/auth/logout`
- **Auth:** Bearer Token
- **Response 200:** `{ "ok": true }`

---

## 2. Classes (`/api/classes`)

### 2.1 สร้างชั้นเรียน
- **Method:** `POST /api/classes`
- **Auth:** TEACHER
- **Body:**
  ```json
  {
    "name": "การเขียนโปรแกรมคอมพิวเตอร์",
    "courseCode": "CS101",
    "semester": "2",
    "academicYear": "2568",
    "requireApproval": false
  }
  ```
- **Response 201:** ข้อมูลชั้นเรียน พร้อม `joinCode` สุ่ม 6 ตัวอักษร

### 2.2 รายการชั้นเรียน
- **Method:** `GET /api/classes`
- **Auth:** Authenticated
- **Response 200:**
  - อาจารย์: รายการชั้นเรียนที่ตนเองสร้าง
  - นิสิต: รายการชั้นเรียนที่ตนเองเป็นสมาชิก (ACTIVE หรือ PENDING)

### 2.3 รายละเอียดชั้นเรียน
- **Method:** `GET /api/classes/:id`
- **Auth:** สมาชิกหรือเจ้าของชั้นเรียน

### 2.4 สุ่มรหัสชั้นเรียนใหม่ (Reset Join Code)
- **Method:** `POST /api/classes/:id/reset-code`
- **Auth:** TEACHER (เจ้าของ)

### 2.5 ขอ QR Code สำหรับเข้าชั้นเรียน
- **Method:** `GET /api/classes/:id/qr`
- **Auth:** TEACHER (เจ้าของ)
- **Response 200:**
  ```json
  {
    "joinUrl": "http://localhost:8080/join/uuid-class-id",
    "dataUrl": "data:image/png;base64,...",
    "joinCode": "DEMO42"
  }
  ```

### 2.6 เพิ่มสมาชิกทีละคน / นำเข้าสมาชิกจาก CSV/Excel
- **Method:** `POST /api/classes/:id/members`
  - **Body:** `{ "email": "...", "studentId": "...", "firstName": "...", "lastName": "..." }`
- **Method:** `POST /api/classes/:id/members/import`
  - **Multipart file:** `file` (.csv หรือ .xlsx ที่มีคอลัมน์ studentId, firstName, lastName, email)
  - **Response 200:** `{ "created": 5, "added": 5, "skipped": [] }`

### 2.7 เข้าร่วมชั้นเรียน (นิสิต)
- **Method:** `POST /api/classes/join`
- **Auth:** STUDENT
- **Body:** `{ "classId": "uuid", "code": "DEMO42" }`
- **Response 200/201:** `{ "status": "ACTIVE" | "PENDING", "class": { "id": "...", "name": "..." } }`

---

## 3. Files Storage (`/api/files`)

- **POST /api/files:** อัปโหลดไฟล์ Multipart (`file`) ไปยัง MinIO/RustFS (จำกัดขนาดตาม `MAX_UPLOAD_MB`) คืน `StoredFile`
- **GET /api/files/:id/url:** รับ Presigned Download URL (อายุ 1 ชม.) สำหรับเปิด/ดาวน์โหลดไฟล์

---

## 4. Assignments & Submissions (`/api/assignments`)

- **POST /api/classes/:classId/assignments:** อาจารย์สร้างงาน (รองรับวันกำหนดส่ง, หักคะแนนส่งช้า, ไฟล์แนบ)
- **GET /api/classes/:classId/assignments:** ดูรายการงานในชั้น
- **GET /api/assignments/:id:** ดูรายละเอียดงาน
- **PUT /api/assignments/:id/submission:** นิสิตส่งงาน/แก้ไขงาน (ตรวจเช็คกำหนดส่ง, ส่งช้า, สถานะส่งคืน)
- **GET /api/assignments/:id/submissions:** อาจารย์ดูการส่งงานของทุกคนในชั้น (รวมคนที่ยังไม่ส่ง)
- **PATCH /api/submissions/:id/grade:** อาจารย์ตรวจให้คะแนน + หัก % ส่งช้าอัตโนมัติ + ส่ง Notification
- **POST /api/submissions/:id/return:** อาจารย์ส่งคืนให้นิสิตกลับไปแก้ไข

---

## 5. Code Judge (`/api/code-problems`)

- **PUT /api/assignments/:id/code-problem:** เพิ่มโจทย์เขียนโปรแกรมและ Test Cases ให้กับงาน
- **POST /api/code-problems/:id/run:** นิสิตทดสอบรันโค้ดกับ Sample Test Cases
- **POST /api/code-problems/:id/submit:** นิสิตส่งโค้ดตรวจจริงทั้งหมด ผ่าน BullMQ Queue และ Judge0
- **GET /api/code-submissions/:id:** ดูผลการตรวจและสถิติเวลา/หน่วยความจำ

---

## 6. Exams & Anti-Cheat (`/api/exams`)

- **POST /api/classes/:classId/exams:** อาจารย์สร้างข้อสอบ (กำหนดเวลา, สุ่มข้อ, สุ่มตัวเลือก, เปิด/ปิด Anti-Cheat)
- **PUT /api/exams/:id/questions:** กำหนดชุดคำถาม (ปรนัย 4 ตัวเลือก, ถูก/ผิด, เติมคำ, อัตนัย, โค้ด)
- **POST /api/exams/:id/attempts:** นิสิตเริ่มทำข้อสอบ (ระบบจะสุ่มข้อและคำนวณเวลาสิ้นสุด)
- **PUT /api/attempts/:id/answers/:questionId:** Autosave คำตอบทีละข้อ
- **POST /api/attempts/:id/violations:** แจ้งเตือนการสลับแท็บ/หลุดโฟกัส และล็อกการสอบทันที
- **POST /api/attempts/:id/decision:** อาจารย์สั่งปลดล็อก 3 รูปแบบ: `RESUME` (สอบต่อ), `RESTART` (เริ่มทำใหม่), `CLOSE` (ปิดการสอบ)
- **POST /api/attempts/:id/submit:** ส่งข้อสอบและตรวจคะแนนอัตโนมัติ

---

## 7. Videos & Progress Tracking (`/api/videos`)

- **POST /api/classes/:classId/videos:** อัปโหลดคลิปการสอน พร้อมตั้งค่า 3 รูปแบบ (บังคับดูจบ, ดูต่อจากที่ค้าง, ออกแล้วเริ่มใหม่)
- **GET /api/videos/:id/stream-url:** รับ Presigned URL สำหรับสตรีมวิดีโอ (รองรับ HTTP Range Seek)
- **PUT /api/videos/:id/progress:** Client ส่ง Heartbeat ตำแหน่งการเล่นทุก 10 วินาที
- **GET /api/videos/:id/progress/all:** อาจารย์ดูตารางเวลาและ % การรับชมของนิสิตทั้งชั้น

---

## 8. Dashboard & Export (`/api/classes/:id/dashboard`)

- **GET /api/classes/:id/dashboard:** ตาราง Matrix นิสิต x งาน พร้อมสถานะสี, ค่าเฉลี่ย, อัตราการส่งงาน, และการกระจายคะแนน (Distribution Histogram)
- **GET /api/classes/:id/dashboard/students/:studentId:** รายงานผลการเรียนและความก้าวหน้ารายบุคคล
- **GET /api/classes/:id/dashboard/export:** ดาวน์โหลดไฟล์ Excel (.xlsx) สรุปคะแนนงาน ข้อสอบ และการดูวิดีโอ
- **GET /api/classes/:id/me:** นิสิตดูสรุปคะแนนและความก้าวหน้าของตนเองในชั้นเรียน

