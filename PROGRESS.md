# PROGRESS

## สถานะ Milestone
| M | สถานะ | หมายเหตุ |
| --- | --- | --- |
| M0 | ✅ done | Scaffold monorepo, docker-compose, NestJS, Quasar, Prisma, MinIO/RustFS |
| M1 | ✅ done | Auth (JWT/refresh), ชั้นเรียน (CRUD, 6-char code, QR data URL), สมาชิก & CSV/XLSX import, เข้าร่วมชั้นเรียน (direct/approval), Notifications, Realtime gateway, unit tests |
| M2 | 🟨 in progress | ระบบสั่งงาน/ส่งงาน, ตรวจงาน, Dashboard ตารางและสถิติ, Export Excel |
| M3 | ⬜ | |
| M4 | ⬜ | |
| M5 | ⬜ | |
| M6 | ⬜ | |

## บันทึกการทำงาน (ใหม่สุดอยู่บน)
### 2026-11-11
- M1 เสร็จสมบูรณ์:
  - แก้ไข dependency `@quasar/app-vite` เป็น 2.1.0 เพื่อรองรับ Node v22.11 บน Windows
  - ติดตั้ง `@rolldown/binding-win32-x64-msvc` และ `@eslint/js`
  - สร้างคอมโพเนนต์ `ClassFormDialog.vue` และ `NotificationsMenu.vue`
  - สร้างชุดทดสอบ Vitest ใน `apps/web/test/auth.spec.ts`
  - เพิ่มชุดทดสอบ Join Flow ใน `apps/api/src/classes/classes.service.spec.ts`
  - ทดสอบ `pnpm lint` และ `pnpm test` ผ่าน 100% ทั้ง api และ web
  - ยืนยันการรัน DB migration และ Seed ข้อมูลเริ่มต้นใน PostgreSQL สำเร็จ
- เริ่มต้น M2: วางแผนพัฒนาระบบ Assignment, Submission, Dashboard และ Excel Export

## Decisions เพิ่มเติม (นอกเหนือจาก PROJECT_PLAN ข้อ 11)
- 2026-11-11: Judge0 ใน docker-compose อยู่ใต้ profile `judge0` (รัน `docker compose --profile judge0 up -d`) เพื่อให้ dev ที่ไม่มี cgroup v1 รัน postgres/redis/minio ได้ก่อน
- 2026-11-11: Quasar dev server ใช้ port 8080 (WEB_URL=http://localhost:8080) เพราะ 9000 ชนกับ MinIO
- 2026-11-11: ตรึง `@quasar/app-vite` เป็นเวอร์ชัน 2.1.0 เนื่องจาก 2.6.2 ตรวจสอบ Node 22.22+ ไม่ตรงกับสภาพแวดล้อมจริง

## ความต่างจากเอกสารเสนอโครงงาน
- (ว่าง)
